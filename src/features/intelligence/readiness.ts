import {
  assess,
  masteryRules,
  type Assessment,
} from "@/features/intelligence/mastery";
import type {
  NamedGroup,
  PracticeProblem,
} from "@/features/intelligence/types";
import { difficulties, type Difficulty } from "@/features/problems/types";
import type { DayString } from "@/lib/utils/dates";

/*
 * The readiness score adds up six parts of the user's own practice. It says
 * how much of a sensible preparation is done, and it predicts nothing.
 */

export const readinessComponents = [
  "topicCoverage",
  "patternMastery",
  "independence",
  "revision",
  "difficulty",
  "consistency",
] as const;
export type ReadinessComponent = (typeof readinessComponents)[number];

export const readinessRules = {
  /** Shares of the score, out of 100. */
  weights: {
    topicCoverage: 20,
    patternMastery: 25,
    independence: 20,
    revision: 15,
    difficulty: 10,
    consistency: 10,
  } satisfies Record<ReadinessComponent, number>,
  /** Topics that most interview lists include. */
  coreTopics: [
    "arrays",
    "hashing",
    "strings",
    "two-pointers",
    "sliding-window",
    "binary-search",
    "linked-list",
    "stack",
    "trees",
    "heap",
    "graphs",
    "greedy",
    "backtracking",
    "dynamic-programming",
  ],
  /** Solved problems for full coverage of one topic. */
  topicTarget: 5,
  /** Solved problems of each difficulty, and the share each one has. */
  difficultyTargets: { easy: 20, medium: 40, hard: 10 } satisfies Record<
    Difficulty,
    number
  >,
  difficultyShares: { easy: 0.25, medium: 0.5, hard: 0.25 } satisfies Record<
    Difficulty,
    number
  >,
  /** Days with practice, out of the last `consistencyDays`. */
  consistencyDays: 28,
  consistencyTarget: 20,
  /** Nothing is scored until all of these are met. */
  minimum: { solved: 20, topics: 5, revisions: 10, solvedHow: 10 },
};

export const readinessComponentLabels: Record<
  ReadinessComponent,
  { label: string; description: string }
> = {
  topicCoverage: {
    label: "Topic coverage",
    description: `Solved problems in ${readinessRules.coreTopics.length} core topics. ${readinessRules.topicTarget} in a topic cover it.`,
  },
  patternMastery: {
    label: "Pattern mastery",
    description:
      "The average mastery score of all patterns. A pattern without a score counts as zero.",
  },
  independence: {
    label: "Independent solving",
    description:
      "How much help you needed, for problems where you recorded it. Harder problems count for more.",
  },
  revision: {
    label: "Revision performance",
    description: "The average of all your revision ratings.",
  },
  difficulty: {
    label: "Difficulty mix",
    description: `Progress towards ${readinessRules.difficultyTargets.easy} easy, ${readinessRules.difficultyTargets.medium} medium and ${readinessRules.difficultyTargets.hard} hard problems. Medium counts double.`,
  },
  consistency: {
    label: "Study consistency",
    description: `Days with practice in the last ${readinessRules.consistencyDays} days. ${readinessRules.consistencyTarget} days are the full amount.`,
  },
};

const levels = [
  { from: 80, label: "Well prepared" },
  { from: 60, label: "On track" },
  { from: 40, label: "Building up" },
  { from: 0, label: "Early days" },
];

export type ReadinessArea = NamedGroup & { assessment: Assessment };

export type ReadinessInput = {
  problems: PracticeProblem[];
  patterns: ReadinessArea[];
  topics: NamedGroup[];
  /** Days with practice in the last `consistencyDays` days. */
  activeDays: number;
  today: DayString;
};

const actions: Record<
  ReadinessComponent,
  { title: string; text: string; href: string; link: string }
> = {
  topicCoverage: {
    title: "Cover more topics",
    text: "Solve problems in the core topics you have hardly touched.",
    href: "/roadmaps",
    link: "Open roadmaps",
  },
  patternMastery: {
    title: "Strengthen your patterns",
    text: "Work on weak patterns, and on those without a score yet.",
    href: "/preparation/pattern-mastery",
    link: "Open Pattern Mastery",
  },
  independence: {
    title: "Solve more on your own",
    text: "Give each problem a full try before you look at hints.",
    href: "/preparation/similar-problems",
    link: "Find a problem",
  },
  revision: {
    title: "Improve your recall",
    text: "Do your revisions when they are due, without opening your notes first.",
    href: "/revision",
    link: "Open Daily Revision",
  },
  difficulty: {
    title: "Balance the difficulty",
    text: "Interviews mostly use medium problems. Aim for more of those, and some hard ones.",
    href: "/problems?difficulty=medium,hard&status=not_started,attempted",
    link: "Show harder problems",
  },
  consistency: {
    title: "Practise more regularly",
    text: "Short sessions on most days help more than a long one now and then.",
    href: "/calendar",
    link: "Plan your week",
  },
};

export function getReadiness({
  problems,
  patterns,
  topics,
  activeDays,
  today,
}: ReadinessInput) {
  const rules = readinessRules;
  const solved = problems.filter(({ status }) => status === "solved");
  const overall = assess(problems, today);
  const mean = (values: number[]) =>
    values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;

  const topicAreas = rules.coreTopics.flatMap((slug) => {
    const topic = topics.find((entry) => entry.slug === slug);
    if (!topic) return [];
    const inTopic = problems.filter((entry) => entry.topics.includes(slug));
    return [{ ...topic, assessment: assess(inTopic, today) }];
  });
  const coveredTopics = topicAreas.filter(
    ({ assessment }) => assessment.solved > 0,
  ).length;
  const revisions = problems.reduce(
    (sum, entry) => sum + entry.revisions.length,
    0,
  );
  const solvedHow = solved.filter((entry) => entry.solvedHow !== null).length;

  const requirements = [
    {
      label: "Problems solved",
      value: solved.length,
      target: rules.minimum.solved,
    },
    {
      label: "Core topics with a solved problem",
      value: coveredTopics,
      target: rules.minimum.topics,
    },
    {
      label: "Revisions completed",
      value: revisions,
      target: rules.minimum.revisions,
    },
    {
      label: "Solved problems with “how you solved it”",
      value: solvedHow,
      target: rules.minimum.solvedHow,
    },
  ];
  const hasEnough = requirements.every(({ value, target }) => value >= target);

  /** From 0 to 1. */
  const values: Record<ReadinessComponent, number> = {
    topicCoverage: mean(
      topicAreas.map(({ assessment }) =>
        Math.min(1, assessment.solved / rules.topicTarget),
      ),
    ),
    patternMastery: mean(
      patterns.map(({ assessment }) => (assessment.score ?? 0) / 100),
    ),
    independence: overall.components.independence ?? 0,
    revision: overall.components.revision ?? 0,
    difficulty: difficulties.reduce((sum, difficulty) => {
      const count = solved.filter(
        (entry) => entry.difficulty === difficulty,
      ).length;
      const reached = Math.min(1, count / rules.difficultyTargets[difficulty]);
      return sum + rules.difficultyShares[difficulty] * reached;
    }, 0),
    consistency: Math.min(1, activeDays / rules.consistencyTarget),
  };

  if (!hasEnough) {
    return {
      requirements,
      result: null,
      topics: topicAreas,
      patterns,
      weakAreas: getWeakAreas(topicAreas, patterns),
    };
  }

  const components = readinessComponents.map((id) => ({
    id,
    weight: rules.weights[id],
    /** Out of 100. */
    score: Math.round(values[id] * 100),
  }));
  const score = Math.round(
    readinessComponents.reduce(
      (sum, id) => sum + rules.weights[id] * values[id],
      0,
    ),
  );
  const priorities = readinessComponents
    .map((id) => ({
      ...actions[id],
      id,
      /** Points that this part could still add to the score. */
      gain: Math.round(rules.weights[id] * (1 - values[id])),
    }))
    .filter(({ gain }) => gain > 0)
    .sort((a, b) => b.gain - a.gain)
    .slice(0, 3);

  return {
    requirements,
    result: {
      score,
      label: levels.find(({ from }) => score >= from)!.label,
      components,
      priorities,
    },
    topics: topicAreas,
    patterns,
    weakAreas: getWeakAreas(topicAreas, patterns),
  };
}

export type Readiness = ReturnType<typeof getReadiness>;

/** Only areas with a score can be weak. Without one, nothing is claimed. */
function getWeakAreas(topics: ReadinessArea[], patterns: ReadinessArea[]) {
  const weak = (kind: "topic" | "pattern", areas: ReadinessArea[]) =>
    areas.flatMap(({ slug, name, assessment: { score } }) =>
      score !== null && score < masteryRules.weakBelow
        ? [{ kind, slug, name, score }]
        : [],
    );
  return [...weak("pattern", patterns), ...weak("topic", topics)].sort(
    (a, b) => a.score - b.score,
  );
}
