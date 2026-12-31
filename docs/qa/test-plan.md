# Test plan

[← Back to project README](../../README.md)

This plan describes the quality scope for the bug tracker and how evidence is evaluated.

<div align="center">
<img src="../assets/test-strategy.svg" alt="Test strategy map: acceptance criteria lead to unit and API checks, browser and accessibility coverage, exploratory sessions, run evidence, and review" width="100%">
</div>

*This overview shows the coverage paths; the flow below shows how their results feed the release-risk recommendation.*

## Contents

- [Scope](#scope)
- [Test levels](#test-levels)
- [Priority](#priority)
- [Browser and CI coverage](#browser-and-ci-coverage)
- [Entry criteria](#entry-criteria)
- [Exit criteria](#exit-criteria)

## Scope

**In scope:** authentication, project membership, issue CRUD and structured bug-report details, optional resolution metadata, project labels, saved personal filters, status transitions, comments, history, search, filters, pagination, authorization, persistence, accessibility, local performance, and CI evidence.

**Out of scope:** real email, third-party integrations, billing, production SSO, and commercial deployment.

## Test levels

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

## Priority

| Priority | Examples |
|---|---|
| P0 | Cross-project exposure, bypassed authorization, issue loss, sign-in failure |
| P1 | Invalid status or assignment, create/update failures, data integrity |
| P2 | Filter/pagination combinations, loading/error/empty states, accessibility |
| P3 | Cosmetic issues |

## Browser and CI coverage

Pull requests run secret scanning, dependency auditing, type checks, lint, unit/API integration tests, builds, and Chromium Playwright coverage. Nightly workflows repeat the Playwright API, end-to-end, and accessibility suites across Chromium, Firefox, and WebKit and upload reports as workflow artifacts. **Every report must name the browser versions actually executed.**

The current automated accessibility checks cover the login, projects, project dashboard, issue-list, and issue-detail pages; they check for serious/critical axe violations and verify that login errors are announced. The axe helper disables its color-contrast rule, so these checks do **not** establish color-contrast conformance. Follow [the manual keyboard and contrast checklist](accessibility-manual-checklist.md) and record actual measurements and findings before making any contrast-conformance claim.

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
