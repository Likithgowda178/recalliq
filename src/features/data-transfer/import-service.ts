import { randomUUID } from "node:crypto";
import { and, asc, eq, inArray, or, sql } from "drizzle-orm";

import { parseCsv } from "@/features/data-transfer/csv";
import { MAX_COLUMNS, MAX_ROWS } from "@/features/data-transfer/import-fields";
import {
  checkRow,
  type ImportedProblem,
} from "@/features/data-transfer/import-row";
import type { ImportInput } from "@/features/data-transfer/schema";
import { getTitleKey, getUrlKey } from "@/features/problems/problem-url";
import {
  listPatterns,
  listTopics,
  visibleTo,
} from "@/features/problems/service";
import { getStatusDates } from "@/features/problems/status";
import { UserFacingError } from "@/lib/actions/result";
import { problems, problemTopics, userProblems } from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";
import type { DayString } from "@/lib/utils/dates";

/** What happens, or happened, to one row of the file. */
export type RowResult = {
  line: number;
  title: string;
  outcome: "add" | "duplicate" | "error";
  messages: string[];
};

export type ImportCounts = Record<RowResult["outcome"], number>;

type PlannedRow = {
  result: RowResult;
  /** Set for rows that will be added. */
  add?: ImportedProblem & {
    urlKey: string | null;
    titleKey: string;
    /** An existing problem to track, instead of creating one. */
    existingId?: string;
  };
};

type Known = {
  id?: string;
  title: string;
  urlKey: string | null;
  titleKey: string;
  platform: string;
  /** Why a second one is a duplicate. Empty for an untracked problem. */
  duplicate?: string;
};

/**
 * The same problem has the same link. Without a link on one side, the same
 * title on the same platform has to do. Two different links are two problems.
 */
const isSame = (
  a: Pick<Known, "urlKey" | "titleKey" | "platform">,
  b: Known,
) =>
  a.urlKey && b.urlKey
    ? a.urlKey === b.urlKey
    : a.titleKey === b.titleKey && a.platform === b.platform;

/** Every visible problem that a row might be a duplicate of. */
async function findKnown(
  db: Database,
  userId: string,
  rows: ImportedProblem[],
): Promise<Known[]> {
  const urlKeys = rows.flatMap(({ url }) => (url && getUrlKey(url)) || []);
  const titleKeys = rows.map(({ title }) => getTitleKey(title));
  if (!titleKeys.length) return [];
  const found = await db
    .select({
      id: problems.id,
      title: problems.title,
      urlKey: problems.urlKey,
      titleKey: problems.titleKey,
      platform: problems.platform,
      trackingId: userProblems.id,
    })
    .from(problems)
    .leftJoin(
      userProblems,
      and(
        eq(userProblems.problemId, problems.id),
        eq(userProblems.userId, userId),
      ),
    )
    .where(
      and(
        visibleTo(userId),
        or(
          inArray(problems.titleKey, titleKeys),
          urlKeys.length ? inArray(problems.urlKey, urlKeys) : undefined,
        ),
      ),
    )
    // Prefer a problem the user already tracks.
    .orderBy(sql`${userProblems.id} is null`, asc(problems.createdAt));
  return found.map(({ trackingId, ...problem }) => ({
    ...problem,
    duplicate: trackingId
      ? `Already in your list as "${problem.title}".`
      : undefined,
  }));
}

/** Decides what to do with every row. It reads the database but never writes. */
async function planImport(
  db: Database,
  userId: string,
  { csv, mapping, dateFormat }: ImportInput,
  today: DayString,
): Promise<PlannedRow[]> {
  const parsed = parseCsv(csv);
  if (!parsed.ok) throw new UserFacingError(parsed.error);
  const { header, rows } = parsed;
  if (header.length > MAX_COLUMNS) {
    throw new UserFacingError(`Use at most ${MAX_COLUMNS} columns.`);
  }
  if (Object.values(mapping).some((column) => (column ?? 0) >= header.length)) {
    throw new UserFacingError(
      "Choose the columns again. The file is different.",
    );
  }
  if (rows.length === 0) {
    throw new UserFacingError("The file has a header but no rows.");
  }
  if (rows.length > MAX_ROWS) {
    throw new UserFacingError(
      `The file has ${rows.length} rows. Import at most ${MAX_ROWS} at a time.`,
    );
  }

  const [topics, patterns] = await Promise.all([
    listTopics(db),
    listPatterns(db),
  ]);
  const checked = rows.map((row) => ({
    line: row.line,
    check: checkRow(row, {
      columnCount: header.length,
      mapping,
      dateFormat,
      topics,
      patterns,
      today,
    }),
  }));
  const known = await findKnown(
    db,
    userId,
    checked.flatMap(({ check }) => (check.ok ? check.problem : [])),
  );
  // Indexed by title and by link, so that a long file stays fast.
  const index = new Map<string, Known[]>();
  const remember = (entry: Known, first = false) => {
    for (const key of [`t:${entry.titleKey}`, `u:${entry.urlKey}`]) {
      const entries = index.get(key) ?? [];
      if (first) entries.unshift(entry);
      else entries.push(entry);
      index.set(key, entries);
    }
  };
  known.forEach((entry) => remember(entry));

  return checked.map(({ line, check }): PlannedRow => {
    if (!check.ok) {
      const { title, errors } = check;
      return { result: { line, title, outcome: "error", messages: errors } };
    }
    const { problem } = check;
    const keys = {
      urlKey: problem.url ? getUrlKey(problem.url) : null,
      titleKey: getTitleKey(problem.title),
      platform: problem.platform,
    };
    const byLink = keys.urlKey ? index.get(`u:${keys.urlKey}`) : undefined;
    const match =
      byLink?.[0] ??
      index.get(`t:${keys.titleKey}`)?.find((entry) => isSame(keys, entry));
    const result = { line, title: problem.title };
    if (match?.duplicate) {
      return {
        result: {
          ...result,
          outcome: "duplicate",
          messages: [match.duplicate],
        },
      };
    }

    const messages = [...check.notices];
    if (match) {
      messages.push(
        `Uses "${match.title}" from the shared catalogue, with its own link, difficulty and topics.`,
      );
    }
    // Later rows with this problem, under either name, are duplicates.
    const duplicate = `The same problem as on line ${line}.`;
    if (match) remember({ ...match, duplicate }, true);
    remember({ ...keys, title: problem.title, duplicate }, true);
    return {
      result: { ...result, outcome: "add", messages },
      add: { ...problem, ...keys, existingId: match?.id },
    };
  });
}

function summarise(plan: PlannedRow[]) {
  const rows = plan.map(({ result }) => result);
  const count = (outcome: RowResult["outcome"]) =>
    rows.filter((row) => row.outcome === outcome).length;
  const counts: ImportCounts = {
    add: count("add"),
    duplicate: count("duplicate"),
    error: count("error"),
  };
  return { rows, counts };
}

export type ImportReport = ReturnType<typeof summarise>;

/** What an import would do, without changing anything. */
export async function previewImport(
  db: Database,
  userId: string,
  input: ImportInput,
  today: DayString,
): Promise<ImportReport> {
  return summarise(await planImport(db, userId, input, today));
}

const CHUNK = 500;

async function inChunks<Row>(
  rows: Row[],
  insert: (chunk: Row[]) => Promise<unknown>,
) {
  for (let start = 0; start < rows.length; start += CHUNK) {
    await insert(rows.slice(start, start + CHUNK));
  }
}

/**
 * Adds the valid rows, all of them or none. The file is checked again from the
 * start, so nothing depends on what the browser says the preview was.
 */
export async function runImport(
  db: Database,
  userId: string,
  input: ImportInput,
  today: DayString,
): Promise<ImportReport> {
  return db.transaction(async (tx) => {
    // One import at a time for each user, so that pressing the button twice
    // finds the first import's problems and reports them as duplicates.
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`import:${userId}`}, 0))`,
    );
    const plan = await planImport(tx, userId, input, today);
    const added = plan.flatMap(({ add }) =>
      add ? { ...add, id: add.existingId ?? randomUUID() } : [],
    );
    const created = added.filter(({ existingId }) => !existingId);

    await inChunks(created, (chunk) =>
      tx.insert(problems).values(
        chunk.map((row) => ({
          id: row.id,
          ownerId: userId,
          title: row.title,
          titleKey: row.titleKey,
          url: row.url,
          urlKey: row.urlKey,
          platform: row.platform,
          difficulty: row.difficulty,
        })),
      ),
    );
    await inChunks(
      created.flatMap(({ id, topicIds }) =>
        topicIds.map((topicId) => ({ problemId: id, topicId })),
      ),
      (chunk) => tx.insert(problemTopics).values(chunk),
    );
    // Solved rows without a date stay unscheduled. Daily Revision offers to
    // spread them out, instead of making a whole list due on one day.
    await inChunks(added, (chunk) =>
      tx.insert(userProblems).values(
        chunk.map((row) => ({
          userId,
          problemId: row.id,
          status: row.status,
          ...getStatusDates(row.status, row, today),
          patternId: row.patternId,
          timeComplexity: row.timeComplexity,
          spaceComplexity: row.spaceComplexity,
          remarks: row.remarks,
        })),
      ),
    );
    return summarise(plan);
  });
}
