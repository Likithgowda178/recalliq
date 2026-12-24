import { firstParam, type SearchParams } from "@/features/problems/list-params";
import { isDay, type DayString } from "@/lib/utils/dates";

export type CalendarView = "month" | "week";

const FIRST_DAY = "2000-01-01";
const LAST_DAY = "2099-12-31";

/** Starts on today when the address names no usable day. */
export function parseCalendarParams(params: SearchParams, today: DayString) {
  const date = firstParam(params.date);
  const isUsable = isDay(date) && date >= FIRST_DAY && date <= LAST_DAY;
  const view: CalendarView =
    firstParam(params.view) === "week" ? "week" : "month";
  return { view, date: isUsable ? date : today };
}

export const calendarHref = (view: CalendarView, date: DayString) =>
  `/calendar?view=${view}&date=${date}`;
