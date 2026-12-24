# Implementation status

Last updated: 2026-12-23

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

Complete. This is Development Prompt 1. It has been tested against an in-memory Postgres and not yet against Neon.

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

Complete. This is Development Prompt 2. See the [testing report](TESTING_REPORT.md). Like Stage 3, it has not run against Neon.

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

## Not started

Pattern mastery, mistake journal, similar problems, interview readiness, study sessions in the calendar, and AI Revision Studio. Their pages exist and say that they are not available yet.
