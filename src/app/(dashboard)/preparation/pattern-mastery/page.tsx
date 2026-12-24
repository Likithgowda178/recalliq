import type { Metadata } from "next";
import Link from "next/link";
import { Shapes } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { GuideLayout } from "@/components/shared/guide-layout";
import { PageHeader } from "@/components/shared/page-header";
import { ProgressMeter } from "@/components/shared/progress-meter";
import { StatTile } from "@/components/shared/stat-tile";
import { Card } from "@/components/ui/card";
import { LevelBadge } from "@/features/intelligence/components/level-badge";
import { MasteryGuide } from "@/features/intelligence/components/mastery-guide";
import { getMissingData } from "@/features/intelligence/mastery";
import {
  getPatternMastery,
  type PatternMastery,
} from "@/features/intelligence/service";
import type { MasteryLevel } from "@/features/intelligence/types";
import { requireUserContext } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Pattern Mastery" };

export default async function PatternMasteryPage() {
  const { db, user, today } = await requireUserContext();
  const patterns = await getPatternMastery(db, user.id, today);
  const scored = patterns
    .filter(({ assessment }) => assessment.score !== null)
    .sort((a, b) => a.assessment.score! - b.assessment.score!);
  const unscored = patterns.filter(
    ({ assessment }) => assessment.score === null,
  );
  const count = (level: MasteryLevel) =>
    scored.filter(({ assessment }) => assessment.level === level).length;

  return (
    <>
      <PageHeader
        title="Pattern Mastery"
        description="How well you know the patterns behind interview problems, judged by your own practice."
      />
      <GuideLayout guide={<MasteryGuide />}>
        <div className="space-y-6">
          {scored.length ? (
            <>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatTile label="Strong" value={count("strong")} />
                <StatTile label="Improving" value={count("improving")} />
                <StatTile label="Weak" value={count("weak")} />
                <StatTile label="No score yet" value={unscored.length} />
              </dl>
              <PatternList
                id="scored"
                title="Your scores"
                description="The pattern that needs the most work comes first."
                patterns={scored}
              />
            </>
          ) : (
            <Card>
              <EmptyState
                size="page"
                headingLevel={2}
                icon={Shapes}
                title="No scores yet"
                description="Solve 3 problems with the same pattern, and record how you solved them or revise them. Then the pattern gets a score."
                action={
                  <ButtonLink href="/preparation/similar-problems" size="lg">
                    Find a problem
                  </ButtonLink>
                }
              />
            </Card>
          )}
          {unscored.length ? (
            <PatternList
              id="unscored"
              title={scored.length ? "Not enough practice yet" : "All patterns"}
              patterns={unscored}
            />
          ) : null}
        </div>
      </GuideLayout>
    </>
  );
}

function PatternList({
  id,
  title,
  description,
  patterns,
}: {
  id: string;
  title: string;
  description?: string;
  patterns: PatternMastery;
}) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-section-title">
        {title}
      </h2>
      {description ? (
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      ) : null}
      <ul className="mt-3 grid gap-3 md:grid-cols-2">
        {patterns.map((pattern) => (
          <PatternCard key={pattern.slug} pattern={pattern} />
        ))}
      </ul>
    </section>
  );
}

function PatternCard({ pattern }: { pattern: PatternMastery[number] }) {
  const { slug, name, description, assessment, earlierScore } = pattern;
  const { score, level, solved, attempted } = assessment;
  const change =
    score === null || earlierScore === null ? null : score - earlierScore;

  return (
    <li className="relative flex min-w-0 flex-col rounded-xl border bg-card p-4 text-sm transition-colors hover:border-primary/50">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-medium">
          <Link
            href={`/preparation/pattern-mastery/${slug}`}
            className="after:absolute after:inset-0"
          >
            {name}
          </Link>
        </h3>
        <LevelBadge level={level} />
      </div>
      <p className="mt-1 mb-3 text-pretty text-muted-foreground">
        {description}
      </p>
      <div className="mt-auto">
        {score === null ? (
          <p>{getMissingData(assessment)}</p>
        ) : (
          <ProgressMeter label="Score" value={score} max={100} />
        )}
        <p className="mt-2 text-muted-foreground">
          {[
            `${solved} solved`,
            attempted ? `${attempted} not finished` : null,
            change === null
              ? null
              : change === 0
                ? "same as 4 weeks ago"
                : `${change > 0 ? "up" : "down"} ${Math.abs(change)} in 4 weeks`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
    </li>
  );
}
