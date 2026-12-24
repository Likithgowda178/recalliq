import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  lt,
  ne,
  notInArray,
  or,
  sql,
} from "drizzle-orm";

import {
  contentSchema,
  type AiNoteContent,
} from "@/features/ai-revision/content";
import {
  DAILY_LIMIT,
  DEFAULT_APP_DAILY_LIMIT,
  HOURLY_LIMIT,
  STALE_AFTER_MS,
} from "@/features/ai-revision/limits";
import type { AiConfig, AiResult } from "@/features/ai-revision/openai";
import { buildInput } from "@/features/ai-revision/prompt";
import type { GenerateInput } from "@/features/ai-revision/schema";
import {
  aiFailureMessages,
  type AiNoteStatus,
} from "@/features/ai-revision/types";
import { getProblem, PROBLEM_NOT_FOUND } from "@/features/problems/service";
import { UserFacingError } from "@/lib/actions/result";
import { containsText } from "@/lib/db/helpers";
import {
  aiGenerations,
  aiRevisionNotes,
  personalNotes,
  problems,
  revisionHistory,
  userProblems,
} from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";

export const AI_NOTES_PAGE_SIZE = 12;
const NOT_FOUND = "This AI note no longer exists.";
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const ownNote = (userId: string, noteId: string) =>
  and(eq(aiRevisionNotes.id, noteId), eq(aiRevisionNotes.userId, userId));

/** The current title, or the saved one after the problem was removed. */
const problemTitle = sql<string>`coalesce(${problems.title}, ${aiRevisionNotes.problemTitle})`;

/* ---------------------------- Generating a note --------------------------- */

/** Attempts that cost nothing do not use up the limit. */
const counts = or(
  ne(aiGenerations.status, "failed"),
  notInArray(aiGenerations.failure, ["unavailable", "configuration"]),
);

export function getAppDailyLimit() {
  const configured = process.env.OPENAI_DAILY_LIMIT?.trim();
  const limit = Number(configured);
  return configured && Number.isInteger(limit) && limit >= 0
    ? limit
    : DEFAULT_APP_DAILY_LIMIT;
}

/** How much of the limits is used, over the last hour and the last 24 hours. */
export async function getUsage(db: Database, userId: string, now = new Date()) {
  const dayAgo = new Date(now.getTime() - DAY);
  const hourAgo = new Date(now.getTime() - HOUR);
  const [[own], [everyone]] = await Promise.all([
    db
      .select({
        today: count(),
        thisHour: sql<number>`(count(*) filter (where ${gt(aiGenerations.startedAt, hourAgo)}))::int`,
      })
      .from(aiGenerations)
      .where(
        and(
          eq(aiGenerations.userId, userId),
          gt(aiGenerations.startedAt, dayAgo),
          counts,
        ),
      ),
    db
      .select({ today: count() })
      .from(aiGenerations)
      .where(and(gt(aiGenerations.startedAt, dayAgo), counts)),
  ]);

  let blocked: string | null = null;
  if (own.today >= DAILY_LIMIT) {
    blocked = `You have used all ${DAILY_LIMIT} generations of the last 24 hours. Your saved notes stay available.`;
  } else if (own.thisHour >= HOURLY_LIMIT) {
    blocked = `You can generate ${HOURLY_LIMIT} notes in an hour. Try again later. Your saved notes stay available.`;
  } else if (everyone.today >= getAppDailyLimit()) {
    blocked =
      "RecallIQ has reached its daily limit for AI notes. Try again tomorrow. Your saved notes stay available.";
  }
  return { today: own.today, dailyLimit: DAILY_LIMIT, blocked };
}

const isStale = (now: Date) =>
  and(
    eq(aiGenerations.status, "running"),
    lt(aiGenerations.startedAt, new Date(now.getTime() - STALE_AFTER_MS)),
  );

/**
 * Checks the limits and records that a generation has begun. All users share
 * one short lock here, so requests at the same moment cannot pass the limits
 * together. The AI service is called later, outside any transaction.
 */
export async function startGeneration(
  db: Database,
  userId: string,
  problemId: string,
  model: string,
  now = new Date(),
) {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended('ai-generation', 0))`,
    );
    await tx
      .update(aiGenerations)
      .set({ status: "failed", failure: "timeout", finishedAt: now })
      .where(isStale(now));

    const problem = await getProblem(tx, userId, problemId);
    if (!problem) throw new UserFacingError(PROBLEM_NOT_FOUND);

    const [running] = await tx
      .select({ id: aiGenerations.id })
      .from(aiGenerations)
      .where(
        and(
          eq(aiGenerations.userId, userId),
          eq(aiGenerations.status, "running"),
        ),
      );
    if (running) {
      throw new UserFacingError(
        "A note is already being generated. Wait until it is ready.",
      );
    }
    const { blocked } = await getUsage(tx, userId, now);
    if (blocked) throw new UserFacingError(blocked);

    // A note belongs to the user's own record of the problem.
    await tx
      .insert(userProblems)
      .values({ userId, problemId })
      .onConflictDoNothing();
    const [tracked] = await tx
      .select({ id: userProblems.id })
      .from(userProblems)
      .where(
        and(
          eq(userProblems.userId, userId),
          eq(userProblems.problemId, problemId),
        ),
      );
    const [{ id }] = await tx
      .insert(aiGenerations)
      .values({
        userId,
        userProblemId: tracked.id,
        aiModel: model,
        startedAt: now,
      })
      .returning({ id: aiGenerations.id });
    return { generationId: id };
  });
}

/** The user's remarks and notes on a problem. They are only ever read here. */
async function getObservations(
  db: Database,
  userId: string,
  problemId: string,
  remarks: string | null,
) {
  const notes = await db
    .select({ content: personalNotes.content })
    .from(personalNotes)
    .where(
      and(
        eq(personalNotes.userId, userId),
        eq(personalNotes.problemId, problemId),
      ),
    )
    .orderBy(desc(personalNotes.updatedAt))
    .limit(5);
  return { remarks, notes: notes.map(({ content }) => content) };
}

async function failGeneration(
  db: Database,
  generationId: string,
  result: Pick<
    Extract<AiResult, { ok: false }>,
    "failure" | "inputTokens" | "outputTokens"
  >,
) {
  await db
    .update(aiGenerations)
    .set({
      status: "failed",
      failure: result.failure,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      finishedAt: new Date(),
    })
    .where(
      and(
        eq(aiGenerations.id, generationId),
        eq(aiGenerations.status, "running"),
      ),
    );
}

/**
 * Does the work that `startGeneration` announced. The result is always a
 * draft. A note that is already saved for the problem is not touched.
 */
export async function runGeneration(
  db: Database,
  userId: string,
  generationId: string,
  input: GenerateInput,
  config: AiConfig,
  request: (
    config: AiConfig,
    input: string,
    userId: string,
  ) => Promise<AiResult>,
) {
  try {
    const problem = await getProblem(db, userId, input.problemId);
    if (!problem) throw new Error("The problem was removed.");
    const observations = input.includeObservations
      ? await getObservations(db, userId, input.problemId, problem.remarks)
      : null;
    const result = await request(
      config,
      buildInput(problem, input, observations),
      userId,
    );
    if (!result.ok) {
      console.error(
        `AI note failed: ${result.failure} (${result.detail}), model ${config.model}`,
      );
      await failGeneration(db, generationId, result);
      return;
    }
    await storeDraft(
      db,
      userId,
      generationId,
      problem.title,
      result,
      config.model,
    );
  } catch (error) {
    console.error("AI note failed:", error);
    await failGeneration(db, generationId, {
      failure: "invalid",
      inputTokens: null,
      outputTokens: null,
    });
  }
}

async function storeDraft(
  db: Database,
  userId: string,
  generationId: string,
  title: string,
  result: Extract<AiResult, { ok: true }>,
  aiModel: string,
) {
  await db.transaction(async (tx) => {
    const [generation] = await tx
      .update(aiGenerations)
      .set({
        status: "succeeded",
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        finishedAt: new Date(),
      })
      .where(
        and(
          eq(aiGenerations.id, generationId),
          eq(aiGenerations.status, "running"),
        ),
      )
      .returning({ userProblemId: aiGenerations.userProblemId });
    // It was given up as cut off, and the user has been told so.
    if (!generation) return;

    const { userProblemId } = generation;
    if (userProblemId) {
      await tx
        .delete(aiRevisionNotes)
        .where(
          and(
            eq(aiRevisionNotes.userId, userId),
            eq(aiRevisionNotes.userProblemId, userProblemId),
            eq(aiRevisionNotes.status, "draft"),
          ),
        );
    }
    const [revision] = userProblemId
      ? await tx
          .select({ id: revisionHistory.id })
          .from(revisionHistory)
          .innerJoin(
            userProblems,
            and(
              eq(userProblems.problemId, revisionHistory.problemId),
              eq(userProblems.userId, revisionHistory.userId),
            ),
          )
          .where(
            and(
              eq(userProblems.id, userProblemId),
              eq(revisionHistory.userId, userId),
            ),
          )
          .orderBy(desc(revisionHistory.createdAt))
          .limit(1)
      : [];
    const [{ id }] = await tx
      .insert(aiRevisionNotes)
      .values({
        ...result.content,
        userId,
        userProblemId,
        problemTitle: title,
        revisionRecordId: revision?.id ?? null,
        rawStructuredOutput: result.content,
        aiModel,
      })
      .returning({ id: aiRevisionNotes.id });
    await tx
      .update(aiGenerations)
      .set({ noteId: id })
      .where(eq(aiGenerations.id, generationId));
  });
}

/**
 * The user's latest generation, for showing its progress or why it failed.
 * One that was cut off is reported as timed out.
 */
export async function getLatestGeneration(
  db: Database,
  userId: string,
  now = new Date(),
) {
  const [latest] = await db
    .select({
      id: aiGenerations.id,
      status: aiGenerations.status,
      failure: aiGenerations.failure,
      noteId: aiGenerations.noteId,
      startedAt: aiGenerations.startedAt,
      problemId: userProblems.problemId,
      problemTitle: problems.title,
    })
    .from(aiGenerations)
    .leftJoin(userProblems, eq(userProblems.id, aiGenerations.userProblemId))
    .leftJoin(problems, eq(problems.id, userProblems.problemId))
    .where(eq(aiGenerations.userId, userId))
    .orderBy(desc(aiGenerations.startedAt), desc(aiGenerations.id))
    .limit(1);
  if (!latest) return null;

  const { startedAt, failure, ...generation } = latest;
  const age = now.getTime() - startedAt.getTime();
  const wasCutOff = latest.status === "running" && age > STALE_AFTER_MS;
  const reason = wasCutOff ? "timeout" : failure;
  return {
    ...generation,
    status: wasCutOff ? ("failed" as const) : latest.status,
    message: reason ? aiFailureMessages[reason] : null,
    /** Old failures are no longer worth showing. */
    isRecent: age < HOUR,
  };
}

export type LatestGeneration = NonNullable<
  Awaited<ReturnType<typeof getLatestGeneration>>
>;

/* ------------------------------- Saved notes ------------------------------ */

export type AiNoteFilters = {
  search?: string;
  status?: AiNoteStatus | "";
  page?: number;
};

export async function listAiNotes(
  db: Database,
  userId: string,
  filters: AiNoteFilters = {},
) {
  const where = and(
    eq(aiRevisionNotes.userId, userId),
    containsText(
      filters.search ?? "",
      problems.title,
      aiRevisionNotes.problemTitle,
      aiRevisionNotes.patternIdentification,
    ),
    filters.status ? eq(aiRevisionNotes.status, filters.status) : undefined,
  );
  const [{ total }] = await db
    .select({ total: count() })
    .from(aiRevisionNotes)
    .leftJoin(userProblems, eq(userProblems.id, aiRevisionNotes.userProblemId))
    .leftJoin(problems, eq(problems.id, userProblems.problemId))
    .where(where);
  const pageCount = Math.max(1, Math.ceil(total / AI_NOTES_PAGE_SIZE));
  const page = Math.min(filters.page ?? 1, pageCount);
  const items = await db
    .select({
      id: aiRevisionNotes.id,
      status: aiRevisionNotes.status,
      problemTitle,
      keyConcept: sql<string>`left(${aiRevisionNotes.keyConcept}, 300)`,
      updatedAt: aiRevisionNotes.updatedAt,
    })
    .from(aiRevisionNotes)
    .leftJoin(userProblems, eq(userProblems.id, aiRevisionNotes.userProblemId))
    .leftJoin(problems, eq(problems.id, userProblems.problemId))
    .where(where)
    .orderBy(desc(aiRevisionNotes.updatedAt), asc(aiRevisionNotes.id))
    .limit(AI_NOTES_PAGE_SIZE)
    .offset((page - 1) * AI_NOTES_PAGE_SIZE);
  return { items, total, page };
}

/** Every version for one problem: the draft, the saved one, then older ones. */
export function listVersions(db: Database, userId: string, problemId: string) {
  return db
    .select({
      id: aiRevisionNotes.id,
      status: aiRevisionNotes.status,
      quickRevision: aiRevisionNotes.quickRevision,
      createdAt: aiRevisionNotes.createdAt,
    })
    .from(aiRevisionNotes)
    .innerJoin(userProblems, eq(userProblems.id, aiRevisionNotes.userProblemId))
    .where(
      and(
        eq(aiRevisionNotes.userId, userId),
        eq(userProblems.problemId, problemId),
      ),
    )
    .orderBy(asc(aiRevisionNotes.status), desc(aiRevisionNotes.createdAt));
}

export async function getAiNote(db: Database, userId: string, noteId: string) {
  const [row] = await db
    .select({
      note: aiRevisionNotes,
      title: problemTitle,
      problemId: userProblems.problemId,
    })
    .from(aiRevisionNotes)
    .leftJoin(userProblems, eq(userProblems.id, aiRevisionNotes.userProblemId))
    .leftJoin(problems, eq(problems.id, userProblems.problemId))
    .where(ownNote(userId, noteId));
  if (!row) return null;
  const { id, status, aiModel, editedAt, createdAt, updatedAt } = row.note;
  return {
    id,
    status,
    aiModel,
    editedAt,
    createdAt,
    updatedAt,
    title: row.title,
    problemId: row.problemId,
    content: contentSchema.parse(row.note),
  };
}

/** The summary of the saved note, for Recall mode. Drafts are not shown. */
export async function getQuickRevision(
  db: Database,
  userId: string,
  problemId: string,
) {
  const [note] = await db
    .select({
      id: aiRevisionNotes.id,
      quickRevision: aiRevisionNotes.quickRevision,
    })
    .from(aiRevisionNotes)
    .innerJoin(userProblems, eq(userProblems.id, aiRevisionNotes.userProblemId))
    .where(
      and(
        eq(aiRevisionNotes.userId, userId),
        eq(aiRevisionNotes.status, "saved"),
        eq(userProblems.problemId, problemId),
      ),
    );
  return note ?? null;
}

/**
 * Saves a draft, or brings back an earlier version. This is the only place
 * where a saved note is replaced, and the replaced one is kept as an earlier
 * version.
 */
export async function saveAiNote(db: Database, userId: string, noteId: string) {
  await db.transaction(async (tx) => {
    const [found] = await tx
      .select({ userProblemId: aiRevisionNotes.userProblemId })
      .from(aiRevisionNotes)
      .where(ownNote(userId, noteId));
    if (!found) throw new UserFacingError(NOT_FOUND);

    if (found.userProblemId) {
      // Two saves for the same problem have to wait for each other.
      await tx
        .select({ id: userProblems.id })
        .from(userProblems)
        .where(eq(userProblems.id, found.userProblemId))
        .for("update");
      await tx
        .update(aiRevisionNotes)
        // Being replaced is not an edit, so the date stays.
        .set({
          status: "archived",
          updatedAt: sql`${aiRevisionNotes.updatedAt}`,
        })
        .where(
          and(
            eq(aiRevisionNotes.userId, userId),
            eq(aiRevisionNotes.userProblemId, found.userProblemId),
            eq(aiRevisionNotes.status, "saved"),
            ne(aiRevisionNotes.id, noteId),
          ),
        );
    }
    const [saved] = await tx
      .update(aiRevisionNotes)
      .set({ status: "saved" })
      .where(ownNote(userId, noteId))
      .returning({ id: aiRevisionNotes.id });
    if (!saved) throw new UserFacingError(NOT_FOUND);
  });
}

export async function updateAiNote(
  db: Database,
  userId: string,
  noteId: string,
  content: AiNoteContent,
) {
  const [updated] = await db
    .update(aiRevisionNotes)
    .set({ ...content, editedAt: new Date() })
    .where(and(ownNote(userId, noteId), ne(aiRevisionNotes.status, "archived")))
    .returning({ id: aiRevisionNotes.id });
  if (!updated) throw new UserFacingError(NOT_FOUND);
}

export async function deleteAiNote(
  db: Database,
  userId: string,
  noteId: string,
) {
  const [deleted] = await db
    .delete(aiRevisionNotes)
    .where(ownNote(userId, noteId))
    .returning({ id: aiRevisionNotes.id });
  if (!deleted) throw new UserFacingError(NOT_FOUND);
}

/** Saved AI notes, newest first, for recent activity on the dashboard. */
export function listRecentAiNotes(db: Database, userId: string, limit: number) {
  return db
    .select({
      id: aiRevisionNotes.id,
      title: problemTitle,
      at: aiRevisionNotes.createdAt,
    })
    .from(aiRevisionNotes)
    .leftJoin(userProblems, eq(userProblems.id, aiRevisionNotes.userProblemId))
    .leftJoin(problems, eq(problems.id, userProblems.problemId))
    .where(
      and(
        eq(aiRevisionNotes.userId, userId),
        eq(aiRevisionNotes.status, "saved"),
      ),
    )
    .orderBy(desc(aiRevisionNotes.createdAt))
    .limit(limit);
}
