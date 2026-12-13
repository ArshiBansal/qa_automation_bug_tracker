# Exploratory charters

## AUTH-EX1: Authentication recovery

- Explore sign-in, sign-out, refresh, protected URLs, expired sessions, and invalid credentials.
- Timebox: 30 minutes.
- Priority: P0.
- Evidence: screenshots, network responses with secrets removed, and exact reproduction steps.

## EDIT-EX1: Rapid issue updates

- Explore repeated title, priority, severity, assignee, due-date, and status changes.
- Include refresh, back-navigation, concurrent edits, and invalid transitions.
- Timebox: 45 minutes.
- Priority: P0/P1.

## LIST-EX1: Search and pagination

- Explore mixed-case search, combined filters, sort tie cases, first/middle/last pages, empty pages,
  and out-of-range page values.
- Timebox: 30 minutes.
- Priority: P2.

## AUTHZ-EX1: Permission boundary checks

- Use admin, member, and viewer accounts directly in UI and API.
- Change URL IDs and bypass controls.
- Timebox: 45 minutes.
- Priority: P0.

## ERROR-EX1: Failure recovery

- Stop or delay the API during create, update, comment, and sign-in operations.
- Check loading, error, duplicate prevention, partial writes, and retry behavior.
- Timebox: 30 minutes.
- Priority: P1.
