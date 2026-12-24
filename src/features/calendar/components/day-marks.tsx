import { Check, Clock, Flag, X } from "lucide-react";

import type { CalendarDay } from "@/features/calendar/service";
import { cn } from "@/lib/utils";

const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

const countDone = ({ solved, attempted, revised }: CalendarDay) =>
  solved + attempted + revised;

/** What the marks of a day mean, for screen readers. */
export function describeDay(day: CalendarDay) {
  const done = countDone(day);
  const { goals, toRevise } = day;
  const reached = goals.filter(({ status }) => status === "completed").length;
  const missed = goals.filter(({ status }) => status === "missed").length;
  return [
    done ? `${plural(done, "activity", "activities")} completed` : null,
    toRevise ? `${plural(toRevise, "revision")} planned` : null,
    goals.length
      ? `${reached} of ${plural(goals.length, "goal")} reached`
      : null,
    missed ? `${missed} missed` : null,
  ]
    .filter(Boolean)
    .join(", ");
}

const mark =
  "flex items-center justify-center gap-0.5 rounded-sm border px-0.5 text-xs leading-4 tabular-nums sm:justify-start sm:gap-1 sm:px-1";
const styles = {
  done: "border-transparent bg-primary/15",
  planned: "border-dashed border-muted-foreground",
  goal: "border-transparent",
};

/** Completed work is filled, and planned work has a dashed outline. */
export function DayMarks({ day }: { day: CalendarDay }) {
  const done = countDone(day);
  const { goals, toRevise } = day;
  const reached = goals.filter(({ status }) => status === "completed").length;
  const isMissed = goals.some(({ status }) => status === "missed");
  const GoalIcon = isMissed ? X : Flag;

  return (
    <span aria-hidden="true" className="flex flex-col gap-0.5">
      {done ? (
        <span className={cn(mark, styles.done)}>
          <Check className="size-3 shrink-0" />
          {done}
          <span className="hidden lg:inline">done</span>
        </span>
      ) : null}
      {toRevise ? (
        <span className={cn(mark, styles.planned)}>
          <Clock className="size-3 shrink-0" />
          {toRevise}
          <span className="hidden lg:inline">to revise</span>
        </span>
      ) : null}
      {goals.length ? (
        <span className={cn(mark, styles.goal, isMissed && "text-destructive")}>
          <GoalIcon className="size-3 shrink-0" />
          {reached}/{goals.length}
          <span className="hidden lg:inline">
            {goals.length === 1 ? "goal" : "goals"}
          </span>
        </span>
      ) : null}
    </span>
  );
}

export function MarksLegend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 border-t px-4 py-3 text-sm text-muted-foreground">
      <li className="flex items-center gap-1.5">
        <span className={cn(mark, styles.done, "text-foreground")}>
          <Check className="size-3" aria-hidden="true" />
        </span>
        Completed
      </li>
      <li className="flex items-center gap-1.5">
        <span className={cn(mark, styles.planned, "text-foreground")}>
          <Clock className="size-3" aria-hidden="true" />
        </span>
        Planned revisions
      </li>
      <li className="flex items-center gap-1.5">
        <Flag className="size-3" aria-hidden="true" />
        Goals reached
      </li>
      <li className="flex items-center gap-1.5">
        <X className="size-3 text-destructive" aria-hidden="true" />
        Goal missed
      </li>
    </ul>
  );
}
