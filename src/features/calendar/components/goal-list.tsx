"use client";

import { useOptimistic, useTransition } from "react";
import {
  CalendarClock,
  CircleCheck,
  CircleDashed,
  CircleX,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ProgressMeter } from "@/components/shared/progress-meter";
import { Button } from "@/components/ui/button";
import {
  deleteGoalAction,
  setGoalDoneAction,
} from "@/features/calendar/actions";
import { GoalDialog } from "@/features/calendar/components/goal-dialog";
import {
  getGoalEnd,
  getGoalLabel,
  goalStatusLabels,
  type GoalStatus,
  type GoalWithProgress,
} from "@/features/calendar/goals";
import type { DayString } from "@/lib/utils/dates";

const statusStyles: Record<
  GoalStatus,
  { icon: typeof CircleCheck; className: string }
> = {
  planned: { icon: CalendarClock, className: "text-muted-foreground" },
  active: { icon: CircleDashed, className: "text-primary" },
  completed: { icon: CircleCheck, className: "text-success" },
  missed: { icon: CircleX, className: "text-destructive" },
};

type GoalListProps = {
  goals: GoalWithProgress[];
  today: DayString;
  /** Leaves out the buttons for changing and deleting. */
  isCompact?: boolean;
};

export function GoalList({ goals, today, isCompact = false }: GoalListProps) {
  return (
    <ul className="divide-y">
      {goals.map((goal) => (
        <GoalItem
          key={goal.id}
          goal={goal}
          today={today}
          isCompact={isCompact}
        />
      ))}
    </ul>
  );
}

function GoalItem({
  goal,
  today,
  isCompact,
}: {
  goal: GoalWithProgress;
  today: DayString;
  isCompact: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [isDone, setDone] = useOptimistic(goal.completedOn !== null);
  const label = getGoalLabel(goal);
  const { icon: Icon, className } = statusStyles[goal.status];
  const name = `${label}${goal.period === "week" ? " this week" : ""}`;

  function toggle(next: boolean) {
    startTransition(async () => {
      setDone(next);
      const result = await setGoalDoneAction({
        goalId: goal.id,
        isDone: next,
      }).catch(() => null);
      if (!result?.ok) {
        toast.error(result?.error ?? "The goal was not saved. Try again.");
      }
    });
  }

  async function remove() {
    const result = await deleteGoalAction(goal.id).catch(() => null);
    if (result?.ok) toast.success("Goal deleted");
    else toast.error(result?.error ?? "Nothing was deleted. Try again.");
  }

  return (
    <li className="flex items-start gap-2 py-2.5 first:pt-0 last:pb-0">
      <div className="min-w-0 flex-1">
        {goal.target === null ? (
          <label className="flex w-fit max-w-full cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={isDone}
              aria-busy={isPending}
              onChange={(event) => toggle(event.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span className="min-w-0 font-medium break-words">{label}</span>
          </label>
        ) : (
          <ProgressMeter
            label={label}
            value={goal.progress}
            max={goal.target}
          />
        )}
        <p className="mt-1 flex items-center gap-1.5 text-muted-foreground">
          <Icon aria-hidden="true" className={`size-4 ${className}`} />
          {goalStatusLabels[goal.status]}
          {/* On other pages, nothing else tells the two apart. */}
          {isCompact
            ? `, ${goal.period === "week" ? "this week" : "today"}`
            : null}
        </p>
      </div>
      {isCompact ? null : (
        <div className="-my-1 flex">
          {getGoalEnd(goal) >= today ? (
            <GoalDialog
              goal={goal}
              period={goal.period}
              day={goal.startsOn}
              today={today}
              trigger={
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Change goal: ${name}`}
                >
                  <Pencil aria-hidden="true" />
                </Button>
              }
            />
          ) : null}
          <ConfirmDialog
            trigger={
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Delete goal: ${name}`}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            }
            title="Delete this goal?"
            description="Only the goal is deleted. Problems you solved and revised stay as they are."
            confirmLabel="Delete"
            destructive
            onConfirm={remove}
          />
        </div>
      )}
    </li>
  );
}
