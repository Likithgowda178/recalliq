import { and, asc, between, count, eq, gte, lt, lte, sql } from "drizzle-orm";
import { unionAll } from "drizzle-orm/pg-core";

import { getActivity } from "@/features/analytics/activity";
import {
  getGoalEnd,
  measureGoal,
  type Goal,
  type GoalPeriod,
} from "@/features/calendar/goals";
import type { GoalInput } from "@/features/calendar/schema";
import { UserFacingError } from "@/lib/actions/result";
import { isUniqueViolation } from "@/lib/db/helpers";
import {
  problems,
  revisionHistory,
  studyGoals,
  userProblems,
} from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";
import { addDays, getWeekStart, type DayString } from "@/lib/utils/dates";

const NOT_FOUND = "This goal no longer exists.";
const DUPLICATE =
  "You already have a goal of this kind for that time. Change that one instead.";
const PAST = "Choose a day that is not over yet.";
/** How far ahead a goal can start. */
const MAX_DAYS_AHEAD = 366;

const goalColumns = {
  id: studyGoals.id,
  kind: studyGoals.kind,
  period: studyGoals.period,
  startsOn: studyGoals.startsOn,
  target: studyGoals.target,
  title: studyGoals.title,
  completedOn: studyGoals.completedOn,
};

const ownGoal = (userId: string, goalId: string) =>
  and(eq(studyGoals.id, goalId), eq(studyGoals.userId, userId));

/** Goals that start in the range. The range must consist of whole weeks. */
function listGoals(
  db: Database,
  userId: string,
  start: DayString,
  end: DayString,
): Promise<Goal[]> {
  return db
    .select(goalColumns)
    .from(studyGoals)
    .where(
      and(
        eq(studyGoals.userId, userId),
        between(studyGoals.startsOn, start, end),
      ),
    )
    .orderBy(
      asc(studyGoals.startsOn),
      asc(studyGoals.kind),
      asc(studyGoals.createdAt),
    );
}

/**
 * Everything the calendar shows for a number of whole weeks. Planned revisions
 * are read from the revision schedule. Missed ones wait on today's date, just
 * as they do in Daily Revision.
 */
export async function getCalendar(
  db: Database,
  userId: string,
  {
    start,
    weeks,
    today,
  }: { start: DayString; weeks: number; today: DayString },
) {
  const end = addDays(start, weeks * 7 - 1);
  const [activity, planned, [{ overdue }], goals] = await Promise.all([
    getActivity(db, userId, {
      start,
      periods: weeks * 7,
      periodDays: 1,
      today,
    }),
    db
      .select({
        day: sql<DayString>`${userProblems.reviseOn}`,
        total: count(),
      })
      .from(userProblems)
      .where(
        and(
          eq(userProblems.userId, userId),
          gte(userProblems.reviseOn, today),
          between(userProblems.reviseOn, start, end),
        ),
      )
      .groupBy(userProblems.reviseOn),
    db
      .select({ overdue: count() })
      .from(userProblems)
      .where(
        and(eq(userProblems.userId, userId), lt(userProblems.reviseOn, today)),
      ),
    listGoals(db, userId, start, end),
  ]);

  const measured = goals.map((goal) => measureGoal(goal, activity, today));
  const days = activity.map((counts) => ({
    ...counts,
    toRevise:
      (planned.find(({ day }) => day === counts.day)?.total ?? 0) +
      (counts.day === today ? overdue : 0),
    goals: measured.filter(
      ({ period, startsOn }) => period === "day" && startsOn === counts.day,
    ),
  }));
  return {
    days,
    weekGoals: measured.filter(({ period }) => period === "week"),
    summary: {
      completed: measured.filter(({ status }) => status === "completed").length,
      missed: measured.filter(({ status }) => status === "missed").length,
      open: measured.filter(
        ({ status }) => status === "active" || status === "planned",
      ).length,
    },
  };
}

export type CalendarData = Awaited<ReturnType<typeof getCalendar>>;
export type CalendarDay = CalendarData["days"][number];

/** Titles listed for one day and kind. The counts above are always complete. */
export const RECORDS_SHOWN = 8;
type RecordKind = "solved" | "attempted" | "revised" | "toRevise";

/** The problems behind the numbers of a few days. */
export async function listDayRecords(
  db: Database,
  userId: string,
  start: DayString,
  end: DayString,
  today: DayString,
) {
  const kindOf = (kind: RecordKind) =>
    sql<RecordKind>`${sql.raw(`'${kind}'::text`)}`.as("kind");
  const dayOf = (day: ReturnType<typeof sql>) =>
    sql<DayString>`${day}`.as("day");
  const tracked = (kind: RecordKind, day: ReturnType<typeof sql>) =>
    db
      .select({
        kind: kindOf(kind),
        day: dayOf(day),
        id: sql<string | null>`${problems.id}`.as("id"),
        title: sql<string>`${problems.title}`.as("title"),
      })
      .from(userProblems)
      .innerJoin(problems, eq(problems.id, userProblems.problemId));

  const records = unionAll(
    tracked("solved", sql`${userProblems.solvedOn}`).where(
      and(
        eq(userProblems.userId, userId),
        between(userProblems.solvedOn, start, end),
      ),
    ),
    tracked("attempted", sql`${userProblems.attemptedOn}`).where(
      and(
        eq(userProblems.userId, userId),
        between(userProblems.attemptedOn, start, end),
        sql`${userProblems.attemptedOn} is distinct from ${userProblems.solvedOn}`,
      ),
    ),
    tracked(
      "toRevise",
      sql`greatest(${userProblems.reviseOn}, ${today}::date)`,
    ).where(
      and(
        eq(userProblems.userId, userId),
        sql`greatest(${userProblems.reviseOn}, ${today}::date) between ${start}::date and ${end}::date`,
        sql`${userProblems.reviseOn} is not null`,
      ),
    ),
    db
      .select({
        kind: kindOf("revised"),
        day: dayOf(sql`${revisionHistory.revisedOn}`),
        id: sql<string | null>`${revisionHistory.problemId}`.as("id"),
        title: sql<string>`${revisionHistory.problemTitle}`.as("title"),
      })
      .from(revisionHistory)
      .where(
        and(
          eq(revisionHistory.userId, userId),
          between(revisionHistory.revisedOn, start, end),
        ),
      ),
  ).as("records");
  const numbered = db
    .select({
      kind: records.kind,
      day: sql<DayString>`${records.day}::text`.as("day_text"),
      id: records.id,
      title: records.title,
      place:
        sql<number>`row_number() over (partition by ${records.day}, ${records.kind} order by lower(${records.title}), ${records.id})`.as(
          "place",
        ),
    })
    .from(records)
    .as("numbered");
  return db
    .select({
      kind: numbered.kind,
      day: numbered.day,
      id: numbered.id,
      title: numbered.title,
    })
    .from(numbered)
    .where(lte(numbered.place, RECORDS_SHOWN))
    .orderBy(asc(numbered.day), asc(numbered.kind), asc(numbered.place));
}

export type DayRecord = Awaited<ReturnType<typeof listDayRecords>>[number];

/** The goals for today and for this week. */
export async function getCurrentGoals(
  db: Database,
  userId: string,
  today: DayString,
) {
  const start = getWeekStart(today);
  const [activity, goals] = await Promise.all([
    getActivity(db, userId, { start, periods: 7, periodDays: 1, today }),
    listGoals(db, userId, start, addDays(start, 6)),
  ]);
  return goals
    .filter(({ period, startsOn }) => period === "week" || startsOn === today)
    .map((goal) => measureGoal(goal, activity, today));
}

/** The first day of the goal, checked against today. */
function getStart(period: GoalPeriod, day: DayString, today: DayString) {
  const startsOn = period === "week" ? getWeekStart(day) : day;
  if (getGoalEnd({ period, startsOn }) < today) throw new UserFacingError(PAST);
  if (startsOn > addDays(today, MAX_DAYS_AHEAD)) {
    throw new UserFacingError("Choose a day within the next year.");
  }
  return startsOn;
}

/** Adds a goal, or one for each of the next days or weeks. */
export async function createGoal(
  db: Database,
  userId: string,
  { kind, period, day, target, title, repeat }: GoalInput,
  today: DayString,
) {
  const first = getStart(period, day, today);
  const step = period === "week" ? 7 : 1;
  const created = await db
    .insert(studyGoals)
    .values(
      Array.from({ length: repeat }, (_, index) => ({
        userId,
        kind,
        period,
        startsOn: addDays(first, index * step),
        target,
        title,
      })),
    )
    // Days that already have such a target keep it.
    .onConflictDoNothing()
    .returning({ id: studyGoals.id });
  if (created.length === 0) throw new UserFacingError(DUPLICATE);
  return { created: created.length, skipped: repeat - created.length };
}

/** Changes the target, the text or the day of a goal that is not over yet. */
export async function updateGoal(
  db: Database,
  userId: string,
  goalId: string,
  { day, target, title }: GoalInput,
  today: DayString,
) {
  try {
    await db.transaction(async (tx) => {
      const [current] = await tx
        .select(goalColumns)
        .from(studyGoals)
        .where(ownGoal(userId, goalId))
        .for("update");
      if (!current) throw new UserFacingError(NOT_FOUND);
      if (getGoalEnd(current) < today) {
        throw new UserFacingError(
          "This goal is over, so it can no longer be changed.",
        );
      }
      const isCustom = current.kind === "custom";
      if (isCustom ? !title : !target) {
        throw new UserFacingError("Reload the page and try again.");
      }
      await tx
        .update(studyGoals)
        .set({
          startsOn: getStart(current.period, day, today),
          ...(isCustom ? { title } : { target }),
        })
        .where(ownGoal(userId, goalId));
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new UserFacingError(DUPLICATE);
    throw error;
  }
}

/** Ticks off a goal without a target. Targets are counted, never ticked. */
export async function setGoalDone(
  db: Database,
  userId: string,
  goalId: string,
  isDone: boolean,
  today: DayString,
) {
  const [updated] = await db
    .update(studyGoals)
    .set({ completedOn: isDone ? today : null })
    .where(and(ownGoal(userId, goalId), eq(studyGoals.kind, "custom")))
    .returning({ id: studyGoals.id });
  if (!updated) throw new UserFacingError(NOT_FOUND);
}

export async function deleteGoal(db: Database, userId: string, goalId: string) {
  const [deleted] = await db
    .delete(studyGoals)
    .where(ownGoal(userId, goalId))
    .returning({ id: studyGoals.id });
  if (!deleted) throw new UserFacingError(NOT_FOUND);
}
