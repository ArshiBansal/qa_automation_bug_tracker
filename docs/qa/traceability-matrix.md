# Requirements traceability matrix

[← Back to project README](../../README.md)

Use this matrix to follow each functional and non-functional requirement to its test scenarios and planned automation.

```mermaid
flowchart LR
    Requirements["Functional requirements"] --> Scenarios["Test case IDs"]
    Scenarios --> Coverage["Automated or manual coverage"]
    Coverage --> Results["Run evidence"]
```

| Requirement | Test case(s) | Automation / coverage |
|---|---|---|
| `FR-01` | `AUTH-01`, `AUTH-02`, `AUTH-03` | Playwright login and API authentication tests |
| `FR-02` | `PROJ-01` | Project creation, creator membership, duplicate-name API integration test; project/member-management E2E |
| `FR-03` | `ISS-01`, `ISS-02`, `ISS-03` | Issue creation API integration test and issue-workflow E2E |
| `FR-04` | `ISS-01`, `ISS-04`, `ISS-07` | Database-backed issue creation and concurrent unique-key API coverage; assignment validation scenario |
| `FR-05` | `ISS-06`, `DATA-01` | Persisted issue update and history API integration test; reload assertion in E2E |
| `FR-06` | `ISS-05` | Unit and API tests |
| `FR-07` | `COM-01` | Member/viewer comment authorization and persistence API test; issue-workflow E2E |
| `FR-08` | `LIST-01`, `LIST-02`, `TRIAGE-01`, `TRIAGE-02` | Search, status, priority, assignee, label, sorting and paginated API integration tests; label-filter and saved-filter E2E |
| `FR-09` | `AUTHZ-01`, `AUTHZ-02`, `PROJ-02` | Project-role authorization tests; cross-project project, issue, comment, and history access checks |
| `FR-10` | `ERR-01` | API contract tests |
| `FR-11` | `LIST-03` | Deterministic API pagination test and issue-list navigation coverage |
| `FR-12` | `ISS-06`, `DATA-01` | Transactional issue/history persistence and rejected-update state assertions |
| `FR-13` | `DASH-01` | Database-backed dashboard aggregate, overdue, activity, and membership-access checks |
| `FR-14` | `ISS-08` | API validation/persistence checks and issue-workflow E2E for optional bug-report details |
| `FR-15` | `TRIAGE-01`, `TRIAGE-02` | Project-scoped label API persistence/filter tests, personal saved-filter ownership checks, UI apply/delete regression, and optional resolution-field coverage |
| `NFR-01` | `A11Y-01`, `A11Y-02`, `A11Y-03` | Automated axe checks on core pages including dashboard; manual keyboard/visible-focus review and recorded contrast measurements; axe excludes contrast |
| `FR-10` | `API-CONTRACT-01` | OpenAPI-parsed request and response schema checks for representative successful and rejected API operations |

> [!NOTE]
> A mapping describes intended coverage, not a pass result. Confirm the latest run evidence in the test summary.
