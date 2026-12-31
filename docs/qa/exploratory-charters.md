<h1 id="exploratory-charters"><img src="../assets/section-headings/exploratory-charters.svg" alt="Exploratory charters: time-boxed scenarios and reproducible findings" width="100%"></h1>

[← Back to project README](../../README.md)

Run each charter as a focused session. Record the build, environment, paths explored, observations, and any reproducible defects.

<h2 id="contents"><img src="../assets/section-headings/contents.svg" alt="Contents: exploratory charter sections" width="100%"></h2>

- [`AUTH-EX1` — Authentication recovery](#auth-ex1--authentication-recovery)
- [`EDIT-EX1` — Rapid issue updates](#edit-ex1--rapid-issue-updates)
- [`LIST-EX1` — Search and pagination](#list-ex1--search-and-pagination)
- [`AUTHZ-EX1` — Permission boundaries](#authz-ex1--permission-boundaries)
- [`ERROR-EX1` — Failure recovery](#error-ex1--failure-recovery)
- [Session record](#session-record)

| Charter | Focus | Timebox | Priority |
|---|---|---:|---|
| `AUTH-EX1` | Authentication recovery | 30 min | P0 |
| `EDIT-EX1` | Rapid issue updates | 45 min | P0/P1 |
| `LIST-EX1` | Search and pagination | 30 min | P2 |
| `AUTHZ-EX1` | Permission boundaries | 45 min | P0 |
| `ERROR-EX1` | Failure recovery | 30 min | P1 |

<h2 id="auth-ex1--authentication-recovery"><img src="../assets/section-headings/auth-ex1-authentication-recovery.svg" alt="AUTH-EX1 — Authentication recovery: login, logout, protected views, and stored sessions" width="100%"></h2>

Explore sign-in and sign-out, page refresh, protected URLs, expired sessions, invalid credentials, and malformed or incorrectly shaped stored user data. Confirm invalid local sessions return to sign-in and clear the session keys. Capture exact reproduction steps and, when useful, screenshots or network responses with secrets removed.

<h2 id="edit-ex1--rapid-issue-updates"><img src="../assets/section-headings/edit-ex1-rapid-issue-updates.svg" alt="EDIT-EX1 — Rapid issue updates: edits, concurrency, and persistence" width="100%"></h2>

Try repeated title, priority, severity, assignee, due-date, and status changes. Include refresh, back-navigation, concurrent edits, and invalid status transitions. Check that the displayed state agrees with persisted state.

<h2 id="list-ex1--search-and-pagination"><img src="../assets/section-headings/list-ex1-search-and-pagination.svg" alt="LIST-EX1 — Search and pagination: filters, sorting, page boundaries, and empty states" width="100%"></h2>

Explore mixed-case search, combined filters, sort tie cases, first/middle/last pages, empty pages, and out-of-range page values. Check stable ordering and clear empty states.

<h2 id="authz-ex1--permission-boundaries"><img src="../assets/section-headings/authz-ex1-permission-boundaries.svg" alt="AUTHZ-EX1 — Permission boundaries: role checks, direct requests, and project access" width="100%"></h2>

Use admin, member, and viewer accounts in both the UI and API. Change URL IDs and attempt operations without using the UI controls. Switch between projects while membership requests are pending and confirm that displayed members and removal actions stay bound to the selected project. Verify that server-side authorization still applies.

<h2 id="error-ex1--failure-recovery"><img src="../assets/section-headings/error-ex1-failure-recovery.svg" alt="ERROR-EX1 — Failure recovery: API failures, feedback, and retry behavior" width="100%"></h2>

Stop or delay the API during create, update, comment, and sign-in operations. Check loading and error feedback, duplicate prevention, partial writes, and retry behavior.

> [!IMPORTANT]
> Use fictional accounts and redact secrets from all captured evidence.

<h2 id="session-record"><img src="../assets/section-headings/session-record.svg" alt="Session record: environment, sequences, observations, and follow-up" width="100%"></h2>

Capture a short record for each session so findings can be reproduced and triaged:

```text
Charter and tester:
Build/commit:
Date, time, and timebox:
Environment and browser/version:
Areas and sequences explored:
Observations and evidence links:
Defect IDs or follow-up actions:
```
