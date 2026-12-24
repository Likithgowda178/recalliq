# Architecture

## Current stack

| Area       | Choice                                            |
| ---------- | ------------------------------------------------- |
| Framework  | Next.js 16 App Router, React 19                   |
| Language   | TypeScript 5, strict mode                         |
| Styling    | Tailwind CSS 4, configured in `globals.css`       |
| Components | shadcn/ui (`base-nova` style, Base UI primitives) |
| Icons      | Lucide React                                      |
| Theme      | next-themes, using a `dark` class on `<html>`     |
| Tables     | TanStack Table 9                                  |
| Toasts     | Sonner                                            |
| Quality    | ESLint 10 with the Next.js rules, Prettier        |
| Tests      | Vitest, React Testing Library, Playwright, axe    |

Planned for later stages: Neon PostgreSQL, Drizzle ORM, Better Auth, Zod, React Hook Form, Recharts, date-fns and the OpenAI SDK. Each is installed by the stage that first uses it.

## Folders that exist now

```text
src/
  app/                 Root layout, landing page, global CSS
    (auth)/            Login and registration pages
    (dashboard)/       App pages inside the sidebar layout
  components/
    ui/                shadcn/ui components, added by its CLI
    layout/            App shell, sidebar, headers, breadcrumbs, user menu
    shared/            Reusable components used by several features
  config/              Site settings and the navigation list
  features/            auth, problems, calendar, settings, landing
  hooks/               Hooks shared between features
  lib/utils/           General helpers
tests/unit/            Vitest tests
tests/e2e/             Playwright layout and accessibility tests
docs/                  Project documentation
```

## Folders reserved for later stages

Create these when they get their first real file. Git does not store empty folders.

```text
src/
  app/api/             Route handlers
  features/            dashboard, roadmaps, notes, revision, analytics,
                       intelligence, ai-revision
  lib/db/              Database client and schema
  lib/auth/            Better Auth setup and session helpers
  lib/validations/     Zod schemas shared between features
  types/               Types shared between features
drizzle/               Generated database migrations
scripts/               Seed and maintenance scripts
```

## Boundaries

- Files in `app/` handle routing and compose features. Business logic belongs in `features/`.
- A feature owns its components, server actions, queries and schemas. Move code to `components/shared` or `lib` once a second feature needs it.
- `components/ui` must not import from `features`.
- Components are Server Components by default. Add `"use client"` only where a component needs browser state or events.
- Authorization happens on the server, next to the data access. Every query for user data filters by the signed-in user.

## Decisions

**Cache Components are on.** `next.config.ts` keeps the defaults of the official template. Components that read cookies, headers or uncached data must sit inside `<Suspense>`, or the build fails. This matters from the authentication stage onward.

**The theme follows the system until the visitor chooses one.** The choice is saved in local storage. Colours are CSS variables, so components use names such as `bg-background` and `text-primary` rather than fixed colours.

**The app pages are open for now.** Nothing in `(dashboard)` checks for a signed-in user, because there are no accounts and no data. The authentication stage must add that check on the server.

**Layout state comes from the browser.** Screen width, theme, sidebar choice and today's date are unknown on the server. Components that need them use `useSyncExternalStore`, so the first render matches the server and then updates. On a tablet the sidebar briefly starts open for this reason.

**`npm run test:e2e` tests the production build.** It uses port 3100, so it can run beside the development server.

**TypeScript stays on version 5.** TypeScript 7 is available, but the installed ESLint tooling supports versions below 6.1.
