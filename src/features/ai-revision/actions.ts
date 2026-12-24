"use server";

import { after } from "next/server";
import { z } from "zod";

import { getAiConfig, requestNote } from "@/features/ai-revision/openai";
import {
  aiNoteIdSchema,
  generateSchema,
  updateAiNoteSchema,
} from "@/features/ai-revision/schema";
import {
  deleteAiNote,
  getLatestGeneration,
  runGeneration,
  saveAiNote,
  startGeneration,
  updateAiNote,
} from "@/features/ai-revision/service";
import { UserFacingError } from "@/lib/actions/result";
import { runUserAction } from "@/lib/actions/run-user-action";

/**
 * Starts a generation and answers at once. The work goes on after the answer
 * was sent, so the user can use the app or close the tab meanwhile. The
 * browser asks for the result with `getGenerationAction`.
 */
export async function generateAiNoteAction(input: unknown) {
  return runUserAction(
    generateSchema,
    input,
    async ({ db, userId }, values) => {
      const config = getAiConfig();
      if (!config) {
        throw new UserFacingError(
          "Generating AI notes is not set up on this server.",
        );
      }
      const { generationId } = await startGeneration(
        db,
        userId,
        values.problemId,
        config.model,
      );
      after(() =>
        runGeneration(db, userId, generationId, values, config, requestNote),
      );
      return { generationId };
    },
  );
}

export async function getGenerationAction() {
  return runUserAction(
    z.undefined(),
    undefined,
    async ({ db, userId }) => getLatestGeneration(db, userId),
    { revalidate: false },
  );
}

export async function saveAiNoteAction(input: unknown) {
  return runUserAction(aiNoteIdSchema, input, async ({ db, userId }, noteId) =>
    saveAiNote(db, userId, noteId),
  );
}

export async function updateAiNoteAction(input: unknown) {
  return runUserAction(
    updateAiNoteSchema,
    input,
    async ({ db, userId }, { noteId, content }) =>
      updateAiNote(db, userId, noteId, content),
  );
}

export async function deleteAiNoteAction(input: unknown) {
  return runUserAction(aiNoteIdSchema, input, async ({ db, userId }, noteId) =>
    deleteAiNote(db, userId, noteId),
  );
}
