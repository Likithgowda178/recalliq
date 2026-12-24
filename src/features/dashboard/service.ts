import { and, desc, eq, sql } from "drizzle-orm";

import { getActivity, getStreaks } from "@/features/analytics/activity";
import {
  getDifficulties,
  getTopicProgress,
  getTotals,
} from "@/features/analytics/statistics";
import type { ProblemStatus } from "@/features/problems/types";
import { listRecentAiNotes } from "@/features/ai-revision/service";
import { listRoadmaps } from "@/features/roadmaps/service";
import {
  personalNotes,
  problems,
  revisionHistory,
  userProblems,
} from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";
import { addDays, type DayString } from "@/lib/utils/dates";

export type RecentActivity = {
  kind:
    | "added"
    | Exclude<ProblemStatus, "not_started">
    | "revised"
    | "note"
    | "ai_note";
  /** Of the personal or AI note, or else of the problem. */
  id: string;
  title: string;
  at: Date;
};

async function getRecentActivity(
  db: Database,
  userId: string,
): Promise<RecentActivity[]> {
  const LIMIT = 8;
  const [added, changed, revised, notes, aiNotes] = await Promise.all([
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
        id: problems.id,
        title: problems.title,
        at: revisionHistory.createdAt,
      })
      .from(revisionHistory)
      .innerJoin(problems, eq(problems.id, revisionHistory.problemId))
      .where(eq(revisionHistory.userId, userId))
      .orderBy(desc(revisionHistory.createdAt))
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
    listRecentAiNotes(db, userId, LIMIT),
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
    ...revised.map((row) => ({ ...row, kind: "revised" as const })),
    ...notes.map((row) => ({ ...row, kind: "note" as const })),
    ...aiNotes.map((row) => ({ ...row, kind: "ai_note" as const })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, LIMIT);
}

export async function getDashboard(
  db: Database,
  userId: string,
  today: DayString,
) {
  const [totals, byDifficulty, byTopic, week, streaks, recent, started] =
    await Promise.all([
      getTotals(db, userId, today),
      getDifficulties(db, userId),
      getTopicProgress(db, userId),
      // The last seven days, today included.
      getActivity(db, userId, {
        start: addDays(today, -6),
        periods: 7,
        periodDays: 1,
        today,
      }),
      getStreaks(db, userId, today),
      getRecentActivity(db, userId),
      listRoadmaps(db, userId, { startedOnly: true }),
    ]);

  return {
    totals,
    byDifficulty,
    byTopic,
    week,
    streak: streaks.current,
    recent,
    roadmaps: started,
    solvedToday: week[6].solved,
    revisedToday: week[6].revised,
  };
}

export type Dashboard = Awaited<ReturnType<typeof getDashboard>>;
