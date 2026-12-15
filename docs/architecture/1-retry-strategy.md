# 1. Retry strategy: fixed interval instead of exponential backoff

**Decision:** failed deliveries are retried with a fixed delay between attempts (60 seconds, up to 5 attempts), not with exponential backoff.

**Trade-off:** we give up the protection backoff offers to a dependency that stays down for a long time. A prolonged SMTP outage will be hit at the same pace on every attempt until the message reaches `FAILED`.

## Context

Exponential backoff increases the wait between attempts geometrically (`x`, `2x`, `4x`, ...), usually with jitter. Its goal is to avoid hammering a failing dependency and to give it time to recover.

## Why a fixed interval is the right call today

- **The failures we expect are short-lived.** Transient SMTP or network errors are resolved within a few attempts. A fixed delay covers them.
- **There is no retry storm to dampen.** Retries are bounded (5 attempts) and happen at most once per minute per message. At the current volume the load added by retries is negligible.
- **Predictability.** With a fixed delay, the time until a message reaches `FAILED` is known and easy to test.
- **Cost of the alternative.** Backoff adds a formula, a cap and jitter to tune, with no problem today that justifies it.

## What we lose

- A long outage of an SMTP provider is retried at full pace, 5 times, and then the messages become `FAILED`. With backoff, the same messages would stay alive for longer and give the provider more room.
- If many messages fail at once, their retries stay synchronized (no jitter).

## When to revisit

When retry volume becomes relevant, for example many tenants sending through the same provider, or provider outages that outlast the 5 attempts. The next due time is already stored per message, so the change is localized: compute the delay from the number of failed attempts when the dispatcher claims the message, for example `SMTP_RETRY_INTERVAL_MS * 2 ^ failedAttempts`, optionally capped and with jitter. No schema change is required.
