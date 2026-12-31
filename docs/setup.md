<h1 id="local-setup"><img src="assets/section-headings/local-setup.svg" alt="Local setup: tools, environment, database, and checks" width="100%"></h1>

[← Back to project README](../README.md)

Use this guide to run the personal project's application and QA checks on a development machine.

<h2 id="contents"><img src="assets/section-headings/contents.svg" alt="Contents: local setup guide sections" width="100%"></h2>

- [Requirements](#requirements)
- [Windows setup](#windows)
- [Environment variables](#environment-variables)
- [Reset the local database](#reset-the-local-database)
- [Local operations](#local-operations)
- [Run checks](#run-checks)
- [Playwright browser setup](#playwright-browser-setup)

<h2 id="requirements"><img src="assets/section-headings/prerequisites.svg" alt="Prerequisites: required local tools and database options" width="100%"></h2>

| Tool | Version |
|---|---|
| Node.js | 20 or newer |
| npm | 10 or newer |
| PostgreSQL | 16 or newer, or Docker with Compose |

This repository does not install missing tools automatically.

<h2 id="windows"><img src="assets/section-headings/quick-start.svg" alt="Quick start: Windows PowerShell setup" width="100%"></h2>

Open PowerShell at the repository root, then run:

```powershell
Copy-Item .env.example .env
npm ci
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

```mermaid
flowchart TD
    Start["Start"] --> Review{"Source review only?"}
    Review -- "Yes" --> Read["Skip dependency and database setup"]
    Review -- "No" --> Tools["Provide Node.js 20+ and npm 10+"]
    Tools --> Env["Copy .env.example to .env"]
    Env --> Install["npm ci"]
    Install --> Database{"Choose database"}
    Database -- "Docker Compose" --> Compose["npm run db:up"]
    Database -- "Existing PostgreSQL" --> Connection["Set DATABASE_URL"]
    Compose --> Migrate["npm run db:migrate"]
    Connection --> Migrate
    Migrate --> Seed["npm run db:seed"]
    Seed --> Launch["npm run dev"]
```

*Choose source review or a local run; a local run uses either the configured Compose database or an existing PostgreSQL connection.*

Open <http://localhost:5173>. The API listens at <http://localhost:3001>.

If Docker is unavailable, create a PostgreSQL database and set `DATABASE_URL` in `.env` to its connection string.

The setup recipe uses `npm ci` to install the exact versions recorded in the lockfile. If you are only checking out or reviewing the code, skip that command unless you intend to install dependencies.

<h2 id="environment-variables"><img src="assets/section-headings/environment-variables.svg" alt="Environment variables: local API configuration and secret handling" width="100%"></h2>

| Variable | Purpose |
|---|---|
| `PORT` | API listening port |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Local token-signing secret |
| `JWT_EXPIRES_IN` | Local token lifetime |
| `CORS_ORIGIN` | Allowed frontend origin |
| `WEB_ORIGIN` | Present in `.env.example`; currently not consumed by the application |

> [!CAUTION]
> Keep `.env` out of version control. Use a unique local `JWT_SECRET`; never put real credentials or tokens in source files or evidence.

`JWT_SECRET` must be a non-default value when `NODE_ENV=production`; the example fallback is only for local development. `WEB_ORIGIN` is retained in the example file for reference but is not currently consumed; configure `CORS_ORIGIN` for the actual web origin.

<h2 id="reset-the-local-database"><img src="assets/section-headings/reset-the-local-database.svg" alt="Reset the local database: discard and rebuild local data" width="100%"></h2>

The following removes the Compose database volume and its local data before rebuilding and reseeding it. Run it only when you intend to discard that data.

```powershell
npm run db:down
docker volume rm qa_automation_bug_tracker_bugtracker_postgres
npm run db:up
npm run db:migrate
npm run db:seed
```

<h2 id="local-operations"><img src="assets/section-headings/local-operations.svg" alt="Local operations: migrations, readiness, and data cautions" width="100%"></h2>

The migration command applies numbered SQL files in numeric order and records each version in `schema_migrations`. Each migration and its history entry run in one transaction; already-recorded versions are skipped. A PostgreSQL advisory lock serializes concurrent migration command starts. The history table is created automatically. For a database that predates migration tracking, the existing idempotent migrations 001–003 are safely re-applied and recorded before later migrations run. The command reports applied and skipped versions. A failed migration is rolled back without a history entry; inspect the database error before retrying. Do not edit a migration after it has been recorded; add a new numbered migration instead. New check constraints are added without rewriting or validating legacy rows and are enforced on subsequent writes, including updates to existing rows. Review any existing records that may violate the new rules before changing them. Back up or snapshot a database before applying schema changes outside a disposable local environment.

`GET http://localhost:3001/api/health` is a process liveness check only; it does not verify database connectivity or readiness. Confirm the application database by running migrations and accessing the project list after signing in.

For production deployment status and explicit limitations, see [Operations and deployment](operations.md). This repository does not currently define a deployment target, production database backup policy, or release automation.

<h2 id="run-checks"><img src="assets/section-headings/commands.svg" alt="Commands: development, database, and test scripts" width="100%"></h2>

```powershell
npm run typecheck
npm run lint
npm test
npm run test:api
npm run test:e2e
npm run test:accessibility
npm run build
```

`npm run test:api` includes focused request/response checks against the OpenAPI schemas using the YAML parser already present in the lockfile. It validates the contract subset used by this API, not every OpenAPI feature. `npm test` includes the migration runner's ordered, skip, rollback, and lock-release unit tests. `npm ci` installs the dependency versions recorded in `package-lock.json`; prefer it when reproducing CI from a clean checkout.

<h2 id="playwright-browser-setup"><img src="assets/section-headings/playwright-browser-setup.svg" alt="Playwright browser setup: Chromium, Firefox, and WebKit" width="100%"></h2>

The Playwright configuration defines Chromium, Firefox, and WebKit projects. Install the browser binaries after `npm ci` before running browser-based end-to-end or accessibility tests:

```powershell
# Chromium only, matching pull-request browser coverage
npx playwright install chromium

# All configured browsers, matching the nightly matrix
npx playwright install
```

Run the pull-request Playwright selection with `npm run test:playwright -- --project=chromium`; run all configured projects with `npm run test:playwright`. The Playwright configuration starts the API and web development servers for the test run. Keep PostgreSQL running and migrated/seeded first.
