import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";

import { rateLimit } from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";

type Limit = { max: number; seconds: number };

/** Far above what a person does, and low enough to stop a runaway script. */
export const limits = {
  action: { max: 120, seconds: 60 },
  // These read or write thousands of records at once.
  transfer: { max: 20, seconds: 60 },
} satisfies Record<string, Limit>;

/**
 * Counts a request of a signed-in user and says whether it may go on. The
 * counters are in the database, so that every server shares them.
 */
export async function isWithinLimit(
  db: Database,
  userId: string,
  kind: keyof typeof limits,
  now = Date.now(),
) {
  const { max, seconds } = limits[kind];
  const periodStarted = sql`${rateLimit.lastRequest} > ${now - seconds * 1000}`;
  // One statement, so that requests at the same moment are all counted.
  // `lastRequest` keeps the start of the period.
  const [{ count }] = await db
    .insert(rateLimit)
    .values({
      id: randomUUID(),
      key: `user:${userId}:${kind}`,
      count: 1,
      lastRequest: now,
    })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql`case when ${periodStarted} then ${rateLimit.count} + 1 else 1 end`,
        lastRequest: sql`case when ${periodStarted} then ${rateLimit.lastRequest} else ${now} end`,
      },
    })
    .returning({ count: rateLimit.count });
  return count <= max;
}
