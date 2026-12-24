import { z } from "zod";

import { goalKinds, goalPeriods } from "@/features/calendar/goals";
import { isDay } from "@/lib/utils/dates";

const MAX_TARGET = 500;
export const MAX_REPEAT = 31;

/** A number from a text field. An empty field becomes null. */
const optionalCount = (max: number, message: string) =>
  z
    .string()
    .trim()
    .regex(/^\d{0,4}$/, message)
    .transform((value) => (value ? Number(value) : null))
    .refine((value) => value === null || (value >= 1 && value <= max), message);

const contentShape = {
  day: z.string().refine(isDay, "Enter a valid date."),
  target: optionalCount(
    MAX_TARGET,
    `Enter a whole number from 1 to ${MAX_TARGET}.`,
  ),
  title: z
    .string()
    .trim()
    .max(200, "Use at most 200 characters.")
    .transform((value) => value || null),
};

type Content = { kind: string; target: number | null; title: string | null };

/** Targets need a number, and everything else needs a description. */
function checkContent(goal: Content, context: z.RefinementCtx) {
  const isCustom = goal.kind === "custom";
  if (isCustom && !goal.title) {
    context.addIssue({
      code: "custom",
      path: ["title"],
      message: "Describe what you want to do.",
    });
  }
  if (!isCustom && goal.target === null) {
    context.addIssue({
      code: "custom",
      path: ["target"],
      message: "Enter how many problems.",
    });
  }
}

/** Drops the field that does not belong to the kind of goal. */
const keepRelevant = <Value extends Content>(goal: Value) => ({
  ...goal,
  target: goal.kind === "custom" ? null : goal.target,
  title: goal.kind === "custom" ? goal.title : null,
});

export const goalSchema = z
  .object({
    ...contentShape,
    kind: z.enum(goalKinds, "Choose a kind of goal."),
    period: z.enum(goalPeriods, "Choose a day or a week."),
    /** How many days or weeks in a row get this goal. */
    repeat: optionalCount(
      MAX_REPEAT,
      `Enter a whole number from 1 to ${MAX_REPEAT}.`,
    ).transform((value) => value ?? 1),
  })
  .superRefine(checkContent)
  .transform(keepRelevant);

export const goalIdSchema = z.uuid();
export const updateGoalSchema = z.object({
  goalId: goalIdSchema,
  /** The kind and the period of a goal stay as they are. */
  goal: goalSchema,
});
export const goalDoneSchema = z.object({
  goalId: goalIdSchema,
  isDone: z.boolean(),
});

export type GoalFormValues = z.input<typeof goalSchema>;
export type GoalInput = z.output<typeof goalSchema>;
