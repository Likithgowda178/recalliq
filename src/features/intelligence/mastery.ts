import type {
  MasteryLevel,
  PracticeProblem,
} from "@/features/intelligence/types";
import type { Difficulty, SolveMethod } from "@/features/problems/types";
import type { Confidence } from "@/features/revision/types";
import type { DayString } from "@/lib/utils/dates";

/*
 * How mastery of a pattern or topic is calculated. Everything here is plain
 * calculation without a database or a clock, so the same practice always gives
 * the same score. The rules below are also what the app shows as explanation.
 */

export const masteryComponents = [
  "independence",
  "revision",
  "confidence",
  "attempts",
  "coverage",
  "difficulty",
] as const;
export type MasteryComponent = (typeof masteryComponents)[number];

export type MasteryRules = {
  /** Shares of the score, out of 100. */
  weights: Record<MasteryComponent, number>;
  /** Harder problems count for more. */
  points: Record<Difficulty, number>;
  solvedHow: Record<SolveMethod, number>;
  ratings: Record<Confidence, number>;
  /** What each attempt after the first takes away, and the least that stays. */
  attemptCost: number;
  attemptFloor: number;
  /** Points of solved problems for full coverage. */
  coverageTarget: number;
  /** For the difficulty part: a medium counts 1 and a hard one 2. */
  difficultyTarget: number;
  /** No score is shown below these. */
  minSolved: number;
  minRated: number;
  strongFrom: number;
  weakBelow: number;
};

export const masteryRules: MasteryRules = {
  weights: {
    independence: 25,
    revision: 20,
    confidence: 15,
    attempts: 10,
    coverage: 20,
    difficulty: 10,
  },
  points: { easy: 1, medium: 2, hard: 3 },
  solvedHow: { independent: 1, with_hints: 0.5, from_solution: 0 },
  ratings: { easy: 1, needed_hints: 0.5, forgot: 0 },
  attemptCost: 0.25,
  attemptFloor: 0.25,
  coverageTarget: 12,
  difficultyTarget: 5,
  minSolved: 3,
  minRated: 3,
  strongFrom: 75,
  weakBelow: 50,
};

export const masteryComponentLabels: Record<
  MasteryComponent,
  { label: string; description: string }
> = {
  independence: {
    label: "Independent solving",
    description:
      "How much help you needed when you solved each problem. On your own counts fully, with hints half, and after reading a solution not at all.",
  },
  revision: {
    label: "Revision performance",
    description:
      "The average of all your revision ratings. Easy counts fully, Needed hints half, and Forgot not at all.",
  },
  confidence: {
    label: "Latest confidence",
    description: "The most recent rating of each problem you have revised.",
  },
  attempts: {
    label: "Attempts needed",
    description:
      "The first try counts fully, and each further try takes off a quarter, down to a quarter. A problem you attempted and have not solved counts as zero.",
  },
  coverage: {
    label: "Problem coverage",
    description: `Solved problems, where easy gives 1 point, medium 2 and hard 3. ${masteryRules.coverageTarget} points are full coverage.`,
  },
  difficulty: {
    label: "Difficulty reached",
    description: `Medium problems give 1 point and hard ones 2. ${masteryRules.difficultyTarget} points are the full amount.`,
  },
};

export type Assessment = {
  solved: number;
  /** Tried and not solved. */
  attempted: number;
  /** Solved problems with a rating, or with a record of how they were solved. */
  rated: number;
  /** From 0 to 1. Null when there is nothing to judge it by. */
  components: Record<MasteryComponent, number | null>;
  /** From 0 to 100. Null when there is too little practice for a fair score. */
  score: number | null;
  level: MasteryLevel | null;
};

/** An average in which harder problems count for more. */
function weightedMean(entries: { value: number; weight: number }[]) {
  const total = entries.reduce((sum, { weight }) => sum + weight, 0);
  if (total === 0) return null;
  return entries.reduce((sum, e) => sum + e.value * e.weight, 0) / total;
}

/** Leaves out whatever happened after `asOf`. */
function practiceUntil(problems: PracticeProblem[], asOf: DayString) {
  return problems.flatMap((problem) => {
    const isSolved = problem.solvedOn !== null && problem.solvedOn <= asOf;
    const isAttempted =
      problem.attemptedOn !== null && problem.attemptedOn <= asOf;
    if (!isSolved && !isAttempted) return [];
    return [
      {
        ...problem,
        isSolved,
        revisions: problem.revisions.filter(({ on }) => on <= asOf),
      },
    ];
  });
}

export function getLevel(score: number, rules = masteryRules): MasteryLevel {
  if (score >= rules.strongFrom) return "strong";
  return score < rules.weakBelow ? "weak" : "improving";
}

/** Judges a set of problems, such as those of one pattern, as of a day. */
export function assess(
  problems: PracticeProblem[],
  asOf: DayString,
  rules: MasteryRules = masteryRules,
): Assessment {
  const practice = practiceUntil(problems, asOf);
  const solved = practice.filter(({ isSolved }) => isSolved);
  const unsolved = practice.filter(({ isSolved }) => !isSolved);
  const revised = solved.filter(({ revisions }) => revisions.length > 0);
  const weight = ({ difficulty }: PracticeProblem) => rules.points[difficulty];

  const solvedPoints = solved.reduce((sum, entry) => sum + weight(entry), 0);
  const harderPoints = solved.reduce(
    (sum, { difficulty }) =>
      sum + (difficulty === "hard" ? 2 : difficulty === "medium" ? 1 : 0),
    0,
  );

  const components: Assessment["components"] = {
    independence: weightedMean(
      solved.flatMap((entry) =>
        entry.solvedHow
          ? [
              {
                value: rules.solvedHow[entry.solvedHow],
                weight: weight(entry),
              },
            ]
          : [],
      ),
    ),
    revision: weightedMean(
      revised.flatMap((entry) =>
        entry.revisions.map(({ confidence }) => ({
          value: rules.ratings[confidence],
          weight: weight(entry),
        })),
      ),
    ),
    confidence: weightedMean(
      revised.map((entry) => ({
        value: rules.ratings[entry.revisions.at(-1)!.confidence],
        weight: weight(entry),
      })),
    ),
    attempts: weightedMean([
      ...solved.flatMap((entry) =>
        entry.attempts
          ? [
              {
                value: Math.max(
                  rules.attemptFloor,
                  1 - (entry.attempts - 1) * rules.attemptCost,
                ),
                weight: weight(entry),
              },
            ]
          : [],
      ),
      ...unsolved.map((entry) => ({ value: 0, weight: weight(entry) })),
    ]),
    coverage: Math.min(1, solvedPoints / rules.coverageTarget),
    difficulty: Math.min(1, harderPoints / rules.difficultyTarget),
  };

  const rated = solved.filter(
    ({ solvedHow, revisions }) => solvedHow !== null || revisions.length > 0,
  ).length;
  const hasEnough = solved.length >= rules.minSolved && rated >= rules.minRated;
  const mean = hasEnough
    ? // A part without data is left out, and the others share its weight.
      weightedMean(
        masteryComponents.flatMap((id) => {
          const value = components[id];
          return value === null ? [] : [{ value, weight: rules.weights[id] }];
        }),
      )
    : null;
  const score = mean === null ? null : Math.round(mean * 100);

  return {
    solved: solved.length,
    attempted: unsolved.length,
    rated,
    components,
    score,
    level: score === null ? null : getLevel(score, rules),
  };
}

const plural = (count: number, word: string) =>
  `${count} ${count === 1 ? word : `${word}s`}`;

/** What is still missing before a score can be shown. */
export function getMissingData(
  { solved, rated }: Assessment,
  rules: MasteryRules = masteryRules,
) {
  const missingSolved = Math.max(0, rules.minSolved - solved);
  if (missingSolved > 0) return `Solve ${missingSolved} more to get a score.`;
  const missingRated = Math.max(0, rules.minRated - rated);
  return missingRated > 0
    ? `Revise ${plural(missingRated, "more problem")}, or record how you solved ${missingRated === 1 ? "it" : "them"}, to get a score.`
    : null;
}

const suggestions: Record<MasteryComponent, string> = {
  independence:
    "Try your next problem for at least 30 minutes before you look at hints.",
  revision:
    "Do the revisions that are due, and work out the approach before you open your notes.",
  confidence:
    "Go back to the problems you last rated Forgot or Needed hints, and solve them again.",
  attempts:
    "Finish the problems you started, and check edge cases on paper before you run your code.",
  coverage: "Solve more problems with this pattern.",
  difficulty: "Move on to medium and hard problems.",
};

/** The parts that cost the most points, largest loss first. */
export function getImprovements(
  assessment: Assessment,
  rules: MasteryRules = masteryRules,
  limit = 2,
) {
  if (assessment.score === null) return [];
  return masteryComponents
    .map((id) => ({
      id,
      text: suggestions[id],
      lost: rules.weights[id] * (1 - (assessment.components[id] ?? 1)),
    }))
    .filter(({ lost }) => lost >= 2)
    .sort((a, b) => b.lost - a.lost)
    .slice(0, limit);
}
