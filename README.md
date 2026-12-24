<div align="center">

<h1>Bug Tracker QA Portfolio</h1>

<h3>Full-stack issue tracking · Practical quality engineering · Playwright automation</h3>

<p>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-20%2B-3C873A?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 20 or newer"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5"></a>
  <a href="https://react.dev/"><img src="https://img.shields.io/badge/React-19-087EA4?style=flat-square&logo=react&logoColor=white" alt="React 19"></a>
  <a href="https://www.postgresql.org/"><img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 16"></a>
  <a href="https://playwright.dev/"><img src="https://img.shields.io/badge/Tests-Playwright-2E8B57?style=flat-square&logo=playwright&logoColor=white" alt="Playwright tests"></a>
  <a href="https://github.com/ArshiBansal/qa_automation_bug_tracker/actions/workflows/pull-request.yml"><img src="https://img.shields.io/github/actions/workflow/status/ArshiBansal/qa_automation_bug_tracker/pull-request.yml?branch=main&style=flat-square&label=PR%20checks" alt="Pull-request checks status"></a>
  <a href=".github/workflows/"><img src="https://img.shields.io/badge/CI-GitHub_Actions-6D28D9?style=flat-square&logo=githubactions&logoColor=white" alt="GitHub Actions"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-475569?style=flat-square" alt="MIT License"></a>
</p>

<p><em>Fictional development data · Server-enforced permissions · Evidence-led testing</em></p>

</div>

---

> **Project principle:** verify expected behavior with reproducible tests, and be clear about what the evidence does—and does not—show.
>
> This is a local-development and QA portfolio project, not a production service.

## Contents

- [The QA problem this project solves](#the-qa-problem-this-project-solves)
- [Features](#features)
- [Quality mindset](#quality-mindset)
- [Architecture and QA workflow](#architecture-and-qa-workflow)
- [Test strategy](#test-strategy)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Usage](#usage)
- [Running the tests](#running-the-tests)
- [Continuous integration](#continuous-integration)
- [Scope and limitations](#scope-and-limitations)
- [Project structure](#project-structure)
- [Documentation](#documentation)
- [Contributing and security](#contributing-and-security)
- [License](#license)

## The QA Problem This Project Solves

Issue tracking is more than a set of CRUD screens: access boundaries, validation, workflow transitions, persistence, and history all need to behave consistently across the UI and API. This project provides a working bug-tracking application and a test strategy for exercising those behaviors end to end.

## Quality Mindset

<div align="center">
<img src="docs/assets/typing.svg" alt="Quality workflow: define expected behavior, test important boundaries, and report evidence clearly" width="780">
</div>

The guiding idea is simple: **make expected behavior explicit, challenge its boundaries, and report only what the evidence supports.** This is a local SVG asset, not a third-party typing-image service.

## Features

| Icon | Area | Implementation and QA focus |
|---|---|---|
| 🔐 | **Authentication and authorization** | JWT sign-in with global user roles and project memberships; protected access is checked by the API |
| 🐞 | **Issue lifecycle** | Validated creation and updates, optional resolution details, controlled status transitions, project labels, comments, and transactional change history |
| 🔎 | **Issue discovery** | Title/description search, status/priority/assignee/label filters, personal saved filters, sorting, and deterministic pagination |
| 📊 | **Project dashboard** | Open/overdue totals, status and priority breakdowns, and recent issue activity |
| 🧪 | **Automated quality** | Unit tests plus Playwright API, browser end-to-end, and axe accessibility checks |
| ⚙️ | **Continuous integration** | Secret scanning, dependency audit, static checks, Chromium pull-request coverage, and scheduled cross-browser regression |

### Technology stack

| Layer | Tools |
|---|---|
| Web | React, TypeScript, Vite |
| API | Node.js, Express, Zod |
| Data | PostgreSQL, SQL migrations |
| Testing | Vitest, Playwright, axe-core |
| CI | GitHub Actions |

The API contract is documented in [OpenAPI 3.1](apps/api/openapi.yaml).

## Architecture and QA workflow

<div align="center">
<img src="docs/assets/overview.svg" alt="Architecture overview: React web app, Express API, PostgreSQL, Playwright, and GitHub Actions" width="900">
</div>

<div align="center">
<img src="docs/assets/ci-workflow.svg" alt="Continuous integration diagram showing pull-request checks and scheduled cross-browser regression with test evidence artifacts" width="900">
</div>

Quality is planned and reported across requirements, test cases, execution, and evidence:

1. Define expected behavior in the [acceptance criteria](docs/requirements/acceptance-criteria.md).
2. Link it to scenarios in the [test case inventory](docs/qa/test-cases.csv) and [traceability matrix](docs/qa/traceability-matrix.md).
3. Run automated and manual checks described in the [test plan](docs/qa/test-plan.md).
4. Record observed outcomes in the [test summary](docs/qa/test-summary-template.md); use the [defect log](docs/qa/defect-log.md) for reproducible failures.

## Test Strategy

<div align="center">
<img src="docs/assets/test-strategy.svg" alt="Test strategy: requirements lead to API, browser, accessibility, and exploratory checks, with evidence recorded for review" width="780">
</div>

The suite combines rule-level checks with database-backed API coverage and browser journeys. Accessibility scans target key screens; exploratory charters probe sequences and failure states that are difficult to exhaustively automate.

| Layer | What it checks | Where to find it |
|---|---|---|
| Unit | Input rules and status-transition logic | API rule tests |
| API / integration | Authentication, authorization, persistence, validation, and history | [`tests/api/`](tests/api/) |
| Browser end-to-end | Login, project management, issue workflows, and filtering | [`tests/e2e/`](tests/e2e/) |
| Accessibility | Automated scans of login, projects, issue list, and issue detail | [`tests/accessibility/`](tests/accessibility/) |
| Exploratory | Error recovery, permission boundaries, and unexpected sequences | [Exploratory charters](docs/qa/exploratory-charters.md) |

## Prerequisites

Requires Node.js 20+, npm 10+, and PostgreSQL 16+ or Docker Compose.

## Installation

From the repository root, create a local environment file from the example.

PowerShell:

```powershell
Copy-Item .env.example .env
```

On macOS/Linux:

```bash
cp .env.example .env
```

Install dependencies, start the database, apply migrations, seed local accounts, and launch the app:

```bash
npm ci
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

See [Local setup](docs/setup.md) for environment details, Playwright browser installation, and database reset guidance.

## Usage

After startup, open the web app at <http://localhost:5173>. The API listens at <http://localhost:3001>.

### Development accounts

The seed script creates fictional local accounts:

| Role | Email | Password | Suggested walkthrough |
|---|---|---|---|
| Admin | `admin@example.test` | `ChangeMe123!` | Create a project and manage its members |
| Member | `member@example.test` | `ChangeMe123!` | Create an issue, change its status, and add a comment |
| Viewer | `viewer@example.test` | `ChangeMe123!` | Review issue details and history; writes should be denied |

> [!CAUTION]
> These credentials are for local development only. Never reuse them for a real service or commit real credentials, tokens, or user data.

## Running the tests

Run focused checks from the repository root:

```bash
npm run typecheck
npm run lint
npm test
npm run test:api
npm run test:e2e
npm run test:accessibility
npm run build
```

For the full Playwright suite across Chromium, Firefox, and WebKit:

```bash
npm run test:playwright
```

For pull-request-equivalent Chromium coverage:

```bash
npm run test:playwright -- --project=chromium
```

For browser-based tests, install the browser binaries first: `npx playwright install chromium` for Chromium coverage or `npx playwright install` for all configured browsers. Playwright starts the API and web servers for test runs; PostgreSQL must be running, migrated, and seeded.

Automated accessibility checks cover the login, projects, project dashboard, issue-list, and issue-detail pages. The current axe helper disables its color-contrast rule, so a passing run does **not** establish contrast conformance; complete the documented manual keyboard and contrast checklist for separate evidence. See the [test plan](docs/qa/test-plan.md) for coverage limits.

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
| [Operations and deployment](docs/operations.md) | Local health checks, migration/backup cautions, and current deployment limits |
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
