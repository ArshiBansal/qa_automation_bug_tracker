<h1 id="risk-register"><img src="../assets/section-headings/risk-register.svg" alt="Risk register: priorities, mitigations, and evidence to review" width="100%"></h1>

[← Back to project README](../../README.md)

Priorities indicate relative test focus: **P0** is critical, **P1** is high, and **P2** is important but lower urgency.

| ID | Risk | Priority | Mitigation | Evidence to review |
|---|---|---|---|---|
| `R-01` | Cross-project issue or project disclosure | P0 | Enforce membership checks on project-scoped reads and writes. | Authorization API tests; `AUTHZ-EX1` |
| `R-02` | Unauthenticated API access | P0 | Protect private routes with JWT authentication. | Authentication API tests |
| `R-03` | Invalid status transition corrupts workflow | P0 | Centralize transition rules and cover them with unit/API tests. | Status unit tests |
| `R-04` | Invalid issue or comment data reaches the database | P1 | Validate requests and retain database constraints. | Boundary API tests |
| `R-05` | Duplicate or partial issue updates | P1 | Write issue updates and history transactionally; check UI retry behavior. | Data/integration tests |
| `R-06` | Assignment to a user outside the project | P1 | Verify project membership before accepting an assignee. | Assignment API tests |
| `R-07` | Filters or pagination expose another project's issues | P0/P2 | Scope queries to the project and use deterministic ordering. | API list tests |
| `R-08` | UI state differs from persisted state | P1 | Reload workflows and compare against server-returned issue details. | Playwright workflows |
| `R-09` | Token or seed data appears in evidence | P1 | Use synthetic accounts and redact sensitive artifact content. | Manual evidence review |
| `R-10` | A late membership response displays another project's members or targets a removal at the wrong project | P1 | Clear old data on project changes, ignore stale responses, and bind actions to the displayed project. | Delayed-response project-management E2E |
| `R-11` | Comment activity is missing from history or private comment text is copied into history | P1 | Insert a generic comment event in the same transaction without storing comment text in history. | Comment/history integration test |

> [!IMPORTANT]
> Evidence listed here is a target for review, not a claim that a test has passed. Record observed results in the test summary.
