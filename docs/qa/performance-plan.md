# Local performance plan

Run only a local demonstration workload; do not describe it as a production SLA.

## Measurement protocol

- Run against a migrated, seeded PostgreSQL database and record the actual fixture row counts.
- Use 10 concurrent virtual users after a 60-second warm-up, then measure for 5 minutes.
- Distribute requests evenly across the listed endpoints; record any deviations and the exact command.
- Run the workload three times against the same machine and dataset. Do not report unmeasured or
  estimated results.

## Endpoints and acceptance thresholds

Measure `GET /api/projects`, `GET /api/projects/:projectId`, and
`GET /api/projects/:projectId/issues` using the same authenticated test account and fixture set.
Each endpoint must have p95 latency below 500 ms in all three runs, with an error rate at or below
1%. Report p50, p99, throughput, and error rate even when the thresholds are met; do not infer a
production SLA from this local demonstration.

## Record

| Run metadata | Result |
|---|---|
| Date and time | |
| Build/commit | |
| Machine CPU model and logical cores | |
| Machine memory | |
| Operating system and version | |
| Node.js version | |
| PostgreSQL version | |
| Fixture row counts (users, projects, memberships, issues, comments, history) | |
| Load tool and version | |
| Exact command | |
| Warm-up / measured duration | 60 seconds / 5 minutes |
| Virtual users | 10 |
| Request distribution / endpoint list | Equal requests across the three endpoints above |

| Run | Endpoint | p50 (ms) | p95 (ms) | p99 (ms) | Throughput (req/s) | Errors (%) |
|---|---|---:|---:|---:|---:|---:|
| 1 | | | | | | |
| 1 | | | | | | |
| 1 | | | | | | |
| 2 | | | | | | |
| 2 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |
| 3 | | | | | | |
| 3 | | | | | | |

No performance number should be reported until it is measured.
