# Development guide

## Setup

You need Node.js 22 or newer, npm and Git.

```powershell
npm install
Copy-Item .env.example .env.local
```

Fill in `.env.local`. `BETTER_AUTH_SECRET` can be made with the command shown in `.env.example`. Then set up one of the databases below and start the app:

```powershell
npm run dev
```

The app runs at http://localhost:3000. The first build downloads the Geist fonts, so it needs internet access.

## Database

### Neon

1. Create a free project at https://neon.com.
2. Choose Connect and copy the connection string twice: with connection pooling into `DATABASE_URL`, and without it into `DATABASE_URL_UNPOOLED`.
3. Create the tables, then load the topics, patterns, problem catalogue and roadmaps:

```powershell
npm run db:migrate
npm run db:seed
```

Both commands are safe to run again. Run them after every change that adds a migration or changes the catalogue. Seeding never changes anything that belongs to a user.

This computer is already linked to a Neon project. `.neon` (ignored by Git) names it, `neon.ts` describes it, and `neon deploy` applies that file and writes the addresses into `.env.local`. The link points to the **production** branch. To develop without touching it, run `neon checkout dev --create`, which makes a copy that expires after 7 days, or use the local database below. The local database is also much faster, because it is not on another continent.

### Local database

This runs Postgres inside Node, so nothing has to be installed:

```powershell
npm run db:local
```

Keep it running, put the two lines it prints into `.env.local`, and start the app in another terminal. It creates the tables and loads the catalogue by itself. Data is kept in `.local-db/`, which Git ignores. It accepts one connection at a time, so stop the app before opening it with another tool.

### Changing the schema

Edit the files in `src/lib/db/schema`, run `npm run db:generate -- --name what_changed`, read the SQL it writes to `drizzle/`, then run `npm run db:migrate`. Never edit a migration that has already been applied somewhere.

## Scripts

| Command                | Purpose                                    |
| ---------------------- | ------------------------------------------ |
| `npm run dev`          | Start the development server               |
| `npm run build`        | Create a production build                  |
| `npm start`            | Serve the production build                 |
| `npm run lint`         | Check code with ESLint                     |
| `npm run lint:fix`     | Fix lint problems where possible           |
| `npm run typecheck`    | Generate route types and check TypeScript  |
| `npm run format`       | Format files with Prettier                 |
| `npm run format:check` | Check formatting without changing files    |
| `npm test`             | Run the unit, component and database tests |
| `npm run db:generate`  | Write a migration after a schema change    |
| `npm run db:migrate`   | Apply migrations to the database           |
| `npm run db:seed`      | Load the catalogue and curated roadmaps    |
| `npm run db:local`     | Run a database on this computer            |
| `npm run db:studio`    | Browse the database with Drizzle Studio    |
| `npm run check:env`    | Check the settings, without showing them   |
| `npm run test:watch`   | Run those tests again on each change       |
| `npm run test:e2e`     | Test layouts in a browser, after a build   |
| `npm run check`        | Run lint, types, format check and tests    |

## Environment variables

`.env.example` lists every variable. Put real values in `.env.local`, which Git ignores. `npm run check:env` tells what is missing. The AI variables are optional. For free AI notes, create a key at https://console.groq.com/keys and put it in `GROQ_API_KEY`. Then restart the server. See [production environment](PRODUCTION_ENVIRONMENT.md) for a deployment. Add a new variable to `.env.example`, without its real value, in the same change that first uses it.

## Database tests

`npm test` includes tests in `tests/db`. They apply the real migrations to an in-memory Postgres and call the same functions that the app uses, so they need no setup and no account.

## Browser tests

```powershell
npm run build
npm run test:e2e
```

They start their own database and server, with an account made for the run, and never use `.env.local`. They cover registration, login, sessions, problems, roadmaps, notes, the dashboard, revision, CSV files, the preparation tools, the calendar, AI Revision Studio, security and the separation of users. A stand-in for OpenAI (`tests/mocks/openai.ts`) answers in place of the real service, so tests cost nothing. They also open every page at 390, 820 and 1440 pixels wide in both themes. They check for sideways scrolling, console errors and accessibility problems. To run one screen size, add `-- --project=desktop`, or `tablet` or `mobile`. To run parts side by side, give each terminal its own `E2E_SLOT`, such as 1 and 2. Too many at once overload the computer, and tests then time out.

To prove that the app works without OpenAI, run the suite on a server without a key:

```powershell
$env:E2E_WITHOUT_AI = "1"; npm run test:e2e; Remove-Item Env:E2E_WITHOUT_AI
```

Windows uses the installed Microsoft Edge. On other systems, run `npx playwright install chromium` once.

## Adding a shadcn/ui component

```powershell
npx shadcn@latest add dialog
npm run format
```

Answer no if it offers to overwrite an existing file. `sidebar.tsx` and `use-mobile.ts` contain local changes. See the [design system](DESIGN_SYSTEM.md) before adding a component.

Import `cn` from `@/lib/utils` in your own components.

## Git workflow

Do not work directly on `main`. Create a branch for each stage, such as `feature/stage-6-ai-studio-and-deployment`. Before committing, run `npm run check` and `npm run build`.

## Known install warning

`npm install` prints `ERESOLVE overriding peer dependency` warnings. The official Next.js template uses ESLint 10, while three plugins inside `eslint-config-next` still declare support only up to ESLint 9. Linting works. The warnings should end when those plugins update.
