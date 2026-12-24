import { addDays, getWeekStart, type DayString } from "@/lib/utils/dates";

/** The first day of the month that lies `offset` months from `day`. */
export function shiftMonth(day: DayString, offset: number): DayString {
  const [year, month] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1 + offset, 1))
    .toISOString()
    .slice(0, 10);
}

/** Whole weeks, starting on Monday, that cover the month of `day`. */
export function getMonthWeeks(day: DayString): DayString[][] {
  const start = getWeekStart(shiftMonth(day, 0));
  const nextMonth = shiftMonth(day, 1);
  const weeks: DayString[][] = [];
  for (let monday = start; monday < nextMonth; monday = addDays(monday, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, index) => addDays(monday, index)));
  }
  return weeks;
}
