<h1 id="operations-and-deployment-status"><img src="assets/section-headings/operations-and-deployment-status.svg" alt="Operations and deployment status: local runtime, migrations, and release limits" width="100%"></h1>

[← Back to local setup](setup.md)

This personal project is configured for local development and QA. It does not provide a production deployment workflow or claim production readiness.

```mermaid
flowchart TD
    Migrate["npm run db:migrate"] --> Lock["Acquire advisory lock"]
    Lock --> History["Read schema_migrations"]
    History --> Pending{"Unapplied migration?"}
    Pending -- "No" --> Done["Report applied and skipped versions"]
    Pending -- "Yes" --> Transaction["Apply one migration and record its version in one transaction"]
    Transaction --> Commit{"Transaction commits?"}
    Commit -- "Yes" --> History
    Commit -- "No" --> Rollback["Rollback; do not record the version"]
    Health["GET /api/health"] --> Live["API process responds"]
    Readiness["Check database readiness"] --> Migrations["Migrations succeed"]
    Migrations --> ProjectList["Sign in and read the project list"]
```

*Migration success and process liveness are separate signals; readiness also requires a usable database and application query.*

<h2 id="local-health-and-data"><img src="assets/section-headings/local-health-and-data.svg" alt="Local health and data: process liveness, database checks, and migrations" width="100%"></h2>

- `GET /api/health` reports that the API process is responding. It is not a database readiness probe.
- Run `npm run db:migrate` to apply numbered SQL migrations in numeric order. Applied versions are tracked in `schema_migrations`; the SQL and history row commit together, and later runs skip recorded versions. A PostgreSQL advisory lock serializes concurrent migration processes. The history table is created automatically. Existing databases without a history table are bootstrapped by safely reapplying and recording the idempotent migrations 001–003. The command reports applied and skipped versions. Add a new numbered file rather than editing a migration already recorded in a database.
- `npm run db:seed` creates or refreshes the fictional demonstration accounts and sample project. Do not use the seed script against a database containing real or user-owned data.
- The Compose database is local development infrastructure. The documented reset removes its persistent data; use that procedure only when data loss is intended.
- No automated backup/restore policy or database recovery objective is configured. Keep important database data outside this demo environment.
- `npm test` covers migration ordering, skip/rollback behavior, and lock release; `npm run test:api` exercises representative request and response schemas from `apps/api/openapi.yaml`. The contract test uses the YAML parser already resolved by the existing lockfile and is intentionally limited to the JSON Schema subset used by the current contract.

> [!CAUTION]
> Seed data is fictional and local-only. Do not run the seed or database-reset procedures against real or user-owned data; resetting the Compose database removes its persistent volume.

<h2 id="deployment-limitations"><img src="assets/section-headings/deployment-limitations.svg" alt="Deployment limitations: no hosted release or recovery policy" width="100%"></h2>

There is no hosted deployment target or release workflow in this repository. Before considering a production deployment, the application would need an operational review covering, at minimum:

- managed secret storage, key rotation, TLS, and production CORS configuration;
- database backup, restore testing, migration rollout/rollback procedures, monitoring, and database-aware readiness checks;
- authentication abuse controls, token lifecycle/revocation needs, and account lifecycle operations;
- production access policy, privacy/data retention, incident response, and security testing.

The current app enforces project membership and validates JWT signatures and claims, but those features alone do not establish production security. Treat the seeded accounts and sample data as local demo-only.
