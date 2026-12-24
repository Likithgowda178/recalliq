import type { Metadata } from "next";
import Link from "next/link";
import {
  CalendarCheck,
  ChartNoAxesColumn,
  Map,
  NotebookText,
  Shapes,
} from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { ProgressMeter } from "@/components/shared/progress-meter";
import { SectionCard } from "@/components/shared/section-card";
import { StackedBarChart } from "@/components/shared/stacked-bar-chart";
import { StatTile } from "@/components/shared/stat-tile";
import { Card } from "@/components/ui/card";
import {
  getAnalytics,
  REVISION_DAYS_SHOWN,
  WEEKS_SHOWN,
  type Analytics,
} from "@/features/analytics/service";
import {
  getPatternMastery,
  type PatternMastery,
} from "@/features/intelligence/service";
import { MistakeKinds } from "@/features/mistakes/components/mistake-statistics";
import {
  getMistakeStatistics,
  RECENT_DAYS,
  type MistakeStatistics,
} from "@/features/mistakes/service";
import { difficultyLabels } from "@/features/problems/types";
import { requireUserContext } from "@/lib/auth/session";
import { formatShortDay } from "@/lib/utils/dates";

export const metadata: Metadata = { title: "Analytics" };

const plural = (count: number, one: string) =>
  `${count} ${count === 1 ? one : `${one}s`}`;
const percent = (part: number, total: number) =>
  total ? `${Math.round((part / total) * 100)}%` : "0%";

export default async function AnalyticsPage() {
  const { db, user, today } = await requireUserContext();
  const [analytics, patterns, mistakes] = await Promise.all([
    getAnalytics(db, user.id, today),
    getPatternMastery(db, user.id, today),
    getMistakeStatistics(db, user.id, today),
  ]);
  const { totals, studyStreak, revisions } = analytics;

  if (totals.total === 0 && revisions.total === 0) {
    return (
      <>
        <Header />
        <Card>
          <EmptyState
            size="page"
            headingLevel={2}
            icon={ChartNoAxesColumn}
            title="Nothing to measure yet"
            description="Charts appear once you track your first problem."
            action={
              <>
                <ButtonLink href="/problems/new" size="lg">
                  Add problem
                </ButtonLink>
                <ButtonLink href="/problems/import" variant="outline" size="lg">
                  Import a list
                </ButtonLink>
              </>
            }
          />
        </Card>
      </>
    );
  }

  return (
    <>
      <Header />
      <dl className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatTile
          label="Tracked problems"
          value={totals.total}
          href="/problems"
        />
        <StatTile
          label="Solved"
          value={totals.solved}
          detail={`${percent(totals.solved, totals.total)} of all`}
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
          label="Study streak"
          value={plural(studyStreak.current, "day")}
          detail={`longest ${plural(studyStreak.longest, "day")}`}
        />
      </dl>
      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard
          title="Weekly activity"
          description={`The last ${WEEKS_SHOWN} weeks. Each bar starts on the Monday shown.`}
        >
          <StackedBarChart
            caption={`Problems solved, attempted and revised in each of the last ${WEEKS_SHOWN} weeks`}
            rowHeader="Week of"
            direction="vertical"
            parts={["solved", "attempted", "revised"]}
            rows={analytics.weeks.map(({ day, ...counts }) => ({
              label: formatShortDay(day),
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
            rows={analytics.byDifficulty.map(({ difficulty, ...counts }) => ({
              label: difficultyLabels[difficulty],
              ...counts,
            }))}
          />
        </SectionCard>
        <RevisionSection analytics={analytics} />
        <div className="grid min-w-0 content-start gap-4">
          <TopicsSection topics={analytics.byTopic} />
          <RoadmapsSection roadmaps={analytics.roadmaps} />
        </div>
        <PatternsSection patterns={patterns} />
        <MistakesSection mistakes={mistakes} />
      </div>
    </>
  );
}

function Header() {
  return (
    <PageHeader
      title="Analytics"
      description="Long-term trends from your own practice."
    />
  );
}

function RevisionSection({
  analytics: { revisions, revisionDays, revisionStreak },
}: {
  analytics: Analytics;
}) {
  if (revisions.total === 0) {
    return (
      <SectionCard title="Revision" className="self-start">
        <EmptyState
          icon={CalendarCheck}
          title="No revisions yet"
          description="Complete one in Daily Revision to see how well you remember."
          action={
            <ButtonLink href="/revision" variant="outline">
              Open Daily Revision
            </ButtonLink>
          }
        />
      </SectionCard>
    );
  }

  const rated = [
    { label: "Easy", count: revisions.easy },
    { label: "Needed hints", count: revisions.neededHints },
    { label: "Forgot", count: revisions.forgot },
  ];
  return (
    <SectionCard
      title="Revision"
      description={`The chart covers the last ${REVISION_DAYS_SHOWN} days. The numbers cover all your revisions.`}
      className="self-start"
    >
      <StackedBarChart
        caption={`Revisions on each of the last ${REVISION_DAYS_SHOWN} days by rating`}
        rowHeader="Day"
        direction="vertical"
        parts={["easy", "neededHints", "forgot"]}
        rows={revisionDays.map(({ day, ...counts }) => ({
          label: formatShortDay(day),
          ...counts,
        }))}
      />
      <dl className="mt-4 grid grid-cols-2 gap-3">
        <StatTile
          label="Success rate"
          value={percent(revisions.easy, revisions.total)}
          detail={`${revisions.easy} of ${revisions.total} rated Easy`}
        />
        <StatTile
          label="Done on time"
          value={percent(revisions.onTime, revisions.total)}
          detail="on the day they were due"
        />
        <StatTile
          label="Revision streak"
          value={plural(revisionStreak.current, "day")}
          detail={`longest ${plural(revisionStreak.longest, "day")}`}
        />
        <StatTile
          label="Revisions"
          value={revisions.total}
          href="/revision?view=history"
        />
      </dl>
      <h3 className="mt-5 mb-3 font-medium">All ratings</h3>
      <ul className="space-y-3">
        {rated.map(({ label, count }) => (
          <li key={label}>
            <ProgressMeter label={label} value={count} max={revisions.total} />
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

function TopicsSection({ topics }: { topics: Analytics["byTopic"] }) {
  if (topics.length === 0) return null;
  return (
    <SectionCard
      title="Topics"
      description="A problem with several topics counts in each of them."
    >
      <StackedBarChart
        caption="Problems by topic and status"
        rowHeader="Topic"
        direction="horizontal"
        labelWidth={128}
        parts={["solved", "attempted", "notStarted"]}
        rows={topics.map(({ name, total, solved, attempted }) => ({
          label: name,
          solved,
          attempted,
          notStarted: total - solved - attempted,
        }))}
      />
    </SectionCard>
  );
}

function PatternsSection({ patterns }: { patterns: PatternMastery }) {
  const scored = patterns
    .filter(({ assessment }) => assessment.score !== null)
    .sort((a, b) => b.assessment.score! - a.assessment.score!);
  return (
    <SectionCard
      title="Pattern mastery"
      description={`${scored.length} of ${patterns.length} patterns have enough practice for a score.`}
      action={
        <ButtonLink
          href="/preparation/pattern-mastery"
          variant="link"
          size="sm"
        >
          All patterns
        </ButtonLink>
      }
    >
      {scored.length ? (
        <ul className="space-y-4">
          {scored.map(({ slug, name, assessment }) => (
            <li key={slug} className="relative">
              <ProgressMeter label={name} value={assessment.score!} max={100} />
              <Link
                href={`/preparation/pattern-mastery/${slug}`}
                aria-label={`Show ${name}`}
                className="absolute -inset-1.5 rounded-md hover:bg-primary/5"
              />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={Shapes}
          title="No scores yet"
          description="A pattern gets a score after 3 solved and rated problems."
        />
      )}
    </SectionCard>
  );
}

function MistakesSection({ mistakes }: { mistakes: MistakeStatistics }) {
  return (
    <SectionCard
      title="Mistakes"
      description={
        mistakes.total
          ? `${plural(mistakes.total, "mistake")} by kind. Recent means the last ${RECENT_DAYS} days.`
          : undefined
      }
      action={
        <ButtonLink
          href="/preparation/mistake-journal"
          variant="link"
          size="sm"
        >
          Open journal
        </ButtonLink>
      }
    >
      {mistakes.total ? (
        <MistakeKinds byCategory={mistakes.byCategory} />
      ) : (
        <EmptyState
          icon={NotebookText}
          title="No mistakes recorded"
          description="Kinds of mistakes you record are compared here."
        />
      )}
    </SectionCard>
  );
}

function RoadmapsSection({ roadmaps }: { roadmaps: Analytics["roadmaps"] }) {
  return (
    <SectionCard title="Roadmap completion">
      {roadmaps.length ? (
        <ul className="space-y-4">
          {roadmaps.map(({ id, title, solved, total }) => (
            <li key={id} className="space-y-1.5">
              <ProgressMeter label={title} value={solved} max={total} />
              <p className="flex justify-between text-muted-foreground">
                {total ? Math.floor((solved / total) * 100) : 0}% complete
                <Link
                  href={`/roadmaps/${id}`}
                  aria-label={`Open ${title}`}
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  Open
                </Link>
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={Map}
          title="No roadmap started"
          description="Progress shows here once you follow a roadmap."
          action={
            <ButtonLink href="/roadmaps" variant="outline">
              Browse roadmaps
            </ButtonLink>
          }
        />
      )}
    </SectionCard>
  );
}
