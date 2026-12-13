# Test plan

## Scope

In scope: authentication, project membership, issue CRUD, status transitions, comments, history, search,
filters, pagination, authorization, persistence, accessibility, local performance, and CI evidence.

Out of scope: real email, third-party integrations, billing, production SSO, and commercial deployment.

## Test levels

- Unit: validation and status-transition rules.
- Integration: API plus PostgreSQL persistence, project ownership/membership, issue updates and history,
  uniqueness constraints, role authorization, comment persistence, and filtered pagination.
- API contract: authentication, authorization, status codes, validation, pagination.
- UI end-to-end: critical browser journeys.
- Exploratory: unexpected sequences, refresh/re-login, responsive layout, error recovery.

## Priority

P0: cross-project exposure, bypassed authorization, issue loss, sign-in failure.

P1: invalid status or assignment, create/update failures, data integrity.

P2: filter/pagination combinations, loading/error/empty states, accessibility.

P3: cosmetic issues.

## Browser coverage

Pull requests run Chromium smoke, API, and accessibility coverage. Nightly runs repeat API, end-to-end,
and accessibility suites across the configured browsers. Every report must state the browser versions
actually executed.

## Entry criteria

- PostgreSQL migrations and seed data succeed.
- Environment variables are documented.
- API health endpoint responds.

## Exit criteria

- MVP acceptance criteria have test cases.
- P0/P1 critical scenarios pass or have disclosed manual coverage.
- No unresolved critical or high defect blocks the demo.
- Setup works from a clean checkout.
