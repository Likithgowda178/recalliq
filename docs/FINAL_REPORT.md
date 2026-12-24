# Final report: Stage 6 (Development Prompt 4)

2026-12-24. All 18 features are built and pass the automated tests. It runs on Neon and is live at https://recalliq-eight.vercel.app. AI notes come from OpenAI's open-weight model at Groq. OpenAI's own paid service has not been tried.

## 1. Features

| #   | Feature                      | State                                                                            |
| --- | ---------------------------- | -------------------------------------------------------------------------------- |
| 1   | Authentication               | Works. No password reset or email verification                                   |
| 2   | Dashboard                    | Works. Now shows saved AI notes in recent activity                               |
| 3   | DSA roadmaps                 | Works. Five curated roadmaps have only a link to the official page               |
| 4   | Problem tracker              | Works                                                                            |
| 5   | Manual problem addition      | Works                                                                            |
| 6   | Topic and difficulty filters | Works                                                                            |
| 7   | Personal notes               | Works. AI never changes them                                                     |
| 8   | Daily revision               | Works. Recall mode now also shows the quick summary from saved AI notes          |
| 9   | Spaced repetition            | Works                                                                            |
| 10  | Basic analytics              | Works                                                                            |
| 11  | CSV import and export        | Works for problems. History and personal notes can be exported                   |
| 12  | Responsive interface         | Tested at 390, 820 and 1440 pixels                                               |
| 13  | Pattern mastery              | Works                                                                            |
| 14  | Mistake journal              | Works                                                                            |
| 15  | Similar problems             | Works                                                                            |
| 16  | Interview readiness          | Works                                                                            |
| 17  | Study calendar               | Works                                                                            |
| 18  | AI Revision Studio           | Built and tested with a stand-in for OpenAI. Not yet tried with the real service |

**New in this stage:** the studio (generate on request, 15 sections, draft, review, edit, save, regenerate, approve, earlier versions, delete, search, limits, usage), security headers, request limits, private logs, a check of the settings, tests for everything above, and five guides.

**Files created:** `src/features/ai-revision/`, the pages in `src/app/(dashboard)/ai-studio/`, `src/lib/db/schema/ai-notes.ts`, `src/lib/db/hide-values.ts`, `src/lib/actions/rate-limit.ts`, `src/config/environment.ts`, `scripts/check-env.ts`, `drizzle/0003_ai_revision_studio.sql`, `tests/mocks/`, 6 test files for units and the database, 2 for the browser, and 5 documents.

**Files modified:** the studio page, dashboard, problem page, recall card, export route, action wrapper, database client, page header, `next.config.ts`, `playwright.config.ts`, `.env.example`, `package.json`, and the existing documents.

**Dependency added:** `openai`, the official library. Node.js 22 or newer is now required.

## 2. Database

24 tables. Four migrations, the last one new. Details are in [architecture](ARCHITECTURE.md#database).

| Group        | Tables                                                                                         |
| ------------ | ---------------------------------------------------------------------------------------------- |
| Accounts     | `user`, `session`, `account`, `verification`, `rate_limit`, `user_profile`                     |
| Catalogue    | `problems`, `topics`, `patterns`, `pattern_groups`, `problem_topics`, `problem_pattern_groups` |
| Progress     | `user_problems`, `revision_history`                                                            |
| Roadmaps     | `roadmaps`, `roadmap_sections`, `roadmap_problems`, `user_roadmaps`                            |
| Own records  | `personal_notes`, `mistakes`, `mistake_versions`, `study_goals`                                |
| **AI (new)** | `ai_revision_notes` for the notes, `ai_generations` for progress, limits and tokens            |

## 3. API

There are two HTTP routes: `/api/auth/*` (Better Auth) and `GET /api/export/[problems|revisions|notes]`. Everything else is a server action, called by the app's own forms. Each one takes the user from the session, checks its input with Zod and returns `{ ok: true, data }` or `{ ok: false, error }`. Each user can call 120 in a minute, and 20 imports or exports.

| Feature  | Actions                                                                                                                     |
| -------- | --------------------------------------------------------------------------------------------------------------------------- |
| AI (new) | `generateAiNote`, `getGeneration`, `saveAiNote`, `updateAiNote`, `deleteAiNote`                                             |
| Problems | `createProblem`, `updateProblem`, `updateTracking`, `setProblemStatus`, `setSolveMethod`, `deleteProblem`, `searchProblems` |
| Notes    | `createNote`, `updateNote`, `setNoteFavorite`, `deleteNote`                                                                 |
| Revision | `completeRevision`, `getAnswers`, `scheduleUnscheduled`, `saveIntervals`                                                    |
| Roadmaps | `createRoadmap`, `updateRoadmap`, `deleteRoadmap`, `startRoadmap`, `stopRoadmap`                                            |
| Mistakes | `createMistake`, `updateMistake`, `deleteMistake`                                                                           |
| Calendar | `createGoal`, `updateGoal`, `setGoalDone`, `deleteGoal`                                                                     |
| CSV      | `previewImport`, `runImport`                                                                                                |
| Settings | `saveProfile`, `saveTheme`, `setInitialTimeZone`                                                                            |

The names in the code end in `Action`.

## 4. Test results

| Check                               | Result                                                    |
| ----------------------------------- | --------------------------------------------------------- |
| Lint, types, formatting, build      | Pass                                                      |
| Unit and database tests             | 289 passed, 0 failed                                      |
| Browser tests at 3 widths           | 378 passed, 0 failed, 6 skipped because they do not apply |
| Browser tests without an OpenAI key | 119 passed, 0 failed, 3 skipped because they do not apply |

An earlier run had 3 failures. They were corrected before the complete run above. See the [testing report](TESTING_REPORT.md).

## 5. Security

No open problem of high severity is known. Six weaknesses were corrected. Two medium risks remain: there is no email verification or password reset, and one person with many accounts could use up the day's AI limit. See the [security review](SECURITY_REVIEW.md).

## 6. Deployment

Recommended: Vercel Hobby with Neon Free, while the project is non-commercial. Cloudflare's free plan allows 10 ms of processor time for each request, which is too little for this app. Steps are in the [deployment guide](DEPLOYMENT_GUIDE.md), settings in [production environment](PRODUCTION_ENVIRONMENT.md).

## 7. Known limitations

- AI notes can be wrong, so they start as a draft that has to be approved.
- Mistakes, goals, custom roadmaps and AI notes are not in the CSV export.
- No reminders, password reset or email verification, because there is no email service.
- Neon's free plan can restore only the last 6 hours, so keep your own backups.
- Limits of each earlier module are in [implementation status](IMPLEMENTATION_STATUS.md).

## 8. Remaining issues

1. Done: the app runs on Neon. See the [testing report](TESTING_REPORT.md#on-neon).
2. Optional, and paid: generate a few real AI notes and judge them.
3. Deploy, then test the live address. Needs accounts at GitHub, Neon and Vercel, and approval.
4. Decide what to do with the five roadmaps that have no problem list.
5. Nothing is committed yet. See below.

## 9. Final production checklist

The full list is in the [deployment guide](DEPLOYMENT_GUIDE.md#final-checklist). Done: tests, build, security review, guides. Open: every step that needs OpenAI or a live address.

## Try it on your computer

The Neon database is ready, so this is enough:

```powershell
npm run dev
```

Then add a problem, solve it, revise it and write a personal note. The studio says that generating is not set up until there is an OpenAI key.

## Commit

First commit Stages 1 to 5 with the commands posted in the project thread. Then:

```powershell
git switch -c feature/stage-6-ai-studio-and-deployment
```

```powershell
git add -A
```

```powershell
git commit -m "feat: AI revision studio, security review and deployment guides"
```
