import { describe, expect, it } from "vitest";

import { getMonthWeeks, shiftMonth } from "@/features/calendar/month";
import { filterProblems } from "@/features/problems/filter-problems";
import type { ProblemListItem } from "@/features/problems/types";
import { getPageItems } from "@/lib/utils/pagination";

describe("getPageItems", () => {
  it("shows every page when there are few", () => {
    expect(getPageItems(2, 4)).toEqual([1, 2, 3, 4]);
  });

  it("shortens long lists around the current page", () => {
    expect(getPageItems(1, 20)).toEqual([1, 2, 3, 4, 5, "gap-end", 20]);
    expect(getPageItems(10, 20)).toEqual([
      1,
      "gap-start",
      9,
      10,
      11,
      "gap-end",
      20,
    ]);
    expect(getPageItems(20, 20)).toEqual([1, "gap-start", 16, 17, 18, 19, 20]);
  });
});

describe("month calendar", () => {
  it("covers a leap February in whole weeks from Monday", () => {
    const weeks = getMonthWeeks({ year: 2028, month: 1 });
    const days = weeks.flat();
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(days.filter(({ inMonth }) => inMonth)).toHaveLength(29);
    expect(days[0].key).toBe("2028-01-31");
    expect(days[1].key).toBe("2028-02-01");
  });

  it("crosses year boundaries", () => {
    expect(shiftMonth({ year: 2026, month: 11 }, 1)).toEqual({
      year: 2027,
      month: 0,
    });
    expect(shiftMonth({ year: 2027, month: 0 }, -1)).toEqual({
      year: 2026,
      month: 11,
    });
  });
});

describe("filterProblems", () => {
  const problems: ProblemListItem[] = [
    { id: "1", title: "First", topic: "A", difficulty: "easy", status: "todo" },
    {
      id: "2",
      title: "Second",
      topic: "B",
      difficulty: "hard",
      status: "todo",
    },
    {
      id: "3",
      title: "Third",
      topic: "B",
      difficulty: "easy",
      status: "solved",
    },
  ];
  const ids = (search: string, filters = {}) =>
    filterProblems(problems, search, filters).map(({ id }) => id);

  it("ignores case and surrounding spaces in the search", () => {
    expect(ids("  sEc ")).toEqual(["2"]);
  });

  it("treats options as alternatives and groups as combined", () => {
    expect(ids("", { difficulty: ["easy", "hard"] })).toEqual(["1", "2", "3"]);
    expect(ids("", { difficulty: ["easy"], topic: ["B"] })).toEqual(["3"]);
    expect(ids("", { difficulty: [] })).toEqual(["1", "2", "3"]);
  });
});
