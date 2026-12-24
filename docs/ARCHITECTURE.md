# Architecture

## Current stack

| Area        | Choice                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------ |
| Framework   | Next.js 16 App Router, React 19                                                            |
| Language    | TypeScript 5, strict mode                                                                  |
| Styling     | Tailwind CSS 4, configured in `globals.css`                                                |
| Components  | shadcn/ui (`base-nova` style, Base UI primitives)                                          |
| Icons       | Lucide React                                                                               |
| Theme       | next-themes, using a `dark` class on `<html>`                                              |
| Tables      | TanStack Table 9                                                                           |
| Database    | PostgreSQL on Neon, through node-postgres                                                  |
| Data access | Drizzle ORM 0.45 with SQL migrations                                                       |
| Accounts    | Better Auth 1.7, email and password                                                        |
| Validation  | Zod 4                                                                                      |
| Forms       | React Hook Form                                                                            |
| Charts      | Recharts 3                                                                                 |
| Markdown    | react-markdown with GitHub extensions                                                      |
| Dates       | Plain "yyyy-MM-dd" text, and date-fns for relative times                                   |
| Toasts      | Sonner                                                                                     |
| Quality     | ESLint 10 with the Next.js rules, Prettier                                                 |
| AI          | OpenAI `gpt-oss-120b` at Groq, through the OpenAI Responses API and official SDK, optional |
| Tests       | Vitest, React Testing Library, Playwright, axe                                             |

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
  features/            ai-revision, analytics, auth, calendar, dashboard, data-transfer,
                       intelligence, landing, mistakes, notes, problems,
                       revision, roadmaps, settings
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
tests/mocks/           A stand-in for OpenAI
tests/e2e/             Playwright flow, layout and accessibility tests
docs/                  Project documentation
```

## Boundaries

- Files in `app/` handle routing and compose features. Business logic belongs in `features/`.
- A feature owns its components, server actions, queries and schemas. Move code to `components/shared` or `lib` once a second feature needs it.
- `components/ui` must not import from `features`.
- Components are Server Components by default. Add `"use client"` only where a component needs browser state or events.
- Authorization happens on the server, next to the data access. Every query for user data filters by the signed-in user.

## How a request is handled

- **Reading:** a page calls `requireUserContext()`, which returns the database, the signed-in user, their profile and today's date in their time zone. It passes the user's id to a service function such as `listProblems(db, userId, params)`.
- **Writing:** a form calls a server action. Every action goes through `runUserAction`, which finds the user from the session, checks the input with a Zod schema limits how often it is called (`lib/actions/rate-limit.ts`) and calls the service. No action accepts a user id from the browser.
- **Services** hold the business rules and all queries. They take the database as an argument, so tests can call them directly.
- **`proxy.ts`** only looks for a session cookie, to redirect early. It proves nothing. The check that counts is in every page and action, and a test fails if a page lacks it.

Route handlers:

| Route                | Purpose                                                                                                                                                         |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/api/auth/[...all]` | Belongs to Better Auth                                                                                                                                          |
| `/api/export/[kind]` | `GET` downloads the signed-in user's `problems`, `revisions` or `notes` as CSV. Signed-out requests get 401. It is a route because an action cannot send a file |

## Database

| Table                                                      | Holds                                                                                                                                                              |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `user`, `session`, `account`, `verification`, `rate_limit` | Managed by Better Auth. Password hashes are in `account`                                                                                                           |
| `user_profile`                                             | College, graduation year, daily target, time zone, theme, revision intervals                                                                                       |
| `pattern_groups`, `problem_pattern_groups`                 | The 16 patterns that are scored, and which of them each catalogue problem uses. Loaded by the seed script. `topics` and `patterns` point to a group where one fits |
| `mistakes`, `mistake_versions`                             | The mistake journal, and the text of each mistake before every edit                                                                                                |
| `study_goals`                                              | Goals for a day or a week. Progress is counted and never stored                                                                                                    |
| `topics`, `patterns`                                       | Fixed lists, loaded by the seed script                                                                                                                             |
| `problems`, `problem_topics`                               | What a problem is. Without an owner it is part of the shared, read-only catalogue. With an owner only that user sees it                                            |
| `user_problems`                                            | One user's progress on a problem: status, dates, pattern, complexities, remarks, how it was solved, attempts, next revision and its step                           |
| `revision_history`                                         | One row for each completed revision, with its rating, due date and next date                                                                                       |
| `roadmaps`, `roadmap_sections`, `roadmap_problems`         | Curated roadmaps have no owner. Custom ones have one. Problems are linked, never copied                                                                            |
| `user_roadmaps`                                            | Which roadmaps a user follows                                                                                                                                      |
| `personal_notes`                                           | Notes the user wrote. AI never changes them                                                                                                                        |
| `ai_revision_notes`                                        | Notes written by AI, with their status, the text after edits, the original answer and the model                                                                    |
| `ai_generations`                                           | One row for each request to generate, with its result and tokens. It holds no text                                                                                 |

Deleting an account deletes everything that belongs to it. Only rows in `ai_generations` stay, without the user, so that the daily limit of the app still counts them.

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

## Intelligent preparation

`features/intelligence` calculates everything on this page from `user_problems` and `revision_history`. Nothing is stored, no AI is used and nothing is random. `mastery.ts`, `recommendations.ts` and `readiness.ts` are plain functions with their weights at the top, and the explanations in the app read the same constants. `service.ts` loads the data for them.

**Patterns.** Every catalogue problem was assigned to patterns by hand in `scripts/seed/problem-patterns.ts`. This is an editorial judgement. 15 problems, mostly about bits, maths and matrices, fit none of the 16 patterns and have none. A problem that a user added gets its patterns from its topics. The primary pattern a user picks always counts too.

**Mastery score** of a pattern or topic, out of 100:

| Part                 | Share | Measured by                                                                                         |
| -------------------- | ----- | --------------------------------------------------------------------------------------------------- |
| Independent solving  | 25    | On your own 1, with hints 0.5, after reading a solution 0                                           |
| Revision performance | 20    | The average of all ratings: Easy 1, Needed hints 0.5, Forgot 0                                      |
| Problem coverage     | 20    | Points of solved problems (easy 1, medium 2, hard 3) out of 12                                      |
| Latest confidence    | 15    | The latest rating of each revised problem                                                           |
| Attempts needed      | 10    | 1 for the first try, 0.25 less for each further one, at least 0.25. Attempted and unsolved counts 0 |
| Difficulty reached   | 10    | Medium 1 and hard 2, out of 5                                                                       |

The averages weigh easy, medium and hard problems 1, 2 and 3. A part without data is left out and the others share its weight. There is no score before 3 solved problems that have a rating or a record of how they were solved. From 75 a pattern is strong, and below 50 it is weak.

**Progress over time** is calculated from the dates of solved problems and revisions. How a problem was solved and its number of attempts have no date, so changing them also changes earlier weeks.

**Similar problems** get up to 100 points: shared patterns 30, shared topics 20, a weak pattern 20, recent mistakes 10, difficulty 10, a followed roadmap 5, started 5. The problem is compared with the one the user chose, or with the last 5 they solved. Below 3 solved problems the page shows easier roadmap problems and says that they are not personal. Solved problems and second copies with the same title are left out. Refresh shows the next 6 in the same order.

**Readiness score:** pattern mastery 25, topic coverage 20, independent solving 20, revision performance 15, difficulty mix 10, consistency 10. It needs 20 solved problems, 5 core topics, 10 revisions and 10 problems with a record of how they were solved. The page says that the score predicts and guarantees nothing.

## Mistake journal

A mistake can belong to a problem, a topic, both or neither, and a problem can have many. When an edit changes the text, kind or tags, the old state is first copied to `mistake_versions`, in the same transaction. No code changes a version. Deleting the mistake deletes its versions as well. If its problem is deleted, the mistake keeps the title.

A mistake counts for its own topic, or else for each topic of its problem. It is repeated when the same kind happened in the same topic more than once. In Daily Revision, mistakes are only sent to the browser with the other answers.

## Study calendar

- **Planned revisions** are read from `user_problems.revise_on`. The calendar has no revision dates of its own, so there cannot be a second schedule. Overdue ones are shown on today.
- **Completed work** comes from the same query as Analytics.
- **Goals** to solve or revise count that work and complete themselves. Any other goal is ticked off by the user. A goal is missed when its last day is over in the user's time zone.
- **Limits:** one target of each kind for a day or week, which a unique index guarantees. Goals cannot start in the past, and a goal that is over can only be deleted, or ticked off if it has no target.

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

## AI Revision Studio

`features/ai-revision` is the only code that uses AI. `getAiConfig()` in `openai.ts` picks the service:

| Setting                             | Service                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------ |
| `GROQ_API_KEY`                      | OpenAI's open-weight `gpt-oss-120b`, run by Groq on a free plan. It wins |
| `OPENAI_API_KEY` and `OPENAI_MODEL` | OpenAI's own service, which costs money                                  |
| Neither                             | Null, and the pages say that generating is not set up                    |

Both take the same request through the OpenAI library. Groq does not support `store` and `safety_identifier`, so they are left out there. Its free plan allows 8,000 tokens in a minute for input and output together, so the answer may use what the input leaves of 7,800.

**A generation:**

1. The user presses the button. `startGeneration` checks the limits under a lock, adds a `running` row to `ai_generations`, and the action returns.
2. The request runs after the answer was sent (`after()` in Next.js). The page asks every 2.5 seconds whether it is ready, so the user can leave.
3. `openai.ts` asks for Structured Outputs with a strict JSON Schema. Zod then checks the answer again, for empty parts and lengths too. An answer that fails is dropped, never shown and never stored.
4. A good answer becomes a **draft**. Approving it saves it, and the note saved before becomes an earlier version. The database allows one saved note and one draft for each problem.

**Kept apart from personal notes.** They have their own table, pages and forms. Personal notes are sent only if the user ticks the box, and nothing in this feature writes to `personal_notes`.

**What the prompt demands:** say what is missing in place of guessing, state no limits that were not given, list the missing parts (`missing` in the input), keep general tricks apart from observations on this problem, correct the user's approach where it is wrong, and list what is uncertain. Input is sent as JSON and described as data, not orders.

**Limits:** 5 generations in an hour and 15 in 24 hours for each user, 200 in 24 hours for the app, and one at a time. Attempts that failed because the service was down or the key was wrong do not count. A generation without an answer after 150 seconds counts as cut off.

**Reading costs nothing.** Saved notes come from the database, also in recall mode.

## Roadmap content

A problem list is included only when its source allows reuse and the list could be checked.

| Roadmap                | Source                                                                                    |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| NeetCode 150, Blind 75 | `.problemSiteData.json` in github.com/neetcode-gh/leetcode, MIT licence, commit `ef9e530` |
| Grind 75               | `QuestionGroups.json` in github.com/yangshun/tech-interview-handbook, MIT licence         |

Links are built from the LeetCode names in those files. Topics and difficulties come from the same files.

Striver A2Z, Striver SDE Sheet, Striver 75, Love Babbar 450 and LeetCode Top Interview 150 are listed with a link to the official page and no problems. No source was found that permits copying them, and the publishers' pages were not scraped. To add one later, put its problems in `scripts/seed/leetcode-lists.json` and run `npm run db:seed`.

## Decisions

**Prefetching stops before the database.** Next.js loads linked pages ahead of time. `getCurrentUser` waits for a real visit (`connection()`), so that this brings only the empty frame of a page. Without it, one click ran the queries of every linked page.

**Cache Components are on.** `next.config.ts` keeps the defaults of the official template. Components that read cookies, headers or uncached data must sit inside `<Suspense>` or below a `loading.tsx`, or the build fails.

**Recent pages stay in memory.** Next.js hides them instead of removing them. Forms are therefore cleared after saving, field ids are made unique, and login and logout load a full page so that nothing from the previous user remains.

**The theme follows the system until the visitor chooses one.** The choice is saved in local storage, and in the profile once signed in. Colours are CSS variables, so components use names such as `bg-background` and `text-primary` rather than fixed colours.

**There is no email service.** Email addresses are not verified, and a forgotten password cannot be reset. Registration says when an address is already in use, because it cannot be handled by email.

**Login attempts are limited per network address.** The address comes from the `x-forwarded-for` header, so a deployment must sit behind a proxy that sets it, as hosting platforms do.

**Layout state comes from the browser.** Screen width, theme and sidebar choice are unknown on the server. Components that need them use `useSyncExternalStore`, so the first render matches the server and then updates. On a tablet the sidebar briefly starts open for this reason.

**`npm run test:e2e` tests the production build.** It uses ports 3100 and 5434, so it can run beside the development server.

**TypeScript stays on version 5.** TypeScript 7 is available, but the installed ESLint tooling supports versions below 6.1.
