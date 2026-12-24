import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  isNotNull,
  isNull,
  lt,
  lte,
  sql,
} from "drizzle-orm";

import { getStreaks } from "@/features/analytics/activity";
import { getQuickRevision } from "@/features/ai-revision/service";
import { listMistakes } from "@/features/mistakes/service";
import { PROBLEM_NOT_FOUND } from "@/features/problems/service";
import { getSchedulingRules } from "@/features/revision/rules";
import {
  getNextStep,
  scheduleNext,
  SchedulingError,
} from "@/features/revision/scheduling";
import { confidenceRatings, type Confidence } from "@/features/revision/types";
import { getProfile } from "@/features/settings/service";
import { UserFacingError } from "@/lib/actions/result";
import {
  patterns,
  personalNotes,
  problems,
  problemTopics,
  revisionHistory,
  topics,
  userProblems,
} from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";
import { addDays, type DayString } from "@/lib/utils/dates";

export const REVISIONS_PAGE_SIZE = 20;

/** "due" is everything up to today, so it includes "overdue". */
export type RevisionQueue = "due" | "overdue" | "upcoming";

const inQueue = {
  due: (today: DayString) => lte(userProblems.reviseOn, today),
  overdue: (today: DayString) => lt(userProblems.reviseOn, today),
  upcoming: (today: DayString) => gt(userProblems.reviseOn, today),
};

const clampPage = (page: number, total: number) =>
  Math.min(page, Math.max(1, Math.ceil(total / REVISIONS_PAGE_SIZE)));

/** One page of the problems with a revision date, oldest date first. */
export async function listRevisions(
  db: Database,
  userId: string,
  today: DayString,
  queue: RevisionQueue,
  requestedPage = 1,
) {
  const where = and(eq(userProblems.userId, userId), inQueue[queue](today));
  const [{ total }] = await db
    .select({ total: count() })
    .from(userProblems)
    .where(where);
  const page = clampPage(requestedPage, total);
  const items = await db
    .select({
      id: problems.id,
      title: problems.title,
      difficulty: problems.difficulty,
      reviseOn: sql<DayString>`${userProblems.reviseOn}`,
    })
    .from(userProblems)
    .innerJoin(problems, eq(problems.id, userProblems.problemId))
    .where(where)
    .orderBy(
      asc(userProblems.reviseOn),
      asc(problems.titleKey),
      asc(problems.id),
    )
    .limit(REVISIONS_PAGE_SIZE)
    .offset((page - 1) * REVISIONS_PAGE_SIZE);
  return { items, total, page };
}

/** Completed revisions, newest first. Leave out `problemId` for all of them. */
export async function listHistory(
  db: Database,
  userId: string,
  { problemId, page: requestedPage = 1 }: { problemId?: string; page?: number },
) {
  const where = and(
    eq(revisionHistory.userId, userId),
    problemId ? eq(revisionHistory.problemId, problemId) : undefined,
  );
  const [{ total }] = await db
    .select({ total: count() })
    .from(revisionHistory)
    .where(where);
  const page = clampPage(requestedPage, total);
  const items = await db
    .select({
      id: revisionHistory.id,
      problemId: revisionHistory.problemId,
      title: revisionHistory.problemTitle,
      confidence: revisionHistory.confidence,
      dueOn: revisionHistory.dueOn,
      revisedOn: revisionHistory.revisedOn,
      nextOn: revisionHistory.nextOn,
    })
    .from(revisionHistory)
    .where(where)
    .orderBy(desc(revisionHistory.createdAt), desc(revisionHistory.id))
    .limit(REVISIONS_PAGE_SIZE)
    .offset((page - 1) * REVISIONS_PAGE_SIZE);
  return { items, total, page };
}

export type HistoryEntry = Awaited<
  ReturnType<typeof listHistory>
>["items"][number];

/** The numbers at the top of Daily Revision. */
export async function getRevisionSummary(
  db: Database,
  userId: string,
  today: DayString,
) {
  const countIf = (condition: ReturnType<typeof sql>) =>
    sql<number>`(count(*) filter (where ${condition}))::int`;
  const [[schedule], [{ doneToday }], streaks] = await Promise.all([
    db
      .select({
        due: countIf(sql`${userProblems.reviseOn} <= ${today}`),
        overdue: countIf(sql`${userProblems.reviseOn} < ${today}`),
        upcoming: countIf(sql`${userProblems.reviseOn} > ${today}`),
        unscheduled: countIf(
          sql`${userProblems.status} = 'solved' and ${userProblems.reviseOn} is null`,
        ),
      })
      .from(userProblems)
      .where(eq(userProblems.userId, userId)),
    db
      .select({ doneToday: count() })
      .from(revisionHistory)
      .where(
        and(
          eq(revisionHistory.userId, userId),
          eq(revisionHistory.revisedOn, today),
        ),
      ),
    getStreaks(db, userId, today, "revised"),
  ]);
  return { ...schedule, doneToday, streak: streaks.current };
}

/**
 * The problem to recall now: the requested one if it is due, or else the one
 * that has waited longest. It leaves out topics, pattern, remarks and notes,
 * because those give the solution away. `getAnswers` returns them on request.
 */
export async function getRecall(
  db: Database,
  userId: string,
  today: DayString,
  requestedId?: string,
) {
  const queue = await db
    .select({ id: userProblems.problemId })
    .from(userProblems)
    .innerJoin(problems, eq(problems.id, userProblems.problemId))
    .where(and(eq(userProblems.userId, userId), inQueue.due(today)))
    .orderBy(
      asc(userProblems.reviseOn),
      asc(problems.titleKey),
      asc(problems.id),
    );
  const index = Math.max(
    0,
    queue.findIndex(({ id }) => id === requestedId),
  );
  if (!queue[index]) return null;

  const [problem] = await db
    .select({
      id: problems.id,
      title: problems.title,
      url: problems.url,
      platform: problems.platform,
      difficulty: problems.difficulty,
      reviseOn: sql<DayString>`${userProblems.reviseOn}`,
      step: userProblems.revisionStep,
    })
    .from(userProblems)
    .innerJoin(problems, eq(problems.id, userProblems.problemId))
    .where(
      and(
        eq(userProblems.userId, userId),
        eq(userProblems.problemId, queue[index].id),
      ),
    );
  if (!problem) return null;

  const rules = await getSchedulingRules(db, userId);
  const { step, ...details } = problem;
  return {
    problem: details,
    remaining: queue.length,
    /** The next one in the queue, for skipping. */
    skipTo: queue.length > 1 ? queue[(index + 1) % queue.length].id : undefined,
    /** Days until the next revision for each rating. */
    intervals: Object.fromEntries(
      confidenceRatings.map((rating) => [
        rating,
        rules.intervals[getNextStep(rules, step, rating)],
      ]),
    ) as Record<Confidence, number>,
  };
}

export type Recall = NonNullable<Awaited<ReturnType<typeof getRecall>>>;

/** What the user saved about a problem, for after they tried to recall it. */
export async function getAnswers(
  db: Database,
  userId: string,
  problemId: string,
) {
  const [tracking] = await db
    .select({
      patternName: patterns.name,
      timeComplexity: userProblems.timeComplexity,
      spaceComplexity: userProblems.spaceComplexity,
      remarks: userProblems.remarks,
    })
    .from(userProblems)
    .leftJoin(patterns, eq(patterns.id, userProblems.patternId))
    .where(
      and(
        eq(userProblems.userId, userId),
        eq(userProblems.problemId, problemId),
      ),
    );
  if (!tracking) throw new UserFacingError(PROBLEM_NOT_FOUND);

  const [topicRows, mistakes, notes, aiNote] = await Promise.all([
    db
      .select({ name: topics.name })
      .from(problemTopics)
      .innerJoin(topics, eq(topics.id, problemTopics.topicId))
      .where(eq(problemTopics.problemId, problemId))
      .orderBy(asc(topics.position)),
    listMistakes(db, userId, { problemId }),
    db
      .select({
        id: personalNotes.id,
        title: personalNotes.title,
        content: personalNotes.content,
      })
      .from(personalNotes)
      .where(
        and(
          eq(personalNotes.userId, userId),
          eq(personalNotes.problemId, problemId),
        ),
      )
      .orderBy(desc(personalNotes.updatedAt))
      .limit(10),
    // Saved text from the database. Revising never calls the AI service.
    getQuickRevision(db, userId, problemId),
  ]);
  return {
    ...tracking,
    topics: topicRows.map(({ name }) => name),
    mistakes: mistakes.items,
    notes,
    aiNote,
  };
}

export type Answers = Awaited<ReturnType<typeof getAnswers>>;

/**
 * Saves a rating and the next date together, or neither. The row is locked
 * first, so of two requests at the same moment the second sees the new date.
 * `dueOn` is the date the user was looking at. If it has moved on, this
 * revision was already saved and nothing is written again.
 */
export async function completeRevision(
  db: Database,
  userId: string,
  {
    problemId,
    dueOn,
    confidence,
  }: { problemId: string; dueOn: DayString; confidence: Confidence },
  today: DayString,
): Promise<{ saved: boolean; nextOn: DayString }> {
  return db.transaction(async (tx) => {
    const own = and(
      eq(userProblems.userId, userId),
      eq(userProblems.problemId, problemId),
    );
    const [current] = await tx
      .select({
        status: userProblems.status,
        reviseOn: userProblems.reviseOn,
        step: userProblems.revisionStep,
      })
      .from(userProblems)
      .where(own)
      .for("update");
    if (!current) throw new UserFacingError(PROBLEM_NOT_FOUND);

    if (current.reviseOn && current.reviseOn !== dueOn) {
      const [earlier] = await tx
        .select({ id: revisionHistory.id })
        .from(revisionHistory)
        .where(
          and(
            eq(revisionHistory.userId, userId),
            eq(revisionHistory.problemId, problemId),
            eq(revisionHistory.dueOn, dueOn),
          ),
        )
        .limit(1);
      if (earlier) return { saved: false, nextOn: current.reviseOn };
      throw new UserFacingError(
        "The revision date of this problem has changed. Reload the page.",
      );
    }

    const next = await planNext(tx, userId, current, confidence, today);
    const [{ title }] = await tx
      .select({ title: problems.title })
      .from(problems)
      .where(eq(problems.id, problemId));
    await tx.insert(revisionHistory).values({
      userId,
      problemId,
      problemTitle: title,
      confidence,
      dueOn,
      revisedOn: today,
      nextOn: next.reviseOn,
      intervalDays: next.intervalDays,
      stepBefore: current.step,
      stepAfter: next.step,
    });
    await tx
      .update(userProblems)
      .set({ reviseOn: next.reviseOn, revisionStep: next.step })
      .where(own);
    return { saved: true, nextOn: next.reviseOn };
  });
}

async function planNext(
  tx: Database,
  userId: string,
  current: Parameters<typeof scheduleNext>[1],
  confidence: Confidence,
  today: DayString,
) {
  const rules = await getSchedulingRules(tx, userId);
  try {
    return scheduleNext(rules, current, confidence, today);
  } catch (error) {
    if (error instanceof SchedulingError) {
      throw new UserFacingError(error.message);
    }
    throw error;
  }
}

/**
 * Gives a first date to solved problems that have none, such as imported ones.
 * They are spread out from tomorrow, a day's target at a time, oldest first.
 */
export async function scheduleUnscheduled(
  db: Database,
  userId: string,
  today: DayString,
) {
  const { dailyTarget } = await getProfile(db, userId);
  const waiting = db.$with("waiting").as(
    db
      .select({
        id: userProblems.id,
        place:
          sql<number>`row_number() over (order by ${userProblems.solvedOn}, ${userProblems.id})`.as(
            "place",
          ),
      })
      .from(userProblems)
      .where(
        and(
          eq(userProblems.userId, userId),
          eq(userProblems.status, "solved"),
          isNull(userProblems.reviseOn),
        ),
      ),
  );
  const updated = await db
    .with(waiting)
    .update(userProblems)
    .set({
      reviseOn: sql`${addDays(today, 1)}::date + ((${waiting.place} - 1) / ${dailyTarget}::int)::int`,
      revisionStep: 0,
    })
    .from(waiting)
    .where(
      and(
        eq(userProblems.id, waiting.id),
        // Checked again, in case a second request got here first.
        isNull(userProblems.reviseOn),
        isNotNull(userProblems.solvedOn),
      ),
    )
    .returning({ id: userProblems.id });
  return { scheduled: updated.length };
}
