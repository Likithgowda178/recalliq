import type {
  Difficulty,
  Platform,
  ProblemStatus,
  SolveMethod,
} from "@/features/problems/types";
import type { Confidence } from "@/features/revision/types";
import type { DayString } from "@/lib/utils/dates";

/** Everything the scores and recommendations need to know about a problem. */
export type PracticeProblem = {
  id: string;
  title: string;
  /** For spotting the same problem added twice. */
  titleKey: string;
  url: string | null;
  platform: Platform;
  difficulty: Difficulty;
  status: ProblemStatus;
  attemptedOn: DayString | null;
  solvedOn: DayString | null;
  solvedHow: SolveMethod | null;
  attempts: number | null;
  /** Slugs. */
  topics: string[];
  /** Slugs of pattern groups. */
  patterns: string[];
  /** Oldest first. */
  revisions: { on: DayString; confidence: Confidence }[];
};

export type NamedGroup = { slug: string; name: string };
export type PatternGroup = NamedGroup & { description: string };

/** A level is always shown in words, never as a colour alone. */
export type MasteryLevel = "strong" | "improving" | "weak";
export const masteryLevelLabels: Record<MasteryLevel, string> = {
  strong: "Strong",
  improving: "Improving",
  weak: "Weak",
};
