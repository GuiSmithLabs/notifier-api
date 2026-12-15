# TEMPORARY — pending change: project scope in SMTP message DTOs

> Delete this file once the work below is done.

`SmtpMessageController` now uses `@Auth(AuthMode.ANY)`: it accepts either the admin JWT
(user login) or a project token. With a project token, `ProjectTokenStrategy` puts
`projectId` on the request (`AuthenticatedRequest.projectId`). With an admin JWT it is
left undefined.

## To do

The create/list/get/attempts/delete flows still ignore the caller's project, so today a
project token can create messages for, and read, any project's data. They must change:

- **Project token**: the project comes from `req.projectId`. The DTO must NOT require a
  project id, and every query is scoped to that project (via `smtpConfiguration.projectId`).
  `configurationId` on create must belong to that project, otherwise 404.
- **Admin JWT**: there is no project in the request, so the project id must be supplied
  explicitly (DTO field for create, query param for list, etc.) and validated.
- Likely shape: a service-level "resolved project" argument, filled from `req.projectId`
  for tokens and from the DTO/query for admins, plus split or conditional DTO validation.
- Decide which operations a project token may perform (suggested: create and read, no
  delete; use `AuthMode.ADMIN` on a route to keep it admin-only).
