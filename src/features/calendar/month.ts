export type CalendarMonth = { year: number; /** 0 to 11. */ month: number };

export type CalendarDay = {
  /** Local date as YYYY-MM-DD. */
  key: string;
  day: number;
  inMonth: boolean;
};

export function toDateKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function shiftMonth(
  { year, month }: CalendarMonth,
  offset: number,
): CalendarMonth {
  const date = new Date(year, month + offset, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

/** Whole weeks, starting on Monday, that cover the month. */
export function getMonthWeeks({ year, month }: CalendarMonth): CalendarDay[][] {
  const leadingDays = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weekCount = Math.ceil((leadingDays + daysInMonth) / 7);

  return Array.from({ length: weekCount }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => {
      const date = new Date(year, month, week * 7 + weekday - leadingDays + 1);
      return {
        key: toDateKey(date),
        day: date.getDate(),
        inMonth: date.getMonth() === month,
      };
    }),
  );
}
