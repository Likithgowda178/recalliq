import { goalKinds, goalPeriods } from "@/lib/db/schema/enums";
import { addDays, type DayString } from "@/lib/utils/dates";

export { goalKinds, goalPeriods };

export type GoalKind = (typeof goalKinds)[number];
export type GoalPeriod = (typeof goalPeriods)[number];

export const goalKindLabels: Record<GoalKind, string> = {
  solve: "Solve problems",
  revise: "Revise problems",
  custom: "Something else",
};

export type GoalStatus = "planned" | "active" | "completed" | "missed";
export const goalStatusLabels: Record<GoalStatus, string> = {
  planned: "Planned",
  active: "In progress",
  completed: "Completed",
  missed: "Missed",
};

export type Goal = {
  id: string;
  kind: GoalKind;
  period: GoalPeriod;
  /** The day, or the Monday of the week. */
  startsOn: DayString;
  target: number | null;
  title: string | null;
  completedOn: DayString | null;
};

export type GoalWithProgress = Goal & { progress: number; status: GoalStatus };

export const getGoalEnd = ({
  period,
  startsOn,
}: Pick<Goal, "period" | "startsOn">) =>
  period === "day" ? startsOn : addDays(startsOn, 6);

/**
 * A goal is missed only once its last day is over, in the user's time zone.
 * Targets complete themselves, and the user ticks off everything else.
 */
export function getGoalStatus(
  goal: Goal,
  progress: number,
  today: DayString,
): GoalStatus {
  const isDone =
    goal.target === null ? goal.completedOn !== null : progress >= goal.target;
  if (isDone) return "completed";
  if (goal.startsOn > today) return "planned";
  return getGoalEnd(goal) < today ? "missed" : "active";
}

/** Adds up the activity that belongs to a goal. */
export function measureGoal(
  goal: Goal,
  activity: { day: DayString; solved: number; revised: number }[],
  today: DayString,
): GoalWithProgress {
  const end = getGoalEnd(goal);
  const progress = activity
    .filter(({ day }) => day >= goal.startsOn && day <= end)
    .reduce(
      (sum, { solved, revised }) =>
        sum +
        (goal.kind === "solve" ? solved : goal.kind === "revise" ? revised : 0),
      0,
    );
  return { ...goal, progress, status: getGoalStatus(goal, progress, today) };
}

export function getGoalLabel({
  kind,
  target,
  title,
}: Pick<Goal, "kind" | "target" | "title">) {
  if (kind === "custom") return title ?? "";
  return `${kind === "solve" ? "Solve" : "Revise"} ${target} ${target === 1 ? "problem" : "problems"}`;
}
