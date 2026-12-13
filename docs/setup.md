# Local setup

[← Back to project README](../README.md)

Use this guide to run the application and its QA checks on a development machine.

## Contents

- [Requirements](#requirements)
- [Windows setup](#windows)
- [Environment variables](#environment-variables)
- [Reset the local database](#reset-the-local-database)
- [Run checks](#run-checks)
- [Playwright browser setup](#playwright-browser-setup)

## Requirements

| Tool | Version |
|---|---|
| Node.js | 20 or newer |
| npm | 10 or newer |
| PostgreSQL | 16 or newer, or Docker with Compose |

This repository does not install missing tools automatically.

## Windows

Open PowerShell at the repository root, then run:

```powershell
Copy-Item .env.example .env
npm ci
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

Open <http://localhost:5173>. The API listens at <http://localhost:3001>.

If Docker is unavailable, create a PostgreSQL database and set `DATABASE_URL` in `.env` to its connection string.

## Environment variables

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

## Reset the local database

The following removes the Compose database volume and its local data before rebuilding and reseeding it. Run it only when you intend to discard that data.

```powershell
npm run db:down
docker volume rm qa_automation_bug_tracker_bugtracker_postgres
npm run db:up
npm run db:migrate
npm run db:seed
```

## Run checks

```powershell
npm run typecheck
npm run lint
npm test
npm run test:api
npm run test:e2e
npm run test:accessibility
npm run build
```

`npm ci` installs the dependency versions recorded in `package-lock.json`; prefer it when reproducing CI from a clean checkout.

## Playwright browser setup

The Playwright configuration defines Chromium, Firefox, and WebKit projects. Install the browser binaries after `npm ci` before running browser-based end-to-end or accessibility tests:

```powershell
# Chromium only, matching pull-request browser coverage
npx playwright install chromium

# All configured browsers, matching the nightly matrix
npx playwright install
```

Run the pull-request Playwright selection with `npm run test:playwright -- --project=chromium`; run all configured projects with `npm run test:playwright`. The Playwright configuration starts the API and web development servers for the test run. Keep PostgreSQL running and migrated/seeded first.
