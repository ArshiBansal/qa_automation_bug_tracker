# Role and permission matrix

| Action | Admin | Project member | Viewer |
|---|---|---|---|
| Sign in / sign out | Yes | Yes | Yes |
| View accessible projects | Yes | Yes | Yes |
| Create project | Yes | No | No |
| Manage project membership | Yes | No | No |
| Create issue | Yes | Yes | No |
| View issue | Yes | Yes | Yes |
| Update issue | Yes | Yes | No |
| Change status | Yes | Yes | No |
| Add comment | Yes | Yes | No |
| View history | Yes | Yes | Yes |

All API authorization decisions are enforced independently from UI controls.
