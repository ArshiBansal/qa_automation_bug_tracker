# Acceptance criteria

| ID | Requirement |
|---|---|
| FR-01 | Valid credentials authenticate a user and sign-out clears the local session. Invalid credentials return a safe generic message. |
| FR-02 | Admin users can create uniquely named projects and manage membership. |
| FR-03 | Project members can create issues with server-validated title, description, and priority. |
| FR-04 | An issue has a unique key, project, reporter, status, priority, timestamps, and nullable assignee. |
| FR-05 | Permitted members can update fields; updates persist and change `updated_at`. |
| FR-06 | Only supported status transitions are accepted. Invalid transitions leave issue state unchanged. |
| FR-07 | Members can comment; empty, whitespace-only, and over-limit comments are rejected. |
| FR-08 | Search and filters return only matching issues visible to the current user. |
| FR-09 | Protected API routes require authentication and server-side authorization. |
| FR-10 | API errors use documented JSON and do not expose implementation details. |
| FR-11 | Issue lists support deterministic pagination and clear no-result states. |
| FR-12 | Create/update operations produce consistent history records and timestamps. |

## Business decisions

- Title: 3-200 characters.
- Description: 10-5000 characters.
- Comment: 1-2000 characters.
- Priorities: Low, Medium, High, Critical.
- Search is case-insensitive and matches title or description.
- Stable list order is requested sort first, with issue ID as tie-breaker.
- Only admins manage membership.
- Admin and member roles can update issues; viewers are read-only.
- Preserved user and issue references are preferred to cascading deletion of historical records.
