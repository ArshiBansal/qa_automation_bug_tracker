<div align="center">

# Bug Tracker QA Portfolio

### A full-stack issue tracker where **quality is part of the product**

*Fictional development data · Server-enforced permissions · Evidence-led testing*

<p>
  <a href="https://nodejs.org/">Node.js 20+</a> ·
  <a href="https://www.typescriptlang.org/">TypeScript 5.x</a> ·
  <a href="https://react.dev/">React 19</a> ·
  <a href="https://www.postgresql.org/">PostgreSQL 16</a> ·
  <a href="https://playwright.dev/">Playwright</a>
</p>
<p><a href=".github/workflows/pull-request.yml">GitHub Actions checks</a> · <a href="LICENSE">MIT License</a></p>

<img src="docs/assets/hero-banner.svg" alt="Bug Tracker QA Portfolio: a full-stack issue tracker, quality checks, and evidence-led reporting" width="100%">

<img src="docs/assets/typing.svg" alt="Animated typing banner: Define behavior. Test the boundaries. Report evidence." width="100%">

</div>

---

> [!IMPORTANT]
> **This repository is a local development and QA portfolio project — not a hosted demo or production service.** It demonstrates how a realistic issue-tracking application can be planned, protected, tested, and reported.

## Contents

| Start | Understand | Operate | Reference |
|---|---|---|---|
| [Project at a glance](#project-at-a-glance) | [Features](#features) | [Quick start](#quick-start) | [Scope and limitations](#scope-and-limitations) |
| [Prerequisites](#prerequisites) | [Architecture](#architecture) | [Try the app](#try-the-app) | [Troubleshooting](#troubleshooting) |
| [Setup choices](#setup-choices) | [QA workflow](#qa-workflow) | [Commands](#commands) | [Evidence and reporting](#evidence-and-reporting) |
| [Test strategy](#test-strategy) | [CI](#continuous-integration) | [Project structure](#project-structure) | [Documentation](#documentation) |

---

<h2 id="project-at-a-glance"><img src="docs/assets/section-headings/project-at-a-glance.svg" alt="Project at a glance: application, technology stack, and quality focus" width="100%"></h2>

| Topic | Details |
|---|---|
| **Application** | React issue-tracking app with an Express API and PostgreSQL persistence |
| **Primary audience** | Developers reviewing full-stack patterns and QA engineers reviewing test strategy and evidence |
| **Quality focus** | Authentication, authorization, issue lifecycle, data integrity, browser journeys, API contracts, and accessibility |
| **Core stack** | React 19 · TypeScript · Vite · Node.js · Express · Zod · PostgreSQL |
| **Test stack** | Vitest · Playwright · axe-core · GitHub Actions |
| **API contract** | [OpenAPI 3.1](apps/api/openapi.yaml) |
| **License** | [MIT](LICENSE) |

> **The guiding idea:** make expected behavior explicit, challenge boundaries, and report <u>only what the evidence supports</u>.

<h2 id="features"><img src="docs/assets/section-headings/features.svg" alt="Features: authentication, issue workflow, discovery, and quality program" width="100%"></h2>

<table>
<tr>
<td width="50%">

### `Auth & access`

- JWT sign-in
- Global roles and project memberships
- Protected API operations
- Server-side permission enforcement

</td>
<td width="50%">

### `Issue workflow`

- Validated create and update operations
- Controlled status transitions
- Optional resolution details
- Labels, comments, and change history

</td>
</tr>
<tr>
<td width="50%">

### `Discovery`

- Title and description search
- Status, priority, assignee, and label filters
- Personal saved filters
- Sorting and deterministic pagination

</td>
<td width="50%">

### `Quality program`

- Unit and API/integration tests
- Browser end-to-end journeys
- Automated accessibility checks
- Requirements and traceability links

</td>
</tr>
</table>

<h2 id="architecture"><img src="docs/assets/section-headings/architecture.svg" alt="Architecture: application components and connections" width="100%"></h2>

<div align="center">
<img src="docs/assets/overview.svg" alt="Architecture overview showing the React app, Express API, PostgreSQL, Playwright, and GitHub Actions" width="900">
</div>

```mermaid
flowchart LR
    A[React web app] -->|HTTP and JSON| B[Express API]
    B -->|Validate and authorize| C{Permission allowed?}
    C -->|Yes| D[PostgreSQL]
    C -->|No| E[Rejection response]
    D --> F[Issue, project, and history data]
    F --> B
    B --> A
    G[Playwright] -->|Browser and API checks| A
    G -->|Request checks| B
    H[GitHub Actions] -->|Migrations and QA suites| G
```

The browser-facing application communicates with the API. The API applies validation and permission checks before interacting with PostgreSQL. The OpenAPI document describes the API contract in [`apps/api/openapi.yaml`](apps/api/openapi.yaml).

<details>
<summary><strong>Data and access boundaries</strong></summary>

- **Project membership** determines access to project resources.
- **Global roles** provide repository-wide capabilities.
- **API authorization** is not a UI-only concern; protected operations must be enforced by the server.
- **Database state** is persisted through SQL migrations and local seed data.
- **Change history** is recorded for issue lifecycle and comment activity.

See the [architecture guide](docs/architecture.md) and [permission matrix](docs/requirements/permission-matrix.md).

</details>

<h2 id="qa-workflow"><img src="docs/assets/section-headings/qa-workflow.svg" alt="QA workflow: planning, execution, and evidence" width="100%"></h2>

```mermaid
flowchart TD
    R[Acceptance criteria] --> T[Test cases]
    T --> U[Unit and migration checks]
    T --> A[API contract and integration checks]
    T --> B[Browser end-to-end checks]
    T --> X[Accessibility and exploratory checks]
    U --> E[Evidence]
    A --> E
    B --> E
    X --> E
    E --> S[Test summary and defect log]
```

| Stage | Reference | Result |
|---|---|---|
| Define | [Acceptance criteria](docs/requirements/acceptance-criteria.md) | Expected behavior and limits |
| Trace | [Test cases](docs/qa/test-cases.csv) and [traceability matrix](docs/qa/traceability-matrix.md) | Requirements mapped to scenarios |
| Plan | [Test plan](docs/qa/test-plan.md) | Scope, priorities, entry, and exit criteria |
| Explore | [Exploratory charters](docs/qa/exploratory-charters.md) | Time-boxed sequences and failure recovery |
| Report | [Test summary template](docs/qa/test-summary-template.md) and [defect log](docs/qa/defect-log.md) | Actual evidence and reproducible defects |

<div align="center">
<img src="docs/assets/test-strategy.svg" alt="Test strategy: requirements lead to API, browser, accessibility, and exploratory checks" width="820">
</div>

<h3 id="test-strategy">Test strategy</h3>

| Layer | What it checks |
|---|---|
| Unit | Input validation and status-transition rules |
| API / integration | Authentication, authorization, persistence, validation, and history |
| API contract | Representative request and response schemas from the OpenAPI document |
| Browser end-to-end | Login, project management, issue workflows, discovery, and saved filters |
| Accessibility | Automated checks for login, projects, dashboard, issue list, and issue detail |
| Exploratory | Unexpected sequences, refresh/re-login, responsive behavior, and error recovery |

> [!NOTE]
> Automated accessibility checks are intentionally limited. The current axe helper disables its color-contrast rule, so a passing run does <ins>not</ins> establish color-contrast conformance. Use the [manual keyboard and contrast checklist](docs/qa/accessibility-manual-checklist.md) for separate evidence.

---

<h2 id="prerequisites"><img src="docs/assets/section-headings/prerequisites.svg" alt="Prerequisites: required local tools and database options" width="100%"></h2>

Prepare these tools before setup:

| Requirement | Minimum | Why it is needed |
|---|---:|---|
| Node.js | 20+ | Runs the API and web workspaces |
| npm | 10+ | Reproduces locked dependencies and runs scripts |
| PostgreSQL | 16+ | Provides local application persistence |
| Docker with Compose | Optional | Starts the configured PostgreSQL service |

This repository does ~~not install missing tools automatically~~. Install or provide them yourself; the setup steps below only document and run project commands.

<h2 id="quick-start"><img src="docs/assets/section-headings/quick-start.svg" alt="Quick start: launch the local application" width="100%"></h2>

Run the setup from the repository root.

### Windows PowerShell

```powershell
Copy-Item .env.example .env
npm ci
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

Open **<http://localhost:5173>** for the web app. The API listens at **<http://localhost:3001>**.

<h3 id="setup-choices">Setup choices</h3>

| Choice | Guidance |
|---|---|
| Docker database | Use `npm run db:up` when Docker Desktop/Compose is available |
| Existing PostgreSQL | Skip `npm run db:up`; set `DATABASE_URL` in `.env` |
| Source review only | Skip `npm ci` and the database commands unless you intend to run the app |
| Browser checks | PostgreSQL must already be running, migrated, and seeded |
| Safe reset | Review [Local setup](docs/setup.md) before deleting or rebuilding database volumes |

<details>
<summary><strong>Environment variables</strong></summary>

| Variable | Purpose |
|---|---|
| `PORT` | API listening port |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Local token-signing secret |
| `JWT_EXPIRES_IN` | Local token lifetime |
| `CORS_ORIGIN` | Allowed frontend origin |
| `WEB_ORIGIN` | Present in `.env.example`; retained as reference and **not consumed** by the app |

Keep `.env` out of version control. `JWT_SECRET` must be a non-default value in production; the example fallback is only for local development.

</details>

<h2 id="try-the-app"><img src="docs/assets/section-headings/try-the-app.svg" alt="Try the app: role-based local walkthrough" width="100%"></h2>

The seed script creates fictional accounts for a role-based walkthrough:

| Role | Email | Password | Suggested walkthrough |
|---|---|---|---|
| Admin | `admin@example.test` | `ChangeMe123!` | Create a project and manage members |
| Member | `member@example.test` | `ChangeMe123!` | Create an issue, change status, and comment |
| Viewer | `viewer@example.test` | `ChangeMe123!` | Review issues and history; verify that writes are denied |

> [!IMPORTANT]
> These credentials are **local-development data only**. Never reuse them for a real service or commit real credentials, tokens, personal data, or sensitive reproduction details.

<h2 id="commands"><img src="docs/assets/section-headings/commands.svg" alt="Commands: development, database, and test scripts" width="100%"></h2>

Run project scripts from the repository root:

| Command | Purpose |
|---|---|
| `npm run dev` | Start the API and web development servers |
| `npm run typecheck` | Type-check both workspaces |
| `npm run lint` | Lint API, web, and test source |
| `npm test` | Run API workspace unit tests |
| `npm run test:api` | Run API Playwright tests |
| `npm run test:e2e` | Run browser end-to-end tests |
| `npm run test:accessibility` | Run accessibility Playwright tests |
| `npm run test:playwright -- --project=chromium` | Run Chromium coverage matching pull-request scope |
| `npm run test:playwright` | Run Chromium, Firefox, and WebKit projects |
| `npm run build` | Build API and web workspaces |
| `npm run db:up` | Start the PostgreSQL Docker Compose service |
| `npm run db:migrate` | Apply numbered SQL migrations |
| `npm run db:seed` | Seed fictional local accounts and data |
| `npm run db:down` | Stop the PostgreSQL Compose service |

### Browser setup

Install browser binaries only if they are not already available:

```powershell
# Chromium only
npx playwright install chromium

# Chromium, Firefox, and WebKit
npx playwright install
```

Playwright starts the API and web development servers through `playwright.config.ts`. Keep PostgreSQL running and migrated/seeded for browser tests.

<h2 id="continuous-integration"><img src="docs/assets/section-headings/continuous-integration.svg" alt="Continuous integration: pull-request checks and nightly browser coverage" width="100%"></h2>

<div align="center">
<img src="docs/assets/ci-workflow.svg" alt="CI workflow showing pull-request checks and nightly cross-browser regression with evidence artifacts" width="900">
</div>

| Workflow | Coverage |
|---|---|
| [Pull-request checks](.github/workflows/pull-request.yml) | Gitleaks, `npm audit`, migrations and seed, typecheck, lint, unit/API tests, build, and Chromium Playwright |
| [Nightly regression](.github/workflows/nightly-regression.yml) | Gitleaks, `npm audit`, migrations and seed, and API/end-to-end/accessibility Playwright suites across all configured browsers |

Both workflows report browser versions and upload Playwright reports/results as artifacts. **A workflow configuration is a description of checks, not a guarantee that any particular run passed.** Review the actual run and artifacts before making a pass/fail claim.

<h2 id="evidence-and-reporting"><img src="docs/assets/section-headings/evidence-and-reporting.svg" alt="Evidence and reporting: reproducible, scoped, safe results" width="100%"></h2>

Good evidence should be **reproducible, scoped, and safe**:

- **Name the environment:** browser, browser version, OS, and relevant application state.
- **Record setup and blocked steps:** migrations, seed data, and missing prerequisites.
- **Capture behavior:** Playwright reports, traces, screenshots, and videos where useful.
- **Protect sensitive data:** avoid real credentials, tokens, personal records, and private reproduction details.
- **Explain limits:** separate automated pass results from manual accessibility, contrast, and exploratory evidence.

Playwright writes HTML reports to `playwright-report/`; traces are enabled and screenshots/video are retained on failures. CI uploads `playwright-report/` and `test-results/` even when a run fails.

See [Evidence guidance](evidence/README.md) for artifact handling and [Test summary template](docs/qa/test-summary-template.md) for reporting outcomes.

<h2 id="troubleshooting"><img src="docs/assets/section-headings/troubleshooting.svg" alt="Troubleshooting: diagnostic checks for common setup issues" width="100%"></h2>

| Symptom | Check |
|---|---|
| `5173` or `3001` is already in use | Stop the conflicting process or adjust local port/environment configuration consistently |
| API cannot reach PostgreSQL | Confirm Docker/PostgreSQL is running and `DATABASE_URL` matches the database |
| Browser test cannot start | Confirm migrations and seed data succeeded; keep PostgreSQL running |
| Browser binary is missing | Run `npx playwright install chromium` or `npx playwright install` |
| Login fails with seed credentials | Re-run `npm run db:seed` against the intended local database |
| Migration reports an existing state | Review migration history and do not edit a migration already recorded; add a new numbered migration |
| Unexpected permission response | Compare behavior with the [permission matrix](docs/requirements/permission-matrix.md) and check project membership |
| Health endpoint succeeds but app data fails | `/api/health` is a process liveness check, not database readiness |

<blockquote>
<strong>Safety note:</strong> back up or snapshot a database before schema work outside a disposable local environment. Resetting the Compose database removes local data.
</blockquote>

<h2 id="project-structure"><img src="docs/assets/section-headings/project-structure.svg" alt="Project structure: repository layout" width="100%"></h2>

| Path | Purpose |
|---|---|
| `apps/api/` | Express API, database setup, migrations, seed scripts, and OpenAPI contract |
| `apps/web/` | React single-page application |
| `tests/api/` | API authorization, validation, contract, and integration tests |
| `tests/e2e/` | Browser workflows and issue discovery coverage |
| `tests/accessibility/` | Axe-based page and form-error checks |
| `tests/helpers/` | Shared setup and seeded-data helpers |
| `docs/` | Architecture, requirements, test planning, and QA records |
| `docs/assets/` | Local architecture, CI, test strategy, and typing SVG assets |
| `evidence/` | Guidance for handling test artifacts safely |
| `.github/workflows/` | Pull-request and nightly CI workflows |

<h2 id="scope-and-limitations"><img src="docs/assets/section-headings/scope-and-limitations.svg" alt="Scope and limitations: project boundaries and caveats" width="100%"></h2>

- **In scope:** authentication, project membership, issue CRUD and structured bug details, resolution metadata, labels, saved filters, transitions, comments, history, search, pagination, authorization, persistence, accessibility, and CI evidence.
- **Not production-ready:** there is no hosted demo or claim of production hardening.
- **Out of scope:** real email, third-party integrations, billing, production SSO, and commercial deployment.
- **Deployment:** no production deployment target, database backup policy, or release automation is configured.
- **Accessibility:** automated coverage does not establish keyboard or color-contrast conformance.
- **Documentation status:** setup and operations documents describe the repository's current implementation and explicit caveats.

<h2 id="documentation"><img src="docs/assets/section-headings/documentation.svg" alt="Documentation: guides and QA references" width="100%"></h2>

| Guide | Purpose |
|---|---|
| [Architecture](docs/architecture.md) | Components, access rules, data handling, and API errors |
| [Local setup](docs/setup.md) | Windows setup, environment, database, test commands, browsers, and reset guidance |
| [Operations and deployment](docs/operations.md) | Health checks, migration/backup cautions, and deployment limits |
| [Acceptance criteria](docs/requirements/acceptance-criteria.md) | Functional and accessibility requirements |
| [Permission matrix](docs/requirements/permission-matrix.md) | Global roles and project-level permissions |
| [Test plan](docs/qa/test-plan.md) | Scope, levels, priorities, and entry/exit criteria |
| [Test cases](docs/qa/test-cases.csv) | Machine-readable scenario inventory |
| [Traceability matrix](docs/qa/traceability-matrix.md) | Requirements mapped to scenarios and coverage |
| [Exploratory charters](docs/qa/exploratory-charters.md) | Time-boxed manual testing |
| [Risk register](docs/qa/risk-register.md) | QA risks and mitigations |
| [Performance plan](docs/qa/performance-plan.md) | Local workload protocol and result template |
| [Defect log](docs/qa/defect-log.md) | Reproducible defect-report template |
| [Test summary](docs/qa/test-summary-template.md) | Run results, coverage, limitations, and recommendation |
| [Evidence guidance](evidence/README.md) | Safe handling of screenshots, traces, and reports |
| [API contract](apps/api/openapi.yaml) | OpenAPI 3.1 endpoints, schemas, and authentication |

<h2 id="contributing-and-security"><img src="docs/assets/section-headings/contributing-and-security.svg" alt="Contributing and security: contribution guidance and safe handling" width="100%"></h2>

Contributions should **preserve server-side authorization**, add focused tests for behavior changes, and avoid committing generated reports, secrets, or real user data.

Before proposing a change:

1. Use `npm run typecheck`, `npm run lint`, `npm test`, or the smallest relevant test suite.
2. Run migrations and seed data against a disposable local database when the change affects persistence.
3. Record browser versions and limitations when adding or changing browser evidence.
4. Update traceability or QA records when acceptance behavior changes.

> [!NOTE]
> This repository does not include a separate contribution or vulnerability-reporting policy. Do not post credentials, tokens, personal data, or sensitive reproduction details in an issue.

<h2 id="license"><img src="docs/assets/section-headings/license.svg" alt="License: MIT" width="100%"></h2>

Distributed under the [MIT License](LICENSE).

<div align="center">

**Build with care. Test the boundaries. Report the evidence.**

</div>
