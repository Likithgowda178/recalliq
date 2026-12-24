import type { ProblemStatus } from "@/features/problems/types";
import type { Confidence } from "@/features/revision/types";
import { addDays, type DayString } from "@/lib/utils/dates";

/*
 * The spaced repetition rules. Everything here is plain calculation without a
 * database or a clock, so the same input always gives the same date.
 */

export type SchedulingRules = {
  /** Days between revisions, from the first to the longest. */
  intervals: readonly number[];
  /** How many intervals "Needed hints" goes back. */
  hintsStepBack: number;
  /** The interval "Forgot" returns to. 0 is the first one. */
  forgotStep: number;
};

export const defaultRules: SchedulingRules = {
  intervals: [1, 3, 7, 14, 30, 60],
  hintsStepBack: 1,
  forgotStep: 0,
};

/** A problem that cannot be revised in its current state. */
export class SchedulingError extends Error {
  override name = "SchedulingError";
}

type Schedule = {
  /** Position in `intervals`. */
  step: number;
  intervalDays: number;
  reviseOn: DayString;
};

/** Keeps a saved step usable after the user has shortened their intervals. */
function clampStep({ intervals }: SchedulingRules, step: number) {
  if (intervals.length === 0) {
    throw new SchedulingError("There are no revision intervals.");
  }
  return Math.min(Math.max(Math.trunc(step), 0), intervals.length - 1);
}

/**
 * The first revision of a newly solved problem. A problem that was solved long
 * ago is due today, not on a date that has already passed.
 */
export function scheduleFirst(
  rules: SchedulingRules,
  solvedOn: DayString,
  today: DayString,
): Schedule {
  const step = clampStep(rules, 0);
  const intervalDays = rules.intervals[step];
  const planned = addDays(solvedOn, intervalDays);
  return { step, intervalDays, reviseOn: planned < today ? today : planned };
}

/** The interval a rating leads to, before any date is involved. */
export function getNextStep(
  rules: SchedulingRules,
  step: number,
  confidence: Confidence,
) {
  const current = clampStep(rules, step);
  switch (confidence) {
    case "easy":
      return clampStep(rules, current + 1);
    case "needed_hints":
      return clampStep(rules, current - rules.hintsStepBack);
    case "forgot":
      // Never further ahead than it already was.
      return Math.min(clampStep(rules, rules.forgotStep), current);
  }
}

/**
 * The revision after this one. It counts from the day the problem was really
 * revised, so an overdue problem never gets a date in the past.
 */
export function scheduleNext(
  rules: SchedulingRules,
  current: {
    status: ProblemStatus;
    reviseOn: DayString | null;
    step: number;
  },
  confidence: Confidence,
  today: DayString,
): Schedule {
  if (current.status !== "solved") {
    throw new SchedulingError("Only solved problems can be revised.");
  }
  if (!current.reviseOn) {
    throw new SchedulingError("This problem has no revision date.");
  }
  if (current.reviseOn > today) {
    throw new SchedulingError("This problem is not due yet.");
  }
  const step = getNextStep(rules, current.step, confidence);
  const intervalDays = rules.intervals[step];
  return { step, intervalDays, reviseOn: addDays(today, intervalDays) };
}
