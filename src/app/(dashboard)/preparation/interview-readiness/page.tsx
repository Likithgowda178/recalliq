import type { Metadata } from "next";
import Link from "next/link";

import { ButtonLink } from "@/components/shared/button-link";
import { GuideLayout } from "@/components/shared/guide-layout";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { ProgressMeter } from "@/components/shared/progress-meter";
import { SectionCard } from "@/components/shared/section-card";
import { LevelBadge } from "@/features/intelligence/components/level-badge";
import {
  readinessComponentLabels,
  readinessComponents,
  readinessRules,
  type Readiness,
  type ReadinessArea,
} from "@/features/intelligence/readiness";
import { getInterviewReadiness } from "@/features/intelligence/service";
import { requireUserContext } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Interview Readiness" };

const LINK = "font-medium underline-offset-4 hover:underline";
const patternHref = (slug: string) => `/preparation/pattern-mastery/${slug}`;
const topicHref = (slug: string) => `/problems?topic=${slug}`;

export default async function InterviewReadinessPage() {
  const { db, user, today } = await requireUserContext();
  const readiness = await getInterviewReadiness(db, user.id, today);
  const { requirements, result, topics, patterns, weakAreas } = readiness;

  return (
    <>
      <PageHeader
        title="Interview Readiness"
        description="How much of a balanced preparation you have done, based on your own practice."
      />
      <GuideLayout guide={<ReadinessGuide />}>
        <div className="space-y-4">
          <Notice>
            This score describes your practice in this app. It does not predict
            or guarantee how an interview goes.
          </Notice>
          {result ? (
            <Score result={result} />
          ) : (
            <SectionCard
              title="Not enough practice for a score yet"
              description="A score from only a few problems would mislead you. It appears once all of these are complete."
            >
              <div className="space-y-4">
                {requirements.map(({ label, value, target }) => (
                  <ProgressMeter
                    key={label}
                    label={label}
                    value={Math.min(value, target)}
                    max={target}
                  />
                ))}
              </div>
            </SectionCard>
          )}
          <SectionCard
            title="Weak areas"
            description="Patterns and topics with a mastery score below 50."
          >
            {weakAreas.length ? (
              <ul className="divide-y">
                {weakAreas.map(({ kind, slug, name, score }) => (
                  <li
                    key={`${kind}-${slug}`}
                    className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0"
                  >
                    <span>
                      <Link
                        href={
                          kind === "pattern"
                            ? patternHref(slug)
                            : topicHref(slug)
                        }
                        className={LINK}
                      >
                        {name}
                      </Link>{" "}
                      <span className="text-muted-foreground">({kind})</span>
                    </span>
                    <span className="tabular-nums">{score} of 100</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground">
                None of the areas with a score is weak. Areas without enough
                practice have no score, and they are listed below.
              </p>
            )}
          </SectionCard>
          <div className="grid items-start gap-4 md:grid-cols-2">
            <AreaCard title="By topic" areas={topics} href={topicHref} />
            <AreaCard title="By pattern" areas={patterns} href={patternHref} />
          </div>
        </div>
      </GuideLayout>
    </>
  );
}

function Score({ result }: { result: NonNullable<Readiness["result"]> }) {
  return (
    <>
      <SectionCard title="Your readiness">
        <p>
          <span className="text-4xl font-semibold tracking-tight">
            {result.score}
          </span>{" "}
          <span className="text-muted-foreground">of 100</span>
        </p>
        <p className="mb-5 font-medium">{result.label}</p>
        <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {result.components.map(({ id, score, weight }) => (
            <li key={id}>
              <ProgressMeter
                label={readinessComponentLabels[id].label}
                value={score}
                max={100}
              />
              <p className="mt-1 text-muted-foreground">
                {weight}% of the score
              </p>
            </li>
          ))}
        </ul>
      </SectionCard>
      {result.priorities.length ? (
        <SectionCard
          title="What to work on first"
          description="The parts that can still add the most to your score."
        >
          <ol className="divide-y">
            {result.priorities.map(({ id, title, text, href, link, gain }) => (
              <li
                key={id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1 basis-60">
                  <p className="font-medium">{title}</p>
                  <p className="text-muted-foreground">
                    {text} Up to {gain} more {gain === 1 ? "point" : "points"}.
                  </p>
                </div>
                <ButtonLink href={href} variant="outline">
                  {link}
                </ButtonLink>
              </li>
            ))}
          </ol>
        </SectionCard>
      ) : null}
    </>
  );
}

function AreaCard({
  title,
  areas,
  href,
}: {
  title: string;
  areas: ReadinessArea[];
  href: (slug: string) => string;
}) {
  return (
    <SectionCard title={title}>
      <ul className="divide-y">
        {areas.map(({ slug, name, assessment }) => (
          <li
            key={slug}
            className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
          >
            <span className="min-w-0">
              <Link href={href(slug)} className={LINK}>
                {name}
              </Link>
              <span className="block text-muted-foreground">
                {assessment.solved} solved
                {assessment.score === null ? "" : `, score ${assessment.score}`}
              </span>
            </span>
            <LevelBadge level={assessment.level} />
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

function ReadinessGuide() {
  return (
    <SectionCard title="How the score works">
      <div className="space-y-4">
        <p>
          Six parts of your practice are each rated from 0 to 100 and added up
          by their share. The same practice always gives the same score, and no
          AI is involved.
        </p>
        <dl className="space-y-3">
          {readinessComponents.map((id) => (
            <div key={id}>
              <dt className="flex justify-between gap-3 font-medium">
                {readinessComponentLabels[id].label}
                <span className="tabular-nums">
                  {readinessRules.weights[id]}%
                </span>
              </dt>
              <dd className="mt-0.5 text-pretty text-muted-foreground">
                {readinessComponentLabels[id].description}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </SectionCard>
  );
}
