"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getMonthWeeks,
  shiftMonth,
  toDateKey,
  type CalendarMonth,
} from "@/features/calendar/month";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";

const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const monthFormat = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
});

/** Waits for the browser, because the server does not know the local date. */
export function MonthCalendar() {
  const hydrated = useHydrated();

  if (!hydrated) {
    return (
      <div role="status">
        <span className="sr-only">Loading calendar</span>
        <Skeleton className="h-112 rounded-xl" />
      </div>
    );
  }
  return <LocalMonthCalendar />;
}

function LocalMonthCalendar() {
  const [today] = useState(() => new Date());
  const currentMonth = { year: today.getFullYear(), month: today.getMonth() };
  const [visible, setVisible] = useState<CalendarMonth>(currentMonth);

  const todayKey = toDateKey(today);
  const isCurrentMonth =
    visible.year === currentMonth.year && visible.month === currentMonth.month;

  return (
    <section
      aria-labelledby="calendar-month"
      className="overflow-hidden rounded-xl border bg-card"
    >
      <div className="flex items-center gap-1 border-b p-3 sm:px-4">
        <h2
          id="calendar-month"
          aria-live="polite"
          className="mr-auto text-section-title"
        >
          {monthFormat.format(new Date(visible.year, visible.month, 1))}
        </h2>
        <Button
          variant="outline"
          size="lg"
          disabled={isCurrentMonth}
          onClick={() => setVisible(currentMonth)}
        >
          Today
        </Button>
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label="Previous month"
          onClick={() => setVisible((month) => shiftMonth(month, -1))}
        >
          <ChevronLeft aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label="Next month"
          onClick={() => setVisible((month) => shiftMonth(month, 1))}
        >
          <ChevronRight aria-hidden="true" />
        </Button>
      </div>
      <table className="w-full table-fixed border-collapse text-sm">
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
          {getMonthWeeks(visible).map((week) => (
            <tr key={week[0].key} className="border-b last:border-b-0">
              {week.map(({ key, day, inMonth }) => (
                <td
                  key={key}
                  aria-current={key === todayKey ? "date" : undefined}
                  className={cn(
                    "h-12 border-r p-1 align-top last:border-r-0 sm:h-16 sm:p-1.5 lg:h-20",
                    !inMonth && "bg-muted/50 text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full tabular-nums",
                      key === todayKey &&
                        "bg-primary font-semibold text-primary-foreground",
                    )}
                  >
                    {day}
                  </span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t px-4 py-3 text-sm text-muted-foreground">
        Nothing is planned. Adding study sessions is not available yet.
      </p>
    </section>
  );
}
