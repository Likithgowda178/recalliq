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
export const roadmapCategory = pgEnum("roadmap_category", roadmapCategories);
export const themePreference = pgEnum("theme_preference", themePreferences);
