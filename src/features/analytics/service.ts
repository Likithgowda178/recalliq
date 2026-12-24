import { and, asc, eq, gte, sql } from "drizzle-orm";

import { getActivity, getStreaks } from "@/features/analytics/activity";
import {
  countWhere,
  getDifficulties,
  getTopicProgress,
  getTotals,
} from "@/features/analytics/statistics";
import { listRoadmaps } from "@/features/roadmaps/service";
import { revisionHistory } from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";
import { addDays, type DayString } from "@/lib/utils/dates";

export const WEEKS_SHOWN = 12;
export const REVISION_DAYS_SHOWN = 14;

const ratingCounts = {
  easy: countWhere(sql`${revisionHistory.confidence} = 'easy'`),
  neededHints: countWhere(sql`${revisionHistory.confidence} = 'needed_hints'`),
  forgot: countWhere(sql`${revisionHistory.confidence} = 'forgot'`),
};

/** All revisions ever: how they went, and how many were done when due. */
async function getRevisionTotals(db: Database, userId: string) {
  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      ...ratingCounts,
      onTime: countWhere(
        sql`${revisionHistory.revisedOn} = ${revisionHistory.dueOn}`,
      ),
    })
    .from(revisionHistory)
    .where(eq(revisionHistory.userId, userId));
  return row;
}

/** Revisions on each of the last days, split by rating. */
async function getRevisionDays(db: Database, userId: string, today: DayString) {
  const start = addDays(today, 1 - REVISION_DAYS_SHOWN);
  const rows = await db
    .select({ day: revisionHistory.revisedOn, ...ratingCounts })
    .from(revisionHistory)
    .where(
      and(
        eq(revisionHistory.userId, userId),
        gte(revisionHistory.revisedOn, start),
      ),
    )
    .groupBy(revisionHistory.revisedOn)
    .orderBy(asc(revisionHistory.revisedOn));
  return Array.from({ length: REVISION_DAYS_SHOWN }, (_, index) => {
    const day = addDays(start, index);
    const row = rows.find((entry) => entry.day === day);
    return {
      day,
      easy: row?.easy ?? 0,
      neededHints: row?.neededHints ?? 0,
      forgot: row?.forgot ?? 0,
    };
  });
}

/** The Monday of the week that holds `day`. */
export function getWeekStart(day: DayString): DayString {
  const weekday = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
  return addDays(day, -weekday);
}

export async function getAnalytics(
  db: Database,
  userId: string,
  today: DayString,
) {
  const [
    totals,
    byDifficulty,
    byTopic,
    weeks,
    studyStreak,
    revisionStreak,
    revisions,
    revisionDays,
    roadmaps,
  ] = await Promise.all([
    getTotals(db, userId, today),
    getDifficulties(db, userId),
    getTopicProgress(db, userId),
    getActivity(db, userId, {
      start: addDays(getWeekStart(today), -7 * (WEEKS_SHOWN - 1)),
      periods: WEEKS_SHOWN,
      periodDays: 7,
      today,
    }),
    getStreaks(db, userId, today),
    getStreaks(db, userId, today, "revised"),
    getRevisionTotals(db, userId),
    getRevisionDays(db, userId, today),
    listRoadmaps(db, userId, { startedOnly: true }),
  ]);
  return {
    totals,
    byDifficulty,
    byTopic,
    weeks,
    studyStreak,
    revisionStreak,
    revisions,
    revisionDays,
    roadmaps,
  };
}

export type Analytics = Awaited<ReturnType<typeof getAnalytics>>;
