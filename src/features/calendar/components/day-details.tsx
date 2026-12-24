import Link from "next/link";
import type { ReactNode } from "react";
import { CircleCheck, Clock, Plus, type LucideIcon } from "lucide-react";

import { SectionCard } from "@/components/shared/section-card";
import { Button } from "@/components/ui/button";
import { GoalDialog } from "@/features/calendar/components/goal-dialog";
import { GoalList } from "@/features/calendar/components/goal-list";
import type { GoalWithProgress } from "@/features/calendar/goals";
import type { CalendarDay, DayRecord } from "@/features/calendar/service";
import {
  addDays,
  formatLongDay,
  formatShortDay,
  getWeekStart,
  type DayString,
} from "@/lib/utils/dates";

type DayDetailsProps = {
  day: CalendarDay;
  /** The problems of this day, or of more days. */
  records: DayRecord[];
  today: DayString;
};

/** Everything about one day, with planned and completed work kept apart. */
export function DayDetails({ day, records, today }: DayDetailsProps) {
  const isOver = day.day < today;
  const list = (kind: DayRecord["kind"]) =>
    records.filter((record) => record.day === day.day && record.kind === kind);
  const isEmpty = day.solved + day.attempted + day.revised + day.toRevise === 0;

  return (
    <SectionCard
      title={formatLongDay(day.day)}
      description={day.day === today ? "Today" : undefined}
      action={
        isOver ? undefined : (
          <GoalDialog
            period="day"
            day={day.day}
            today={today}
            trigger={
              <Button
                variant="outline"
                aria-label={`Add a goal for ${formatLongDay(day.day)}`}
              >
                <Plus aria-hidden="true" />
                Goal
              </Button>
            }
          />
        )
      }
    >
      <div className="space-y-4">
        {day.goals.length ? <GoalList goals={day.goals} today={today} /> : null}
        <RecordGroup
          icon={Clock}
          title="Planned revisions"
          total={day.toRevise}
          records={list("toRevise")}
          action={
            day.day === today ? (
              <Link
                href="/revision"
                className="text-primary underline underline-offset-4"
              >
                Start revising
              </Link>
            ) : null
          }
        />
        <RecordGroup
          icon={CircleCheck}
          title="Solved"
          total={day.solved}
          records={list("solved")}
        />
        <RecordGroup
          icon={CircleCheck}
          title="Revised"
          total={day.revised}
          records={list("revised")}
        />
        <RecordGroup
          icon={CircleCheck}
          title="Attempted"
          total={day.attempted}
          records={list("attempted")}
        />
        {isEmpty ? (
          <p className="text-muted-foreground">
            {isOver
              ? "No practice on this day."
              : day.day === today
                ? "Nothing done yet, and no revisions are due."
                : "No revisions are planned."}
          </p>
        ) : null}
      </div>
    </SectionCard>
  );
}

function RecordGroup({
  icon: Icon,
  title,
  total,
  records,
  action,
}: {
  icon: LucideIcon;
  title: string;
  total: number;
  records: DayRecord[];
  action?: ReactNode;
}) {
  if (total === 0) return null;
  const hidden = total - records.length;
  return (
    <div>
      <h3 className="flex items-center gap-1.5 font-medium">
        <Icon
          aria-hidden="true"
          className={
            Icon === CircleCheck
              ? "size-4 text-success"
              : "size-4 text-muted-foreground"
          }
        />
        {title}
        <span className="text-muted-foreground tabular-nums">{total}</span>
      </h3>
      <ul className="mt-1 space-y-1 pl-5.5">
        {records.map(({ id, title: name }, index) => (
          <li key={`${id}-${index}`} className="break-words">
            {id ? (
              <Link
                href={`/problems/${id}`}
                className="underline-offset-4 hover:underline"
              >
                {name}
              </Link>
            ) : (
              name
            )}
          </li>
        ))}
        {hidden > 0 ? (
          <li className="text-muted-foreground">and {hidden} more</li>
        ) : null}
        {action ? <li>{action}</li> : null}
      </ul>
    </div>
  );
}

/** The goals of the week that holds a day. */
export function WeekGoals({
  day,
  goals,
  today,
}: {
  day: DayString;
  goals: GoalWithProgress[];
  today: DayString;
}) {
  const start = getWeekStart(day);
  const end = addDays(start, 6);
  const own = goals.filter(({ startsOn }) => startsOn === start);
  return (
    <SectionCard
      title="Weekly goals"
      description={`${formatShortDay(start)} to ${formatShortDay(end)}`}
      action={
        end < today ? undefined : (
          <GoalDialog
            period="week"
            day={start < today ? today : start}
            today={today}
            trigger={
              <Button variant="outline" aria-label="Add a goal for this week">
                <Plus aria-hidden="true" />
                Goal
              </Button>
            }
          />
        )
      }
    >
      {own.length ? (
        <GoalList goals={own} today={today} />
      ) : (
        <p className="text-muted-foreground">No goals for this week.</p>
      )}
    </SectionCard>
  );
}
