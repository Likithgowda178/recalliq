import { z } from "zod";

import { contentSchema } from "@/features/ai-revision/content";
import {
  MAX_APPROACH,
  MAX_CONSTRAINTS,
  MAX_STATEMENT,
} from "@/features/ai-revision/limits";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max.toLocaleString("en")} characters.`);

export const generateSchema = z.object({
  problemId: z.uuid("Choose a problem."),
  statement: optionalText(MAX_STATEMENT),
  constraints: optionalText(MAX_CONSTRAINTS),
  approach: optionalText(MAX_APPROACH),
  /** Whether remarks and personal notes on this problem are sent along. */
  includeObservations: z.boolean(),
});

export const aiNoteIdSchema = z.uuid();
export const updateAiNoteSchema = z.object({
  noteId: aiNoteIdSchema,
  content: contentSchema,
});

export type GenerateInput = z.output<typeof generateSchema>;
