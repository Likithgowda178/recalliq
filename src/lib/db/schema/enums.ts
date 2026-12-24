import { pgEnum } from "drizzle-orm/pg-core";

/*
 * Order matters: Postgres sorts enum values in the order listed here.
 * Interface code imports these lists, so this file must stay free of
 * server-only imports.
 */
export const platforms = [
  "leetcode",
  "geeksforgeeks",
  "codeforces",
  "codechef",
  "hackerrank",
  "other",
] as const;
export const difficulties = ["easy", "medium", "hard"] as const;
export const problemStatuses = ["not_started", "attempted", "solved"] as const;
/** How well a revision went, from best to worst. */
export const confidenceRatings = ["easy", "needed_hints", "forgot"] as const;
/** How much help solving a problem took, from least to most. */
export const solveMethods = [
  "independent",
  "with_hints",
  "from_solution",
] as const;
export const mistakeCategories = [
  "conceptual",
  "wrong_approach",
  "logic_error",
  "implementation_error",
  "edge_case",
  "time_limit",
  "memory_limit",
  "complexity",
  "debugging",
] as const;
export const goalKinds = ["solve", "revise", "custom"] as const;
export const goalPeriods = ["day", "week"] as const;
/** An AI note is a draft until the user saves it. A replaced one is archived. */
export const aiNoteStatuses = ["draft", "saved", "archived"] as const;
export const aiGenerationStatuses = ["running", "succeeded", "failed"] as const;
/** Why no note was made. The first two cost nothing, so they do not count. */
export const aiFailures = [
  "unavailable",
  "configuration",
  "timeout",
  "refused",
  "too_long",
  "invalid",
] as const;
export const roadmapCategories = [
  "full_course",
  "interview_prep",
  "quick_prep",
  "custom",
] as const;
export const themePreferences = ["light", "dark", "system"] as const;

export const platform = pgEnum("platform", platforms);
export const difficulty = pgEnum("difficulty", difficulties);
export const problemStatus = pgEnum("problem_status", problemStatuses);
export const confidenceRating = pgEnum("confidence_rating", confidenceRatings);
export const solveMethod = pgEnum("solve_method", solveMethods);
export const mistakeCategory = pgEnum("mistake_category", mistakeCategories);
export const goalKind = pgEnum("goal_kind", goalKinds);
export const goalPeriod = pgEnum("goal_period", goalPeriods);
export const aiNoteStatus = pgEnum("ai_note_status", aiNoteStatuses);
export const aiGenerationStatus = pgEnum(
  "ai_generation_status",
  aiGenerationStatuses,
);
export const aiFailure = pgEnum("ai_failure", aiFailures);
export const roadmapCategory = pgEnum("roadmap_category", roadmapCategories);
export const themePreference = pgEnum("theme_preference", themePreferences);
