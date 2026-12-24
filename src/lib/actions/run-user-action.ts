import "server-only";

import { revalidatePath } from "next/cache";
import type { z } from "zod";

import { UserFacingError, type ActionResult } from "@/lib/actions/result";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import type { Database } from "@/lib/db/types";

type ActionContext = { db: Database; userId: string };

/**
 * Every server action goes through here. The user id always comes from the
 * session, never from the input, and input is parsed before it is used.
 */
export async function runUserAction<Schema extends z.ZodType, Result>(
  schema: Schema,
  input: unknown,
  handler: (context: ActionContext, input: z.output<Schema>) => Promise<Result>,
  { revalidate = true }: { revalidate?: boolean } = {},
): Promise<ActionResult<Result>> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { ok: false, error: "Your session has ended. Log in again." };
    }

    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Check the form.",
      };
    }

    const data = await handler({ db: getDb(), userId: user.id }, parsed.data);
    // Progress appears on most pages, so all of them are refreshed.
    if (revalidate) revalidatePath("/", "layout");
    return { ok: true, data };
  } catch (error) {
    if (error instanceof UserFacingError) {
      return { ok: false, error: error.message };
    }
    console.error("Action failed:", error);
    return { ok: false, error: "Something went wrong. Try again." };
  }
}
