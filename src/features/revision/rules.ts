import {
  defaultRules,
  type SchedulingRules,
} from "@/features/revision/scheduling";
import { getProfile } from "@/features/settings/service";
import type { Database } from "@/lib/db/types";

/** The default rules with the user's own intervals. */
export async function getSchedulingRules(
  db: Database,
  userId: string,
): Promise<SchedulingRules> {
  const { revisionIntervals } = await getProfile(db, userId);
  return { ...defaultRules, intervals: revisionIntervals };
}
