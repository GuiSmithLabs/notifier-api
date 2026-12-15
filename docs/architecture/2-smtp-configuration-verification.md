# 2. SMTP configuration verification: persist, verify, restore

**Decision:** when an SMTP configuration is created or updated, the new data is saved to the database first, then the connection is verified, and the change is undone (delete on create, restore on update) if the verification fails. We do not verify the candidate data before saving it.

**Trade-off:** we give up isolation and atomicity. For a short window the database holds data that has not been validated, and the save-verify-undo sequence does extra database writes on every failure.

## Context

The transporter used to verify a configuration is built from a configuration that already exists in the database. Verifying candidate data before saving it would require building the transporter from the request data instead, which means changing how the transporter is created and keeping a second path next to the existing one.

## Problems this causes

- **Business errors are possible.** Between saving and undoing, other parts of the system can read the unvalidated configuration. For example, the message dispatcher can send an e-mail using credentials that are about to be rejected.
- **Concurrent updates can be lost.** The undo on update restores the values read before the change. If another update to the same configuration lands in that window, the undo overwrites it.
- **A failed undo leaves bad data.** If restoring or deleting fails (database error), the invalid configuration stays saved and the caller receives a generic error instead of the verification error.
- **Unnecessary I/O.** A failed verification costs a write to save and another to undo, when no write would be needed at all if the data were verified first.

## Why we accepted it

The project is small and, for now, used by a single person. Configurations are created and edited rarely, there is almost no concurrency, and the failure cases above need a rare overlap of events to show up. Fixing it has a cost (a second way of building the transporter) that is not worth paying before the problems can actually happen.

## When to revisit

When the project has more users and these problems become observable: configurations edited concurrently, messages sent with unvalidated credentials, or verification failures in volume. The fix is to verify the candidate data before saving anything, so that creation and update only write to the database when the connection is already known to work. That removes the unvalidated window, the lost updates and the extra writes.
