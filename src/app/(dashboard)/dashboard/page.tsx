import type { Metadata } from "next";
import Link from "next/link";
import { formatDistance } from "date-fns";
import { Flag, ListChecks, Map, NotebookPen, Plus } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { ProgressMeter } from "@/components/shared/progress-meter";
import { SectionCard } from "@/components/shared/section-card";
import { StackedBarChart } from "@/components/shared/stacked-bar-chart";
import { StatTile } from "@/components/shared/stat-tile";
import { Card } from "@/components/ui/card";
import { GoalList } from "@/features/calendar/components/goal-list";
import { getCurrentGoals } from "@/features/calendar/service";
import {
  getDashboard,
  type Dashboard,
  type RecentActivity,
} from "@/features/dashboard/service";
import { PreparationCard } from "@/features/intelligence/components/preparation-card";
import { getInterviewReadiness } from "@/features/intelligence/service";
import { getMistakeStatistics } from "@/features/mistakes/service";
import { difficultyLabels } from "@/features/problems/types";
import { requireUserContext } from "@/lib/auth/session";
import { formatWeekday } from "@/lib/utils/dates";

export const metadata: Metadata = { title: "Dashboard" };

const TOPIC_LIMIT = 8;
const ROADMAP_LIMIT = 3;

const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

export default async function DashboardPage() {
  const { db, user, profile, today } = await requireUserContext();
  const [dashboard, goals, readiness, mistakes] = await Promise.all([
    getDashboard(db, user.id, today),
    getCurrentGoals(db, user.id, today),
    getInterviewReadiness(db, user.id, today),
    getMistakeStatistics(db, user.id, today),
  ]);
  const { totals, streak, solvedToday, revisedToday } = dashboard;

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="What to work on today, and where you left off."
        actions={
          <ButtonLink href="/problems/new" size="lg">
            <Plus aria-hidden="true" />
            Add problem
          </ButtonLink>
        }
      />
      {totals.total === 0 ? (
        <Card className="mb-4">
          <EmptyState
            size="page"
            headingLevel={2}
            icon={ListChecks}
            title="Your numbers start with your first problem"
            description="Follow a roadmap, or add a problem you are working on."
            action={
              <>
                <ButtonLink href="/roadmaps" size="lg">
                  Browse roadmaps
                </ButtonLink>
                <ButtonLink href="/problems/new" variant="outline" size="lg">
                  Add problem
                </ButtonLink>
              </>
            }
          />
        </Card>
      ) : (
        <>
          <dl className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <StatTile
              label="Solved"
              value={totals.solved}
              detail={`of ${plural(totals.total, "problem")}`}
              href="/problems?status=solved"
            />
            <StatTile
              label="Attempted"
              value={totals.attempted}
              detail="not solved yet"
              href="/problems?status=attempted"
            />
            <StatTile
              label="Unsolved"
              value={totals.unsolved}
              detail="attempted included"
              href="/problems?status=not_started,attempted"
            />
            <StatTile
              label="To revise today"
              value={totals.dueToday}
              detail={`${revisedToday} done today`}
              href="/revision"
            />
            <StatTile
              label="Overdue revisions"
              value={totals.overdue}
              href="/revision?view=overdue"
            />
            <StatTile
              label="Current streak"
              value={plural(streak, "day")}
              detail={
                streak > 0 ? "with practice" : "Solve or revise one to start"
              }
            />
          </dl>
          <div className="mb-4 grid gap-4 lg:grid-cols-2">
            <SectionCard
              title="Last 7 days"
              description="What you solved, first attempted or revised each day."
              action={
                <ButtonLink href="/analytics" variant="link" size="sm">
                  All analytics
                </ButtonLink>
              }
            >
              <StackedBarChart
                caption="Problems solved, attempted and revised in the last 7 days"
                rowHeader="Day"
                direction="vertical"
                parts={["solved", "attempted", "revised"]}
                rows={dashboard.week.map(({ day, ...counts }) => ({
                  label: formatWeekday(day),
                  ...counts,
                }))}
              />
            </SectionCard>
            <SectionCard
              title="Difficulty"
              description="All the problems in your list."
            >
              <StackedBarChart
                caption="Problems by difficulty and status"
                rowHeader="Difficulty"
                direction="horizontal"
                parts={["solved", "attempted", "notStarted"]}
                rows={dashboard.byDifficulty.map(
                  ({ difficulty, ...counts }) => ({
                    label: difficultyLabels[difficulty],
                    ...counts,
                  }),
                )}
              />
            </SectionCard>
          </div>
        </>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="grid min-w-0 gap-4">
          <SectionCard
            title="Today's target"
            action={
              <ButtonLink href="/settings" variant="link" size="sm">
                Change target
              </ButtonLink>
            }
          >
            <ProgressMeter
              label={
                solvedToday >= profile.dailyTarget
                  ? "Target reached"
                  : "Problems solved today"
              }
              value={solvedToday}
              max={profile.dailyTarget}
            />
          </SectionCard>
          <SectionCard
            title="Goals for today and this week"
            action={
              <ButtonLink href="/calendar" variant="link" size="sm">
                Open calendar
              </ButtonLink>
            }
          >
            {goals.length ? (
              <GoalList goals={goals} today={today} isCompact />
            ) : (
              <EmptyState
                icon={Flag}
                title="No goals set"
                description="Plan problems and revisions for a day or a week in the calendar."
              />
            )}
          </SectionCard>
          <RoadmapsCard roadmaps={dashboard.roadmaps} />
        </div>
        <div className="grid min-w-0 gap-4">
          <PreparationCard readiness={readiness} mistakes={mistakes} />
          {dashboard.byTopic.length ? (
            <TopicsCard topics={dashboard.byTopic} />
          ) : null}
          <ActivityCard recent={dashboard.recent} now={new Date()} />
        </div>
      </div>
    </>
  );
}

function RoadmapsCard({ roadmaps }: Pick<Dashboard, "roadmaps">) {
  return (
    <SectionCard
      title="Your roadmaps"
      action={
        <ButtonLink href="/roadmaps" variant="link" size="sm">
          Open roadmaps
        </ButtonLink>
      }
    >
      {roadmaps.length ? (
        <ul className="space-y-4">
          {roadmaps
            .slice(0, ROADMAP_LIMIT)
            .map(({ id, title, solved, total }) => (
              <li key={id} className="space-y-1.5">
                <ProgressMeter label={title} value={solved} max={total} />
                <p className="flex items-center justify-between text-muted-foreground">
                  {total ? Math.floor((solved / total) * 100) : 0}% complete
                  <Link
                    href={`/roadmaps/${id}`}
                    aria-label={`Continue ${title}`}
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Continue
                  </Link>
                </p>
              </li>
            ))}
        </ul>
      ) : (
        <EmptyState
          icon={Map}
          title="No roadmap started"
          description="Your progress will show here once you follow a roadmap."
        />
      )}
    </SectionCard>
  );
}

function TopicsCard({ topics }: { topics: Dashboard["byTopic"] }) {
  return (
    <SectionCard
      title="Topics"
      description={
        topics.length > TOPIC_LIMIT
          ? `Solved problems in your ${TOPIC_LIMIT} largest topics.`
          : "Solved problems in each topic."
      }
    >
      <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {topics.slice(0, TOPIC_LIMIT).map(({ slug, name, solved, total }) => (
          <li key={slug} className="relative">
            <ProgressMeter label={name} value={solved} max={total} />
            <Link
              href={`/problems?topic=${slug}`}
              aria-label={`Show problems about ${name}`}
              className="absolute -inset-1.5 rounded-md hover:bg-primary/5"
            />
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

const activityLabels: Record<RecentActivity["kind"], string> = {
  added: "Added",
  attempted: "Attempted",
  solved: "Solved",
  revised: "Revised",
  note: "Wrote a note",
  ai_note: "Saved AI notes",
};

const activityPaths: Partial<Record<RecentActivity["kind"], string>> = {
  note: "/notes",
  ai_note: "/ai-studio",
};

function ActivityCard({
  recent,
  now,
}: Pick<Dashboard, "recent"> & { now: Date }) {
  return (
    <SectionCard title="Recent activity">
      {recent.length ? (
        <ul className="divide-y">
          {recent.map(({ kind, id, title, at }) => (
            <li
              key={`${kind}-${id}-${at.getTime()}`}
              className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
            >
              <span className="min-w-0 break-words">
                <span className="text-muted-foreground">
                  {activityLabels[kind]}:{" "}
                </span>
                <Link
                  href={`${activityPaths[kind] ?? "/problems"}/${id}`}
                  className="font-medium underline-offset-4 hover:underline"
                >
                  {title}
                </Link>
              </span>
              <time
                dateTime={at.toISOString()}
                className="shrink-0 text-muted-foreground"
              >
                {formatDistance(at, now, { addSuffix: true })}
              </time>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={NotebookPen}
          title="Nothing yet"
          description="Problems you add or solve and notes you write will show here."
        />
      )}
    </SectionCard>
  );
}
