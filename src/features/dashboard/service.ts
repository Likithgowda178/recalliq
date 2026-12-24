import { and, asc, desc, eq, gte, isNotNull, sql } from "drizzle-orm";
import { unionAll } from "drizzle-orm/pg-core";

import {
  difficulties,
  type Difficulty,
  type ProblemStatus,
} from "@/features/problems/types";
import { listRoadmaps } from "@/features/roadmaps/service";
import {
  personalNotes,
  problems,
  problemTopics,
  topics,
  userProblems,
} from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";
import { addDays, type DayString } from "@/lib/utils/dates";

const countWhere = (condition: ReturnType<typeof sql>) =>
  sql<number>`(count(*) filter (where ${condition}))::int`;

const solved = countWhere(sql`${userProblems.status} = 'solved'`);
const attempted = countWhere(sql`${userProblems.status} = 'attempted'`);

async function getTotals(db: Database, userId: string, today: DayString) {
  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      solved,
      attempted,
      dueToday: countWhere(sql`${userProblems.reviseOn} = ${today}`),
      overdue: countWhere(sql`${userProblems.reviseOn} < ${today}`),
    })
    .from(userProblems)
    .where(eq(userProblems.userId, userId));
  return row;
}

async function getDifficulties(db: Database, userId: string) {
  const rows = await db
    .select({
      difficulty: problems.difficulty,
      total: sql<number>`count(*)::int`,
      solved,
      attempted,
    })
    .from(userProblems)
    .innerJoin(problems, eq(problems.id, userProblems.problemId))
    .where(eq(userProblems.userId, userId))
    .groupBy(problems.difficulty);

  return difficulties.map((difficulty: Difficulty) => {
    const row = rows.find((entry) => entry.difficulty === difficulty);
    return {
      difficulty,
      solved: row?.solved ?? 0,
      attempted: row?.attempted ?? 0,
      notStarted: row ? row.total - row.solved - row.attempted : 0,
    };
  });
}

/** A problem with several topics counts once in each of them. */
function getTopicProgress(db: Database, userId: string) {
  return db
    .select({
      slug: topics.slug,
      name: topics.name,
      total: sql<number>`count(*)::int`,
      solved,
    })
    .from(userProblems)
    .innerJoin(
      problemTopics,
      eq(problemTopics.problemId, userProblems.problemId),
    )
    .innerJoin(topics, eq(topics.id, problemTopics.topicId))
    .where(eq(userProblems.userId, userId))
    .groupBy(topics.id)
    .orderBy(desc(sql`count(*)`), asc(topics.position));
}

/**
 * One row for each problem on the day it was first attempted, and one on the
 * day it was solved. Doing both on the same day counts as solving it.
 */
function activityDays(db: Database, userId: string) {
  return unionAll(
    db
      .select({
        day: sql<DayString>`${userProblems.solvedOn}`.as("day"),
        solved: sql<number>`1`.as("solved"),
      })
      .from(userProblems)
      .where(
        and(eq(userProblems.userId, userId), isNotNull(userProblems.solvedOn)),
      ),
    db
      .select({
        day: sql<DayString>`${userProblems.attemptedOn}`.as("day"),
        solved: sql<number>`0`.as("solved"),
      })
      .from(userProblems)
      .where(
        and(
          eq(userProblems.userId, userId),
          isNotNull(userProblems.attemptedOn),
          sql`${userProblems.attemptedOn} is distinct from ${userProblems.solvedOn}`,
        ),
      ),
  ).as("activity");
}

/** The last seven days, today included. Days without activity show zero. */
async function getWeek(db: Database, userId: string, today: DayString) {
  const start = addDays(today, -6);
  const activity = activityDays(db, userId);
  const rows = await db
    .select({
      day: sql<DayString>`${activity.day}::text`,
      solved: countWhere(sql`${activity.solved} = 1`),
      attempted: countWhere(sql`${activity.solved} = 0`),
    })
    .from(activity)
    .where(
      and(
        gte(activity.day, sql`${start}::date`),
        sql`${activity.day} <= ${today}::date`,
      ),
    )
    .groupBy(activity.day);

  return Array.from({ length: 7 }, (_, index) => {
    const day = addDays(start, index);
    const row = rows.find((entry) => entry.day === day);
    return {
      day,
      solved: row?.solved ?? 0,
      attempted: row?.attempted ?? 0,
    };
  });
}

/**
 * Days in a row with activity, ending today or yesterday. Yesterday counts so
 * that a streak is not shown as lost before today is over.
 */
async function getStreak(db: Database, userId: string, today: DayString) {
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
    .where(sql`${activity.day} <= ${today}::date`)
    .groupBy(activity.day)
    .as("runs");
  const [latest] = await db
    .select({
      length: sql<number>`count(*)::int`,
      lastDay: sql<DayString>`max(${runs.day})::text`,
    })
    .from(runs)
    .groupBy(runs.run)
    .orderBy(desc(sql`max(${runs.day})`))
    .limit(1);
  return latest && latest.lastDay >= addDays(today, -1) ? latest.length : 0;
}

export type RecentActivity = {
  kind: "added" | Exclude<ProblemStatus, "not_started"> | "note";
  id: string;
  title: string;
  at: Date;
};

async function getRecentActivity(
  db: Database,
  userId: string,
): Promise<RecentActivity[]> {
  const LIMIT = 8;
  const [added, changed, notes] = await Promise.all([
    db
      .select({
        id: problems.id,
        title: problems.title,
        at: userProblems.createdAt,
      })
      .from(userProblems)
      .innerJoin(problems, eq(problems.id, userProblems.problemId))
      .where(eq(userProblems.userId, userId))
      .orderBy(desc(userProblems.createdAt))
      .limit(LIMIT),
    db
      .select({
        id: problems.id,
        title: problems.title,
        at: userProblems.statusChangedAt,
        status: userProblems.status,
      })
      .from(userProblems)
      .innerJoin(problems, eq(problems.id, userProblems.problemId))
      .where(
        and(
          eq(userProblems.userId, userId),
          sql`${userProblems.status} <> 'not_started'`,
        ),
      )
      .orderBy(desc(userProblems.statusChangedAt))
      .limit(LIMIT),
    db
      .select({
        id: personalNotes.id,
        title: personalNotes.title,
        at: personalNotes.createdAt,
      })
      .from(personalNotes)
      .where(eq(personalNotes.userId, userId))
      .orderBy(desc(personalNotes.createdAt))
      .limit(LIMIT),
  ]);

  const changedIds = new Set(changed.map(({ id }) => id));
  return [
    ...changed.map(({ status, ...row }) => ({
      ...row,
      kind: status as "attempted" | "solved",
    })),
    // A problem added and solved in one step is one event, not two.
    ...added
      .filter(({ id }) => !changedIds.has(id))
      .map((row) => ({ ...row, kind: "added" as const })),
    ...notes.map((row) => ({ ...row, kind: "note" as const })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, LIMIT);
}

export async function getDashboard(
  db: Database,
  userId: string,
  today: DayString,
) {
  const [totals, byDifficulty, byTopic, week, streak, recent, started] =
    await Promise.all([
      getTotals(db, userId, today),
      getDifficulties(db, userId),
      getTopicProgress(db, userId),
      getWeek(db, userId, today),
      getStreak(db, userId, today),
      getRecentActivity(db, userId),
      listRoadmaps(db, userId, { startedOnly: true }),
    ]);

  return {
    totals: { ...totals, unsolved: totals.total - totals.solved },
    byDifficulty,
    byTopic,
    week,
    streak,
    recent,
    roadmaps: started,
    solvedToday: week[6].solved,
  };
}

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;
