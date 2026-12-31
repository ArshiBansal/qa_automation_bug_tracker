<h1 id="architecture"><img src="assets/section-headings/architecture.svg" alt="Architecture: Web / API / database" width="100%"></h1>

[← Back to project README](../README.md)

The personal project separates the browser interface, REST API, and relational data store. The overview gives the component map; the flow below focuses on request validation and authorization.

<h2 id="contents"><img src="assets/section-headings/contents.svg" alt="Contents: architecture guide sections" width="100%"></h2>

- [Runtime responsibilities](#runtime-responsibilities)
- [Data and access rules](#data-and-access-rules)
- [Error response](#error-response)

<div align="center">
<img src="assets/overview.svg" alt="Architecture overview: React and Playwright connect to the Express API, which persists application data in PostgreSQL; GitHub Actions runs QA checks" width="100%">
</div>

*The component map highlights where the browser, API, database, browser tests, and CI fit in the local project.*

```mermaid
flowchart LR
    Browser["Browser<br/>React + TypeScript"] -->|"JSON over /api"| API["Express REST API<br/>validation + authorization"]
    API -->|"SQL transactions"| DB[("PostgreSQL")]
    Playwright["Playwright<br/>API, E2E, accessibility"] -. "checks" .-> Browser
    Playwright -. "checks" .-> API
    Actions["GitHub Actions"] --> Playwright
```

*The browser, API, database, and automated checks are separate components; Playwright exercises both the browser and API paths before results are published by CI.*

<h2 id="runtime-responsibilities"><img src="assets/section-headings/runtime-responsibilities.svg" alt="Runtime responsibilities: browser, API, database, tests, and CI" width="100%"></h2>

| Component | Responsibility |
|---|---|
| React SPA | Renders the user interface and calls the API under `/api`. |
| Express API | Validates input, authenticates requests, checks permissions, and coordinates database work. |
| PostgreSQL | Stores users, projects, memberships, issues, comments, and issue history. |
| Playwright | Exercises API behavior, browser workflows, and accessibility checks. |
| GitHub Actions | Runs the configured pull-request and scheduled quality workflows. |

<h2 id="data-and-access-rules"><img src="assets/section-headings/data-and-access-rules.svg" alt="Data and access rules: authorization, persistence, and history" width="100%"></h2>

- Foreign keys protect core relationships; project names and project memberships have unique constraints.
- Passwords are stored as bcrypt hashes. Login issues a JWT bearer token for local development.
- Route modules group authentication, project, and issue workflows. Verified JWT claims are checked for a positive numeric user id, valid email, and supported role.
- Project access is checked by the API. A project membership is required to read project-scoped data; viewers cannot create or change issues or add comments.
- Issue updates and history entries are written in one database transaction. Comment creation and its generic history event are also transactional; comment text is not copied into history.
- SQL `DATE` due dates are displayed using their local calendar day so timezone conversion cannot shift the date.
- Request schemas accept supported fields and validate their values before writes.
- Project dashboards aggregate issue totals, open and overdue counts, status/priority breakdowns, and the eight most recent history entries.
- Numbered SQL migrations are applied in sorted order, one transaction per migration; schema changes preserve issue records.

The API validates pagination limits, supported filters, search length, and sort fields before constructing issue-list queries. Database checks and project-scoped indexes provide a second integrity layer and support dashboard/list lookups.

> [!IMPORTANT]
> UI controls are not an authorization boundary. The API independently enforces access for protected operations.

<h2 id="error-response"><img src="assets/section-headings/error-response.svg" alt="Error response: safe JSON status and validation details" width="100%"></h2>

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

Common statuses are `400` validation (including malformed JSON), `401` unauthenticated, `403` forbidden, `404` not found, `409` conflict, `413 PAYLOAD_TOO_LARGE` for oversized request bodies, and `500` unexpected server error.
