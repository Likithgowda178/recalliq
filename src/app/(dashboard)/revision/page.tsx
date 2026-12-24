import type { Metadata } from "next";
import Link from "next/link";
import {
  Brain,
  CalendarCheck,
  CalendarClock,
  CircleCheck,
  History,
} from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { GuideLayout } from "@/components/shared/guide-layout";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { ProgressMeter } from "@/components/shared/progress-meter";
import { SectionCard } from "@/components/shared/section-card";
import { StatTile } from "@/components/shared/stat-tile";
import { StepsList } from "@/components/shared/steps-list";
import { Card, CardContent } from "@/components/ui/card";
import { GoalList } from "@/features/calendar/components/goal-list";
import { getCurrentGoals } from "@/features/calendar/service";
import { DifficultyBadge } from "@/features/problems/components/problem-badges";
import { firstParam, parsePage } from "@/features/problems/list-params";
import { HistoryList } from "@/features/revision/components/history-list";
import {
  RevisionViews,
  revisionViews,
  type RevisionView,
} from "@/features/revision/components/revision-views";
import { ScheduleButton } from "@/features/revision/components/schedule-button";
import { UrlPagination } from "@/features/revision/components/url-pagination";
import {
  getRevisionSummary,
  listHistory,
  listRevisions,
  REVISIONS_PAGE_SIZE,
} from "@/features/revision/service";
import { requireUserContext } from "@/lib/auth/session";
import { formatDay, type DayString } from "@/lib/utils/dates";

export const metadata: Metadata = { title: "Daily Revision" };

const steps = [
  {
    title: "Solve a problem",
    description: "Its first revision is scheduled when you mark it as solved.",
  },
  {
    title: "Try to recall it",
    description:
      "Recall mode keeps your notes hidden until you have had a go at it.",
  },
  {
    title: "Rate how it went",
    description:
      "Easy moves the next date further away. Needed hints brings it closer, and Forgot starts again from the first interval.",
  },
];

const emptyStates = {
  due: {
    icon: CalendarCheck,
    title: "Nothing due today",
    description: "Solved problems come back here on their revision date.",
  },
  overdue: {
    icon: CircleCheck,
    title: "Nothing overdue",
    description: "Revisions you miss wait here until you get to them.",
  },
  upcoming: {
    icon: CalendarClock,
    title: "Nothing scheduled",
    description: "Problems with a later revision date are listed here.",
  },
  history: {
    icon: History,
    title: "No revisions yet",
    description: "Every revision you complete is kept here.",
  },
};

export default async function RevisionPage({
  searchParams,
}: PageProps<"/revision">) {
  const { db, user, profile, today } = await requireUserContext();
  const params = await searchParams;
  const requested = firstParam(params.view);
  const view: RevisionView =
    revisionViews.find((option) => option === requested) ?? "due";
  const page = parsePage(params.page);

  const [summary, goals, list, history] = await Promise.all([
    getRevisionSummary(db, user.id, today),
    getCurrentGoals(db, user.id, today),
    view === "history" ? null : listRevisions(db, user.id, today, view, page),
    view === "history" ? listHistory(db, user.id, { page }) : null,
  ]);
  const shown = list ?? history!;
  const revisionGoals = goals.filter(({ kind }) => kind === "revise");

  return (
    <>
      <PageHeader
        title="Daily Revision"
        description="Revisit solved problems just before you would forget them."
        actions={
          summary.due ? (
            <ButtonLink href="/revision/recall" size="lg">
              <Brain aria-hidden="true" />
              Start revising
            </ButtonLink>
          ) : null
        }
      />
      <dl className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile
          label="Due"
          value={summary.due}
          detail="overdue included"
          href="/revision"
        />
        <StatTile
          label="Overdue"
          value={summary.overdue}
          href="/revision?view=overdue"
        />
        <StatTile
          label="Revised today"
          value={summary.doneToday}
          href="/revision?view=history"
        />
        <StatTile
          label="Revision streak"
          value={`${summary.streak} ${summary.streak === 1 ? "day" : "days"}`}
          detail={summary.streak ? undefined : "Revise one to start"}
        />
      </dl>
      <GuideLayout
        guide={
          <div className="grid gap-4">
            {summary.due + summary.doneToday ? (
              <SectionCard title="Today">
                <ProgressMeter
                  label={summary.due ? "Revisions done" : "All done for today"}
                  value={summary.doneToday}
                  max={summary.due + summary.doneToday}
                />
              </SectionCard>
            ) : null}
            <SectionCard
              title="Revision goals"
              action={
                <ButtonLink href="/calendar" variant="link" size="sm">
                  Open calendar
                </ButtonLink>
              }
            >
              {revisionGoals.length ? (
                <GoalList goals={revisionGoals} today={today} isCompact />
              ) : (
                <p className="text-muted-foreground">
                  The calendar shows which days have revisions, and you can set
                  a goal for a day or a week there.
                </p>
              )}
            </SectionCard>
            <SectionCard
              title="How revision works"
              action={
                <ButtonLink
                  href="/settings?tab=revision"
                  variant="link"
                  size="sm"
                >
                  Intervals
                </ButtonLink>
              }
            >
              <StepsList steps={steps} />
            </SectionCard>
          </div>
        }
      >
        <div className="space-y-3">
          {summary.unscheduled ? (
            <Notice>
              <p>
                {summary.unscheduled === 1
                  ? "1 solved problem has"
                  : `${summary.unscheduled} solved problems have`}{" "}
                no revision date.
              </p>
              <div className="mt-2">
                <ScheduleButton
                  count={summary.unscheduled}
                  perDay={profile.dailyTarget}
                />
              </div>
            </Notice>
          ) : null}
          <RevisionViews
            current={view}
            counts={{
              due: summary.due,
              overdue: summary.overdue,
              upcoming: summary.upcoming,
            }}
          />
          <Card>
            {shown.items.length === 0 ? (
              <EmptyState
                size="page"
                headingLevel={2}
                {...emptyStates[view]}
                action={
                  <ButtonLink href="/problems" variant="outline" size="lg">
                    Go to problems
                  </ButtonLink>
                }
              />
            ) : (
              <CardContent>
                {history ? (
                  <HistoryList entries={history.items} />
                ) : (
                  <RevisionList items={list!.items} today={today} />
                )}
              </CardContent>
            )}
          </Card>
          <UrlPagination
            page={shown.page}
            pageSize={REVISIONS_PAGE_SIZE}
            totalItems={shown.total}
          />
        </div>
      </GuideLayout>
    </>
  );
}

function RevisionList({
  items,
  today,
}: {
  items: Awaited<ReturnType<typeof listRevisions>>["items"];
  today: DayString;
}) {
  return (
    <ul className="divide-y">
      {items.map(({ id, title, difficulty, reviseOn }) => {
        const isOverdue = reviseOn < today;
        return (
          <li
            key={id}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0"
          >
            <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
              <Link
                href={`/problems/${id}`}
                className="font-medium break-words underline-offset-4 hover:underline"
              >
                {title}
              </Link>
              <p
                className={
                  isOverdue ? "text-destructive" : "text-muted-foreground"
                }
              >
                {reviseOn === today
                  ? "Today"
                  : `${isOverdue ? "Overdue since " : ""}${formatDay(reviseOn)}`}
              </p>
            </div>
            <DifficultyBadge difficulty={difficulty} />
            <div className="ml-auto flex gap-2 sm:ml-0">
              <ButtonLink
                href={`/problems/${id}/edit`}
                variant="ghost"
                aria-label={`Change date for ${title}`}
              >
                Change date
              </ButtonLink>
              {reviseOn <= today ? (
                <ButtonLink
                  href={`/revision/recall?problem=${id}`}
                  variant="outline"
                  aria-label={`Revise ${title}`}
                >
                  Revise
                </ButtonLink>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
