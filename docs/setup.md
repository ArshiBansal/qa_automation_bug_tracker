# Local setup

## Requirements

- Node.js 20 or newer
- npm 10 or newer
- PostgreSQL 16 or Docker with Compose

No missing tools are installed by this repository.

## Windows setup

```powershell
cd C:\Users\hp\Documents\GitHub\qa_automation_bug_tracker
Copy-Item .env.example .env
npm ci
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev
```

Open <http://localhost:5173>.

If Docker is unavailable, create a PostgreSQL database and update `DATABASE_URL` in `.env`.

## Environment variables

| Name | Purpose |
|---|---|
| `PORT` | API listening port |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Local token signing secret |
| `JWT_EXPIRES_IN` | Session duration |
| `CORS_ORIGIN` | Allowed frontend origin |

Never commit `.env` or real credentials.

## Clean reset

```powershell
npm run db:down
docker volume rm qa_automation_bug_tracker_bugtracker_postgres
npm run db:up
npm run db:migrate
npm run db:seed
```

## Tests

```powershell
npm run typecheck
npm run lint
npm test
npm run test:api
npm run test:e2e
npm run build
```

`npm ci` installs the exact dependency tree committed in `package-lock.json`; use it
instead of `npm install` when reproducing CI.
