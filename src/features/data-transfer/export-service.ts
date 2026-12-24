import { asc, count, desc, eq, sql } from "drizzle-orm";

import { toCsv } from "@/features/data-transfer/csv";
import { importFields } from "@/features/data-transfer/import-fields";
import {
  difficultyLabels,
  platformLabels,
  solveMethodLabels,
  statusLabels,
} from "@/features/problems/types";
import { confidenceLabels } from "@/features/revision/types";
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
import { getDayInTimeZone } from "@/lib/utils/dates";

export const exportKinds = ["problems", "revisions", "notes"] as const;
export type ExportKind = (typeof exportKinds)[number];

/*
 * Every export starts from a table with a user id and filters by it. No ids
 * are written to the files.
 */

/** The first columns match the import, so this file can be imported again. */
async function exportProblems(db: Database, userId: string, timeZone: string) {
  const history = db
    .select({
      problemId: revisionHistory.problemId,
      times: sql<number>`count(*)::int`.as("times"),
      lastOn: sql<string>`max(${revisionHistory.revisedOn})::text`.as(
        "last_on",
      ),
      lastRating: sql<
        keyof typeof confidenceLabels
      >`(array_agg(${revisionHistory.confidence} order by ${revisionHistory.createdAt} desc))[1]::text`.as(
        "last_rating",
      ),
    })
    .from(revisionHistory)
    .where(eq(revisionHistory.userId, userId))
    .groupBy(revisionHistory.problemId)
    .as("history");
  const rows = await db
    .select({
      title: problems.title,
      url: problems.url,
      platform: problems.platform,
      difficulty: problems.difficulty,
      topics: sql<string | null>`(
        select string_agg(${topics.name}, '; ' order by ${topics.position})
        from ${problemTopics}
        inner join ${topics} on ${topics.id} = ${problemTopics.topicId}
        where ${problemTopics.problemId} = ${problems.id}
      )`,
      status: userProblems.status,
      attemptedOn: userProblems.attemptedOn,
      solvedOn: userProblems.solvedOn,
      reviseOn: userProblems.reviseOn,
      pattern: patterns.name,
      timeComplexity: userProblems.timeComplexity,
      spaceComplexity: userProblems.spaceComplexity,
      remarks: userProblems.remarks,
      solvedHow: userProblems.solvedHow,
      attempts: userProblems.attempts,
      addedAt: userProblems.createdAt,
      times: history.times,
      lastOn: history.lastOn,
      lastRating: history.lastRating,
    })
    .from(userProblems)
    .innerJoin(problems, eq(problems.id, userProblems.problemId))
    .leftJoin(patterns, eq(patterns.id, userProblems.patternId))
    .leftJoin(history, eq(history.problemId, userProblems.problemId))
    .where(eq(userProblems.userId, userId))
    .orderBy(asc(userProblems.createdAt), asc(problems.titleKey));

  return toCsv(
    [
      ...importFields.map(({ label }) => label),
      "Date added",
      "Times revised",
      "Last revised",
      "Last rating",
      "How solved",
      "Attempts",
    ],
    rows.map((row) => [
      row.title,
      row.url,
      platformLabels[row.platform],
      difficultyLabels[row.difficulty],
      row.topics,
      statusLabels[row.status],
      row.attemptedOn,
      row.solvedOn,
      row.reviseOn,
      row.pattern,
      row.timeComplexity,
      row.spaceComplexity,
      row.remarks,
      getDayInTimeZone(timeZone, row.addedAt),
      row.times ?? 0,
      row.lastOn,
      row.lastRating && confidenceLabels[row.lastRating],
      row.solvedHow && solveMethodLabels[row.solvedHow],
      row.attempts,
    ]),
  );
}

async function exportRevisions(db: Database, userId: string) {
  const rows = await db
    .select({
      title: revisionHistory.problemTitle,
      revisedOn: revisionHistory.revisedOn,
      dueOn: revisionHistory.dueOn,
      daysLate: sql<number>`${revisionHistory.revisedOn} - ${revisionHistory.dueOn}`,
      confidence: revisionHistory.confidence,
      intervalDays: revisionHistory.intervalDays,
      nextOn: revisionHistory.nextOn,
    })
    .from(revisionHistory)
    .where(eq(revisionHistory.userId, userId))
    .orderBy(asc(revisionHistory.createdAt));
  return toCsv(
    [
      "Problem",
      "Revised on",
      "Due on",
      "Days late",
      "Rating",
      "Days until next",
      "Next revision",
    ],
    rows.map((row) => [
      row.title,
      row.revisedOn,
      row.dueOn,
      row.daysLate,
      confidenceLabels[row.confidence],
      row.intervalDays,
      row.nextOn,
    ]),
  );
}

async function exportNotes(db: Database, userId: string, timeZone: string) {
  const rows = await db
    .select({
      title: personalNotes.title,
      content: personalNotes.content,
      problem: problems.title,
      topic: topics.name,
      tags: personalNotes.tags,
      isFavorite: personalNotes.isFavorite,
      createdAt: personalNotes.createdAt,
      updatedAt: personalNotes.updatedAt,
    })
    .from(personalNotes)
    .leftJoin(problems, eq(problems.id, personalNotes.problemId))
    .leftJoin(topics, eq(topics.id, personalNotes.topicId))
    .where(eq(personalNotes.userId, userId))
    .orderBy(desc(personalNotes.updatedAt));
  return toCsv(
    [
      "Title",
      "Note",
      "Problem",
      "Topic",
      "Tags",
      "Favourite",
      "Created",
      "Updated",
    ],
    rows.map((row) => [
      row.title,
      row.content,
      row.problem,
      row.topic,
      row.tags.join(", "),
      row.isFavorite ? "Yes" : "No",
      getDayInTimeZone(timeZone, row.createdAt),
      getDayInTimeZone(timeZone, row.updatedAt),
    ]),
  );
}

export function buildExport(
  db: Database,
  userId: string,
  kind: ExportKind,
  timeZone: string,
) {
  switch (kind) {
    case "problems":
      return exportProblems(db, userId, timeZone);
    case "revisions":
      return exportRevisions(db, userId);
    case "notes":
      return exportNotes(db, userId, timeZone);
  }
}

/** How many rows each export would have. */
export async function countExports(
  db: Database,
  userId: string,
): Promise<Record<ExportKind, number>> {
  const [[tracked], [revisions], [notes]] = await Promise.all([
    db
      .select({ total: count() })
      .from(userProblems)
      .where(eq(userProblems.userId, userId)),
    db
      .select({ total: count() })
      .from(revisionHistory)
      .where(eq(revisionHistory.userId, userId)),
    db
      .select({ total: count() })
      .from(personalNotes)
      .where(eq(personalNotes.userId, userId)),
  ]);
  return {
    problems: tracked.total,
    revisions: revisions.total,
    notes: notes.total,
  };
}
