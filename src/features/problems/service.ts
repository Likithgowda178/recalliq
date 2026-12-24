import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  inArray,
  isNull,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";

import {
  PROBLEMS_PAGE_SIZE,
  type ProblemListParams,
} from "@/features/problems/list-params";
import { getTitleKey, getUrlKey } from "@/features/problems/problem-url";
import type { ProblemInput, TrackingInput } from "@/features/problems/schema";
import { getStatusDates } from "@/features/problems/status";
import type { ProblemStatus, SolveMethod } from "@/features/problems/types";
import { getSchedulingRules } from "@/features/revision/rules";
import {
  scheduleFirst,
  type SchedulingRules,
} from "@/features/revision/scheduling";
import { UserFacingError } from "@/lib/actions/result";
import { containsText, isUniqueViolation } from "@/lib/db/helpers";
import {
  patterns,
  problems,
  problemTopics,
  topics,
  userProblems,
} from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";
import type { DayString } from "@/lib/utils/dates";

export const PROBLEM_NOT_FOUND = "This problem no longer exists.";

/**
 * Catalogue problems plus the user's own. Every query that starts from the
 * master table must include this.
 */
export function visibleTo(userId: string): SQL {
  return or(isNull(problems.ownerId), eq(problems.ownerId, userId))!;
}

const ownTracking = (userId: string) =>
  and(eq(userProblems.problemId, problems.id), eq(userProblems.userId, userId));

/** Topic names of the problem in the outer query, in display order. */
const topicNames = sql<string[]>`(
  select coalesce(json_agg(${topics.name} order by ${topics.position}), '[]'::json)
  from ${problemTopics}
  inner join ${topics} on ${topics.id} = ${problemTopics.topicId}
  where ${problemTopics.problemId} = ${problems.id}
)`;

const statusOrDefault = sql<ProblemStatus>`coalesce(${userProblems.status}, 'not_started')`;

export function listTopics(db: Database) {
  return db
    .select({ id: topics.id, slug: topics.slug, name: topics.name })
    .from(topics)
    .orderBy(asc(topics.position));
}

export function listPatterns(db: Database) {
  return db
    .select({ id: patterns.id, slug: patterns.slug, name: patterns.name })
    .from(patterns)
    .orderBy(asc(patterns.position));
}

/** One page of the problems a user tracks. */
export async function listProblems(
  db: Database,
  userId: string,
  params: ProblemListParams,
) {
  const inTopics = params.topic.length
    ? exists(
        db
          .select({ one: sql`1` })
          .from(problemTopics)
          .innerJoin(topics, eq(topics.id, problemTopics.topicId))
          .where(
            and(
              eq(problemTopics.problemId, problems.id),
              inArray(topics.slug, params.topic),
            ),
          ),
      )
    : undefined;

  const where = and(
    eq(userProblems.userId, userId),
    containsText(params.search, problems.title),
    params.platform.length
      ? inArray(problems.platform, params.platform)
      : undefined,
    params.difficulty.length
      ? inArray(problems.difficulty, params.difficulty)
      : undefined,
    params.status.length
      ? inArray(userProblems.status, params.status)
      : undefined,
    inTopics,
  );

  const sortColumn = {
    title: sql`lower(${problems.title})`,
    platform: problems.platform,
    difficulty: problems.difficulty,
    status: userProblems.status,
    added: userProblems.createdAt,
  }[params.sort];

  const matching = db
    .select({ total: count() })
    .from(userProblems)
    .innerJoin(problems, eq(problems.id, userProblems.problemId))
    .where(where);
  const tracked = db
    .select({ total: count() })
    .from(userProblems)
    .where(eq(userProblems.userId, userId));
  const [[{ total }], [{ total: trackedTotal }]] = await Promise.all([
    matching,
    tracked,
  ]);

  // Deleting rows can leave a saved link pointing past the last page.
  const pageCount = Math.max(1, Math.ceil(total / PROBLEMS_PAGE_SIZE));
  const page = Math.min(params.page, pageCount);

  const items = await db
    .select({
      id: problems.id,
      title: problems.title,
      platform: problems.platform,
      difficulty: problems.difficulty,
      topics: topicNames,
      status: userProblems.status,
    })
    .from(userProblems)
    .innerJoin(problems, eq(problems.id, userProblems.problemId))
    .where(where)
    .orderBy(
      params.descending ? desc(sortColumn) : asc(sortColumn),
      asc(problems.titleKey),
      asc(problems.id),
    )
    .limit(PROBLEMS_PAGE_SIZE)
    .offset((page - 1) * PROBLEMS_PAGE_SIZE);

  return { items, total, trackedTotal, page };
}

/** A visible problem with the user's own record of it, if there is one. */
export async function getProblem(
  db: Database,
  userId: string,
  problemId: string,
) {
  const [row] = await db
    .select({
      id: problems.id,
      ownerId: problems.ownerId,
      title: problems.title,
      url: problems.url,
      platform: problems.platform,
      difficulty: problems.difficulty,
      trackingId: userProblems.id,
      status: statusOrDefault,
      addedAt: userProblems.createdAt,
      attemptedOn: userProblems.attemptedOn,
      solvedOn: userProblems.solvedOn,
      reviseOn: userProblems.reviseOn,
      solvedHow: userProblems.solvedHow,
      attempts: userProblems.attempts,
      timeComplexity: userProblems.timeComplexity,
      spaceComplexity: userProblems.spaceComplexity,
      remarks: userProblems.remarks,
      patternId: userProblems.patternId,
      patternName: patterns.name,
      updatedAt: userProblems.updatedAt,
    })
    .from(problems)
    .leftJoin(userProblems, ownTracking(userId))
    .leftJoin(patterns, eq(patterns.id, userProblems.patternId))
    .where(and(eq(problems.id, problemId), visibleTo(userId)));
  if (!row) return null;

  const problemTopicRows = await db
    .select({ id: topics.id, slug: topics.slug, name: topics.name })
    .from(problemTopics)
    .innerJoin(topics, eq(topics.id, problemTopics.topicId))
    .where(eq(problemTopics.problemId, problemId))
    .orderBy(asc(topics.position));

  const { ownerId, trackingId, ...problem } = row;
  return {
    ...problem,
    isOwn: ownerId === userId,
    isTracked: trackingId !== null,
    topics: problemTopicRows,
  };
}

export type ProblemDetails = NonNullable<
  Awaited<ReturnType<typeof getProblem>>
>;

/** Problems the user can link to from a roadmap or a note. */
export function searchProblems(
  db: Database,
  userId: string,
  search: string,
  limit = 20,
) {
  return db
    .select({
      id: problems.id,
      title: problems.title,
      platform: problems.platform,
      difficulty: problems.difficulty,
    })
    .from(problems)
    .where(and(visibleTo(userId), containsText(search, problems.title)))
    .orderBy(asc(problems.titleKey), asc(problems.id))
    .limit(limit);
}

export type ProblemOption = Awaited<ReturnType<typeof searchProblems>>[number];

export type SimilarProblem = { id: string; title: string; isTracked: boolean };
export type CreateProblemResult =
  | { kind: "created"; problemId: string }
  /** The same link, or a title the user has not yet confirmed. */
  | { kind: "duplicate"; exact: boolean; problem: SimilarProblem };

async function findProblem(db: Database, userId: string, match: SQL) {
  const [found] = await db
    .select({
      id: problems.id,
      title: problems.title,
      ownerId: problems.ownerId,
      trackingId: userProblems.id,
    })
    .from(problems)
    .leftJoin(userProblems, ownTracking(userId))
    .where(and(visibleTo(userId), match))
    // Prefer a problem the user already tracks.
    .orderBy(sql`${userProblems.id} is null`, asc(problems.createdAt))
    .limit(1);
  return found;
}

function checkDays(
  { status, solvedOn, reviseOn }: TrackingInput,
  today: DayString,
) {
  if (status !== "solved") return;
  if (solvedOn && solvedOn > today) {
    throw new UserFacingError("The date solved cannot be in the future.");
  }
  if (reviseOn && reviseOn < (solvedOn ?? today)) {
    throw new UserFacingError(
      "The revision date cannot be before the date solved.",
    );
  }
}

/** How the problem was solved, as far as that makes sense for its status. */
const effortColumns = (
  status: ProblemStatus,
  {
    solvedHow,
    attempts,
  }: { solvedHow: SolveMethod | null; attempts: number | null },
) => ({
  solvedHow: status === "solved" ? solvedHow : null,
  attempts: status === "not_started" ? null : attempts,
});

function trackingColumns(
  input: TrackingInput,
  attemptedOn: DayString | null,
  today: DayString,
) {
  const { solvedOn, reviseOn, status, ...rest } = input;
  return {
    ...rest,
    status,
    ...effortColumns(status, input),
    ...getStatusDates(status, { attemptedOn, solvedOn, reviseOn }, today),
  };
}

type TrackedState = {
  status: ProblemStatus;
  solvedOn: DayString | null;
  reviseOn: DayString | null;
};

/**
 * The revision fields that go with a change of status. A newly solved problem
 * gets its first revision, unless the user picked a date. After that, only a
 * completed revision or the user's own edit moves the date.
 */
function revisionColumns(
  rules: SchedulingRules,
  next: TrackedState,
  previousStatus: ProblemStatus,
  today: DayString,
) {
  if (next.status !== "solved") return { reviseOn: null, revisionStep: 0 };
  if (previousStatus === "solved") return {};
  const first = scheduleFirst(rules, next.solvedOn ?? today, today);
  return {
    reviseOn: next.reviseOn ?? first.reviseOn,
    revisionStep: first.step,
  };
}

async function checkTopics(db: Database, topicIds: string[]) {
  const found = await db
    .select({ id: topics.id })
    .from(topics)
    .where(inArray(topics.id, topicIds));
  if (found.length !== topicIds.length) {
    throw new UserFacingError("Choose topics from the list.");
  }
}

async function checkPattern(db: Database, patternId: string | null) {
  if (!patternId) return;
  const [found] = await db
    .select({ id: patterns.id })
    .from(patterns)
    .where(eq(patterns.id, patternId));
  if (!found) throw new UserFacingError("Choose a pattern from the list.");
}

/**
 * Adds a problem to the user's list. A link that is already in the catalogue
 * is tracked there, so the master record is never copied.
 */
export async function createProblem(
  db: Database,
  userId: string,
  input: ProblemInput,
  today: DayString,
  allowSimilar = false,
): Promise<CreateProblemResult> {
  const { title, url, platform, difficulty, topicIds, ...tracking } = input;
  checkDays(tracking, today);
  const urlKey = url ? getUrlKey(url) : null;
  const titleKey = getTitleKey(title);

  try {
    return await db.transaction(async (tx) => {
      await checkTopics(tx, topicIds);
      await checkPattern(tx, tracking.patternId);

      const sameLink = urlKey
        ? await findProblem(tx, userId, eq(problems.urlKey, urlKey))
        : undefined;
      if (sameLink?.trackingId) {
        return {
          kind: "duplicate",
          exact: true,
          problem: {
            id: sameLink.id,
            title: sameLink.title,
            isTracked: true,
          },
        };
      }

      if (!sameLink && !allowSimilar) {
        const similar = await findProblem(
          tx,
          userId,
          and(
            eq(problems.titleKey, titleKey),
            eq(problems.platform, platform),
          )!,
        );
        if (similar) {
          return {
            kind: "duplicate",
            exact: false,
            problem: {
              id: similar.id,
              title: similar.title,
              isTracked: similar.trackingId !== null,
            },
          };
        }
      }

      let problemId = sameLink?.id;
      if (!problemId) {
        const [created] = await tx
          .insert(problems)
          .values({
            ownerId: userId,
            title,
            titleKey,
            url,
            urlKey,
            platform,
            difficulty,
          })
          .returning({ id: problems.id });
        problemId = created.id;
        await tx
          .insert(problemTopics)
          .values(
            topicIds.map((topicId) => ({ problemId: created.id, topicId })),
          );
      }

      const columns = trackingColumns(tracking, null, today);
      await tx.insert(userProblems).values({
        userId,
        problemId,
        ...columns,
        ...revisionColumns(
          await getSchedulingRules(tx, userId),
          columns,
          "not_started",
          today,
        ),
      });
      return { kind: "created", problemId };
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new UserFacingError("This problem is already in your list.");
    }
    throw error;
  }
}

/** Changes the user's own record, creating it if the problem is untracked. */
async function saveTracking(
  tx: Database,
  userId: string,
  problemId: string,
  change: (current: {
    attemptedOn: DayString | null;
    solvedOn: DayString | null;
    reviseOn: DayString | null;
    solvedHow: SolveMethod | null;
    attempts: number | null;
  }) => Partial<typeof userProblems.$inferInsert> & TrackedState,
  today: DayString,
) {
  const rules = await getSchedulingRules(tx, userId);
  await tx
    .insert(userProblems)
    .values({ userId, problemId })
    .onConflictDoNothing();
  const own = and(
    eq(userProblems.userId, userId),
    eq(userProblems.problemId, problemId),
  );
  const [current] = await tx
    .select()
    .from(userProblems)
    .where(own)
    .for("update");
  const next = change(current);
  await tx
    .update(userProblems)
    .set({
      ...next,
      ...revisionColumns(rules, next, current.status, today),
      ...(next.status === current.status
        ? {}
        : { statusChangedAt: new Date() }),
    })
    .where(own);
}

async function requireVisible(db: Database, userId: string, problemId: string) {
  const [found] = await db
    .select({ ownerId: problems.ownerId })
    .from(problems)
    .where(and(eq(problems.id, problemId), visibleTo(userId)));
  if (!found) throw new UserFacingError(PROBLEM_NOT_FOUND);
  return found;
}

export async function updateTracking(
  db: Database,
  userId: string,
  problemId: string,
  tracking: TrackingInput,
  today: DayString,
) {
  checkDays(tracking, today);
  await db.transaction(async (tx) => {
    await requireVisible(tx, userId, problemId);
    await checkPattern(tx, tracking.patternId);
    await saveTracking(
      tx,
      userId,
      problemId,
      (current) => trackingColumns(tracking, current.attemptedOn, today),
      today,
    );
  });
}

export async function setProblemStatus(
  db: Database,
  userId: string,
  problemId: string,
  status: ProblemStatus,
  today: DayString,
) {
  await db.transaction(async (tx) => {
    await requireVisible(tx, userId, problemId);
    await saveTracking(
      tx,
      userId,
      problemId,
      (current) => ({
        status,
        ...effortColumns(status, current),
        ...getStatusDates(status, current, today),
      }),
      today,
    );
  });
}

/** Records how much help a solved problem took. */
export async function setSolveMethod(
  db: Database,
  userId: string,
  problemId: string,
  solvedHow: SolveMethod | null,
) {
  const [updated] = await db
    .update(userProblems)
    .set({ solvedHow })
    .where(
      and(
        eq(userProblems.userId, userId),
        eq(userProblems.problemId, problemId),
        eq(userProblems.status, "solved"),
      ),
    )
    .returning({ id: userProblems.id });
  if (!updated) {
    throw new UserFacingError("Mark the problem as solved first.");
  }
}

/** Changes a problem the user added, together with their record of it. */
export async function updateProblem(
  db: Database,
  userId: string,
  problemId: string,
  input: ProblemInput,
  today: DayString,
) {
  const { title, url, platform, difficulty, topicIds, ...tracking } = input;
  checkDays(tracking, today);
  const urlKey = url ? getUrlKey(url) : null;

  await db.transaction(async (tx) => {
    const { ownerId } = await requireVisible(tx, userId, problemId);
    if (ownerId !== userId) {
      throw new UserFacingError(
        "Problems from the shared catalogue cannot be changed.",
      );
    }
    await checkTopics(tx, topicIds);
    await checkPattern(tx, tracking.patternId);

    if (urlKey) {
      const other = await findProblem(
        tx,
        userId,
        and(eq(problems.urlKey, urlKey), ne(problems.id, problemId))!,
      );
      if (other) {
        throw new UserFacingError(
          `Another problem already uses this link: ${other.title}.`,
        );
      }
    }

    await tx
      .update(problems)
      .set({
        title,
        titleKey: getTitleKey(title),
        url,
        urlKey,
        platform,
        difficulty,
      })
      .where(and(eq(problems.id, problemId), eq(problems.ownerId, userId)));
    await tx
      .delete(problemTopics)
      .where(eq(problemTopics.problemId, problemId));
    await tx
      .insert(problemTopics)
      .values(topicIds.map((topicId) => ({ problemId, topicId })));
    await saveTracking(
      tx,
      userId,
      problemId,
      (current) => trackingColumns(tracking, current.attemptedOn, today),
      today,
    );
  });
}

/**
 * Removes the user's record. A problem they added themselves is deleted
 * completely, and a catalogue problem stays in the catalogue.
 */
export async function deleteProblem(
  db: Database,
  userId: string,
  problemId: string,
) {
  await db.transaction(async (tx) => {
    const { ownerId } = await requireVisible(tx, userId, problemId);
    if (ownerId === userId) {
      await tx
        .delete(problems)
        .where(and(eq(problems.id, problemId), eq(problems.ownerId, userId)));
      return;
    }
    await tx
      .delete(userProblems)
      .where(
        and(
          eq(userProblems.userId, userId),
          eq(userProblems.problemId, problemId),
        ),
      );
  });
}
