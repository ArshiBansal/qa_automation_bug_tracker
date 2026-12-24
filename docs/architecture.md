# Architecture

[← Back to project README](../README.md)

The application separates the browser interface, REST API, and relational data store. The diagram shows the main runtime and test boundaries.

## Contents

- [Runtime responsibilities](#runtime-responsibilities)
- [Data and access rules](#data-and-access-rules)
- [Error response](#error-response)

```mermaid
flowchart LR
    Browser["Browser<br/>React + TypeScript"] -->|"JSON over /api"| API["Express REST API<br/>validation + authorization"]
    API -->|"SQL transactions"| DB[("PostgreSQL")]
    Playwright["Playwright<br/>API, E2E, accessibility"] -. "checks" .-> Browser
    Playwright -. "checks" .-> API
    Actions["GitHub Actions"] --> Playwright
```

## Runtime responsibilities

| Component | Responsibility |
|---|---|
| React SPA | Renders the user interface and calls the API under `/api`. |
| Express API | Validates input, authenticates requests, checks permissions, and coordinates database work. |
| PostgreSQL | Stores users, projects, memberships, issues, comments, and issue history. |
| Playwright | Exercises API behavior, browser workflows, and accessibility checks. |
| GitHub Actions | Runs the configured pull-request and scheduled quality workflows. |

## Data and access rules

- Foreign keys protect core relationships; project names and project memberships have unique constraints.
- Passwords are stored as bcrypt hashes. Login issues a JWT bearer token for this local demo.
- Route modules group authentication, project, and issue workflows. Verified JWT claims are checked for a positive numeric user id, valid email, and supported role.
- Project access is checked by the API. A project membership is required to read project-scoped data; viewers cannot create or change issues or add comments.
- Issue updates and their history entries are written in one database transaction.
- Request schemas accept supported fields and validate their values before writes.
- Project dashboards aggregate issue totals, open and overdue counts, status/priority breakdowns, and the eight most recent history entries.
- Numbered SQL migrations are applied in sorted order, one transaction per migration; schema changes preserve issue records.

The API validates pagination limits, supported filters, search length, and sort fields before constructing issue-list queries. Database checks and project-scoped indexes provide a second integrity layer and support dashboard/list lookups.

> [!IMPORTANT]
> UI controls are not an authorization boundary. The API independently enforces access for protected operations.

## Error response

Errors use a JSON envelope with a stable code and a safe message. Details may be present for validation errors.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Safe user-facing message",
    "details": {}
  }
}
```

Common statuses are `400` validation, `401` unauthenticated, `403` forbidden, `404` not found, `409` conflict, and `500` unexpected server error.
