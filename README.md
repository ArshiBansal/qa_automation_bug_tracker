# Bug Tracker QA Portfolio

![Build. Test. Track.](docs/assets/typing.svg)

![A diagram showing the React web app, Express API, PostgreSQL, and automated QA checks](docs/assets/overview.svg)

**A full-stack bug tracker built to demonstrate practical quality engineering.** The project combines a React and TypeScript interface, a Node.js and Express API, PostgreSQL persistence, Playwright coverage, and GitHub Actions.

> [!NOTE]
> This is a local-development and QA portfolio project. Seed accounts and sample data are fictional; do not use the example credentials outside a local environment.

## At a glance

| Area | What is included |
|---|---|
| Web | React single-page app written in TypeScript |
| API | Express REST API with request validation and authorization |
| Data | PostgreSQL schema, migrations, and seed script |
| Quality | Unit tests and Playwright API, end-to-end, and accessibility coverage |
| Automation | GitHub Actions checks and scheduled browser coverage |

## Project map

```text
apps/
  api/          Express REST API, OpenAPI contract, and database setup
  web/          React single-page application
tests/          Playwright API, end-to-end, accessibility, and helpers
docs/           Architecture, setup, requirements, and QA plans
evidence/       Secret-safe screenshots, traces, and test reports
.github/        CI workflow definitions
```

## Get started

**Prerequisites:** Node.js 20+, npm 10+, and PostgreSQL 16+ or Docker Compose.

From the repository root:

```bash
npm ci
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

The web app is at <http://localhost:5173>; the API is at <http://localhost:3001>. For Windows-specific setup, environment variables, and database reset instructions, see [Local setup](docs/setup.md).

### Development-only seed accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@example.test` | `ChangeMe123!` |
| Member | `member@example.test` | `ChangeMe123!` |
| Viewer | `viewer@example.test` | `ChangeMe123!` |

These accounts are created by the local seed script and use fictional credentials. **Never reuse them for a real service.**

## Run checks

```bash
npm run typecheck
npm run lint
npm test
npm run test:api
npm run test:e2e
npm run test:accessibility
npm run test:playwright -- --project=chromium
npm run build
```

Pull-request CI runs secret scanning, dependency auditing, type checks, lint, unit/API integration tests, builds, and Chromium UI/accessibility smoke coverage. Nightly workflows run the Playwright suites across Chromium, Firefox, and WebKit and retain reports as workflow artifacts. Check workflow results for actual browser versions and outcomes.

## Documentation

| Guide | What it covers |
|---|---|
| [Architecture](docs/architecture.md) | Runtime components, data rules, and error responses |
| [API contract](apps/api/openapi.yaml) | OpenAPI 3.1 request, response, and authentication schemas |
| [Local setup](docs/setup.md) | Windows setup, environment, database, and checks |
| [Acceptance criteria](docs/requirements/acceptance-criteria.md) | Functional requirements and product decisions |
| [Permissions](docs/requirements/permission-matrix.md) | Global roles and project-level access |
| [Test plan](docs/qa/test-plan.md) | Scope, levels, priorities, and entry/exit criteria |
| [Test cases](docs/qa/test-cases.csv) | Machine-readable scenario inventory |
| [Traceability](docs/qa/traceability-matrix.md) | Requirement-to-test coverage |
| [Exploratory charters](docs/qa/exploratory-charters.md) | Time-boxed exploratory sessions |
| [Risk register](docs/qa/risk-register.md) | QA risks and mitigations |
| [Performance plan](docs/qa/performance-plan.md) | Local workload protocol and result template |
| [Defect log](docs/qa/defect-log.md) | Reproducible defect reporting template |
| [Test summary](docs/qa/test-summary-template.md) | Run reporting and quality recommendation |
| [Evidence guidance](evidence/README.md) | Safe handling of screenshots, traces, and reports |
