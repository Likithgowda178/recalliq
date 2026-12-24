import { and, desc, eq, isNotNull, sql } from "drizzle-orm";
import { unionAll } from "drizzle-orm/pg-core";

import { revisionHistory, userProblems } from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";
import { addDays, type DayString } from "@/lib/utils/dates";

type ActivityKind = "solved" | "attempted" | "revised";
export type ActivityCounts = Record<ActivityKind, number>;

const kindColumn = (kind: ActivityKind) =>
  // Written into the query, so that Postgres can skip the other parts of the
  // union when only one kind is wanted.
  sql<ActivityKind>`${sql.raw(`'${kind}'::text`)}`.as("kind");

/**
 * One row for each problem on the day it was first attempted, one on the day
 * it was solved, and one for each completed revision. Attempting and solving
 * a problem on the same day counts as solving it.
 */
function activityDays(db: Database, userId: string) {
  return unionAll(
    db
      .select({
        day: sql<DayString>`${userProblems.solvedOn}`.as("day"),
        kind: kindColumn("solved"),
      })
      .from(userProblems)
      .where(
        and(eq(userProblems.userId, userId), isNotNull(userProblems.solvedOn)),
      ),
    db
      .select({
        day: sql<DayString>`${userProblems.attemptedOn}`.as("day"),
        kind: kindColumn("attempted"),
      })
      .from(userProblems)
      .where(
        and(
          eq(userProblems.userId, userId),
          isNotNull(userProblems.attemptedOn),
          sql`${userProblems.attemptedOn} is distinct from ${userProblems.solvedOn}`,
        ),
      ),
    db
      .select({
        day: sql<DayString>`${revisionHistory.revisedOn}`.as("day"),
        kind: kindColumn("revised"),
      })
      .from(revisionHistory)
      .where(eq(revisionHistory.userId, userId)),
  ).as("activity");
}

/**
 * Activity from `start`, added up in periods of 1 day or 7 days. Periods
 * without activity show zeros. Later days than `today` are left out.
 */
export async function getActivity(
  db: Database,
  userId: string,
  {
    start,
    periods,
    periodDays,
    today,
  }: { start: DayString; periods: number; periodDays: 1 | 7; today: DayString },
): Promise<({ day: DayString } & ActivityCounts)[]> {
  const activity = activityDays(db, userId);
  // A number written into the query. As a parameter, Postgres would treat it
  // as a different expression in "group by" than in "select".
  const period = sql<number>`(${activity.day} - ${sql.raw(`'${start}'::date`)}) / ${sql.raw(String(periodDays))}`;
  const countKind = (kind: ActivityKind) =>
    sql<number>`(count(*) filter (where ${activity.kind} = ${kind}))::int`;
  const rows = await db
    .select({
      period,
      solved: countKind("solved"),
      attempted: countKind("attempted"),
      revised: countKind("revised"),
    })
    .from(activity)
    .where(
      sql`${activity.day} between ${start}::date and least(${today}::date, ${addDays(start, periods * periodDays - 1)}::date)`,
    )
    .groupBy(period);

  return Array.from({ length: periods }, (_, index) => {
    const row = rows.find((entry) => entry.period === index);
    return {
      day: addDays(start, index * periodDays),
      solved: row?.solved ?? 0,
      attempted: row?.attempted ?? 0,
      revised: row?.revised ?? 0,
    };
  });
}

/**
 * Days in a row with activity. The current streak ends today or yesterday:
 * yesterday counts, so that a streak is not shown as lost before today is over.
 */
export async function getStreaks(
  db: Database,
  userId: string,
  today: DayString,
  only?: ActivityKind,
) {
  const activity = activityDays(db, userId);
  // Consecutive days share the same "day minus row number".
  const runs = db
    .select({
      day: activity.day,
      run: sql`${activity.day} - (row_number() over (order by ${activity.day}))::int`.as(
        "run",
      ),
    })
    .from(activity)
    .where(
      and(
        sql`${activity.day} <= ${today}::date`,
        only ? eq(activity.kind, only) : undefined,
      ),
    )
    .groupBy(activity.day)
    .as("runs");
  const lengths = db
    .select({
      length: sql<number>`count(*)::int`.as("length"),
      lastDay: sql<DayString>`max(${runs.day})`.as("last_day"),
    })
    .from(runs)
    .groupBy(runs.run)
    .as("lengths");
  const [latest] = await db
    .select({
      length: lengths.length,
      lastDay: sql<DayString>`${lengths.lastDay}::text`,
      longest: sql<number>`(max(${lengths.length}) over ())::int`,
    })
    .from(lengths)
    .orderBy(desc(lengths.lastDay))
    .limit(1);
  if (!latest) return { current: 0, longest: 0 };
  return {
    current: latest.lastDay >= addDays(today, -1) ? latest.length : 0,
    longest: latest.longest,
  };
}
