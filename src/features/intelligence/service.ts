import { and, asc, eq, isNull, or } from "drizzle-orm";

import { getActivity } from "@/features/analytics/activity";
import { assess, type Assessment } from "@/features/intelligence/mastery";
import { nameOf } from "@/features/intelligence/patterns";
import {
  listPatternGroups,
  loadPractice,
} from "@/features/intelligence/practice-data";
import {
  getReadiness,
  readinessRules,
} from "@/features/intelligence/readiness";
import {
  getTargetDifficulty,
  MIN_SOLVED_FOR_PERSONAL,
  RECENT_ANCHORS,
  recommend,
  type Candidate,
  type RecommendationFilters,
} from "@/features/intelligence/recommendations";
import type {
  PatternGroup,
  PracticeProblem,
} from "@/features/intelligence/types";
import { listMistakePlaces } from "@/features/mistakes/service";
import { listTopics } from "@/features/problems/service";
import { roadmapProblems, roadmaps, userRoadmaps } from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";
import { addDays, type DayString } from "@/lib/utils/dates";

/** Mistakes older than this no longer steer recommendations. */
const MISTAKE_DAYS = 90;
/** Points on the progress chart, one for each week. */
export const HISTORY_WEEKS = 8;

export type PatternResult = PatternGroup & { assessment: Assessment };

const inPattern = (problems: PracticeProblem[], slug: string) =>
  problems.filter(({ patterns }) => patterns.includes(slug));

function assessPatterns(
  problems: PracticeProblem[],
  groups: PatternGroup[],
  today: DayString,
): PatternResult[] {
  return groups.map((group) => ({
    ...group,
    assessment: assess(inPattern(problems, group.slug), today),
  }));
}

/** Every pattern with its score now and four weeks ago. */
export async function getPatternMastery(
  db: Database,
  userId: string,
  today: DayString,
) {
  const [problems, groups] = await Promise.all([
    loadPractice(db, userId),
    listPatternGroups(db),
  ]);
  const earlier = addDays(today, -28);
  return assessPatterns(problems, groups, today).map((result) => ({
    ...result,
    earlierScore: assess(inPattern(problems, result.slug), earlier).score,
  }));
}

export type PatternMastery = Awaited<ReturnType<typeof getPatternMastery>>;

/**
 * One pattern with its history. Earlier scores are calculated from the dates
 * of solved problems and revisions, so nothing has to be stored for them.
 */
export async function getPattern(
  db: Database,
  userId: string,
  slug: string,
  today: DayString,
) {
  const [problems, groups] = await Promise.all([
    loadPractice(db, userId),
    listPatternGroups(db),
  ]);
  const group = groups.find((entry) => entry.slug === slug);
  if (!group) return null;
  const practised = inPattern(problems, slug);
  return {
    ...group,
    assessment: assess(practised, today),
    history: Array.from({ length: HISTORY_WEEKS }, (_, index) => {
      const day = addDays(today, -7 * (HISTORY_WEEKS - 1 - index));
      return { day, score: assess(practised, day).score };
    }),
    problems: practised,
  };
}

/** Which roadmaps list each problem, and which of those the user follows. */
async function loadRoadmapLinks(db: Database, userId: string) {
  const rows = await db
    .select({
      problemId: roadmapProblems.problemId,
      id: roadmaps.id,
      title: roadmaps.title,
      followedBy: userRoadmaps.userId,
    })
    .from(roadmapProblems)
    .innerJoin(roadmaps, eq(roadmaps.id, roadmapProblems.roadmapId))
    .leftJoin(
      userRoadmaps,
      and(
        eq(userRoadmaps.roadmapId, roadmaps.id),
        eq(userRoadmaps.userId, userId),
      ),
    )
    .where(or(isNull(roadmaps.ownerId), eq(roadmaps.ownerId, userId)))
    .orderBy(asc(roadmaps.position), asc(roadmaps.title));
  const links = new Map<string, Candidate["roadmaps"]>();
  for (const { problemId, followedBy, ...roadmap } of rows) {
    const link = { ...roadmap, isFollowed: followedBy !== null };
    const list = links.get(problemId);
    if (list) list.push(link);
    else links.set(problemId, [link]);
  }
  return links;
}

const countAll = (slugs: string[]) => {
  const counts = new Map<string, number>();
  for (const slug of slugs) counts.set(slug, (counts.get(slug) ?? 0) + 1);
  return counts;
};

/**
 * Problems to practise next. With `problemId` they are similar to that
 * problem. Without it they follow from the user's history, if there is enough.
 */
export async function getRecommendations(
  db: Database,
  userId: string,
  today: DayString,
  {
    problemId,
    ...filters
  }: RecommendationFilters & { problemId?: string } = {},
) {
  const [visible, links, groups, topicList, places] = await Promise.all([
    loadPractice(db, userId, { includeUntracked: true }),
    loadRoadmapLinks(db, userId),
    listPatternGroups(db),
    listTopics(db),
    listMistakePlaces(db, userId, addDays(today, -MISTAKE_DAYS)),
  ]);
  const candidates = visible.map((problem) => ({
    ...problem,
    roadmaps: links.get(problem.id) ?? [],
  }));
  const byId = new Map(candidates.map((problem) => [problem.id, problem]));
  const anchor = problemId ? byId.get(problemId) : undefined;
  if (problemId && !anchor) return null;

  const solved = candidates
    .filter(({ status }) => status === "solved")
    .sort((a, b) => (b.solvedOn ?? "").localeCompare(a.solvedOn ?? ""));
  const mode = anchor
    ? "similar"
    : solved.length >= MIN_SOLVED_FOR_PERSONAL
      ? "personal"
      : "starter";

  const weakPatterns = new Map(
    assessPatterns(candidates, groups, today).flatMap(({ slug, assessment }) =>
      assessment.level === "weak" ? [[slug, assessment.score!] as const] : [],
    ),
  );
  const placed = places.map(({ problemId: id, topic }) => {
    const problem = id ? byId.get(id) : undefined;
    return {
      patterns: problem?.patterns ?? [],
      topics: topic ? [topic] : (problem?.topics ?? []),
    };
  });

  const items = recommend(
    candidates,
    {
      mode,
      anchors: anchor ? [anchor] : solved.slice(0, RECENT_ANCHORS),
      weakPatterns,
      mistakes: {
        patterns: countAll(placed.flatMap(({ patterns }) => patterns)),
        topics: countAll(placed.flatMap(({ topics }) => topics)),
      },
      targetDifficulty: anchor?.difficulty ?? getTargetDifficulty(candidates),
      patternName: nameOf(groups),
      topicName: nameOf(topicList),
    },
    filters,
  );
  return {
    mode,
    anchor: anchor ? { id: anchor.id, title: anchor.title } : null,
    anchorPatterns: groups.filter(({ slug }) =>
      anchor?.patterns.includes(slug),
    ),
    items,
    /** The title of the roadmap that `roadmapId` narrows the list to. */
    roadmapTitle:
      [...links.values()].flat().find(({ id }) => id === filters.roadmapId)
        ?.title ?? null,
    solvedCount: solved.length,
    weakPatterns: groups.filter(({ slug }) => weakPatterns.has(slug)),
    patterns: groups,
    topics: topicList,
  };
}

export type Recommendations = NonNullable<
  Awaited<ReturnType<typeof getRecommendations>>
>;

export async function getInterviewReadiness(
  db: Database,
  userId: string,
  today: DayString,
) {
  const days = readinessRules.consistencyDays;
  const [problems, groups, topicList, activity] = await Promise.all([
    loadPractice(db, userId),
    listPatternGroups(db),
    listTopics(db),
    getActivity(db, userId, {
      start: addDays(today, 1 - days),
      periods: days,
      periodDays: 1,
      today,
    }),
  ]);
  return getReadiness({
    problems,
    patterns: assessPatterns(problems, groups, today),
    topics: topicList,
    activeDays: activity.filter(
      ({ solved, attempted, revised }) => solved + attempted + revised > 0,
    ).length,
    today,
  });
}
