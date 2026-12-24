"use server";

import {
  profileSchema,
  themeSchema,
  timeZoneSchema,
} from "@/features/settings/schema";
import {
  setInitialTimeZone,
  updateProfile,
  updateTheme,
} from "@/features/settings/service";
import { runUserAction } from "@/lib/actions/run-user-action";

export async function saveProfileAction(input: unknown) {
  return runUserAction(profileSchema, input, async ({ db, userId }, profile) =>
    updateProfile(db, userId, profile),
  );
}

export async function saveThemeAction(input: unknown) {
  return runUserAction(
    themeSchema,
    input,
    async ({ db, userId }, theme) => updateTheme(db, userId, theme),
    { revalidate: false },
  );
}

export async function setInitialTimeZoneAction(input: unknown) {
  return runUserAction(
    timeZoneSchema,
    input,
    async ({ db, userId }, timeZone) =>
      setInitialTimeZone(db, userId, timeZone),
    { revalidate: false },
  );
}
