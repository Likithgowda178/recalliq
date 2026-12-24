import {
  difficulties,
  platforms,
  problemStatuses,
} from "@/lib/db/schema/enums";

export { difficulties, platforms, problemStatuses };

export type Platform = (typeof platforms)[number];
export type Difficulty = (typeof difficulties)[number];
export type ProblemStatus = (typeof problemStatuses)[number];

/** The fields the problem list shows. */
export type ProblemListItem = {
  id: string;
  title: string;
  platform: Platform;
  topics: string[];
  difficulty: Difficulty;
  status: ProblemStatus;
};

export type ReferenceOption = { id: string; slug: string; name: string };

export const platformLabels: Record<Platform, string> = {
  leetcode: "LeetCode",
  geeksforgeeks: "GeeksforGeeks",
  codeforces: "Codeforces",
  codechef: "CodeChef",
  hackerrank: "HackerRank",
  other: "Other",
};

export const difficultyLabels: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

export const statusLabels: Record<ProblemStatus, string> = {
  not_started: "Not started",
  attempted: "Attempted",
  solved: "Solved",
};
