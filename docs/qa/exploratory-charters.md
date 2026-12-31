# Exploratory charters

[← Back to project README](../../README.md)

Run each charter as a focused session. Record the build, environment, paths explored, observations, and any reproducible defects.

## Contents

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

## `AUTH-EX1` — Authentication recovery

Explore sign-in and sign-out, page refresh, protected URLs, expired sessions, invalid credentials, and malformed or incorrectly shaped stored user data. Confirm invalid local sessions return to sign-in and clear the session keys. Capture exact reproduction steps and, when useful, screenshots or network responses with secrets removed.

## `EDIT-EX1` — Rapid issue updates

Try repeated title, priority, severity, assignee, due-date, and status changes. Include refresh, back-navigation, concurrent edits, and invalid status transitions. Check that the displayed state agrees with persisted state.

## `LIST-EX1` — Search and pagination

Explore mixed-case search, combined filters, sort tie cases, first/middle/last pages, empty pages, and out-of-range page values. Check stable ordering and clear empty states.

## `AUTHZ-EX1` — Permission boundaries

Use admin, member, and viewer accounts in both the UI and API. Change URL IDs and attempt operations without using the UI controls. Switch between projects while membership requests are pending and confirm that displayed members and removal actions stay bound to the selected project. Verify that server-side authorization still applies.

## `ERROR-EX1` — Failure recovery

Stop or delay the API during create, update, comment, and sign-in operations. Check loading and error feedback, duplicate prevention, partial writes, and retry behavior.

> [!IMPORTANT]
> Use fictional accounts and redact secrets from all captured evidence.

## Session record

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
