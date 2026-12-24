# RecallIQ

A free platform for learning data structures and algorithms, tracking solved problems, and revising them on a schedule.

Accounts, the dashboard, roadmaps, the problem tracker, personal notes, spaced revision, analytics, CSV import and export, interview preparation and the study calendar work. AI Revision Studio is still to come. See [implementation status](docs/IMPLEMENTATION_STATUS.md).

## Quick start

Requires Node.js 20.9 or newer.

```powershell
npm install
Copy-Item .env.example .env.local
```

Fill in `.env.local` as described in the [development guide](docs/DEVELOPMENT_GUIDE.md#database), then:

```powershell
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:3000. To try the app without a Neon account, use the [local database](docs/DEVELOPMENT_GUIDE.md#local-database).

## Documentation

- [Project overview](docs/PROJECT_OVERVIEW.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Development guide](docs/DEVELOPMENT_GUIDE.md)
- [Implementation status](docs/IMPLEMENTATION_STATUS.md)
