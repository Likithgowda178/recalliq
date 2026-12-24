import Link from "next/link";

import {
  DayMarks,
  describeDay,
  MarksLegend,
} from "@/features/calendar/components/day-marks";
import { calendarHref } from "@/features/calendar/list-params";
import { getMonthWeeks } from "@/features/calendar/month";
import type { CalendarDay } from "@/features/calendar/service";
import { cn } from "@/lib/utils";
import { formatLongDay, type DayString } from "@/lib/utils/dates";

const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

type MonthGridProps = {
  days: CalendarDay[];
  selected: DayString;
  today: DayString;
};

/** Each day is a link that shows its details beside the month. */
export function MonthGrid({ days, selected, today }: MonthGridProps) {
  const byDay = new Map(days.map((entry) => [entry.day, entry]));
  const month = selected.slice(0, 7);

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <table className="w-full table-fixed border-collapse text-sm">
        <caption className="sr-only">
          Completed work, planned revisions and goals of each day
        </caption>
        <thead>
          <tr>
            {weekdays.map((weekday) => (
              <th
                key={weekday}
                scope="col"
                abbr={weekday}
                className="border-b py-2 font-medium text-muted-foreground"
              >
                {weekday.slice(0, 3)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {getMonthWeeks(selected).map((week) => (
            <tr key={week[0]} className="border-b last:border-b-0">
              {week.map((day) => {
                const entry = byDay.get(day)!;
                const summary = describeDay(entry);
                return (
                  <td
                    key={day}
                    className={cn(
                      "border-r p-0 align-top last:border-r-0",
                      !day.startsWith(month) && "bg-muted/50",
                    )}
                  >
                    <Link
                      href={calendarHref("month", day)}
                      scroll={false}
                      aria-current={day === selected ? "true" : undefined}
                      className={cn(
                        "relative flex min-h-22 flex-col gap-1 p-1 transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:p-1.5 lg:min-h-24",
                        day === selected &&
                          "ring-2 ring-primary ring-inset focus-visible:ring-foreground",
                      )}
                    >
                      <span className="sr-only">
                        {`${formatLongDay(day)}${day === today ? ", today" : ""}${summary ? `: ${summary}` : ""}`}
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-6 items-center justify-center rounded-full tabular-nums",
                          !day.startsWith(month) && "text-muted-foreground",
                          day === today &&
                            "bg-primary font-semibold text-primary-foreground",
                        )}
                      >
                        {Number(day.slice(8))}
                      </span>
                      <DayMarks day={entry} />
                    </Link>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <MarksLegend />
    </div>
  );
}
