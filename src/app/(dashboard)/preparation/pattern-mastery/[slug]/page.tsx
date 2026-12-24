import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListChecks } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { GuideLayout } from "@/components/shared/guide-layout";
import { PageHeader } from "@/components/shared/page-header";
import { ProgressMeter } from "@/components/shared/progress-meter";
import { ScoreLineChart } from "@/components/shared/score-line-chart";
import { SectionCard } from "@/components/shared/section-card";
import { LevelBadge } from "@/features/intelligence/components/level-badge";
import { MasteryGuide } from "@/features/intelligence/components/mastery-guide";
import {
  getImprovements,
  getMissingData,
  masteryComponentLabels,
  masteryComponents,
  masteryRules,
} from "@/features/intelligence/mastery";
import { getPattern, HISTORY_WEEKS } from "@/features/intelligence/service";
import type { PracticeProblem } from "@/features/intelligence/types";
import { DifficultyBadge } from "@/features/problems/components/problem-badges";
import { solveMethodLabels, statusLabels } from "@/features/problems/types";
import { confidenceLabels } from "@/features/revision/types";
import { requireUserContext } from "@/lib/auth/session";
import { formatShortDay } from "@/lib/utils/dates";

export const metadata: Metadata = { title: "Pattern" };

/** The most recent problems. More would make the page hard to use. */
const PROBLEM_LIMIT = 30;

export default async function PatternPage({
  params,
}: PageProps<"/preparation/pattern-mastery/[slug]">) {
  const { db, user, today } = await requireUserContext();
  const { slug } = await params;
  const pattern = await getPattern(db, user.id, slug, today);
  if (!pattern) notFound();

  const { assessment, history } = pattern;
  const improvements = getImprovements(assessment);
  const scoredWeeks = history.filter(({ score }) => score !== null).length;
  const lastDay = ({ solvedOn, attemptedOn }: PracticeProblem) =>
    solvedOn ?? attemptedOn ?? "";
  const practised = pattern.problems
    .filter(({ status }) => status !== "not_started")
    .sort((a, b) => lastDay(b).localeCompare(lastDay(a)));

  return (
    <>
      <PageHeader
        title={pattern.name}
        description={pattern.description}
        actions={
          <ButtonLink
            href={`/preparation/similar-problems?pattern=${slug}`}
            size="lg"
          >
            Find problems to practise
          </ButtonLink>
        }
      />
      <GuideLayout guide={<MasteryGuide />}>
        <div className="space-y-4">
          <SectionCard
            title="Your score"
            action={<LevelBadge level={assessment.level} />}
          >
            {assessment.score === null ? (
              <p>{getMissingData(assessment)}</p>
            ) : (
              <>
                <p className="mb-4">
                  <span className="text-3xl font-semibold tracking-tight">
                    {assessment.score}
                  </span>{" "}
                  <span className="text-muted-foreground">of 100</span>
                </p>
                <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                  {masteryComponents.map((id) => {
                    const value = assessment.components[id];
                    const { label } = masteryComponentLabels[id];
                    return (
                      <li key={id}>
                        {value === null ? (
                          <div className="flex justify-between gap-3">
                            <span className="font-medium">{label}</span>
                            <span className="text-muted-foreground">
                              No data yet
                            </span>
                          </div>
                        ) : (
                          <ProgressMeter
                            label={label}
                            value={Math.round(value * 100)}
                            max={100}
                          />
                        )}
                        <p className="mt-1 text-muted-foreground">
                          {masteryRules.weights[id]}% of the score
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </SectionCard>
          {improvements.length ? (
            <SectionCard title="What would help most">
              <ul className="space-y-3">
                {improvements.map(({ id, text }) => (
                  <li key={id}>
                    <p className="font-medium">
                      {masteryComponentLabels[id].label}
                    </p>
                    <p className="text-muted-foreground">{text}</p>
                  </li>
                ))}
              </ul>
            </SectionCard>
          ) : null}
          {assessment.score !== null ? (
            <SectionCard
              title="Progress"
              description={`Your score at the end of each of the last ${HISTORY_WEEKS} weeks.`}
            >
              {scoredWeeks > 1 ? (
                <ScoreLineChart
                  caption={`Score for ${pattern.name} over the last ${HISTORY_WEEKS} weeks`}
                  rowHeader="Day"
                  rows={history.map(({ day, score }) => ({
                    label: formatShortDay(day),
                    score,
                  }))}
                />
              ) : (
                <p className="text-muted-foreground">
                  Your first score is less than a week old. Come back next week
                  to see how it changes.
                </p>
              )}
            </SectionCard>
          ) : null}
          <SectionCard
            title="Your problems"
            description={
              practised.length > PROBLEM_LIMIT
                ? `The latest ${PROBLEM_LIMIT} of ${practised.length}.`
                : undefined
            }
          >
            {practised.length ? (
              <ul className="divide-y">
                {practised.slice(0, PROBLEM_LIMIT).map((problem) => (
                  <li
                    key={problem.id}
                    className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/problems/${problem.id}`}
                        className="font-medium break-words underline-offset-4 hover:underline"
                      >
                        {problem.title}
                      </Link>
                      <p className="text-muted-foreground">
                        {describe(problem)}
                      </p>
                    </div>
                    <DifficultyBadge difficulty={problem.difficulty} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={ListChecks}
                title="You have not tried this pattern yet"
                description="Problems you attempt or solve with it are listed here."
              />
            )}
          </SectionCard>
        </div>
      </GuideLayout>
    </>
  );
}

function describe({ status, solvedHow, attempts, revisions }: PracticeProblem) {
  const latest = revisions.at(-1);
  return [
    status === "solved" && solvedHow
      ? `Solved: ${solveMethodLabels[solvedHow].toLowerCase()}`
      : statusLabels[status],
    attempts ? `${attempts} ${attempts === 1 ? "attempt" : "attempts"}` : null,
    latest ? `last revision: ${confidenceLabels[latest.confidence]}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
