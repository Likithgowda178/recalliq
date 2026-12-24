import type { Metadata } from "next";
import { Layers, SearchX } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { EmptyState } from "@/components/shared/empty-state";
import { GuideLayout } from "@/components/shared/guide-layout";
import { Notice } from "@/components/shared/notice";
import { PageHeader } from "@/components/shared/page-header";
import { SectionCard } from "@/components/shared/section-card";
import { Card } from "@/components/ui/card";
import { RecommendationList } from "@/features/intelligence/components/recommendation-items";
import { SimilarFilters } from "@/features/intelligence/components/similar-filters";
import {
  parseSimilarParams,
  type SimilarParams,
} from "@/features/intelligence/list-params";
import { nameOf } from "@/features/intelligence/patterns";
import {
  MIN_SOLVED_FOR_PERSONAL,
  pickBatch,
  recommendationWeights,
} from "@/features/intelligence/recommendations";
import {
  getRecommendations,
  type Recommendations,
} from "@/features/intelligence/service";
import { requireUserContext } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Similar Problems" };

const PATH = "/preparation/similar-problems";

const titles: Record<Recommendations["mode"], string> = {
  similar: "Closest matches",
  personal: "Recommended for you",
  starter: "Good problems to start with",
};

export default async function SimilarProblemsPage({
  searchParams,
}: PageProps<"/preparation/similar-problems">) {
  const { db, user, today } = await requireUserContext();
  const params = parseSimilarParams(await searchParams);
  const result = await getRecommendations(db, user.id, today, {
    problemId: params.problem || undefined,
    difficulty: params.difficulty || undefined,
    topic: params.topic || undefined,
    pattern: params.pattern || undefined,
    roadmapId: params.roadmap || undefined,
    weakOnly: params.weakOnly,
    includeSolved: params.includeSolved,
  });

  return (
    <>
      <PageHeader
        title="Similar Problems"
        description="What to practise next, and the reason for each suggestion."
      />
      <GuideLayout guide={<WeightsGuide />}>
        {result ? (
          <Results result={result} params={params} />
        ) : (
          <Card>
            <EmptyState
              size="page"
              headingLevel={2}
              icon={SearchX}
              title="This problem no longer exists"
              description="It may have been deleted."
              action={
                <ButtonLink href={PATH} size="lg">
                  See other suggestions
                </ButtonLink>
              }
            />
          </Card>
        )}
      </GuideLayout>
    </>
  );
}

function Results({
  result,
  params,
}: {
  result: Recommendations;
  params: SimilarParams;
}) {
  const { mode, anchor, items, solvedCount, weakPatterns, topics } = result;
  const { items: shown, batch, batchCount } = pickBatch(items, params.batch);
  const hasNoWeakPattern = params.weakOnly && weakPatterns.length === 0;

  return (
    <div className="space-y-4">
      <SimilarFilters
        params={{ ...params, batch }}
        anchorTitle={anchor?.title ?? null}
        roadmapTitle={result.roadmapTitle}
        topics={topics}
        patterns={result.patterns}
        batchCount={batchCount}
      />
      {mode === "starter" ? (
        <Notice>
          These are not based on your practice yet. You have solved{" "}
          {solvedCount} of the {MIN_SOLVED_FOR_PERSONAL} problems needed for
          that. Until then you see easier problems from well-known lists.
        </Notice>
      ) : null}
      {shown.length ? (
        <section aria-labelledby="suggestions">
          <h2 id="suggestions" className="text-section-title">
            {titles[mode]}
          </h2>
          <p
            className="mt-0.5 mb-3 text-sm text-muted-foreground"
            aria-live="polite"
          >
            {items.length}{" "}
            {items.length === 1 ? "problem fits" : "problems fit"}
            {batchCount > 1
              ? `. This is set ${batch + 1} of ${batchCount}`
              : ""}
            .
          </p>
          <RecommendationList
            items={shown}
            showMatch={mode !== "starter"}
            topicName={nameOf(topics)}
          />
        </section>
      ) : (
        <Card>
          <EmptyState
            size="page"
            headingLevel={2}
            icon={Layers}
            title={
              hasNoWeakPattern
                ? "No weak patterns"
                : "Nothing fits these filters"
            }
            description={
              hasNoWeakPattern
                ? "None of your patterns has a score below 50. Patterns without enough practice have no score, so they are not called weak."
                : "Remove a filter, or include problems you have solved."
            }
            action={
              <ButtonLink
                href={anchor ? `${PATH}?problem=${anchor.id}` : PATH}
                variant="outline"
                size="lg"
              >
                Clear filters
              </ButtonLink>
            }
          />
        </Card>
      )}
    </div>
  );
}

function WeightsGuide() {
  const weights = recommendationWeights;
  const parts = [
    ["Shared patterns", weights.sharedPatterns],
    ["Shared topics", weights.sharedTopics],
    ["Uses one of your weak patterns", weights.weakPattern],
    ["Pattern or topic of recent mistakes", weights.mistakes],
    ["Suitable difficulty", weights.difficulty],
    ["In a roadmap you follow", weights.followedRoadmap],
    ["Started, not solved", weights.started],
  ] as const;

  return (
    <SectionCard title="How problems are chosen">
      <div className="space-y-4">
        <p>
          Each problem gets points for what it has in common with the problem
          you chose, or with the last ones you solved. The most points come
          first.
        </p>
        <dl className="space-y-2">
          {parts.map(([label, points]) => (
            <div key={label} className="flex justify-between gap-3">
              <dt>{label}</dt>
              <dd className="shrink-0 tabular-nums">up to {points}</dd>
            </div>
          ))}
        </dl>
        <p>
          Solved problems are left out unless you include them. No AI is
          involved. Refresh shows the next problems in the same order.
        </p>
      </div>
    </SectionCard>
  );
}
