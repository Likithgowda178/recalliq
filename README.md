# RecallIQ

A free platform for learning data structures and algorithms, tracking solved problems, and revising them on a schedule.

Accounts, the dashboard, roadmaps, the problem tracker, personal notes, spaced revision, analytics, CSV import and export, interview preparation, the study calendar and AI Revision Studio work. The studio is optional. It needs a free Groq key, which runs OpenAI's open-weight `gpt-oss-120b`, or a paid OpenAI key. Everything else runs without one. It is live at https://recalliq-eight.vercel.app. See [implementation status](docs/IMPLEMENTATION_STATUS.md).

## Quick start

Requires Node.js 22 or newer.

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
- [User guide](docs/USER_GUIDE.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Development guide](docs/DEVELOPMENT_GUIDE.md)
- [Deployment guide](docs/DEPLOYMENT_GUIDE.md)
- [Production environment](docs/PRODUCTION_ENVIRONMENT.md)
- [Security review](docs/SECURITY_REVIEW.md)
- [Understanding the code](docs/UNDERSTANDING_THE_CODE.md)
- [Testing report](docs/TESTING_REPORT.md)
- [Final report](docs/FINAL_REPORT.md)
- [Implementation status](docs/IMPLEMENTATION_STATUS.md)
