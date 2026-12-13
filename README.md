<div align="center">

<img src="docs/assets/overview.svg" alt="Architecture overview: React web app, Express API, PostgreSQL, Playwright, and GitHub Actions" width="100%">

# Bug Tracker QA Portfolio

### Full-stack issue tracking · Practical quality engineering · Playwright automation

<img src="docs/assets/typing.svg" alt="Build. Test. Track." width="680">

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-3C873A?style=flat-square&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-19-087EA4?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Playwright](https://img.shields.io/badge/Tests-Playwright-2E8B57?style=flat-square&logo=playwright&logoColor=white)](https://playwright.dev/)
[![GitHub Actions](https://img.shields.io/badge/CI-GitHub_Actions-6D28D9?style=flat-square&logo=githubactions&logoColor=white)](.github/workflows/)
[![License: MIT](https://img.shields.io/badge/License-MIT-475569?style=flat-square)](LICENSE)

*Fictional development data · Server-enforced permissions · Evidence-led testing*

</div>

---

> **Project principle:** verify expected behavior with reproducible tests, and be clear about what the evidence does—and does not—show.
>
> This is a local-development and QA portfolio project, not a production service.

## Contents

- [Project focus](#project-focus)
- [Quality workflow](#quality-workflow)
- [Quick start](#quick-start)
- [Development accounts](#development-accounts)
- [Validation](#validation)
- [Continuous integration](#continuous-integration)
- [Scope and limitations](#scope-and-limitations)
- [Project structure](#project-structure)
- [Documentation](#documentation)
- [Contributing and security](#contributing-and-security)
- [License](#license)

## Project focus

This portfolio project demonstrates how to validate a full issue-management workflow across a browser client, a protected REST API, and a relational database.

| Area | Implementation and QA focus |
|---|---|
| **Authentication and authorization** | JWT sign-in with global user roles and project memberships; protected access is checked by the API |
| **Issue lifecycle** | Validated creation and updates, controlled status transitions, membership-aware assignment, comments, and transactional change history |
| **Issue discovery** | Title/description search, status/priority/assignee filters, sorting, and deterministic pagination |
| **Automated quality** | Unit tests plus Playwright API, browser end-to-end, and axe accessibility checks |
| **Continuous integration** | Secret scanning, dependency audit, static checks, Chromium pull-request coverage, and scheduled cross-browser regression |

### Technology stack

| Layer | Tools |
|---|---|
| Web | React, TypeScript, Vite |
| API | Node.js, Express, Zod |
| Data | PostgreSQL, SQL migrations |
| Testing | Vitest, Playwright, axe-core |
| CI | GitHub Actions |

The API contract is documented in [OpenAPI 3.1](apps/api/openapi.yaml).

## Quality workflow

```mermaid
graph TD
    A[Code or documentation change] --> B[Pull request workflow]
    B --> C[Security and quality checks]
    C --> D[Chromium Playwright tests]
    E[Nightly workflow] --> F[Cross browser Playwright tests]
    D --> G[Reports and evidence artifacts]
    F --> G
```

Quality is planned and reported across requirements, test cases, execution, and evidence:

1. Define expected behavior in the [acceptance criteria](docs/requirements/acceptance-criteria.md).
2. Link it to scenarios in the [test case inventory](docs/qa/test-cases.csv) and [traceability matrix](docs/qa/traceability-matrix.md).
3. Run automated and manual checks described in the [test plan](docs/qa/test-plan.md).
4. Record observed outcomes in the [test summary](docs/qa/test-summary-template.md); use the [defect log](docs/qa/defect-log.md) for reproducible failures.

## Quick start

**Prerequisites:** Node.js 20+, npm 10+, and PostgreSQL 16+ or Docker Compose.

From the repository root:

Copy `.env.example` to `.env` first:

```powershell
Copy-Item .env.example .env
```

On macOS/Linux, use `cp .env.example .env` instead. Then install dependencies and start the application:

```bash
npm ci
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

The web app is at <http://localhost:5173> and the API at <http://localhost:3001>. See [Local setup](docs/setup.md) for environment details, Playwright browser installation, and database reset guidance.

## Development accounts

The seed script creates fictional local accounts:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@example.test` | `ChangeMe123!` |
| Member | `member@example.test` | `ChangeMe123!` |
| Viewer | `viewer@example.test` | `ChangeMe123!` |

> [!CAUTION]
> These credentials are for local development only. Never reuse them for a real service or commit real credentials, tokens, or user data.

## Validation

Run the project checks from the repository root:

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

For browser-based tests, install the browser binaries first: `npx playwright install chromium` for Chromium coverage or `npx playwright install` for all configured browsers. Playwright starts the API and web servers for test runs; PostgreSQL must be running, migrated, and seeded.

Automated accessibility checks cover the login, projects, issue-list, and issue-detail pages. The current axe helper disables its color-contrast rule, so a passing run does **not** establish contrast conformance; see the [test plan](docs/qa/test-plan.md) for coverage limits.

## Continuous integration

| Workflow | Coverage |
|---|---|
| Pull request | Gitleaks secret scan, `npm audit`, typecheck, lint, API unit/integration tests, build, and Playwright Chromium suite |
| Nightly | API, end-to-end, and accessibility suites on Chromium, Firefox, and WebKit |

Workflows report the browser versions they execute and upload Playwright reports/results as artifacts. Review the actual workflow run for pass/fail status; this README describes configured checks, not a claim that a particular run passed.

## Scope and limitations

- The application is intended for local development and QA demonstration; it is not presented as production-ready.
- Production SSO, email, billing, and third-party integrations are out of scope.
- Accessibility automation excludes color-contrast checks; keyboard and contrast review require separate evidence.
- The repository does not configure a hosted demo. Follow the local setup instructions to run it.

## Project structure

| Path | Purpose |
|---|---|
| `apps/api/` | Express API, database setup, and OpenAPI contract |
| `apps/web/` | React single-page application |
| `tests/api/` | API authorization, validation, and integration tests |
| `tests/e2e/` | Browser workflows and issue-list coverage |
| `tests/accessibility/` | Axe-based page and form-error checks |
| `tests/helpers/` | Shared test setup and seeded-data helpers |
| `docs/` | Architecture, requirements, test planning, and QA records |
| `evidence/` | Guidance for secret-safe test artifacts |
| `.github/workflows/` | Pull-request and nightly CI workflows |

## Documentation

| Guide | Purpose |
|---|---|
| [Architecture](docs/architecture.md) | Components, access rules, data handling, and API errors |
| [Local setup](docs/setup.md) | Windows setup, environment, database, test commands, and browsers |
| [Acceptance criteria](docs/requirements/acceptance-criteria.md) | Functional and accessibility requirements |
| [Permission matrix](docs/requirements/permission-matrix.md) | Global roles and project-level permissions |
| [Test plan](docs/qa/test-plan.md) | Scope, levels, priorities, and entry/exit criteria |
| [Test cases](docs/qa/test-cases.csv) | Machine-readable scenario inventory |
| [Traceability matrix](docs/qa/traceability-matrix.md) | Requirements mapped to scenarios and coverage |
| [Exploratory charters](docs/qa/exploratory-charters.md) | Time-boxed manual test sessions |
| [Risk register](docs/qa/risk-register.md) | QA risks, mitigations, and evidence to review |
| [Performance plan](docs/qa/performance-plan.md) | Local workload protocol and result template |
| [Defect log](docs/qa/defect-log.md) | Reproducible defect-report template |
| [Test summary](docs/qa/test-summary-template.md) | Run results, coverage, limitations, and recommendation |
| [Evidence guidance](evidence/README.md) | Safe handling of screenshots, traces, and reports |
| [API contract](apps/api/openapi.yaml) | OpenAPI 3.1 endpoints, schemas, and authentication |

## Contributing and security

Contributions should preserve server-side authorization, add focused tests for behavior changes, and avoid committing generated reports, secrets, or real user data. Run the relevant checks above before proposing a change.

This repository does not include a separate contribution or vulnerability-reporting policy. Do not post credentials, tokens, personal data, or sensitive reproduction details in a public issue.

## License

Distributed under the [MIT License](LICENSE).
