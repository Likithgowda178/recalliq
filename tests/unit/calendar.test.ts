import { describe, expect, it } from "vitest";

import {
  getGoalEnd,
  getGoalLabel,
  getGoalStatus,
  measureGoal,
  type Goal,
} from "@/features/calendar/goals";
import { goalSchema } from "@/features/calendar/schema";
import { mistakeSchema } from "@/features/mistakes/schema";

const TODAY = "2026-12-23";
const goal = (values: Partial<Goal> = {}): Goal => ({
  id: "1",
  kind: "solve",
  period: "day",
  startsOn: TODAY,
  target: 2,
  title: null,
  completedOn: null,
  ...values,
});

describe("goals", () => {
  it("last a day, or from Monday to Sunday", () => {
    expect(getGoalEnd(goal())).toBe(TODAY);
    expect(getGoalEnd(goal({ period: "week", startsOn: "2026-12-28" }))).toBe(
      "2027-01-03",
    );
  });

  it("are missed only once their last day is over", () => {
    const status = (startsOn: string, progress = 0) =>
      getGoalStatus(goal({ startsOn }), progress, TODAY);
    expect(status("2026-12-22")).toBe("missed");
    expect(status("2026-12-22", 2)).toBe("completed");
    expect(status("2026-12-23", 1)).toBe("active");
    expect(status("2026-12-24")).toBe("planned");
    const week = goal({ period: "week", startsOn: "2026-12-21" });
    expect(getGoalStatus(week, 0, "2026-12-27")).toBe("active");
    expect(getGoalStatus(week, 0, "2026-12-28")).toBe("missed");
  });

  it("without a target are done when ticked off", () => {
    const custom = goal({ kind: "custom", target: null, title: "Read" });
    expect(getGoalStatus(custom, 9, TODAY)).toBe("active");
    expect(getGoalStatus({ ...custom, completedOn: TODAY }, 0, TODAY)).toBe(
      "completed",
    );
    expect(getGoalLabel(custom)).toBe("Read");
    expect(getGoalLabel(goal({ target: 1 }))).toBe("Solve 1 problem");
  });

  it("count only their own kind and days", () => {
    const activity = [
      { day: "2026-12-20", solved: 9, revised: 9 },
      { day: "2026-12-21", solved: 1, revised: 2 },
      { day: "2026-12-27", solved: 1, revised: 3 },
      { day: "2026-12-28", solved: 9, revised: 9 },
    ];
    const week = goal({ period: "week", startsOn: "2026-12-21" });
    expect(measureGoal(week, activity, TODAY).progress).toBe(2);
    expect(
      measureGoal({ ...week, kind: "revise" }, activity, TODAY).progress,
    ).toBe(5);
  });
});

describe("goalSchema", () => {
  const input = {
    kind: "solve",
    period: "day",
    day: TODAY,
    target: "3",
    title: "left over",
    repeat: "",
  };
  it("keeps only what belongs to the kind", () => {
    expect(goalSchema.parse(input)).toMatchObject({
      target: 3,
      title: null,
      repeat: 1,
    });
    expect(
      goalSchema.parse({ ...input, kind: "custom", title: " Read " }),
    ).toMatchObject({ target: null, title: "Read" });
  });
  it("rejects what makes no sense", () => {
    for (const values of [
      { target: "" },
      { target: "0" },
      { target: "501" },
      { target: "1.5" },
      { target: "-1" },
      { day: "2026-02-30" },
      { repeat: "32" },
      { kind: "custom", title: " " },
      { period: "year" },
    ]) {
      const result = goalSchema.safeParse({ ...input, ...values });
      expect(result.success, JSON.stringify(values)).toBe(false);
    }
  });
});

describe("mistakeSchema", () => {
  const input = {
    category: "edge_case",
    description: " Empty list ",
    understanding: "",
    prevention: " ",
    problemId: "",
    topicId: "",
    tags: "",
    occurredOn: TODAY,
  };
  it("trims text and turns empty fields into null", () => {
    expect(mistakeSchema.parse(input)).toEqual({
      ...input,
      description: "Empty list",
      understanding: null,
      prevention: null,
      problemId: null,
      topicId: null,
      tags: [],
    });
  });
  it("needs a category, a description and a real date", () => {
    for (const values of [
      { category: "" },
      { description: "  " },
      { description: "x".repeat(2001) },
      { problemId: "1" },
      { occurredOn: "2026-13-01" },
    ]) {
      expect(mistakeSchema.safeParse({ ...input, ...values }).success).toBe(
        false,
      );
    }
  });
});
