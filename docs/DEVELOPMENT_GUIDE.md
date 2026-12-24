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
| `npm test`             | Run the unit and component tests          |
| `npm run test:watch`   | Run those tests again on each change      |
| `npm run test:e2e`     | Test layouts in a browser, after a build  |
| `npm run check`        | Run lint, types, format check and tests   |

## Environment variables

`.env.example` lists every variable. Put real values in `.env.local`, which Git ignores. Add a new variable to `.env.example`, without its real value, in the same change that first uses it.

## Browser tests

```powershell
npm run build
npm run test:e2e
```

These open every page at 390, 820 and 1440 pixels wide in both themes. They check for sideways scrolling, console errors and accessibility problems. Windows uses the installed Microsoft Edge. On other systems, run `npx playwright install chromium` once.

## Adding a shadcn/ui component

```powershell
npx shadcn@latest add dialog
npm run format
```

Answer no if it offers to overwrite an existing file. `sidebar.tsx` and `use-mobile.ts` contain local changes. See the [design system](DESIGN_SYSTEM.md) before adding a component.

Import `cn` from `@/lib/utils` in your own components.

## Git workflow

Do not work directly on `main`. Create a branch for each stage, such as `feature/stage-3-database`. Before committing, run `npm run check` and `npm run build`.

## Known install warning

`npm install` prints `ERESOLVE overriding peer dependency` warnings. The official Next.js template uses ESLint 10, while three plugins inside `eslint-config-next` still declare support only up to ESLint 9. Linting works. The warnings should end when those plugins update.
