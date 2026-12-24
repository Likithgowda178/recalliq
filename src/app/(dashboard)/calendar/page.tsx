import type { Metadata } from "next";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { ButtonLink } from "@/components/shared/button-link";
import { GuideLayout } from "@/components/shared/guide-layout";
import { PageHeader } from "@/components/shared/page-header";
import { StatTile } from "@/components/shared/stat-tile";
import {
  DayDetails,
  WeekGoals,
} from "@/features/calendar/components/day-details";
import { MonthGrid } from "@/features/calendar/components/month-grid";
import {
  calendarHref,
  parseCalendarParams,
  type CalendarView,
} from "@/features/calendar/list-params";
import { getMonthWeeks, shiftMonth } from "@/features/calendar/month";
import { getCalendar, listDayRecords } from "@/features/calendar/service";
import { requireUserContext } from "@/lib/auth/session";
import {
  addDays,
  formatDay,
  formatMonth,
  formatShortDay,
  getWeekStart,
} from "@/lib/utils/dates";

export const metadata: Metadata = { title: "Study Calendar" };

const views: { value: CalendarView; label: string }[] = [
  { value: "month", label: "Month" },
  { value: "week", label: "Week" },
];

export default async function CalendarPage({
  searchParams,
}: PageProps<"/calendar">) {
  const { db, user, today } = await requireUserContext();
  const { view, date } = parseCalendarParams(await searchParams, today);
  const isMonth = view === "month";
  const weekStart = getWeekStart(date);
  const start = isMonth ? getWeekStart(shiftMonth(date, 0)) : weekStart;
  const weeks = isMonth ? getMonthWeeks(date).length : 1;
  const [{ days, weekGoals, summary }, records] = await Promise.all([
    getCalendar(db, user.id, { start, weeks, today }),
    isMonth
      ? listDayRecords(db, user.id, date, date, today)
      : listDayRecords(db, user.id, weekStart, addDays(weekStart, 6), today),
  ]);

  const unit = isMonth ? "month" : "week";
  const previous = isMonth ? shiftMonth(date, -1) : addDays(date, -7);
  const next = isMonth ? shiftMonth(date, 1) : addDays(date, 7);
  const heading = isMonth
    ? formatMonth(date)
    : `${formatShortDay(weekStart)} to ${formatDay(addDays(weekStart, 6))}`;
  const goals = <WeekGoals day={date} goals={weekGoals} today={today} />;
  const summaryTiles = (
    <dl className="grid grid-cols-3 gap-3">
      <StatTile label="Goals reached" value={summary.completed} />
      <StatTile label="Goals missed" value={summary.missed} />
      <StatTile label="Goals open" value={summary.open} />
    </dl>
  );

  return (
    <>
      <PageHeader
        title="Study Calendar"
        description="Your goals and planned revisions, next to what you have completed."
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 aria-live="polite" className="mr-auto text-section-title">
          {heading}
        </h2>
        <nav aria-label="Calendar view" className="flex gap-1">
          {views.map(({ value, label }) => (
            <ButtonLink
              key={value}
              href={calendarHref(value, date)}
              scroll={false}
              variant={value === view ? "secondary" : "ghost"}
              size="lg"
              aria-current={value === view ? "page" : undefined}
            >
              {label}
            </ButtonLink>
          ))}
        </nav>
        <nav aria-label="Dates" className="flex gap-1">
          <ButtonLink
            href={calendarHref(view, today)}
            scroll={false}
            variant="outline"
            size="lg"
          >
            Today
          </ButtonLink>
          <ButtonLink
            href={calendarHref(view, previous)}
            scroll={false}
            variant="ghost"
            size="icon-lg"
            aria-label={`Previous ${unit}`}
          >
            <ChevronLeft aria-hidden="true" />
          </ButtonLink>
          <ButtonLink
            href={calendarHref(view, next)}
            scroll={false}
            variant="ghost"
            size="icon-lg"
            aria-label={`Next ${unit}`}
          >
            <ChevronRight aria-hidden="true" />
          </ButtonLink>
        </nav>
      </div>
      {isMonth ? (
        <GuideLayout
          guide={
            <div className="space-y-4">
              <DayDetails
                day={days.find(({ day }) => day === date)!}
                records={records}
                today={today}
              />
              {goals}
            </div>
          }
        >
          <div className="space-y-4">
            <MonthGrid days={days} selected={date} today={today} />
            {summaryTiles}
          </div>
        </GuideLayout>
      ) : (
        <GuideLayout
          guide={
            <div className="space-y-4">
              {goals}
              {summaryTiles}
            </div>
          }
        >
          <ul className="space-y-4">
            {days.map((day) => (
              <li key={day.day}>
                <DayDetails day={day} records={records} today={today} />
              </li>
            ))}
          </ul>
        </GuideLayout>
      )}
    </>
  );
}
