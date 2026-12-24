import type { ProblemStatus } from "@/features/problems/types";
import type { DayString } from "@/lib/utils/dates";

type StatusDates = {
  attemptedOn: DayString | null;
  solvedOn: DayString | null;
  reviseOn: DayString | null;
};

/**
 * The dates that go with a status. A first attempt or solution counts for
 * today unless a date is already known, and going back clears later dates.
 */
export function getStatusDates(
  status: ProblemStatus,
  current: StatusDates,
  today: DayString,
): StatusDates {
  switch (status) {
    case "not_started":
      return { attemptedOn: null, solvedOn: null, reviseOn: null };
    case "attempted":
      return {
        attemptedOn: current.attemptedOn ?? today,
        solvedOn: null,
        reviseOn: null,
      };
    case "solved":
      return {
        attemptedOn: current.attemptedOn,
        solvedOn: current.solvedOn ?? today,
        reviseOn: current.reviseOn,
      };
  }
}
