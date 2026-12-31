<h1 id="role-and-permission-matrix"><img src="../assets/section-headings/role-and-permission-matrix.svg" alt="Role and permission matrix: global roles, project membership, and access" width="100%"></h1>

[← Back to project README](../../README.md)

The application has **global user roles** and **project membership roles**. Project-scoped actions require access to that project; API routes enforce authorization independently of the visible UI.

```mermaid
flowchart TD
    Request["Protected request"] --> Auth{"Authenticated?"}
    Auth -- "No" --> DenyAuth["401 unauthenticated"]
    Auth -- "Yes" --> Scope{"Action scope"}
    Scope -- "Account-wide" --> Global{"Global admin?"}
    Global -- "Yes" --> Allow["Allow"]
    Global -- "No" --> Deny["Deny"]
    Scope -- "Project" --> Member{"Project membership?"}
    Member -- "No" --> Deny
    Member -- "Yes" --> Role{"Membership role permits action?"}
    Role -- "Yes" --> Allow
    Role -- "No" --> Deny
```

*Account-wide administration and project-level permissions are evaluated separately; a global role does not replace the project membership check.*

| Action | Global admin | Project member | Project viewer |
|---|---:|---:|---:|
| Sign in / sign out | Yes | Yes | Yes |
| View a project and its issues | With project membership | Yes | Yes |
| Create project | Yes | No | No |
| Manage project membership | Yes | No | No |
| Create issue | Yes, with project membership | Yes | No |
| View issue | With project membership | Yes | Yes |
| Update issue fields | With project membership | Yes | No |
| Change status | With project membership | Yes | No |
| Create or delete project labels | With project membership | Yes | No |
| Assign issue labels | With project membership | Yes | No |
| List, save, and delete personal issue filters | With project membership | Yes | Yes |
| Add comment | With project membership | Yes | No |
| View issue history | With project membership | Yes | Yes |

Membership management is admin-only. Adding a member requires an existing project and active user; a missing project or missing/inactive target user returns HTTP `404 NOT_FOUND`. Removing a member returns HTTP `404 NOT_FOUND` when the project, user, or membership does not exist.

> [!IMPORTANT]
> Hiding or disabling a UI action does not grant or deny permission. The API must reject unauthorized requests even when called directly.

Global roles control account-wide operations such as project creation and membership management. For project-scoped reads and writes, membership is required and the project membership role controls access; a global admin assigned the viewer role remains read-only in that project, while a global viewer assigned the member role can perform member actions there.

Saved issue filters are private to the authenticated user and project. A project viewer may save filters because this only changes their own preferences; the saved filters never grant access to issues beyond that user's project membership.
