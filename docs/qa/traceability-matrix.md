# Requirements traceability matrix

| Requirement | Test case | Automation |
|---|---|---|
| FR-01 | AUTH-01, AUTH-02, AUTH-03 | Playwright login and API authentication tests |
| FR-02 | PROJ-01, PROJ-02 | Project creation, owner membership and duplicate-name API integration test; project/member-management E2E |
| FR-03 | ISS-01, ISS-02, ISS-03 | Issue creation API integration test and issue-workflow E2E |
| FR-04 | ISS-01, ISS-04 | Database-backed issue persistence and unique-key API integration coverage |
| FR-05 | ISS-06, DATA-01 | Persisted issue update and history API integration test; reload assertion in E2E |
| FR-06 | ISS-05 | Unit and API tests |
| FR-07 | COM-01 | Member/viewer comment authorization and persistence API test; issue-workflow E2E |
| FR-08 | LIST-01, LIST-02 | Search, status, priority, assignee, sorting and paginated API integration test; filtered issue-list E2E |
| FR-09 | AUTHZ-01, AUTHZ-02, PROJ-02 | Cross-project issue/project access and project-role API authorization tests |
| FR-10 | ERR-01 | API contract tests |
| FR-11 | LIST-03 | Deterministic API pagination test and issue-list navigation coverage |
| FR-12 | ISS-06, DATA-01 | Transactional issue/history persistence and rejected-update state assertions |
