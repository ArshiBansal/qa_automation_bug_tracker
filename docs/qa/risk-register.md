# Risk register

| ID | Risk | Priority | Mitigation | Evidence |
|---|---|---|---|---|
| R-01 | Cross-project issue or project disclosure | P0 | Server membership checks on every read/write | AUTHZ API tests and explorer charter |
| R-02 | Unauthenticated API access | P0 | JWT middleware and protected route tests | Authentication API tests |
| R-03 | Invalid status transition corrupts workflow | P0 | Central transition rules and unit/API coverage | Status unit tests |
| R-04 | Invalid issue or comment data reaches database | P1 | Zod validation and database constraints | Boundary API tests |
| R-05 | Duplicate or partial issue updates | P1 | Transactional update/history writes and UI retry checks | Data/integration tests |
| R-06 | Assignment to unauthorized user | P1 | Project membership check before assignment | Assignment API tests |
| R-07 | Filter or pagination leaks another project | P0/P2 | Project-scoped queries and deterministic ordering | API list tests |
| R-08 | UI state differs from persisted state | P1 | Reload tests and server-derived detail response | Playwright workflow |
| R-09 | Token or seed data appears in evidence | P1 | Synthetic accounts and secret-safe artifact guidance | Manual evidence review |
