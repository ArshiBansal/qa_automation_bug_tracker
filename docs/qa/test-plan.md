<h1 id="test-plan"><img src="../assets/section-headings/test-plan.svg" alt="Test plan: scope, coverage, priorities, and criteria" width="100%"></h1>

[← Back to project README](../../README.md)

This plan describes the quality scope for the bug tracker and how evidence is evaluated.

<div align="center">
<img src="../assets/test-strategy.svg" alt="Test strategy map: acceptance criteria lead to unit and API checks, browser and accessibility coverage, exploratory sessions, run evidence, and review" width="100%">
</div>

*This overview shows the coverage paths; the flow below shows how their results feed the release-risk recommendation.*

<h2 id="contents"><img src="../assets/section-headings/contents.svg" alt="Contents: test plan sections" width="100%"></h2>

- [Scope](#scope)
- [Test levels](#test-levels)
- [Priority](#priority)
- [Browser and CI coverage](#browser-and-ci-coverage)
- [Entry criteria](#entry-criteria)
- [Exit criteria](#exit-criteria)

<h2 id="scope"><img src="../assets/section-headings/scope-and-limitations.svg" alt="Scope and limitations: in-scope and out-of-scope quality work" width="100%"></h2>

**In scope:** authentication, project membership, issue CRUD and structured bug-report details, optional resolution metadata, project labels, saved personal filters, status transitions, comments, history, search, filters, pagination, authorization, persistence, accessibility, local performance, and CI evidence.

**Out of scope:** real email, third-party integrations, billing, production SSO, and commercial deployment.

<h2 id="test-levels"><img src="../assets/section-headings/test-levels.svg" alt="Test levels: unit, integration, contract, browser, and exploratory" width="100%"></h2>

| Level | Focus |
|---|---|
| Unit | Input validation and status-transition rules |
| Integration | API and PostgreSQL persistence, malformed/oversized JSON, membership, issue updates/history, optional bug-report and resolution metadata, label/filter persistence, uniqueness, roles, comments, filtered pagination |
| API contract | Representative requests and responses checked against the parsed OpenAPI schemas, including validation errors |
| UI end-to-end | Critical browser journeys, including structured bug reports, assignee filtering/creation, saved-filter apply/delete, corrupt-session recovery, date-only display, and project switching |
| Exploratory | Unexpected sequences, refresh/re-login, responsive layout, and error recovery |

```mermaid
flowchart TD
    Req["Acceptance criteria"] --> Cases["Test cases"]
    Cases --> Unit["Unit and API integration"]
    Cases --> Browser["Browser and accessibility"]
    Cases --> Explore["Exploratory sessions"]
    Unit --> Evidence["Review results and evidence"]
    Browser --> Evidence
    Explore --> Evidence
    Evidence --> Summary["Test summary and risk decision"]
```

*The flow traces acceptance criteria through selected test levels into evidence and a summary that supports a risk decision.*

<h2 id="priority"><img src="../assets/section-headings/priority.svg" alt="Priority: P0 critical through P3 cosmetic" width="100%"></h2>

| Priority | Examples |
|---|---|
| P0 | Cross-project exposure, bypassed authorization, issue loss, sign-in failure |
| P1 | Invalid status or assignment, create/update failures, data integrity |
| P2 | Filter/pagination combinations, loading/error/empty states, accessibility |
| P3 | Cosmetic issues |

<h2 id="browser-and-ci-coverage"><img src="../assets/section-headings/browser-and-ci-coverage.svg" alt="Browser and CI coverage: pull-request Chromium and nightly cross-browser" width="100%"></h2>

Pull requests run secret scanning, dependency auditing, type checks, lint, unit/API integration tests, builds, and Chromium Playwright coverage. Nightly workflows repeat the Playwright API, end-to-end, and accessibility suites across Chromium, Firefox, and WebKit and upload reports as workflow artifacts. **Every report must name the browser versions actually executed.**

The current automated accessibility checks cover the login, projects, project dashboard, issue-list, and issue-detail pages; they check for serious/critical axe violations and verify that login errors are announced. The axe helper disables its color-contrast rule, so these checks do **not** establish color-contrast conformance. Follow [the manual keyboard and contrast checklist](accessibility-manual-checklist.md) and record actual measurements and findings before making any contrast-conformance claim.

<h2 id="entry-criteria"><img src="../assets/section-headings/entry-criteria.svg" alt="Entry criteria: ready-to-test environment and data" width="100%"></h2>

- PostgreSQL migrations and seed data succeed.
- Required environment variables are documented and available.
- The API health endpoint responds.

<h2 id="exit-criteria"><img src="../assets/section-headings/exit-criteria.svg" alt="Exit criteria: evidence, open risks, and coverage gaps" width="100%"></h2>

- MVP acceptance criteria map to test cases.
- P0/P1 critical scenarios pass or have disclosed manual coverage.
- No unresolved critical or high-severity defect blocks the demo.
- Setup succeeds from a clean checkout.

> [!NOTE]
> A passing summary must be based on recorded run results. Disclose skipped, blocked, or manually covered scenarios rather than treating them as passed.
