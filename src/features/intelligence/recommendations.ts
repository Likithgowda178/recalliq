import type { PracticeProblem } from "@/features/intelligence/types";
import {
  difficulties,
  difficultyLabels,
  type Difficulty,
} from "@/features/problems/types";

/*
 * Which problems to practise next. A weighted score decides the order, and
 * every part that adds to the score is also given as a reason. There is no
 * randomness: the same practice always gives the same list.
 */

export type RecommendationWeights = {
  sharedPatterns: number;
  sharedTopics: number;
  weakPattern: number;
  mistakes: number;
  difficulty: number;
  followedRoadmap: number;
  started: number;
};

/** They add up to 100, so a score reads as a match out of 100. */
export const recommendationWeights: RecommendationWeights = {
  sharedPatterns: 30,
  sharedTopics: 20,
  weakPattern: 20,
  mistakes: 10,
  difficulty: 10,
  followedRoadmap: 5,
  started: 5,
};

/** Solved problems needed before suggestions count as personal. */
export const MIN_SOLVED_FOR_PERSONAL = 3;
export const RECENT_ANCHORS = 5;
/** This many recent mistakes give the full weight. */
const MISTAKES_FOR_FULL_WEIGHT = 3;

export type Candidate = PracticeProblem & {
  roadmaps: { id: string; title: string; isFollowed: boolean }[];
};

export type Recommendation = {
  problem: Candidate;
  /** Out of 100. */
  score: number;
  reasons: string[];
};

export type RecommendationContext = {
  /**
   * "similar" starts from one problem, "personal" from the user's history, and
   * "starter" is for users without enough history and claims nothing.
   */
  mode: "similar" | "personal" | "starter";
  /** The problems to compare with. The most recent one comes first. */
  anchors: PracticeProblem[];
  /** The scores of weak patterns by slug. */
  weakPatterns: ReadonlyMap<string, number>;
  /** Recent mistakes by slug. */
  mistakes: {
    patterns: ReadonlyMap<string, number>;
    topics: ReadonlyMap<string, number>;
  };
  targetDifficulty: Difficulty;
  patternName: (slug: string) => string;
  topicName: (slug: string) => string;
};

export type RecommendationFilters = {
  difficulty?: Difficulty;
  /** Slugs. */
  topic?: string;
  pattern?: string;
  roadmapId?: string;
  weakOnly?: boolean;
  includeSolved?: boolean;
};

const shared = (a: string[], b: string[]) => a.filter((x) => b.includes(x));

/** The size of the common part compared with everything: 1 for equal lists. */
function overlap(a: string[], b: string[]) {
  const all = new Set([...a, ...b]).size;
  return all === 0 ? 0 : shared(a, b).length / all;
}

const listNames = (names: string[]) =>
  names.length < 2
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

/** Harder only once there is a base of easier ones. */
export function getTargetDifficulty(problems: PracticeProblem[]): Difficulty {
  const solved = problems.filter(({ status }) => status === "solved");
  const harder = solved.filter(({ difficulty }) => difficulty !== "easy");
  if (harder.length >= 10) return "hard";
  return solved.length >= 5 ? "medium" : "easy";
}

function largest(slugs: string[], counts: ReadonlyMap<string, number>) {
  let best: { slug: string; count: number } | undefined;
  for (const slug of slugs) {
    const count = counts.get(slug) ?? 0;
    if (count > (best?.count ?? 0)) best = { slug, count };
  }
  return best;
}

function rate(
  problem: Candidate,
  context: RecommendationContext,
  weights: RecommendationWeights,
): Recommendation | null {
  const { patternName, topicName, mode } = context;
  const reasons: string[] = [];
  let score = 0;

  let closest: PracticeProblem | undefined;
  let closestScore = 0;
  for (const anchor of context.anchors) {
    const value =
      weights.sharedPatterns * overlap(problem.patterns, anchor.patterns) +
      weights.sharedTopics * overlap(problem.topics, anchor.topics);
    if (value > closestScore) {
      closest = anchor;
      closestScore = value;
    }
  }
  if (closest) {
    score += closestScore;
    const patterns = shared(problem.patterns, closest.patterns);
    const topics = shared(problem.topics, closest.topics);
    const names = patterns.length
      ? patterns.map(patternName)
      : topics.map(topicName);
    reasons.push(
      `${patterns.length ? "Uses" : "Covers"} ${listNames(names)}, like ${closest.title}${mode === "personal" ? ", which you solved recently" : ""}.`,
    );
  }

  const weak = problem.patterns
    .filter((slug) => context.weakPatterns.has(slug))
    .map((slug) => ({ slug, mastery: context.weakPatterns.get(slug)! }))
    .sort((a, b) => a.mastery - b.mastery)[0];
  if (weak) {
    score += weights.weakPattern * (1 - weak.mastery / 100);
    reasons.push(
      `${patternName(weak.slug)} is a weak pattern for you, at ${weak.mastery} of 100.`,
    );
  }

  const byPattern = largest(problem.patterns, context.mistakes.patterns);
  const byTopic = largest(problem.topics, context.mistakes.topics);
  const usesPattern = (byPattern?.count ?? 0) >= (byTopic?.count ?? 0);
  const mistake = usesPattern ? byPattern : byTopic;
  if (mistake) {
    score +=
      weights.mistakes * Math.min(1, mistake.count / MISTAKES_FOR_FULL_WEIGHT);
    const name = (usesPattern ? patternName : topicName)(mistake.slug);
    reasons.push(
      `You recorded ${mistake.count} recent ${mistake.count === 1 ? "mistake" : "mistakes"} with ${name}.`,
    );
  }

  // Without one of the reasons above, it has nothing to do with the user.
  if (reasons.length === 0) return null;

  const distance = Math.abs(
    difficulties.indexOf(problem.difficulty) -
      difficulties.indexOf(context.targetDifficulty),
  );
  score += weights.difficulty * (1 - distance / (difficulties.length - 1));
  if (distance === 0) {
    reasons.push(
      mode === "similar"
        ? `The same difficulty, ${difficultyLabels[problem.difficulty].toLowerCase()}.`
        : `${difficultyLabels[problem.difficulty]} fits the number of problems you have solved.`,
    );
  }
  const followed = problem.roadmaps.find(({ isFollowed }) => isFollowed);
  if (followed) {
    score += weights.followedRoadmap;
    reasons.push(`Part of ${followed.title}, which you follow.`);
  }
  if (problem.status === "attempted") {
    score += weights.started;
    reasons.push("You started it and have not solved it yet.");
  }
  return { problem, score: Math.round(score), reasons };
}

/** Well-known easier problems, for users the app knows little about. */
function rateStarter(
  problem: Candidate,
  mostRoadmaps: number,
): Recommendation | null {
  if (problem.roadmaps.length === 0) return null;
  const ease = 1 - difficulties.indexOf(problem.difficulty) / 2;
  const titles = problem.roadmaps.map(({ title }) => title);
  return {
    problem,
    score: Math.round(
      60 * ease + 40 * (problem.roadmaps.length / mostRoadmaps),
    ),
    reasons: [
      `${difficultyLabels[problem.difficulty]}, and part of ${listNames(titles)}.`,
    ],
  };
}

export function recommend(
  candidates: Candidate[],
  context: RecommendationContext,
  filters: RecommendationFilters = {},
  weights: RecommendationWeights = recommendationWeights,
): Recommendation[] {
  // The same problem can exist twice, in the catalogue and as the user's own.
  const keyOf = ({ titleKey, id }: PracticeProblem) => titleKey || id;
  const excluded = new Set(
    context.mode === "similar" ? context.anchors.map(keyOf) : [],
  );
  if (!filters.includeSolved) {
    for (const problem of candidates) {
      if (problem.status === "solved") excluded.add(keyOf(problem));
    }
  }
  const mostRoadmaps = Math.max(
    1,
    ...candidates.map(({ roadmaps }) => roadmaps.length),
  );

  const rated = candidates
    .filter(
      (problem) =>
        !excluded.has(keyOf(problem)) &&
        (!filters.difficulty || problem.difficulty === filters.difficulty) &&
        (!filters.topic || problem.topics.includes(filters.topic)) &&
        (!filters.pattern || problem.patterns.includes(filters.pattern)) &&
        (!filters.roadmapId ||
          problem.roadmaps.some(({ id }) => id === filters.roadmapId)) &&
        (!filters.weakOnly ||
          problem.patterns.some((slug) => context.weakPatterns.has(slug))),
    )
    .flatMap((problem) => {
      const result =
        context.mode === "starter"
          ? rateStarter(problem, mostRoadmaps)
          : rate(problem, context, weights);
      return result ? [result] : [];
    })
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.problem.titleKey.localeCompare(b.problem.titleKey, "en") ||
        a.problem.id.localeCompare(b.problem.id, "en"),
    );

  const seen = new Set<string>();
  return rated.filter(({ problem }) => {
    const key = keyOf(problem);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export const BATCH_SIZE = 6;

/** Refreshing shows the next few, and starts again after the last ones. */
export function pickBatch<Item>(items: Item[], batch: number) {
  const batchCount = Math.max(1, Math.ceil(items.length / BATCH_SIZE));
  const index = batch % batchCount;
  return {
    items: items.slice(index * BATCH_SIZE, (index + 1) * BATCH_SIZE),
    batch: index,
    batchCount,
  };
}
