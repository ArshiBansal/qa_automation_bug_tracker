<h1 id="local-performance-plan"><img src="../assets/section-headings/local-performance-plan.svg" alt="Local performance plan: repeatable workload and local-only thresholds" width="100%"></h1>

[← Back to project README](../../README.md)

This protocol describes a **local demonstration workload**, not a production service-level agreement (SLA).

<h2 id="contents"><img src="../assets/section-headings/contents.svg" alt="Contents: local performance plan sections" width="100%"></h2>

- [Measurement protocol](#measurement-protocol)
- [Endpoints and thresholds](#endpoints-and-thresholds)
- [Run metadata](#run-metadata)
- [Results](#results)

<h2 id="measurement-protocol"><img src="../assets/section-headings/measurement-protocol.svg" alt="Measurement protocol: setup, warm-up, measurement, repeats, and report" width="100%"></h2>

```mermaid
flowchart LR
    Seed["Migrate and seed database"] --> Record["Record build, machine, and fixture counts"]
    Record --> Warmup["Warm up<br/>60 seconds"]
    Warmup --> Measure["Measure<br/>10 virtual users for 5 minutes"]
    Measure --> Repeat["Repeat three times<br/>same machine and dataset"]
    Repeat --> Report["Report measured percentiles,<br/>throughput, and errors"]
```

*The protocol holds the dataset and machine steady across repeated runs, then reports measured latency, throughput, and errors.*

- Use a migrated, seeded PostgreSQL database and record the **actual** fixture row counts.
- Use 10 concurrent virtual users: warm up for 60 seconds, then measure for 5 minutes.
- Distribute requests evenly across the endpoints below. Record the exact command and every deviation.
- Run three times against the same machine and dataset. Do not estimate or fill in unmeasured results.

<h2 id="endpoints-and-thresholds"><img src="../assets/section-headings/endpoints-and-thresholds.svg" alt="Endpoints and thresholds: local target paths, p95, and error rate" width="100%"></h2>

Use the same authenticated test account and fixture set for:

| Endpoint | Required p95 | Required error rate |
|---|---:|---:|
| `GET /api/projects` | < 500 ms in each run | ≤ 1% |
| `GET /api/projects/:projectId` | < 500 ms in each run | ≤ 1% |
| `GET /api/projects/:projectId/issues` | < 500 ms in each run | ≤ 1% |

Report p50, p95, p99, throughput, and error rate for every endpoint in every run, even when a threshold is met. These local measurements do not establish production performance.

<h2 id="run-metadata"><img src="../assets/section-headings/run-metadata.svg" alt="Run metadata: machine, dataset, command, and runtime versions" width="100%"></h2>

| Field | Result |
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
| Request distribution | Equal across the three listed endpoints |

<h2 id="results"><img src="../assets/section-headings/results.svg" alt="Results: latency percentiles, throughput, and errors" width="100%"></h2>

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

> [!NOTE]
> Report only values produced by the recorded load run. Leave fields blank until measured.
