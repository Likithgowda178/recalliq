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
| Revision  | Lists of due and upcoming problems, from dates the user picks                                                 |

Known limits:

- Five of the eight curated roadmaps have no problem list. See [roadmap content](ARCHITECTURE.md#roadmap-content).
- No email verification, password reset or change of email address, because there is no email service.
- Profile images are links. There is no upload.

## Not started

Automatic spaced repetition, revision history, analytics, CSV import and export, pattern mastery, mistake journal, similar problems, interview readiness, study sessions in the calendar, and AI Revision Studio. Their pages exist and say that they are not available yet.
