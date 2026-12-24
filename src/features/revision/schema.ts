import { z } from "zod";

import { confidenceRatings } from "@/features/revision/types";
import { isDay } from "@/lib/utils/dates";

export const completeRevisionSchema = z.object({
  problemId: z.uuid(),
  dueOn: z.string().refine(isDay, "Reload the page and try again."),
  confidence: z.enum(confidenceRatings, "Choose how it went."),
});

export const recallProblemSchema = z.uuid();

const MAX_DAYS = 365;

/** "1, 3, 7" becomes [1, 3, 7]. */
export const intervalsSchema = z.object({
  intervals: z
    .string()
    .trim()
    .max(100, "Use at most 12 intervals.")
    .regex(/^\d+(\s*,\s*\d+)*$/, "Enter whole numbers separated by commas.")
    .transform((value) => value.split(",").map(Number))
    .refine((days) => days.length >= 2, "Enter at least 2 intervals.")
    .refine((days) => days.length <= 12, "Use at most 12 intervals.")
    .refine((days) => days.every((day) => day >= 1 && day <= MAX_DAYS), {
      message: `Each interval must be from 1 to ${MAX_DAYS} days.`,
    })
    .refine(
      (days) =>
        days.every((day, index) => index === 0 || day > days[index - 1]),
      "Each interval must be longer than the one before it.",
    ),
});

export type IntervalsFormValues = z.input<typeof intervalsSchema>;
