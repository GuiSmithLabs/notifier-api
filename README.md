# notifier-api

NestJS API for the notifier. Current resource: **Project** (CRUD, versioned under `/v1`).

Stack: NestJS 12, Node 24, Prisma 7 + PostgreSQL 15, Swagger.

## Environment variables

Copy `.env.example` to `.env`.

| Variable       | Description                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------ |
| `POSTGRES_*`   | Database container settings (`POSTGRES_HOST_PORT` is the port exposed on the host, bound to 127.0.0.1) |
| `DATABASE_URL` | Connection string used by the app and Prisma                                                           |
| `PORT`         | Host port where the API is published                                                                   |

## Local environment (Docker)

| Command                    | What it does                                                                            |
| -------------------------- | --------------------------------------------------------------------------------------- |
| `make dev-up`              | Starts `notifier-dev` (watch mode, source mounted) + `notifier-db`, waits until healthy |
| `make dev-migrate`         | Creates/applies Prisma migrations inside `notifier-dev`                                 |
| `make build` / `make push` | Builds/pushes the production image `guismith/notifier-api:latest`                       |
| `make up`                  | Starts the production container `notifier` + `notifier-db`, waits until healthy         |
| `make migrate`             | Applies pending migrations inside `notifier`                                            |
| `make down`                | Stops all containers                                                                    |
| `make psql`                | Opens `psql` on `notifier-db`                                                           |
| `make bkp BKP_DIR=<dir>`   | Dumps the database to `<dir>/notifier-<timestamp>.sql`                                  |

## Tests

Unit tests (Jest, Prisma mocked at the boundary) run on the host, without Docker:

```bash
npm test          # run the suite
npm run test:cov  # with coverage report (coverage/)
```

## Endpoints

- API: `http://localhost:${PORT}/v1/projects` (list accepts `page` and `size`, max 100)
- Health check: `http://localhost:${PORT}/health` (checks the database)
- Swagger: `http://localhost:${PORT}/api`
