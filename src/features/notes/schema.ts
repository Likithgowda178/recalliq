import { z } from "zod";

export const optionalId = z
  .union([z.literal(""), z.uuid("Choose an option from the list.")])
  .transform((value) => value || null);

/** "Two Pointers, #edge cases" becomes ["two pointers", "edge cases"]. */
export function parseTags(value: string) {
  const tags = value
    .split(",")
    .map((tag) =>
      tag.trim().replace(/^#+/, "").trim().replace(/\s+/g, " ").toLowerCase(),
    )
    .filter(Boolean);
  return [...new Set(tags)];
}

export const tagsField = z
  .string()
  .max(1000, "Use fewer tags.")
  .transform(parseTags)
  .refine((tags) => tags.length <= 10, "Use at most 10 tags.")
  .refine(
    (tags) => tags.every((tag) => tag.length <= 40),
    "Use at most 40 characters for a tag.",
  );

export const noteSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter a title.")
    .max(200, "Use at most 200 characters."),
  content: z.string().max(50_000, "Use at most 50,000 characters."),
  problemId: optionalId,
  topicId: optionalId,
  tags: tagsField,
  isFavorite: z.boolean(),
});

export const noteIdSchema = z.uuid();
export const updateNoteSchema = z.object({
  noteId: noteIdSchema,
  note: noteSchema,
});
export const favoriteSchema = z.object({
  noteId: noteIdSchema,
  isFavorite: z.boolean(),
});

export type NoteFormValues = z.input<typeof noteSchema>;
export type NoteInput = z.output<typeof noteSchema>;
