# Architecture

## Runtime

- React SPA communicates with an Express REST API through `/api`.
- Express validates requests, enforces authentication and project membership, and executes PostgreSQL transactions.
- PostgreSQL stores users, projects, memberships, issues, comments, and issue history.
- JWT bearer tokens authenticate API requests. Tokens are local demo credentials, not production sessions.

## Data rules

- Foreign keys protect core relationships.
- Unique project names and user/project memberships prevent duplicate records.
- Passwords are stored as bcrypt hashes.
- Issue updates are written and recorded in history within a transaction.
- The API field allowlist prevents unsupported update fields.

## Error convention

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Safe user-facing message",
    "details": {}
  }
}
```

Expected statuses include 400 validation, 401 unauthenticated, 403 forbidden, 404 not found,
409 conflict, and 500 internal error.
