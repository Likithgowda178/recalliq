import { z } from "zod";

import { newPasswordSchema } from "@/features/auth/schema";
import { themePreferences } from "@/lib/db/schema/enums";
import { isTimeZone } from "@/lib/utils/dates";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use at most ${max} characters.`)
    .transform((value) => value || null);

/** Form fields hold text, so numbers arrive as text and are converted here. */
const wholeNumber = (min: number, max: number) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, "Enter a whole number.")
    .transform(Number)
    .refine((value) => value >= min && value <= max, {
      message: `Enter a number from ${min} to ${max}.`,
    });

export const timeZoneSchema = z
  .string()
  .max(64)
  .refine(isTimeZone, "Choose a time zone from the list.");

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your display name.")
    .max(80, "Use at most 80 characters."),
  image: z
    .string()
    .trim()
    .max(500, "Use at most 500 characters.")
    .refine((value) => value === "" || /^https:\/\/[^\s/]+/.test(value), {
      message: "Enter a link that starts with https://",
    })
    .transform((value) => value || null),
  college: optionalText(120),
  graduationYear: z.union([
    z.literal("").transform(() => null),
    wholeNumber(1950, 2100),
  ]),
  dailyTarget: wholeNumber(1, 50),
  timeZone: timeZoneSchema,
});

export const themeSchema = z.enum(themePreferences);

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: newPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "The passwords do not match.",
  });

export type ProfileFormValues = z.input<typeof profileSchema>;
export type ProfileInput = z.output<typeof profileSchema>;
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
