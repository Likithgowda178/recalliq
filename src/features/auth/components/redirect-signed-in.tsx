import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth/session";

/** Sends people who are already signed in to the app. Needs a Suspense parent. */
export async function RedirectSignedIn() {
  if (await getCurrentUser()) redirect("/dashboard");
  return null;
}
