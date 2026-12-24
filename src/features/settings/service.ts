import { eq } from "drizzle-orm";

import type { ProfileInput } from "@/features/settings/schema";
import { user, userProfile, type themePreferences } from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";
import { getDayInTimeZone } from "@/lib/utils/dates";

export type ThemePreference = (typeof themePreferences)[number];

/** Creates the profile with its defaults the first time it is needed. */
export async function getProfile(db: Database, userId: string) {
  const find = () =>
    db.select().from(userProfile).where(eq(userProfile.userId, userId));

  const [existing] = await find();
  if (existing) return existing;

  await db.insert(userProfile).values({ userId }).onConflictDoNothing();
  const [created] = await find();
  return created;
}

export async function updateProfile(
  db: Database,
  userId: string,
  { name, image, ...profile }: ProfileInput,
) {
  await db.transaction(async (tx) => {
    await tx.update(user).set({ name, image }).where(eq(user.id, userId));
    await tx
      .insert(userProfile)
      .values({ userId, ...profile })
      .onConflictDoUpdate({ target: userProfile.userId, set: profile });
  });
}

export async function updateTheme(
  db: Database,
  userId: string,
  theme: ThemePreference,
) {
  await db
    .insert(userProfile)
    .values({ userId, theme })
    .onConflictDoUpdate({ target: userProfile.userId, set: { theme } });
}

/** Applies from the next revision on. Dates that are already set stay. */
export async function updateRevisionIntervals(
  db: Database,
  userId: string,
  revisionIntervals: number[],
) {
  await db
    .insert(userProfile)
    .values({ userId, revisionIntervals })
    .onConflictDoUpdate({
      target: userProfile.userId,
      set: { revisionIntervals },
    });
}

/** Used once, right after registration. Later changes go through settings. */
export async function setInitialTimeZone(
  db: Database,
  userId: string,
  timeZone: string,
) {
  await db
    .insert(userProfile)
    .values({ userId, timeZone })
    .onConflictDoNothing();
}

/** Today's date where the user lives. */
export async function getToday(db: Database, userId: string) {
  const { timeZone } = await getProfile(db, userId);
  return getDayInTimeZone(timeZone, new Date());
}
