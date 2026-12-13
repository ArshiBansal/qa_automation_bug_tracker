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
| Add comment | With project membership | Yes | No |
| View issue history | With project membership | Yes | Yes |

> [!IMPORTANT]
> Hiding or disabling a UI action does not grant or deny permission. The API must reject unauthorized requests even when called directly.
