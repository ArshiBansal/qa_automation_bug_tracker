# Role and permission matrix

[← Back to project README](../../README.md)

The application has **global user roles** and **project membership roles**. Project-scoped actions require access to that project; API routes enforce authorization independently of the visible UI.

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

> [!IMPORTANT]
> Hiding or disabling a UI action does not grant or deny permission. The API must reject unauthorized requests even when called directly.

Global roles control account-wide operations such as project creation and membership management. For project-scoped reads and writes, membership is required and the project membership role controls access; a global admin assigned the viewer role remains read-only in that project, while a global viewer assigned the member role can perform member actions there.

Saved issue filters are private to the authenticated user and project. A project viewer may save filters because this only changes their own preferences; the saved filters never grant access to issues beyond that user's project membership.
