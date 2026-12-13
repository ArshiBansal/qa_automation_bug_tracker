# Bug Tracker QA Portfolio Project

A full-stack bug tracking application built to demonstrate professional QA engineering:
React/TypeScript UI, Node.js/Express/TypeScript API, PostgreSQL persistence, Playwright UI/API
automation, and GitHub Actions.

## Workspace structure

```text
apps/
  api/          Express REST API and database setup
  web/          React single-page application
tests/          Playwright API, E2E, and accessibility tests
docs/           Requirements, QA strategy, test cases, and reports
evidence/       Screenshots, traces, and reports
.github/workflows/
docker-compose.yml
```

## Prerequisites

- Node.js 20+
- npm 10+
- PostgreSQL 16+ or Docker Compose

The repository is source complete. It does not install dependencies automatically.

## Local setup

```bash
npm install
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

The API runs on <http://localhost:3001>. The web app runs on <http://localhost:5173>.

See [docs/setup.md](docs/setup.md) for environment variables, Docker, and Windows commands.

## Seed accounts

These accounts use fictional development-only credentials and must not be reused outside local development:

| Role | Email | Password |
|---|---|---|
| Admin | admin@example.test | ChangeMe123! |
| Member | member@example.test | ChangeMe123! |
| Viewer | viewer@example.test | ChangeMe123! |

## Test commands

```bash
npm run typecheck
npm run lint
npm test
npm run test:api
npm run test:e2e
npm run test:accessibility
npm run build
```

## CI

GitHub Actions runs type checks, lint, unit/API integration tests, builds, Chromium UI and accessibility
smoke coverage on pull requests, then runs the API, UI, and accessibility suites across configured
browsers nightly.
