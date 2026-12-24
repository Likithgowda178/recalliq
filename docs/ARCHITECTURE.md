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
| Quality    | ESLint 10 with the Next.js rules, Prettier        |

Planned for later stages: Neon PostgreSQL, Drizzle ORM, Better Auth, Zod, React Hook Form, TanStack Table, Recharts, date-fns, Sonner, the OpenAI SDK, Vitest, React Testing Library and Playwright. Each is installed by the stage that first uses it.

## Folders that exist now

```text
src/
  app/                 Routes, root layout, global CSS
  components/
    ui/                shadcn/ui components, added by its CLI
    layout/            Page structure, such as the site header
    shared/            Reusable components used by several features
  config/              Static application settings
  lib/utils/           General helpers
docs/                  Project documentation
```

## Folders reserved for later stages

Create these when they get their first real file. Git does not store empty folders.

```text
src/
  app/(auth)/          Sign-in and sign-up pages
  app/(dashboard)/     Pages that require a signed-in user
  app/api/             Route handlers
  features/            auth, dashboard, roadmaps, problems, notes,
                       revision, analytics, intelligence, calendar,
                       ai-revision
  lib/db/              Database client and schema
  lib/auth/            Better Auth setup and session helpers
  lib/validations/     Zod schemas shared between features
  hooks/               Hooks shared between features
  types/               Types shared between features
drizzle/               Generated database migrations
scripts/               Seed and maintenance scripts
tests/                 Test setup and end-to-end tests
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

**TypeScript stays on version 5.** TypeScript 7 is available, but the installed ESLint tooling supports versions below 6.1.
