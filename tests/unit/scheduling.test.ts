import { describe, expect, it } from "vitest";

import { intervalsSchema } from "@/features/revision/schema";
import {
  defaultRules,
  getNextStep,
  scheduleFirst,
  scheduleNext,
  SchedulingError,
  type SchedulingRules,
} from "@/features/revision/scheduling";
import { addDays, getDayInTimeZone } from "@/lib/utils/dates";

const TODAY = "2026-12-23";
const due = (step: number, reviseOn = TODAY) =>
  ({ status: "solved", reviseOn, step }) as const;

describe("default rules", () => {
  it("use the intervals 1, 3, 7, 14, 30 and 60 days", () => {
    expect(defaultRules.intervals).toEqual([1, 3, 7, 14, 30, 60]);
  });
});

describe("first revision", () => {
  it("is one interval after the day the problem was solved", () => {
    expect(scheduleFirst(defaultRules, TODAY, TODAY)).toEqual({
      step: 0,
      intervalDays: 1,
      reviseOn: "2026-12-24",
    });
  });

  it("is due today when that day has already passed", () => {
    expect(scheduleFirst(defaultRules, "2020-01-01", TODAY).reviseOn).toBe(
      TODAY,
    );
    expect(scheduleFirst(defaultRules, "2026-12-22", TODAY).reviseOn).toBe(
      TODAY,
    );
  });
});

describe("interval transitions", () => {
  // [step now, days after Easy, after Needed hints, after Forgot]
  it.each([
    [0, 3, 1, 1],
    [1, 7, 1, 1],
    [2, 14, 3, 1],
    [3, 30, 7, 1],
    [4, 60, 14, 1],
    [5, 60, 30, 1],
  ])("from step %i", (step, easy, hints, forgot) => {
    const days = (confidence: "easy" | "needed_hints" | "forgot") =>
      scheduleNext(defaultRules, due(step), confidence, TODAY).intervalDays;
    expect(days("easy")).toBe(easy);
    expect(days("needed_hints")).toBe(hints);
    expect(days("forgot")).toBe(forgot);
  });

  it("never waits longer after hints or a miss than before", () => {
    for (const step of defaultRules.intervals.keys()) {
      expect(getNextStep(defaultRules, step, "needed_hints")).toBeLessThan(
        Math.max(step, 1),
      );
      expect(getNextStep(defaultRules, step, "forgot")).toBe(0);
    }
  });

  it("reaches the longest interval and stays there", () => {
    let day = TODAY;
    let step = 0;
    const gaps: number[] = [];
    for (let count = 0; count < 7; count += 1) {
      const next = scheduleNext(defaultRules, due(step, day), "easy", day);
      gaps.push(next.intervalDays);
      ({ step } = next);
      day = next.reviseOn;
    }
    expect(gaps).toEqual([3, 7, 14, 30, 60, 60, 60]);
    expect(day).toBe(addDays(TODAY, 234));
  });

  it("climbs again after a miss", () => {
    const missed = scheduleNext(defaultRules, due(4), "forgot", TODAY);
    const next = scheduleNext(
      defaultRules,
      due(missed.step, missed.reviseOn),
      "easy",
      missed.reviseOn,
    );
    expect([missed.intervalDays, next.intervalDays]).toEqual([1, 3]);
  });
});

describe("overdue and missed revisions", () => {
  it("count from the day of the revision, not the missed date", () => {
    const next = scheduleNext(
      defaultRules,
      due(2, "2026-10-01"),
      "easy",
      TODAY,
    );
    expect(next).toEqual({
      step: 3,
      intervalDays: 14,
      reviseOn: "2027-01-06",
    });
  });

  it("always give a date after today", () => {
    for (const confidence of ["easy", "needed_hints", "forgot"] as const) {
      for (const step of defaultRules.intervals.keys()) {
        const { reviseOn } = scheduleNext(
          defaultRules,
          due(step, "2025-01-01"),
          confidence,
          TODAY,
        );
        expect(reviseOn > TODAY).toBe(true);
      }
    }
  });
});

describe("invalid states", () => {
  it.each([
    ["not solved", { status: "attempted", reviseOn: TODAY, step: 0 }],
    ["never started", { status: "not_started", reviseOn: null, step: 0 }],
    ["without a date", { status: "solved", reviseOn: null, step: 0 }],
    ["not due yet", { status: "solved", reviseOn: "2026-12-24", step: 0 }],
  ] as const)("refuses a problem that is %s", (_, state) => {
    expect(() => scheduleNext(defaultRules, state, "easy", TODAY)).toThrow(
      SchedulingError,
    );
  });

  it("refuses rules without intervals", () => {
    const rules = { ...defaultRules, intervals: [] };
    expect(() => scheduleFirst(rules, TODAY, TODAY)).toThrow(SchedulingError);
  });
});

describe("custom rules", () => {
  const rules: SchedulingRules = {
    intervals: [2, 5, 10, 20],
    hintsStepBack: 2,
    forgotStep: 1,
  };

  it("change every transition", () => {
    const days = (
      step: number,
      confidence: "easy" | "needed_hints" | "forgot",
    ) => scheduleNext(rules, due(step), confidence, TODAY).intervalDays;
    expect(days(0, "easy")).toBe(5);
    expect(days(3, "needed_hints")).toBe(5);
    expect(days(3, "forgot")).toBe(5);
    // Forgetting never moves a problem further away than it was.
    expect(days(0, "forgot")).toBe(2);
  });

  it("keep working after the list became shorter", () => {
    expect(
      scheduleNext({ ...rules, intervals: [2, 5] }, due(5), "easy", TODAY)
        .intervalDays,
    ).toBe(5);
  });

  it("are checked before they are saved", () => {
    const parse = (intervals: string) =>
      intervalsSchema.safeParse({ intervals });
    expect(parse(" 1, 3 ,7 ").data?.intervals).toEqual([1, 3, 7]);
    for (const wrong of ["", "1", "3, 1", "1, 1", "0, 2", "1, 400", "1; 3"]) {
      expect(parse(wrong).success, wrong).toBe(false);
    }
    expect(parse("1,2,3,4,5,6,7,8,9,10,11,12,13").success).toBe(false);
  });
});

describe("calendar and time zones", () => {
  it("crosses months, years, leap days and clock changes", () => {
    const next = (today: string) =>
      scheduleNext(defaultRules, due(0, today), "easy", today).reviseOn;
    expect(next("2026-12-30")).toBe("2027-01-02");
    expect(next("2028-02-27")).toBe("2028-03-01");
    // Clocks change in Europe on 28 March 2027. Days are still whole days.
    expect(next("2027-03-27")).toBe("2027-03-30");
  });

  it("gives two users different dates at the same moment", () => {
    const moment = new Date("2026-12-23T19:00:00Z");
    const next = (zone: string) => {
      const today = getDayInTimeZone(zone, moment);
      return scheduleNext(defaultRules, due(0, "2026-12-20"), "forgot", today)
        .reviseOn;
    };
    expect(next("America/Los_Angeles")).toBe("2026-12-24");
    expect(next("Asia/Kolkata")).toBe("2026-12-25");
  });
});
