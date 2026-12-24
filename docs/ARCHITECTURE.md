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
  features/            analytics, auth, calendar, dashboard, data-transfer,
                       landing, notes, problems, revision, roadmaps, settings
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
  features/            intelligence, ai-revision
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

Route handlers:

| Route                | Purpose                                                                                                                                                         |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/api/auth/[...all]` | Belongs to Better Auth                                                                                                                                          |
| `/api/export/[kind]` | `GET` downloads the signed-in user's `problems`, `revisions` or `notes` as CSV. Signed-out requests get 401. It is a route because an action cannot send a file |

## Database

| Table                                                      | Holds                                                                                                                   |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `user`, `session`, `account`, `verification`, `rate_limit` | Managed by Better Auth. Password hashes are in `account`                                                                |
| `user_profile`                                             | College, graduation year, daily target, time zone, theme, revision intervals                                            |
| `topics`, `patterns`                                       | Fixed lists, loaded by the seed script                                                                                  |
| `problems`, `problem_topics`                               | What a problem is. Without an owner it is part of the shared, read-only catalogue. With an owner only that user sees it |
| `user_problems`                                            | One user's progress on a problem: status, dates, pattern, complexities, remarks, next revision and its step             |
| `revision_history`                                         | One row for each completed revision, with its rating, due date and next date                                            |
| `roadmaps`, `roadmap_sections`, `roadmap_problems`         | Curated roadmaps have no owner. Custom ones have one. Problems are linked, never copied                                 |
| `user_roadmaps`                                            | Which roadmaps a user follows                                                                                           |
| `personal_notes`                                           | Notes the user wrote. AI-generated notes will get their own table                                                       |

Deleting an account deletes everything that belongs to it.

**Progress exists once per user and problem.** Solving a problem counts in every roadmap that includes it.

**Statistics are calculated, not stored.** The dashboard adds them up from `user_problems` on each visit, so they cannot disagree with the list. A problem counts as activity on the day it was first attempted, on the day it was solved, and on each day it was revised. Weekly activity and streaks are based on those days, in the user's time zone. "Unsolved" is everything that is not solved, attempted problems included.

**Duplicates are found by link, then by title.** A link is reduced to its problem, so the discussion page and the contest page of a problem match its main page. An equal link is refused. An equal title on the same platform is a question the user can overrule.

## Revision schedule

`features/revision/scheduling.ts` holds the rules as plain functions, without a database or a clock. `features/revision/service.ts` loads the data, calls them and saves the result.

The intervals are 1, 3, 7, 14, 30 and 60 days. Each user can change them under Settings, Revision. How far "Needed hints" and "Forgot" go back is set in `defaultRules`.

| Rating       | Next interval                       |
| ------------ | ----------------------------------- |
| Easy         | One longer. The longest one repeats |
| Needed hints | One shorter, or the first one again |
| Forgot       | The first one                       |

- **First revision:** marking a problem as solved sets it, one interval after the day it was solved. If that day has passed, it is due today. A date the user picks wins.
- **Overdue:** a missed revision stays in the queue. The next date counts from the day it was really done, never from the missed date.
- **No duplicates:** the next date is a column of `user_problems`, which has one row for each user and problem. A second date cannot exist.
- **Two requests at once:** the row is locked, and the request names the due date it answers. The second request finds a newer date and saves nothing.
- **All or nothing:** the history row and the next date are saved in one transaction.
- **History is only added to.** No code updates or deletes a row. If a problem is deleted, its history keeps the title. Deleting the account removes it all.
- **Days, not times:** "today" is the calendar day in the user's time zone, worked out on the server.
- **Solved problems without a date** come from imports, from before this stage, or from a user who removed the date. Daily Revision offers to spread them out, a daily target at a time.

Recall mode does not send topics, pattern, complexity, remarks or notes to the browser until the user asks for them.

## Statistics

`features/analytics/statistics.ts` and `activity.ts` hold the queries that the dashboard and Analytics share, so both show the same numbers. Postgres does the counting. The browser receives only totals. Weeks start on Monday.

- **Success rate** is the share of revisions rated Easy.
- **On time** means revised on the day it was due.
- **A streak** ends today or yesterday, so that it is not shown as lost before the day is over.

## CSV files

`features/data-transfer` has its own small CSV reader and writer, so no package was added.

- **Import** checks the file twice: for the preview, and again from the start when it is confirmed. The browser's preview is never trusted. All valid rows are saved in one transaction, and only one import runs at a time for each user.
- **Every row gets a result:** added, duplicate or error, with reasons. The rows left out can be downloaded.
- **Duplicates** have the same link. If one side has no link, the same title on the same platform counts. A match in the shared catalogue is tracked there and not copied.
- **Ownership:** files hold no user or record ids. Imported rows always belong to the signed-in user, and lookups see only the catalogue and that user's own problems.
- **Formula injection:** exported text that a spreadsheet would run as a formula gets an apostrophe in front. Import removes it again.
- **Limits:** 1 MB and 2,000 rows. `next.config.ts` raises the request limit to 3 MB, because quotes and line breaks grow when they are sent.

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
