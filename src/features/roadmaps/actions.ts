"use server";

import {
  roadmapIdSchema,
  roadmapSchema,
  updateRoadmapSchema,
} from "@/features/roadmaps/schema";
import {
  createRoadmap,
  deleteRoadmap,
  startRoadmap,
  stopRoadmap,
  updateRoadmap,
} from "@/features/roadmaps/service";
import { runUserAction } from "@/lib/actions/run-user-action";

export async function createRoadmapAction(input: unknown) {
  return runUserAction(roadmapSchema, input, async ({ db, userId }, roadmap) =>
    createRoadmap(db, userId, roadmap),
  );
}

export async function updateRoadmapAction(input: unknown) {
  return runUserAction(
    updateRoadmapSchema,
    input,
    async ({ db, userId }, { roadmapId, roadmap }) =>
      updateRoadmap(db, userId, roadmapId, roadmap),
  );
}

export async function deleteRoadmapAction(input: unknown) {
  return runUserAction(roadmapIdSchema, input, async ({ db, userId }, id) =>
    deleteRoadmap(db, userId, id),
  );
}

export async function startRoadmapAction(input: unknown) {
  return runUserAction(roadmapIdSchema, input, async ({ db, userId }, id) =>
    startRoadmap(db, userId, id),
  );
}

export async function stopRoadmapAction(input: unknown) {
  return runUserAction(roadmapIdSchema, input, async ({ db, userId }, id) =>
    stopRoadmap(db, userId, id),
  );
}
