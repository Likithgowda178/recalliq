# Development guide

## Setup

You need Node.js 20.9 or newer, npm and Git.

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

The app runs at http://localhost:3000. The first build downloads the Geist fonts, so it needs internet access.

## Scripts

| Command                | Purpose                                   |
| ---------------------- | ----------------------------------------- |
| `npm run dev`          | Start the development server              |
| `npm run build`        | Create a production build                 |
| `npm start`            | Serve the production build                |
| `npm run lint`         | Check code with ESLint                    |
| `npm run lint:fix`     | Fix lint problems where possible          |
| `npm run typecheck`    | Generate route types and check TypeScript |
| `npm run format`       | Format files with Prettier                |
| `npm run format:check` | Check formatting without changing files   |
| `npm run check`        | Run lint, type check and format check     |

## Environment variables

`.env.example` lists every variable. Put real values in `.env.local`, which Git ignores. Add a new variable to `.env.example`, without its real value, in the same change that first uses it.

## Adding a shadcn/ui component

```powershell
npx shadcn@latest add dialog
npm run format
```

Import `cn` from `@/lib/utils` in your own components.

## Git workflow

Do not work directly on `main`. Create a branch for each stage, such as `feature/stage-2-database`. Before committing, run `npm run check` and `npm run build`.

## Known install warning

`npm install` prints `ERESOLVE overriding peer dependency` warnings. The official Next.js template uses ESLint 10, while three plugins inside `eslint-config-next` still declare support only up to ESLint 9. Linting works. The warnings should end when those plugins update.
