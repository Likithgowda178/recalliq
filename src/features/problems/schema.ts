import { z } from "zod";

import { detectPlatform, isHttpUrl } from "@/features/problems/problem-url";
import {
  difficulties,
  platformLabels,
  platforms,
  problemStatuses,
  solveMethods,
} from "@/features/problems/types";
import { isDay } from "@/lib/utils/dates";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .transform((value) => value || null);

const optionalDay = z
  .string()
  .refine((value) => value === "" || isDay(value), "Enter a valid date.")
  .transform((value) => value || null);

const optionalId = z
  .union([z.literal(""), z.uuid("Choose an option from the list.")])
  .transform((value) => value || null);

/** What a problem is. Only the person who added it can change these. */
const detailsShape = {
  title: z
    .string()
    .trim()
    .min(1, "Enter the problem title.")
    .max(200, "Use at most 200 characters."),
  url: z
    .string()
    .trim()
    .max(500, "Use at most 500 characters.")
    .refine((value) => value === "" || isHttpUrl(value), {
      message: "Enter a full link that starts with https://",
    })
    .transform((value) => value || null),
  platform: z.enum(platforms, "Choose a platform."),
  difficulty: z.enum(difficulties, "Choose a difficulty."),
  topicIds: z
    .array(z.uuid())
    .min(1, "Choose at least one topic.")
    .max(8, "Choose at most 8 topics.")
    .transform((ids) => [...new Set(ids)]),
};

const optionalSolveMethod = z
  .union([z.literal(""), z.enum(solveMethods, "Choose an option.")])
  .transform((value) => value || null);

/** One person's record of the problem. */
const trackingShape = {
  status: z.enum(problemStatuses, "Choose a status."),
  solvedOn: optionalDay,
  reviseOn: optionalDay,
  solvedHow: optionalSolveMethod.default(null),
  attempts: z
    .string()
    .trim()
    .regex(/^([1-9]\d?)?$/, "Enter a whole number from 1 to 99.")
    .transform((value) => (value ? Number(value) : null))
    .default(null),
  patternId: optionalId,
  timeComplexity: optionalText(60),
  spaceComplexity: optionalText(60),
  remarks: optionalText(2000),
};

function platformMatchesUrl(
  data: { url: string | null; platform: string },
  context: z.RefinementCtx,
) {
  const detected = data.url ? detectPlatform(data.url) : undefined;
  if (detected && detected !== data.platform) {
    context.addIssue({
      code: "custom",
      path: ["platform"],
      message: `This link belongs to ${platformLabels[detected]}.`,
    });
  }
}

export const trackingSchema = z.object(trackingShape);

export const problemSchema = z
  .object({ ...detailsShape, ...trackingShape })
  .superRefine(platformMatchesUrl);

export const createProblemSchema = z.object({
  problem: problemSchema,
  /** Set after the user has seen the similar problem and wants both. */
  allowSimilar: z.boolean().default(false),
});

export const updateProblemSchema = z.object({
  problemId: z.uuid(),
  problem: problemSchema,
});

export const updateTrackingSchema = z.object({
  problemId: z.uuid(),
  tracking: trackingSchema,
});

export const setStatusSchema = z.object({
  problemId: z.uuid(),
  status: z.enum(problemStatuses),
});

export const setSolveMethodSchema = z.object({
  problemId: z.uuid(),
  solvedHow: optionalSolveMethod,
});

export const problemIdSchema = z.uuid();
export const problemSearchSchema = z.string().max(200);

export type ProblemFormValues = z.input<typeof problemSchema>;
export type ProblemInput = z.output<typeof problemSchema>;
export type TrackingInput = z.output<typeof trackingSchema>;
