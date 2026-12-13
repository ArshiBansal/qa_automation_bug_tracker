# Evidence

[← Back to project README](../README.md)

Store reproducible, relevant, and **secret-safe** QA evidence in the appropriate directory.

| Directory | Suggested contents |
|---|---|
| `screenshots/` | UI captures with personal data removed |
| `traces/` | Playwright trace files |
| `ci/` | Workflow report links or screenshots |
| `performance/` | Machine details, dataset counts, commands, and measured results |
| `defect-reports/` | Reproduction steps and supporting evidence for confirmed defects |

> [!CAUTION]
> Do not commit secrets, authentication tokens, real user data, or unredacted request/response bodies. Review artifacts before adding them to version control.

Evidence should identify the relevant build, test case, or defect and should not imply a result that was not actually observed.
