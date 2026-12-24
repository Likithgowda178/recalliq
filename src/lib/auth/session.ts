import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

import { getProfile } from "@/features/settings/service";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getDayInTimeZone } from "@/lib/utils/dates";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
};

/** Whether a login is likely. It proves nothing, so use it for links only. */
export async function hasSessionCookie() {
  return getSessionCookie(await headers()) !== null;
}

/** The signed-in user, checked against the database once per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // Public pages must not depend on the database for signed-out visitors.
  if (!(await hasSessionCookie())) return null;
  // Links are prefetched, and that would run every query of every linked page.
  // This keeps the database for pages that somebody really opens.
  await connection();
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email, image } = session.user;
  return { id, name, email, image: image ?? null };
});

/** Call this first in every signed-in page. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** The signed-in user with their settings and today's date where they live. */
export const requireUserContext = cache(async () => {
  const user = await requireUser();
  const db = getDb();
  const profile = await getProfile(db, user.id);
  return {
    db,
    user,
    profile,
    today: getDayInTimeZone(profile.timeZone, new Date()),
  };
});
