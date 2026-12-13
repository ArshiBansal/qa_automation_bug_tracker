# Local performance plan

Run only a local demonstration workload; do not describe it as a production SLA.

## Target

Core project and issue list/read endpoints should achieve p95 below 500 ms at 10 concurrent virtual
users with a documented fixture dataset.

## Record

- Date and build/commit.
- Machine CPU, memory, operating system, Node.js version, and PostgreSQL version.
- Database row counts for users, projects, memberships, issues, comments, and history.
- Tool, warm-up duration, test duration, virtual-user count, endpoint list, and request distribution.
- Observed p50, p95, p99, throughput, and error percentage.

No performance number should be reported until it is measured.
