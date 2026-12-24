import { describe, expect, it } from "vitest";

import { getMonthWeeks, shiftMonth } from "@/features/calendar/month";
import { toExcerpt } from "@/features/notes/excerpt";
import { applyFormat } from "@/features/notes/markdown-format";
import { parseTags } from "@/features/notes/schema";
import {
  addDays,
  formatWeekday,
  getDayInTimeZone,
  isDay,
  isTimeZone,
} from "@/lib/utils/dates";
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

describe("days", () => {
  it("follows the time zone, not the server", () => {
    const moment = new Date("2026-12-23T19:00:00Z");
    expect(getDayInTimeZone("Asia/Kolkata", moment)).toBe("2026-12-24");
    expect(getDayInTimeZone("UTC", moment)).toBe("2026-12-23");
    expect(getDayInTimeZone("America/Los_Angeles", moment)).toBe("2026-12-23");
  });

  it("adds days across months and leap years", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(formatWeekday("2026-12-23")).toBe("Wed 23");
  });

  it("rejects days and zones that do not exist", () => {
    expect(isDay("2026-02-30")).toBe(false);
    expect(isDay("23-12-2026")).toBe(false);
    expect(isDay("2028-02-29")).toBe(true);
    expect(isTimeZone("Asia/Kolkata")).toBe(true);
    expect(isTimeZone("Mars/Base")).toBe(false);
  });
});

describe("note helpers", () => {
  it("cleans up tags", () => {
    expect(parseTags("Two  Pointers, #edge cases,, two pointers")).toEqual([
      "two pointers",
      "edge cases",
    ]);
  });

  it("makes a plain excerpt from Markdown", () => {
    expect(
      toExcerpt(
        "## Idea\n\n- use a **map**\n\n```py\nx = 1\n```\n[a](https://a.test)",
      ),
    ).toBe("Idea use a map x = 1 a");
  });

  it("leaves table lines out of an excerpt", () => {
    expect(toExcerpt("| Case | Cost |\n| --- | :-: |\n| Best | O(1) |")).toBe(
      "Case Cost Best O(1)",
    );
  });

  it("wraps the selection and keeps it selected", () => {
    const edit = applyFormat({ text: "use a map", start: 6, end: 9 }, "bold");
    expect(edit.text).toBe("use a **map**");
    expect(edit.text.slice(edit.start, edit.end)).toBe("map");
  });

  it("puts code blocks on their own lines", () => {
    expect(
      applyFormat({ text: "a b c", start: 2, end: 3 }, "codeBlock").text,
    ).toBe("a \n```\nb\n```\n c");
  });

  it("turns every selected line into a list item", () => {
    expect(
      applyFormat({ text: "x\none\ntwo", start: 3, end: 8 }, "list").text,
    ).toBe("x\n- one\n- two");
  });
});
