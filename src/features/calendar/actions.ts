"use server";

import {
  goalDoneSchema,
  goalIdSchema,
  goalSchema,
  updateGoalSchema,
} from "@/features/calendar/schema";
import {
  createGoal,
  deleteGoal,
  setGoalDone,
  updateGoal,
} from "@/features/calendar/service";
import { getToday } from "@/features/settings/service";
import { runUserAction } from "@/lib/actions/run-user-action";

export async function createGoalAction(input: unknown) {
  return runUserAction(goalSchema, input, async ({ db, userId }, goal) =>
    createGoal(db, userId, goal, await getToday(db, userId)),
  );
}

export async function updateGoalAction(input: unknown) {
  return runUserAction(
    updateGoalSchema,
    input,
    async ({ db, userId }, { goalId, goal }) =>
      updateGoal(db, userId, goalId, goal, await getToday(db, userId)),
  );
}

export async function setGoalDoneAction(input: unknown) {
  return runUserAction(
    goalDoneSchema,
    input,
    async ({ db, userId }, { goalId, isDone }) =>
      setGoalDone(db, userId, goalId, isDone, await getToday(db, userId)),
  );
}

export async function deleteGoalAction(input: unknown) {
  return runUserAction(goalIdSchema, input, async ({ db, userId }, goalId) =>
    deleteGoal(db, userId, goalId),
  );
}
