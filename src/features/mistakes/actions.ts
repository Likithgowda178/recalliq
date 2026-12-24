"use server";

import {
  mistakeIdSchema,
  mistakeSchema,
  updateMistakeSchema,
} from "@/features/mistakes/schema";
import {
  createMistake,
  deleteMistake,
  updateMistake,
} from "@/features/mistakes/service";
import { getToday } from "@/features/settings/service";
import { runUserAction } from "@/lib/actions/run-user-action";

export async function createMistakeAction(input: unknown) {
  return runUserAction(mistakeSchema, input, async ({ db, userId }, mistake) =>
    createMistake(db, userId, mistake, await getToday(db, userId)),
  );
}

export async function updateMistakeAction(input: unknown) {
  return runUserAction(
    updateMistakeSchema,
    input,
    async ({ db, userId }, { mistakeId, mistake }) =>
      updateMistake(db, userId, mistakeId, mistake, await getToday(db, userId)),
  );
}

export async function deleteMistakeAction(input: unknown) {
  return runUserAction(
    mistakeIdSchema,
    input,
    async ({ db, userId }, mistakeId) => deleteMistake(db, userId, mistakeId),
  );
}
