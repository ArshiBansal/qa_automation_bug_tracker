<h1 id="acceptance-criteria"><img src="../assets/section-headings/acceptance-criteria.svg" alt="Acceptance criteria: expected behavior, boundaries, and decisions" width="100%"></h1>

[← Back to project README](../../README.md)

These functional requirements define expected product behavior and are the basis for the [test plan](../qa/test-plan.md) and [traceability matrix](../qa/traceability-matrix.md).

<h2 id="contents"><img src="../assets/section-headings/contents.svg" alt="Contents: acceptance criteria sections" width="100%"></h2>

- [Functional requirements](#functional-requirements)
- [Accessibility requirement](#non-functional-requirement)
- [Business decisions](#business-decisions)

<h2 id="functional-requirements"><img src="../assets/section-headings/functional-requirements.svg" alt="Functional requirements: authentication, projects, issues, and activity" width="100%"></h2>

| ID | Acceptance criterion |
|---|---|
| `FR-01` | Valid credentials authenticate a user and sign-out clears the local session. Invalid credentials return a safe generic message. Malformed or invalid stored user data signs out safely and clears the local session keys. |
| `FR-02` | Admin users can create uniquely named projects and manage membership. Adding requires an existing project and active target user; a missing project or missing/inactive user returns HTTP `404 NOT_FOUND`. Removing returns HTTP `404 NOT_FOUND` if the project, user, or membership is missing. |
| `FR-03` | Project members can create issues with server-validated title, description, priority, and optional project-member assignee. |
| `FR-04` | An issue has a unique key, project, reporter, status, priority, timestamps, nullable assignee, and optional date-only due date. The due date displays as the same local calendar day without timezone shifts. |
| `FR-05` | Permitted members can update fields; updates persist and change `updated_at`. |
| `FR-06` | Only supported status transitions are accepted. Invalid transitions leave issue state unchanged. |
| `FR-07` | Members can comment; empty, whitespace-only, and over-limit comments are rejected. Comment creation records a generic history event transactionally without copying comment text into history. |
| `FR-08` | Search and filters return only matching issues visible to the current user. |
| `FR-09` | Protected API routes require authentication and server-side authorization. |
| `FR-10` | API errors use documented JSON and do not expose implementation details. Malformed JSON returns a safe HTTP `400 VALIDATION_ERROR`; oversized JSON returns a safe HTTP `413 PAYLOAD_TOO_LARGE` response. |
| `FR-11` | Issue lists support deterministic pagination and clear no-result states. |
| `FR-12` | Create/update operations produce consistent history records and timestamps. Issue updates and comment/history creation are transactional so they cannot leave partial activity records. |
| `FR-13` | Project members can view issue totals, open and overdue counts, status/priority breakdowns, and recent activity for projects they can access. Empty activity and loading/error states are clear. |
| `FR-14` | Issue reporters can optionally provide reproduction steps, expected and actual behavior, environment, browser, and app version. Values are validated, persisted, editable, and shown on the issue detail page. |
| `FR-15` | Project members can manage project labels, assign up to 10 labels to issues, filter issues by label, and save, list, apply, and delete their own named project filters. Resolution reason and fixed version are optional validated issue fields and do not gate status transitions. |

<h2 id="non-functional-requirement"><img src="../assets/section-headings/non-functional-requirement.svg" alt="Non-functional requirement: keyboard, focus, and accessibility evidence" width="100%"></h2>

| ID | Acceptance criterion |
|---|---|
| `NFR-01` | Core workflows support keyboard navigation with logical order and visible focus. Automated accessibility scans of login, projects, project dashboard, issue-list, and issue-detail pages report no serious or critical violations under the configured rules; login errors are announced. Keyboard and contrast checks are recorded manually; automated scans do not establish contrast conformance. |

> [!NOTE]
> The current axe test helper disables its color-contrast rule. Automated results therefore do not establish contrast conformance; follow the [manual keyboard and contrast checklist](../qa/accessibility-manual-checklist.md) and record actual results.

<h2 id="business-decisions"><img src="../assets/section-headings/business-decisions.svg" alt="Business decisions: limits, defaults, roles, ordering, and data rules" width="100%"></h2>

| Topic | Decision |
|---|---|
| Title | 3–200 characters |
| Description | 10–5,000 characters |
| Reproduction steps | Optional; up to 5,000 characters |
| Expected behavior | Optional; up to 2,000 characters |
| Actual behavior | Optional; up to 2,000 characters |
| Environment | Optional; up to 1,000 characters |
| Browser | Optional; up to 100 characters |
| App version | Optional; up to 100 characters |
| Resolution reason | Optional; defaults to null; up to 500 characters; not required to resolve or close an issue |
| Fixed version | Optional; defaults to null; up to 100 characters; not required to resolve or close an issue |
| Project label | 1–50 characters; case-insensitive unique name per project |
| Issue labels | Optional; defaults to an empty list; up to 10 distinct project labels |
| Saved issue filter | Per user and project; name is 1–80 characters; omitted filters default to an empty object; stores only supported list filters and sort settings |
| Comment | 1–2,000 characters |
| Priorities | Low, Medium, High, Critical |
| Search | Case-insensitive; matches title or description |
| List ordering | Requested sort first; issue ID breaks ties |
| Membership management | Admins only |
| Issue changes | Admin and member roles can update; viewers are read-only |
| Historical references | Prefer preserving user and issue references rather than cascading deletion of historical records |

> [!IMPORTANT]
> Keep requirement IDs stable when editing this document: test cases and traceability records refer to them.
