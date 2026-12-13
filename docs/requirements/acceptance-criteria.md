# Acceptance criteria

[← Back to project README](../../README.md)

These functional requirements define expected product behavior and are the basis for the [test plan](../qa/test-plan.md) and [traceability matrix](../qa/traceability-matrix.md).

## Contents

- [Functional requirements](#functional-requirements)
- [Accessibility requirement](#non-functional-requirement)
- [Business decisions](#business-decisions)

## Functional requirements

| ID | Acceptance criterion |
|---|---|
| `FR-01` | Valid credentials authenticate a user and sign-out clears the local session. Invalid credentials return a safe generic message. |
| `FR-02` | Admin users can create uniquely named projects and manage membership. |
| `FR-03` | Project members can create issues with server-validated title, description, and priority. |
| `FR-04` | An issue has a unique key, project, reporter, status, priority, timestamps, and nullable assignee. |
| `FR-05` | Permitted members can update fields; updates persist and change `updated_at`. |
| `FR-06` | Only supported status transitions are accepted. Invalid transitions leave issue state unchanged. |
| `FR-07` | Members can comment; empty, whitespace-only, and over-limit comments are rejected. |
| `FR-08` | Search and filters return only matching issues visible to the current user. |
| `FR-09` | Protected API routes require authentication and server-side authorization. |
| `FR-10` | API errors use documented JSON and do not expose implementation details. |
| `FR-11` | Issue lists support deterministic pagination and clear no-result states. |
| `FR-12` | Create/update operations produce consistent history records and timestamps. |

## Non-functional requirement

| ID | Acceptance criterion |
|---|---|
| `NFR-01` | Core workflows support keyboard navigation with logical order and visible focus. Automated accessibility scans of login, projects, issue-list, and issue-detail pages report no serious or critical violations under the configured rules; login errors are announced. |

> [!NOTE]
> The current axe test helper disables its color-contrast rule. Automated results therefore do not establish contrast conformance; record a separate contrast review.

## Business decisions

| Topic | Decision |
|---|---|
| Title | 3–200 characters |
| Description | 10–5,000 characters |
| Comment | 1–2,000 characters |
| Priorities | Low, Medium, High, Critical |
| Search | Case-insensitive; matches title or description |
| List ordering | Requested sort first; issue ID breaks ties |
| Membership management | Admins only |
| Issue changes | Admin and member roles can update; viewers are read-only |
| Historical references | Prefer preserving user and issue references rather than cascading deletion of historical records |

> [!IMPORTANT]
> Keep requirement IDs stable when editing this document: test cases and traceability records refer to them.
