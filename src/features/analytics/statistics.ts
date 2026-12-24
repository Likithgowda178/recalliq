import { asc, desc, eq, sql } from "drizzle-orm";

import { difficulties, type Difficulty } from "@/features/problems/types";
import { problems, problemTopics, topics, userProblems } from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";
import type { DayString } from "@/lib/utils/dates";

export const countWhere = (condition: ReturnType<typeof sql>) =>
  sql<number>`(count(*) filter (where ${condition}))::int`;

const solved = countWhere(sql`${userProblems.status} = 'solved'`);
const attempted = countWhere(sql`${userProblems.status} = 'attempted'`);

/** Counts by status, and revisions that are due. */
export async function getTotals(
  db: Database,
  userId: string,
  today: DayString,
) {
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
  return { ...row, unsolved: row.total - row.solved };
}

export async function getDifficulties(db: Database, userId: string) {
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
export function getTopicProgress(db: Database, userId: string) {
  return db
    .select({
      slug: topics.slug,
      name: topics.name,
      total: sql<number>`count(*)::int`,
      solved,
      attempted,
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
