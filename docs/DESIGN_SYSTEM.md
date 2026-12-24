# Design system

Run `npm run dev` and open http://localhost:3000/design-system to see the shared components with sample content. Production builds do not serve that page.

## Tokens

All tokens are CSS variables in `src/app/globals.css`. Light values are in `:root`, dark values in `.dark`. Use the Tailwind names below and never a fixed colour.

| Purpose              | Names                                                         |
| -------------------- | ------------------------------------------------------------- |
| Surfaces             | `background`, `card`, `popover`, `muted`, `accent`, `sidebar` |
| Text                 | `foreground`, `muted-foreground`                              |
| Main action and link | `primary`                                                     |
| Status               | `success`, `warning`, `info`, `destructive`                   |
| Lines and focus      | `border`, `input`, `ring`                                     |
| Type                 | `text-page-title`, `text-section-title`                       |
| Width                | `max-w-page`, `max-w-reading`, `max-w-auth`                   |
| Page side padding    | `px-page`                                                     |

Status colours always come with a word or an icon, so meaning never depends on colour alone.

`chart-1`, `chart-2` and `chart-3` mean solved, attempted and not started in every chart. The first two were checked for colour blindness and contrast in both themes. `chart-4` means revised. `rating-easy`, `rating-hints` and `rating-forgot` are shades of it. They passed the same checks. A chart needs a legend for two or more series, and a table for screen readers. `StackedBarChart` has both.

## Components

`src/components/ui` holds shadcn/ui primitives: button, input, select, dialog, dropdown menu, tabs, card, badge, skeleton, table and others. `src/components/shared` builds on them:

| Component                      | Use it for                                                                                             |
| ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `PageHeader`                   | The title of every app page                                                                            |
| `SectionCard`                  | A titled block of content                                                                              |
| `GuideLayout`, `StepsList`     | Main content with a short explanation beside it                                                        |
| `ButtonLink`                   | A link that looks like a button                                                                        |
| `EmptyState`                   | No records yet, or no search results                                                                   |
| `LoadingState`, `PageSkeleton` | Waiting for a section, or for a page                                                                   |
| `ErrorState`                   | A failed load, with an optional retry                                                                  |
| `ConfirmDialog`                | Confirming an action that is hard to undo                                                              |
| `DataTable`                    | Sortable, paginated rows, with a list layout for phones. Pass `server` when the server sorts and pages |
| `PaginationBar`                | Page controls outside `DataTable`                                                                      |
| `SearchBar`, `FilterPanel`     | Narrowing a list                                                                                       |
| `ProgressMeter`                | Completed work out of a total                                                                          |
| `StackedBarChart`              | A count split into parts, by day or by name                                                            |
| `ScoreLineChart`               | A score out of 100 over time, with a table for screen readers                                          |
| `BarList`                      | A few counts compared with each other                                                                  |
| `OptionCards`                  | One choice from a few, with descriptions                                                               |
| `Notice`                       | Neutral information next to the content it applies to                                                  |
| `ThemeSelector`                | Light, dark or system theme                                                                            |

For toasts, call `toast.success()` or `toast.error()` from `sonner`. The app layout already renders the toaster.

## Layout

| Width            | Navigation                                |
| ---------------- | ----------------------------------------- |
| Below 768px      | Drawer, opened from the header            |
| 768px to 1023px  | Icon sidebar that can be opened           |
| 1024px and wider | Full sidebar that can be reduced to icons |

Ctrl+B (Cmd+B on a Mac) toggles the navigation. A sidebar choice is saved in the browser.

## Rules

- Each page has one `h1`, from `PageHeader`.
- Do not show sample numbers or records in the product. Use `EmptyState`.
- Say plainly when something is not available yet. Do not add buttons that do nothing.
- Add a page to `src/config/navigation.ts` to give it a sidebar link and breadcrumbs.
