"use server";

import {
  createProblemSchema,
  problemIdSchema,
  problemSearchSchema,
  setSolveMethodSchema,
  setStatusSchema,
  updateProblemSchema,
  updateTrackingSchema,
} from "@/features/problems/schema";
import {
  createProblem,
  deleteProblem,
  searchProblems,
  setProblemStatus,
  setSolveMethod,
  updateProblem,
  updateTracking,
} from "@/features/problems/service";
import { getToday } from "@/features/settings/service";
import { runUserAction } from "@/lib/actions/run-user-action";

export async function createProblemAction(input: unknown) {
  return runUserAction(
    createProblemSchema,
    input,
    async ({ db, userId }, { problem, allowSimilar }) =>
      createProblem(
        db,
        userId,
        problem,
        await getToday(db, userId),
        allowSimilar,
      ),
  );
}

export async function updateProblemAction(input: unknown) {
  return runUserAction(
    updateProblemSchema,
    input,
    async ({ db, userId }, { problemId, problem }) =>
      updateProblem(db, userId, problemId, problem, await getToday(db, userId)),
  );
}

export async function updateTrackingAction(input: unknown) {
  return runUserAction(
    updateTrackingSchema,
    input,
    async ({ db, userId }, { problemId, tracking }) =>
      updateTracking(
        db,
        userId,
        problemId,
        tracking,
        await getToday(db, userId),
      ),
  );
}

export async function setProblemStatusAction(input: unknown) {
  return runUserAction(
    setStatusSchema,
    input,
    async ({ db, userId }, { problemId, status }) =>
      setProblemStatus(
        db,
        userId,
        problemId,
        status,
        await getToday(db, userId),
      ),
  );
}

export async function setSolveMethodAction(input: unknown) {
  return runUserAction(
    setSolveMethodSchema,
    input,
    async ({ db, userId }, { problemId, solvedHow }) =>
      setSolveMethod(db, userId, problemId, solvedHow),
  );
}

export async function deleteProblemAction(input: unknown) {
  return runUserAction(
    problemIdSchema,
    input,
    async ({ db, userId }, problemId) => deleteProblem(db, userId, problemId),
  );
}

export async function searchProblemsAction(input: unknown) {
  return runUserAction(
    problemSearchSchema,
    input,
    async ({ db, userId }, search) => searchProblems(db, userId, search),
    { revalidate: false },
  );
}
