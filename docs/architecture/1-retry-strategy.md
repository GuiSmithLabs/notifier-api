# Retry Strategy

How the notifier guarantees that an SMTP message is published, delivered and retried, and why retries use a **fixed interval** instead of exponential backoff.

## Problems this design solves

1. **Lost publication.** Publishing to the queue used to happen inside `create`. If the broker was unavailable at that moment, the message stayed `PENDING` in the database and was never published again.
2. **No retry.** A failed delivery was recorded as an attempt and never tried again.
3. **No `scheduledAt` support.** Messages were always published immediately.

## Overview

The database is the source of truth. `create` only persists the message; a **dispatcher** (outbox publisher + scheduler) publishes it to the queue.

```
POST /smtp-messages ──► smtp_message (PENDING, next_attempt_at = scheduledAt ?? now)
                                  │
              every 10s           ▼
        Dispatcher ── selects PENDING with next_attempt_at <= now
                                  │ claim (next_attempt_at += 60s) then publish
                                  ▼
                          RabbitMQ (email_queue)
                                  │
                                  ▼
                    Consumer ── sends the e-mail
                       ├─ success ─► attempt(success) + status SENT
                       └─ failure ─► attempt(failed); status FAILED once the limit is reached,
                                     otherwise stays PENDING and is republished after the delay
```

A single rule drives everything: **a message is published when it is `PENDING` and `next_attempt_at <= now`.** That one rule covers the first delivery, scheduled delivery and retries.

## Components

### `next_attempt_at` (column on `smtp_message`)

- On create: `scheduledAt` if provided, otherwise the creation time.
- Each time the dispatcher claims a message, it moves `next_attempt_at` forward by the retry interval. This acts as the retry delay: if the consumer fails, or never answers, the message becomes due again after that interval.

### Dispatcher

- Runs every **10 seconds** (`setInterval`, no extra dependency), starting on application bootstrap and stopped on shutdown.
- Skips a tick if the previous one is still running.
- Processes up to 100 due messages per tick, oldest first.
- **Claim before publish:** an atomic conditional update (`status = PENDING` and `next_attempt_at` unchanged) moves `next_attempt_at` forward. If the update affects no row, another instance already claimed the message and it is skipped.
- If publishing fails, the claim is released (the previous `next_attempt_at` is restored), so the next tick tries again.

### Consumer

- Every failed delivery (message or configuration not found, transporter check failed, SMTP error) creates an attempt with `success = false`.
- Unexpected errors while sending are caught and also recorded as failed attempts. Without this the attempt counter would never grow and the retry limit would never be reached.
- When the number of failed attempts reaches the limit, the message moves to `FAILED` and is no longer selected by the dispatcher.
- On success the message moves to `SENT`.

## Retry policy

| Setting                 | Value      | Constant                    |
| ----------------------- | ---------- | --------------------------- |
| Dispatcher interval     | 10 seconds | `SMTP_DISPATCH_INTERVAL_MS` |
| Delay between attempts  | 60 seconds | `SMTP_RETRY_INTERVAL_MS`    |
| Maximum failed attempts | 5          | `SMTP_MAX_ATTEMPTS`         |
| Batch size per tick     | 100        | `SMTP_DISPATCH_BATCH_SIZE`  |

With these values, a message that always fails is tried 5 times, about one minute apart (plus up to 10 seconds of dispatcher granularity), and then becomes `FAILED`.

## Decision: no exponential backoff

**Exponential backoff** increases the wait between attempts geometrically: if the wait between attempts 1 and 2 is `x`, between 2 and 3 it is `2x`, between 3 and 4 it is `4x`, and so on until the retry limit. Its purpose is to avoid hammering a dependency that is failing and to give it time to recover (often combined with random jitter to avoid synchronized retries).

**We are not implementing it.** The notifier uses a fixed delay between attempts.

Reasons:

- **YAGNI.** The failures expected here are short-lived (transient SMTP or network errors). A fixed delay is enough, and the dispatcher plus `next_attempt_at` already provide the structure to change it later.
- **Low load.** Retries are bounded (5 attempts) and happen at most once per minute per message, so there is no retry storm to dampen.
- **Predictability.** A fixed delay makes the time-to-`FAILED` easy to reason about and test.

### How to adopt it later

The dispatcher already stores the next due time per message, so backoff is a localized change: when claiming a message, compute the delay from the number of failed attempts instead of using the constant, for example `delay = SMTP_RETRY_INTERVAL_MS * 2 ^ failedAttempts` (optionally capped and with jitter). No schema change is required.

## Guarantees and limits

- **At-least-once publication.** A message can be published more than once (for example, if the process stops between publishing and a later update). The consumer silently ignores messages that are no longer `PENDING`, which limits duplicates, but a duplicate delivery is possible in rare races.
- **Scheduling precision** is bounded by the dispatcher interval: a scheduled message is published up to 10 seconds after `scheduledAt`.
- **Multiple instances** are safe: the claim is atomic, so only one instance publishes a given message per attempt.
