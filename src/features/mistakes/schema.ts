import { z } from "zod";

import { mistakeCategories } from "@/features/mistakes/types";
import { optionalId, tagsField } from "@/features/notes/schema";
import { isDay } from "@/lib/utils/dates";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .transform((value) => value || null);

export const mistakeSchema = z.object({
  category: z.enum(mistakeCategories, "Choose a category."),
  description: z
    .string()
    .trim()
    .min(1, "Describe what went wrong.")
    .max(2000, "Use at most 2000 characters."),
  understanding: optionalText(2000),
  prevention: optionalText(500),
  problemId: optionalId,
  topicId: optionalId,
  tags: tagsField,
  occurredOn: z.string().refine(isDay, "Enter a valid date."),
});

export const mistakeIdSchema = z.uuid();
export const updateMistakeSchema = z.object({
  mistakeId: mistakeIdSchema,
  mistake: mistakeSchema,
});

export type MistakeFormValues = z.input<typeof mistakeSchema>;
export type MistakeInput = z.output<typeof mistakeSchema>;
