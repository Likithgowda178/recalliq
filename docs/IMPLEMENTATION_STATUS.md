# Implementation status

Last updated: 2026-12-24

## Stage 1: project foundation

Complete.

- Next.js App Router, strict TypeScript and Tailwind CSS 4
- shadcn/ui with the Button component, and Lucide icons
- ESLint, Prettier and npm scripts
- Global CSS variables with light and dark themes
- `.env.example`, with `.env.local` ignored by Git
- Landing page and documentation

## Stage 2: design system and layout

Complete. That stage was interface only.

- Design tokens for both themes, and the shared components listed in the [design system](DESIGN_SYSTEM.md)
- App layout with sidebar, header, breadcrumbs, account menu, mobile drawer and theme selector
- Landing, login, registration, settings and all module pages
- Loading, error and not-found pages
- Unit, component, layout and accessibility tests

## Stage 3: backend foundation and core tracker

Complete. This is Development Prompt 1.

| Area      | What works                                                                                                    |
| --------- | ------------------------------------------------------------------------------------------------------------- |
| Accounts  | Registration, login, logout, 7-day sessions, change password, log out other devices, delete account           |
| Profile   | Display name, image link, college, graduation year, daily target, time zone, theme                            |
| Dashboard | Totals, difficulty, topics, last 7 days, streak, revisions due and overdue, roadmap progress, recent activity |
| Roadmaps  | Search, categories, topics, progress, continue where you left off, custom roadmaps                            |
| Problems  | Add, edit, delete, search, filter, sort, pages, duplicate detection, details                                  |
| Notes     | Markdown with preview and code blocks, tags, topics, favourites, search, link to a problem                    |

Known limits:

- Five of the eight curated roadmaps have no problem list. See [roadmap content](ARCHITECTURE.md#roadmap-content).
- No email verification, password reset or change of email address, because there is no email service.
- Profile images are links. There is no upload.

## Stage 4: revision engine, analytics and CSV

Complete. This is Development Prompt 2. See the [testing report](TESTING_REPORT.md).

| Area              | What works                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| Daily revision    | Queue, overdue, upcoming, history, progress for today, revision streak                            |
| Recall mode       | Attempt first, notes on request, three ratings, skip, next problem                                |
| Spaced repetition | Automatic dates after solving and after each rating, intervals that each user can change          |
| Analytics         | Totals, weekly activity, difficulty, topics, roadmaps, revision ratings, success rate, streaks    |
| Dashboard         | Revisions count in the weekly chart, the streak and recent activity                               |
| CSV import        | Column mapping, three date formats, preview, errors by row, duplicates, result, rows not imported |
| CSV export        | Problems, revision history and personal notes                                                     |

Known limits:

- An import adds problems. It does not update problems already in the list, and it does not import notes or revision history.
- Only problems that are due can be revised. To practise earlier, change the date.
- Reminders are not sent, because there is no email service.
- Excel shortens cells above 32,767 characters, so very long notes are complete in the file but not in Excel.

## Stage 5: intelligent preparation

Complete. This is Development Prompt 3. The rules are described in the [architecture](ARCHITECTURE.md#intelligent-preparation).

| Area                | What works                                                                                            |
| ------------------- | ----------------------------------------------------------------------------------------------------- |
| Pattern mastery     | 16 patterns, scores with their parts, levels, 8 weeks of progress, suggestions                        |
| Mistake journal     | Create, edit with earlier versions, delete, 9 kinds, tags, search, filters, repeated mistakes, topics |
| Similar problems    | Ranked suggestions with reasons, for one problem or from the user's history, filters, refresh         |
| Interview readiness | Score with 6 parts, requirements before it, weak areas, priorities, topics and patterns               |
| Study calendar      | Month and week, planned revisions, completed work, daily and weekly goals, missed goals               |
| Problem tracker     | How a problem was solved, and the number of attempts                                                  |
| Connections         | Dashboard, problems, roadmaps, daily revision, analytics and notes show and link to the new modules   |

An existing database needs `npm run db:migrate` and then `npm run db:seed`, or no catalogue problem has a pattern.

Known limits:

- Problems solved before this stage have no record of how they were solved. Until they are revised or that is filled in, their patterns have no score.
- The patterns of catalogue problems are an editorial choice. Prefix sum has only 3 of them.
- The weights are reasoned choices and not the result of research.
- The CSV export has the two new columns. The import does not read them.
- Attempts are a number the user types. The app cannot see submissions on other sites.
- The calendar sends no reminders.

## Stage 6: AI Revision Studio, system tests and deployment preparation

Complete, except for the deployment itself. This is Development Prompt 4.

| Area               | What works                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------- |
| AI Revision Studio | Generate on request, draft, review, edit, save, regenerate, approve, earlier versions, delete, search, limits |
| Connections        | Problem page, recall mode and dashboard show saved AI notes. Personal notes stay separate everywhere          |
| Security           | Headers, request limits, private logs, check of the settings. See the [security review](SECURITY_REVIEW.md)   |
| Tests              | All 16 workflows, one problem followed through every module, every link. See the [report](TESTING_REPORT.md)  |
| Guides             | [Deployment](DEPLOYMENT_GUIDE.md), [environment](PRODUCTION_ENVIRONMENT.md), [users](USER_GUIDE.md)           |

An existing database needs `npm run db:migrate`.

Known limits:

- AI notes come from OpenAI's open-weight `gpt-oss-120b` on Groq's free plan (`GROQ_API_KEY`). Five real notes were judged. See the [testing report](TESTING_REPORT.md#real-ai-notes). OpenAI's own service has not been used, because it costs money. Neon is set up and tested.
- The live site and local development share one database.
- AI notes are not part of the CSV export.
