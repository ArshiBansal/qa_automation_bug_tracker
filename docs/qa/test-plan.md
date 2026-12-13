# Test plan

[← Back to project README](../../README.md)

This plan describes the quality scope for the bug tracker and how evidence is evaluated.

## Contents

- [Scope](#scope)
- [Test levels](#test-levels)
- [Priority](#priority)
- [Browser and CI coverage](#browser-and-ci-coverage)
- [Entry criteria](#entry-criteria)
- [Exit criteria](#exit-criteria)

## Scope

**In scope:** authentication, project membership, issue CRUD, status transitions, comments, history, search, filters, pagination, authorization, persistence, accessibility, local performance, and CI evidence.

**Out of scope:** real email, third-party integrations, billing, production SSO, and commercial deployment.

## Test levels

| Level | Focus |
|---|---|
| Unit | Input validation and status-transition rules |
| Integration | API and PostgreSQL persistence, membership, issue updates/history, uniqueness, roles, comments, filtered pagination |
| API contract | Authentication, authorization, status codes, validation, and pagination |
| UI end-to-end | Critical browser journeys |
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

## Priority

| Priority | Examples |
|---|---|
| P0 | Cross-project exposure, bypassed authorization, issue loss, sign-in failure |
| P1 | Invalid status or assignment, create/update failures, data integrity |
| P2 | Filter/pagination combinations, loading/error/empty states, accessibility |
| P3 | Cosmetic issues |

## Browser and CI coverage

Pull requests run secret scanning, dependency auditing, type checks, lint, unit/API integration tests, builds, and Chromium Playwright coverage. Nightly workflows repeat the Playwright API, end-to-end, and accessibility suites across Chromium, Firefox, and WebKit and upload reports as workflow artifacts. **Every report must name the browser versions actually executed.**

The current automated accessibility checks cover the login, projects, issue-list, and issue-detail pages; they check for serious/critical axe violations and verify that login errors are announced. The axe helper disables its color-contrast rule, so these checks do **not** establish color-contrast conformance. Track keyboard navigation and contrast review separately as manual evidence.

## Entry criteria

- PostgreSQL migrations and seed data succeed.
- Required environment variables are documented and available.
- The API health endpoint responds.

## Exit criteria

- MVP acceptance criteria map to test cases.
- P0/P1 critical scenarios pass or have disclosed manual coverage.
- No unresolved critical or high-severity defect blocks the demo.
- Setup succeeds from a clean checkout.

> [!NOTE]
> A passing summary must be based on recorded run results. Disclose skipped, blocked, or manually covered scenarios rather than treating them as passed.
