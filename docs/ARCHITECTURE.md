# Architecture

## Current stack

| Area        | Choice                                                   |
| ----------- | -------------------------------------------------------- |
| Framework   | Next.js 16 App Router, React 19                          |
| Language    | TypeScript 5, strict mode                                |
| Styling     | Tailwind CSS 4, configured in `globals.css`              |
| Components  | shadcn/ui (`base-nova` style, Base UI primitives)        |
| Icons       | Lucide React                                             |
| Theme       | next-themes, using a `dark` class on `<html>`            |
| Tables      | TanStack Table 9                                         |
| Database    | PostgreSQL on Neon, through node-postgres                |
| Data access | Drizzle ORM 0.45 with SQL migrations                     |
| Accounts    | Better Auth 1.7, email and password                      |
| Validation  | Zod 4                                                    |
| Forms       | React Hook Form                                          |
| Charts      | Recharts 3                                               |
| Markdown    | react-markdown with GitHub extensions                    |
| Dates       | Plain "yyyy-MM-dd" text, and date-fns for relative times |
| Toasts      | Sonner                                                   |
| Quality     | ESLint 10 with the Next.js rules, Prettier               |
| Tests       | Vitest, React Testing Library, Playwright, axe           |

Planned: the OpenAI SDK, installed by the stage that first uses it.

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
  features/            auth, calendar, dashboard, landing, notes, problems,
                       roadmaps, settings
  hooks/               Hooks shared between features
  lib/actions/         The wrapper around every server action
  lib/auth/            Better Auth setup and session helpers
  lib/db/              Database client and schema
  lib/utils/           General helpers
  proxy.ts             Sends signed-out visitors to the login page
drizzle/               Generated database migrations
scripts/               Seed data and the local database
tests/unit/            Vitest tests
tests/db/              Tests against an in-memory Postgres
tests/e2e/             Playwright flow, layout and accessibility tests
docs/                  Project documentation
```

## Folders reserved for later stages

Create these when they get their first real file. Git does not store empty folders.

```text
src/
  features/            revision, analytics, intelligence, ai-revision
```

## Boundaries

- Files in `app/` handle routing and compose features. Business logic belongs in `features/`.
- A feature owns its components, server actions, queries and schemas. Move code to `components/shared` or `lib` once a second feature needs it.
- `components/ui` must not import from `features`.
- Components are Server Components by default. Add `"use client"` only where a component needs browser state or events.
- Authorization happens on the server, next to the data access. Every query for user data filters by the signed-in user.

## How a request is handled

- **Reading:** a page calls `requireUserContext()`, which returns the database, the signed-in user, their profile and today's date in their time zone. It passes the user's id to a service function such as `listProblems(db, userId, params)`.
- **Writing:** a form calls a server action. Every action goes through `runUserAction`, which finds the user from the session, checks the input with a Zod schema and calls the service. No action accepts a user id from the browser.
- **Services** hold the business rules and all queries. They take the database as an argument, so tests can call them directly.
- **`proxy.ts`** only looks for a session cookie, to redirect early. It proves nothing. The check that counts is in every page and action, and a test fails if a page lacks it.

The only route handler is `/api/auth/[...all]`, which belongs to Better Auth.

## Database

| Table                                                      | Holds                                                                                                                   |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `user`, `session`, `account`, `verification`, `rate_limit` | Managed by Better Auth. Password hashes are in `account`                                                                |
| `user_profile`                                             | College, graduation year, daily target, time zone, theme                                                                |
| `topics`, `patterns`                                       | Fixed lists, loaded by the seed script                                                                                  |
| `problems`, `problem_topics`                               | What a problem is. Without an owner it is part of the shared, read-only catalogue. With an owner only that user sees it |
| `user_problems`                                            | One user's progress on a problem: status, dates, pattern, complexities, remarks                                         |
| `roadmaps`, `roadmap_sections`, `roadmap_problems`         | Curated roadmaps have no owner. Custom ones have one. Problems are linked, never copied                                 |
| `user_roadmaps`                                            | Which roadmaps a user follows                                                                                           |
| `personal_notes`                                           | Notes the user wrote. AI-generated notes will get their own table                                                       |

Deleting an account deletes everything that belongs to it.

**Progress exists once per user and problem.** Solving a problem counts in every roadmap that includes it.

**Statistics are calculated, not stored.** The dashboard adds them up from `user_problems` on each visit, so they cannot disagree with the list. A problem counts as activity on the day it was first attempted and on the day it was solved. Weekly activity and streaks are based on those days, in the user's time zone. "Unsolved" is everything that is not solved, attempted problems included.

**Duplicates are found by link, then by title.** A link is reduced to its problem, so the discussion page and the contest page of a problem match its main page. An equal link is refused. An equal title on the same platform is a question the user can overrule.

**Revision dates are chosen by the user for now.** `user_problems.revise_on` feeds Daily Revision and the dashboard. Automatic scheduling is a later stage.

## Roadmap content

A problem list is included only when its source allows reuse and the list could be checked.

| Roadmap                | Source                                                                                    |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| NeetCode 150, Blind 75 | `.problemSiteData.json` in github.com/neetcode-gh/leetcode, MIT licence, commit `ef9e530` |
| Grind 75               | `QuestionGroups.json` in github.com/yangshun/tech-interview-handbook, MIT licence         |

Links are built from the LeetCode names in those files. Topics and difficulties come from the same files.

Striver A2Z, Striver SDE Sheet, Striver 75, Love Babbar 450 and LeetCode Top Interview 150 are listed with a link to the official page and no problems. No source was found that permits copying them, and the publishers' pages were not scraped. To add one later, put its problems in `scripts/seed/leetcode-lists.json` and run `npm run db:seed`.

## Decisions

**Cache Components are on.** `next.config.ts` keeps the defaults of the official template. Components that read cookies, headers or uncached data must sit inside `<Suspense>` or below a `loading.tsx`, or the build fails.

**Recent pages stay in memory.** Next.js hides them instead of removing them. Forms are therefore cleared after saving, field ids are made unique, and login and logout load a full page so that nothing from the previous user remains.

**The theme follows the system until the visitor chooses one.** The choice is saved in local storage, and in the profile once signed in. Colours are CSS variables, so components use names such as `bg-background` and `text-primary` rather than fixed colours.

**There is no email service.** Email addresses are not verified, and a forgotten password cannot be reset. Registration says when an address is already in use, because it cannot be handled by email.

**Login attempts are limited per network address.** The address comes from the `x-forwarded-for` header, so a deployment must sit behind a proxy that sets it, as hosting platforms do.

**Layout state comes from the browser.** Screen width, theme, sidebar choice and today's date are unknown on the server. Components that need them use `useSyncExternalStore`, so the first render matches the server and then updates. On a tablet the sidebar briefly starts open for this reason.

**`npm run test:e2e` tests the production build.** It uses ports 3100 and 5434, so it can run beside the development server.

**TypeScript stays on version 5.** TypeScript 7 is available, but the installed ESLint tooling supports versions below 6.1.
