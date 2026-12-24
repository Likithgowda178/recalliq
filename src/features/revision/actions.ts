"use server";

import { z } from "zod";

import {
  completeRevisionSchema,
  intervalsSchema,
  recallProblemSchema,
} from "@/features/revision/schema";
import {
  completeRevision,
  getAnswers,
  scheduleUnscheduled,
} from "@/features/revision/service";
import { getToday, updateRevisionIntervals } from "@/features/settings/service";
import { runUserAction } from "@/lib/actions/run-user-action";

export async function completeRevisionAction(input: unknown) {
  return runUserAction(
    completeRevisionSchema,
    input,
    async ({ db, userId }, revision) =>
      completeRevision(db, userId, revision, await getToday(db, userId)),
  );
}

export async function getAnswersAction(input: unknown) {
  return runUserAction(
    recallProblemSchema,
    input,
    async ({ db, userId }, problemId) => getAnswers(db, userId, problemId),
    { revalidate: false },
  );
}

export async function scheduleUnscheduledAction() {
  return runUserAction(z.undefined(), undefined, async ({ db, userId }) =>
    scheduleUnscheduled(db, userId, await getToday(db, userId)),
  );
}

export async function saveIntervalsAction(input: unknown) {
  return runUserAction(
    intervalsSchema,
    input,
    async ({ db, userId }, { intervals }) =>
      updateRevisionIntervals(db, userId, intervals),
  );
}
