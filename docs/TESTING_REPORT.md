# Testing report

Last updated: 2026-12-23, for Stage 4 (Development Prompt 2)

## Results

| Check                          | Command                | Result                          |
| ------------------------------ | ---------------------- | ------------------------------- |
| Lint                           | `npm run lint`         | Pass                            |
| Types                          | `npm run typecheck`    | Pass                            |
| Formatting                     | `npm run format:check` | Pass                            |
| Unit and database tests        | `npm test`             | 170 passed, 0 failed            |
| Production build               | `npm run build`        | Pass                            |
| Browser tests, 3 screen widths | `npm run test:e2e`     | 252 passed, 1 skipped, 0 failed |

The database tests run every migration on an in-memory Postgres (PGlite). The browser tests use the production build with a new in-memory database, in Microsoft Edge at 390, 820 and 1440 pixels. No test touches real data. The skipped test is about breadcrumbs, which phones do not show in full.

## What was asked for, and where it is tested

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

- Dashboard and Analytics were wider than a phone screen, because of a hidden table behind each chart.
- The "Change date" link had a spoken name that did not contain its visible text.

## Not tested

- **Neon.** Nothing has run on the real database yet, because no `DATABASE_URL` has been set.
- **Two requests at exactly the same time.** The test database has one connection, so requests run one after the other. The tests cover a second request that arrives late. The row lock itself has not been under load.
- **Other browsers and real phones.** Only Edge at phone width was used.
- **Excel, Google Sheets and other spreadsheets.** The files were checked as text and not opened in those programs.
- **Speed with many users or years of history.** The largest test is an import of 2,000 rows.

## If browser tests time out

They need a computer that is not busy. While other programs used much of the processor, tests took about twice as long, on the Stage 3 code as well as on the new code. Close other programs, or run with fewer workers: `npm run test:e2e -- --workers=2`.
