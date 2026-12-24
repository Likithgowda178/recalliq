export const difficulties = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof difficulties)[number];

export const problemStatuses = ["todo", "attempted", "solved"] as const;
export type ProblemStatus = (typeof problemStatuses)[number];

/** The fields the problem list shows. */
export type ProblemListItem = {
  id: string;
  title: string;
  topic: string;
  difficulty: Difficulty;
  status: ProblemStatus;
};

export const difficultyLabels: Record<Difficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

export const statusLabels: Record<ProblemStatus, string> = {
  todo: "To do",
  attempted: "Attempted",
  solved: "Solved",
};
