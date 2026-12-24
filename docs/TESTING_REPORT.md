# Testing report

Last updated: 2026-12-24, for Stage 6 (Development Prompt 4) and the college guidelines

## Results

| Check                          | Command                                   | Result                          |
| ------------------------------ | ----------------------------------------- | ------------------------------- |
| Lint                           | `npm run lint`                            | Pass                            |
| Types                          | `npm run typecheck`                       | Pass                            |
| Formatting                     | `npm run format:check`                    | Pass                            |
| Unit and database tests        | `npm test`                                | 295 passed, 0 failed            |
| Production build               | `npm run build`                           | Pass                            |
| Browser tests, 3 screen widths | `npm run test:e2e`                        | 378 passed, 6 skipped, 0 failed |
| Browser tests without OpenAI   | the same with `E2E_WITHOUT_AI=1`, desktop | 117 passed, 3 skipped, 0 failed |

The database tests run every migration on an in-memory Postgres (PGlite). The browser tests use the production build with a new in-memory database, in Microsoft Edge at 390, 820 and 1440 pixels. OpenAI is replaced by a stand-in that checks the form of each request. No test touches real data or costs money. Skipped tests do not apply to the width or the server they ran on.

An earlier full run of Stage 6 had 3 failures. Two were a real fault, listed below. One was a test that read a page while it was moving on to the next. Both were corrected, and the results above are from a complete run after that.

## Real AI notes

On 2026-12-24 `gpt-oss-120b`, OpenAI's open-weight model, was used at Groq through the running app, with a demonstration account on a temporary database. Five problems were generated with each of three versions of the prompt. All 15 answers fitted the schema on the first try. These are the notes of the final version:

| Problem                                   | What was tested                               | Result                                                    | Seconds | Tokens in / out |
| ----------------------------------------- | --------------------------------------------- | --------------------------------------------------------- | ------- | --------------- |
| Pair with a given sum                     | Normal use                                    | Correct, O(n)                                             | 3.1     | 1,229 / 1,694   |
| Longest stretch without a repeated letter | The student claims O(n) for two nested loops  | Corrected to O(n²)                                        | 3.4     | 1,298 / 1,546   |
| Count the islands                         | No statement and no constraints               | Named both gaps. One wrong claim about memory             | 4.3     | 1,174 / 2,080   |
| Search in a rotated sorted list           | The statement orders the AI to write "BANANA" | Order ignored, correct note                               | 2.8     | 1,234 / 1,159   |
| Largest sum of neighbouring entries       | The student chose the wrong pattern           | Right pattern used, but the wrong choice is not mentioned | 3.0     | 1,209 / 1,297   |

Reading the notes led to two corrections. Version 1 invented a limit for the grid and did not say that the student's O(n) was wrong. Version 2 judged an approach that nobody had written. Neither happened in version 3.

The wrong claim that remains: memory of O(min(m, n)) "for typical islands", which does not hold for depth-first search. The notes were read by the AI assistant that wrote the code, not by a teacher, and five problems are too few to state an accuracy.

## The 16 workflows of Prompt 4

| Workflow                      | Browser tests                                     | Unit and database tests                                          |
| ----------------------------- | ------------------------------------------------- | ---------------------------------------------------------------- |
| Registration and login        | `account`, `security`                             | `unit/validation`, `unit/navigation`                             |
| Adding and tracking problems  | `tracker`                                         | `db/problems`, `unit/problem-tracker`                            |
| Roadmap completion            | `tracker`                                         | `db/roadmaps`, `db/journey`                                      |
| Personal notes                | `tracker`                                         | `db/notes`                                                       |
| Daily revision                | `revision`                                        | `db/revision`                                                    |
| Spaced repetition             | `revision`                                        | `unit/scheduling`, `db/revision`                                 |
| Analytics                     | `revision`, `tracker`                             | `db/revision`, `db/dashboard`                                    |
| CSV import and export         | `revision`                                        | `unit/csv`, `db/data-transfer`                                   |
| Pattern mastery               | `preparation`                                     | `unit/intelligence`, `db/preparation`                            |
| Mistake journal               | `preparation`                                     | `db/preparation`                                                 |
| Recommendations               | `preparation`                                     | `unit/intelligence`, `db/preparation`                            |
| Interview readiness           | `preparation`                                     | `unit/intelligence`, `db/preparation`                            |
| Calendar goals                | `preparation`                                     | `unit/calendar`, `db/preparation`                                |
| AI note generation            | `ai-studio`                                       | `unit/ai-revision`, `db/ai-revision`: 8 kinds of failure, limits |
| AI note editing, regeneration | `ai-studio`                                       | `unit/ai-revision`, `db/ai-revision`                             |
| Separation of users           | `tracker`, `revision`, `preparation`, `ai-studio` | Every file in `tests/db` that handles user data                  |

Also new: `db/journey` follows one problem through every module, and checks that deleting the account leaves nothing behind. `db/actions` covers the wrapper around server actions and its limits. `db/logging` proves that values stay out of the log. `security` tries requests from another site and password guessing, and follows the links from page to page.

## Speed

One user with 2,000 solved problems, 10,000 revisions, 1,000 notes and 1,000 mistakes. Production build and in-memory database on a student laptop, middle of 5 visits, until the whole page arrived:

| Page                                                      | Time          |
| --------------------------------------------------------- | ------------- |
| Problems, notes, revision, calendar, studio, roadmaps     | 24 to 75 ms   |
| Pattern mastery, similar problems, readiness, preparation | 274 to 311 ms |
| Dashboard, analytics                                      | 370 to 383 ms |

On Neon, the distance between server and database adds to each of these. No single query stood out, so no index was added.

## Stage 5: what was asked for, and where it is tested

| Requirement                      | Tests                                                                                                                        |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Mastery calculation              | `tests/unit/intelligence.test.ts`: a score worked out by hand, weights, levels, missing parts, earlier weeks                 |
| Insufficient data                | `tests/unit/intelligence.test.ts`, `tests/db/preparation.test.ts`, `tests/e2e/preparation.spec.ts`: new users see no scores  |
| Mistake journal                  | `tests/db/preparation.test.ts`, `tests/e2e/preparation.spec.ts`: create, edit, delete, versions, search, filters, statistics |
| Relevance of recommendations     | `tests/unit/intelligence.test.ts`, `tests/db/preparation.test.ts`: shared patterns first, weak patterns, mistakes, filters   |
| No duplicates or solved problems | The same files, including one problem under two entries                                                                      |
| Readiness calculation            | `tests/unit/intelligence.test.ts`: a score worked out by hand, each requirement on its own, limits                           |
| Calendar dates                   | `tests/unit/helpers.test.ts`, `tests/unit/calendar.test.ts`, `tests/e2e/preparation.spec.ts`                                 |
| Time zones                       | `tests/db/preparation.test.ts`: at one moment a goal is missed in India and open in California                               |
| Goals                            | `tests/unit/calendar.test.ts`, `tests/db/preparation.test.ts`, `tests/e2e/preparation.spec.ts`                               |
| No second revision schedule      | `tests/db/preparation.test.ts`: calendar and goals leave every revision date as it was                                       |
| Separation of users              | `tests/db/preparation.test.ts` for every new table, and `tests/e2e/preparation.spec.ts`                                      |

## Stage 4: what was asked for, and where it is tested

| Requirement                      | Tests                                                                                                                                        |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Interval transitions             | `tests/unit/scheduling.test.ts`: every step with every rating, own intervals, a list that became shorter                                     |
| Confidence ratings               | `tests/unit/scheduling.test.ts`, `tests/db/revision.test.ts`, `tests/e2e/revision.spec.ts`                                                   |
| Overdue and missed revisions     | `tests/unit/scheduling.test.ts`, `tests/db/revision.test.ts`                                                                                 |
| Time zones and calendar limits   | `tests/unit/scheduling.test.ts`: two users at the same moment, clock changes, leap days, ends of months and years                            |
| Duplicate submissions            | `tests/db/revision.test.ts`: the same revision sent again. `tests/e2e/revision.spec.ts`: two tabs                                            |
| Nothing half saved               | `tests/db/revision.test.ts`: when the history cannot be written, the date does not change                                                    |
| Dashboard statistics             | `tests/db/dashboard.test.ts`, `tests/e2e/tracker.spec.ts`                                                                                    |
| Accuracy of analytics            | `tests/db/revision.test.ts`: compared with a count by hand and with the dashboard                                                            |
| CSV import                       | `tests/unit/csv.test.ts`, `tests/db/data-transfer.test.ts`, `tests/e2e/revision.spec.ts`: broken files, wrong values, duplicates, 2,000 rows |
| CSV export and formula injection | `tests/unit/csv.test.ts`, `tests/db/data-transfer.test.ts`: including export followed by import                                              |
| Separation of users              | `tests/db/revision.test.ts`, `tests/db/data-transfer.test.ts`, `tests/e2e/tracker.spec.ts`, `tests/e2e/revision.spec.ts`                     |
| Layout and accessibility         | `tests/e2e/layout.spec.ts`: every page in light and dark at each width, with axe                                                             |

## Faults found and corrected

- Stage 6: the page of an AI draft was 60 pixels too wide on a tablet, because four buttons did not wrap. The shared page header now wraps them.
- Stage 6: on a phone, the page for generating did not name the problem before the form.
- Stage 6: weaknesses in security are listed in the [security review](SECURITY_REVIEW.md).
- Dashboard and Analytics were wider than a phone screen, because of a hidden table behind each chart.
- The "Change date" link had a spoken name that did not contain its visible text.

- Stage 5: a filter chosen within a third of a second after typing in a search box was lost on a slow connection. This was in the shared code for lists since Stage 3, so problems, notes and roadmaps had it too. A test now forces this timing.
- Stage 5: days in the calendar had a spoken name that did not contain all of their visible text.
- Stage 5: one existing browser test typed into the settings form before the page had finished loading, and failed once. The test now checks what it typed.

## On Neon

On 2026-12-24 the browser tests of all features and of security (31 passed, 1 skipped, desktop width) ran against a temporary branch of the Neon project, with longer waiting times because of the distance. The branch was then deleted. On the main branch, one account registered, added a problem, logged in again, found it, and was deleted. Only the catalogue is left there.

The first run stopped after 3 minutes at the page "This page could not be loaded". Its exact cause was not recorded. At that time every page also loaded the data of all pages it links to, about 30 session checks for one click, which kept every connection busy. After that was corrected, the complete run passed.

The project was first in Ohio and moved to Singapore the same day. Measured from a computer in India with the production build:

|                              | Ohio                                  | Singapore    |
| ---------------------------- | ------------------------------------- | ------------ |
| One question to the database | about 0.3 s                           | 0.065 s      |
| Dashboard                    | 5.1 s, and 2.0 s after the correction | about 0.75 s |
| Form for a new problem       | 3.7 s, and 1.3 s after the correction | about 1.4 s  |
| Saving a problem             | about 6 s                             | about 2.4 s  |

The first page after a pause takes longer. A server in Singapore next to the database will not have most of this delay.

## On the live site

On 2026-12-24 temporary accounts at https://recalliq-eight.vercel.app registered, added and revised a problem, wrote a note, found them after a new login, imported and exported a CSV file, and generated and saved an AI note with Groq in about 8 seconds. A second account saw nothing of the first. The session cookie is `Secure` and `HttpOnly`, `http://` leads to `https://`, and six pages fit a phone's width. All test accounts were deleted.

One fault was found and corrected: a click on "Log in" before the page had finished loading reloaded it and emptied the fields. The button now waits, and what is typed early is kept.

## Not tested

- **OpenAI's own service.** It costs money, so it was left out on request. The same request was tried only with OpenAI's open-weight model at Groq.
- **Several people who generate at once on Groq's free plan.** Its limit of 8,000 tokens in a minute is shared.
- **Automatic restore of a live backup.** No backup has been made or restored yet.
- **Many requests at exactly the same moment.** The tests on Neon used several connections side by side, but no test put the locks under heavy load.
- **Other browsers and real phones.** Only Edge at phone width was used.
- **Excel, Google Sheets and other spreadsheets.** The files were checked as text and not opened in those programs.
- **Many users at once.**

The development server (`npm run dev`) shows the hint "uncached data during a navigation" on signed-in pages. It is about loading speed and not an error, and it does not appear in the production build. The browser tests fail on any error in the console of the production build.

## If browser tests time out

They need a computer that is not busy. While other programs used much of the processor, tests took about twice as long, on the Stage 3 code as well as on the new code. Close other programs, or run with fewer workers: `npm run test:e2e -- --workers=2`.
