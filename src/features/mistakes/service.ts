import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  gte,
  isNotNull,
  isNull,
  or,
  sql,
} from "drizzle-orm";
import { unionAll } from "drizzle-orm/pg-core";

import { countWhere } from "@/features/analytics/statistics";
import type { MistakeInput } from "@/features/mistakes/schema";
import {
  mistakeCategories,
  type MistakeCategory,
} from "@/features/mistakes/types";
import { checkLinks } from "@/features/notes/service";
import { UserFacingError } from "@/lib/actions/result";
import { containsText } from "@/lib/db/helpers";
import {
  mistakes,
  mistakeVersions,
  problems,
  problemTopics,
  topics,
} from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";
import { addDays, type DayString } from "@/lib/utils/dates";

export const MISTAKES_PAGE_SIZE = 12;
/** Mistakes from this many days count as recent. */
export const RECENT_DAYS = 30;
const NOT_FOUND = "This mistake no longer exists.";

const ownMistake = (userId: string, mistakeId: string) =>
  and(eq(mistakes.id, mistakeId), eq(mistakes.userId, userId));

/** The current title, or the saved one after the problem was deleted. */
const problemTitle = sql<
  string | null
>`coalesce(${problems.title}, ${mistakes.problemTitle})`;

export type MistakeFilters = {
  search?: string;
  category?: MistakeCategory | "";
  /** Topic slug. */
  topic?: string;
  tag?: string;
  problemId?: string;
  page?: number;
};

export async function listMistakes(
  db: Database,
  userId: string,
  filters: MistakeFilters = {},
) {
  // A mistake has its own topic, or else the topics of its problem.
  const hasTopic = filters.topic
    ? exists(
        db
          .select({ one: sql`1` })
          .from(topics)
          .where(
            and(
              eq(topics.slug, filters.topic),
              or(
                eq(topics.id, mistakes.topicId),
                and(
                  isNull(mistakes.topicId),
                  exists(
                    db
                      .select({ one: sql`1` })
                      .from(problemTopics)
                      .where(
                        and(
                          eq(problemTopics.problemId, mistakes.problemId),
                          eq(problemTopics.topicId, topics.id),
                        ),
                      ),
                  ),
                ),
              ),
            ),
          ),
      )
    : undefined;
  const where = and(
    eq(mistakes.userId, userId),
    containsText(
      filters.search ?? "",
      mistakes.description,
      mistakes.understanding,
      mistakes.prevention,
      problems.title,
      mistakes.problemTitle,
    ),
    filters.category ? eq(mistakes.category, filters.category) : undefined,
    filters.tag
      ? sql`${mistakes.tags} @> array[${filters.tag}]::text[]`
      : undefined,
    filters.problemId ? eq(mistakes.problemId, filters.problemId) : undefined,
    hasTopic,
  );

  const [{ total }] = await db
    .select({ total: count() })
    .from(mistakes)
    .leftJoin(problems, eq(problems.id, mistakes.problemId))
    .where(where);
  const pageCount = Math.max(1, Math.ceil(total / MISTAKES_PAGE_SIZE));
  const page = Math.min(filters.page ?? 1, pageCount);

  const items = await db
    .select({
      id: mistakes.id,
      category: mistakes.category,
      description: mistakes.description,
      understanding: mistakes.understanding,
      prevention: mistakes.prevention,
      tags: mistakes.tags,
      occurredOn: mistakes.occurredOn,
      problemTitle,
    })
    .from(mistakes)
    .leftJoin(problems, eq(problems.id, mistakes.problemId))
    .where(where)
    .orderBy(
      desc(mistakes.occurredOn),
      desc(mistakes.createdAt),
      asc(mistakes.id),
    )
    .limit(MISTAKES_PAGE_SIZE)
    .offset((page - 1) * MISTAKES_PAGE_SIZE);
  return { items, total, page };
}

export type MistakeSummary = Awaited<
  ReturnType<typeof listMistakes>
>["items"][number];

/** Every tag the user has used in the journal, most used first. */
export function listMistakeTags(db: Database, userId: string) {
  const used = db
    .select({ tag: sql<string>`unnest(${mistakes.tags})`.as("tag") })
    .from(mistakes)
    .where(eq(mistakes.userId, userId))
    .as("used");
  return db
    .select({ tag: used.tag, uses: count() })
    .from(used)
    .groupBy(used.tag)
    .orderBy(desc(count()), asc(used.tag))
    .limit(100);
}

export async function getMistake(
  db: Database,
  userId: string,
  mistakeId: string,
) {
  const [mistake] = await db
    .select({
      id: mistakes.id,
      category: mistakes.category,
      description: mistakes.description,
      understanding: mistakes.understanding,
      prevention: mistakes.prevention,
      tags: mistakes.tags,
      occurredOn: mistakes.occurredOn,
      updatedAt: mistakes.updatedAt,
      problemId: mistakes.problemId,
      problemTitle,
      topicId: mistakes.topicId,
      topicName: topics.name,
    })
    .from(mistakes)
    .leftJoin(problems, eq(problems.id, mistakes.problemId))
    .leftJoin(topics, eq(topics.id, mistakes.topicId))
    .where(ownMistake(userId, mistakeId));
  if (!mistake) return null;

  const versions = await db
    .select({
      id: mistakeVersions.id,
      category: mistakeVersions.category,
      description: mistakeVersions.description,
      understanding: mistakeVersions.understanding,
      prevention: mistakeVersions.prevention,
      replacedAt: mistakeVersions.replacedAt,
    })
    .from(mistakeVersions)
    .where(eq(mistakeVersions.mistakeId, mistakeId))
    .orderBy(desc(mistakeVersions.replacedAt), desc(mistakeVersions.id));
  return { ...mistake, versions };
}

function checkDay(occurredOn: DayString, today: DayString) {
  if (occurredOn > today) {
    throw new UserFacingError("The date cannot be in the future.");
  }
}

async function findTitle(db: Database, problemId: string | null) {
  if (!problemId) return null;
  const [problem] = await db
    .select({ title: problems.title })
    .from(problems)
    .where(eq(problems.id, problemId));
  return problem?.title ?? null;
}

export async function createMistake(
  db: Database,
  userId: string,
  input: MistakeInput,
  today: DayString,
) {
  checkDay(input.occurredOn, today);
  return db.transaction(async (tx) => {
    await checkLinks(tx, userId, input);
    const [{ id }] = await tx
      .insert(mistakes)
      .values({
        ...input,
        userId,
        problemTitle: await findTitle(tx, input.problemId),
      })
      .returning({ id: mistakes.id });
    return { mistakeId: id };
  });
}

/**
 * Saves an edit, and keeps the text as it was before. Changing only the date,
 * problem or topic does not make a new version.
 */
export async function updateMistake(
  db: Database,
  userId: string,
  mistakeId: string,
  input: MistakeInput,
  today: DayString,
) {
  checkDay(input.occurredOn, today);
  await db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(mistakes)
      .where(ownMistake(userId, mistakeId))
      .for("update");
    if (!current) throw new UserFacingError(NOT_FOUND);
    await checkLinks(tx, userId, input);

    const { category, description, understanding, prevention, tags } = current;
    const isRewritten =
      category !== input.category ||
      description !== input.description ||
      understanding !== input.understanding ||
      prevention !== input.prevention ||
      tags.join("\n") !== input.tags.join("\n");
    if (isRewritten) {
      await tx.insert(mistakeVersions).values({
        mistakeId,
        category,
        description,
        understanding,
        prevention,
        tags,
      });
    }

    // A deleted problem leaves its title behind, and an edit must not drop it.
    const keepsTitle = !input.problemId && !current.problemId;
    await tx
      .update(mistakes)
      .set({
        ...input,
        problemTitle: keepsTitle
          ? current.problemTitle
          : await findTitle(tx, input.problemId),
      })
      .where(ownMistake(userId, mistakeId));
  });
}

export async function deleteMistake(
  db: Database,
  userId: string,
  mistakeId: string,
) {
  const [deleted] = await db
    .delete(mistakes)
    .where(ownMistake(userId, mistakeId))
    .returning({ id: mistakes.id });
  if (!deleted) throw new UserFacingError(NOT_FOUND);
}

/**
 * Totals for the journal. A mistake is repeated when the same kind of mistake
 * was made in the same topic more than once.
 */
export async function getMistakeStatistics(
  db: Database,
  userId: string,
  today: DayString,
) {
  const own = eq(mistakes.userId, userId);
  const columns = {
    category: mistakes.category,
    occurredOn: mistakes.occurredOn,
  };
  const inTopics = unionAll(
    db
      .select({
        ...columns,
        topicId: sql<string>`${mistakes.topicId}`.as("topic_id"),
      })
      .from(mistakes)
      .where(and(own, isNotNull(mistakes.topicId))),
    db
      .select({
        ...columns,
        topicId: sql<string>`${problemTopics.topicId}`.as("topic_id"),
      })
      .from(mistakes)
      .innerJoin(problemTopics, eq(problemTopics.problemId, mistakes.problemId))
      .where(and(own, isNull(mistakes.topicId))),
  ).as("in_topics");
  const total = sql<number>`count(*)::int`;

  const [categoryRows, byTopic, repeated] = await Promise.all([
    db
      .select({
        category: mistakes.category,
        total,
        recent: countWhere(
          sql`${mistakes.occurredOn} > ${addDays(today, -RECENT_DAYS)}`,
        ),
      })
      .from(mistakes)
      .where(own)
      .groupBy(mistakes.category),
    db
      .select({ slug: topics.slug, name: topics.name, total })
      .from(inTopics)
      .innerJoin(topics, eq(topics.id, inTopics.topicId))
      .groupBy(topics.id)
      .orderBy(desc(sql`count(*)`), asc(topics.position)),
    db
      .select({
        category: inTopics.category,
        slug: topics.slug,
        topicName: topics.name,
        total,
        lastOn: sql<DayString>`max(${inTopics.occurredOn})::text`,
      })
      .from(inTopics)
      .innerJoin(topics, eq(topics.id, inTopics.topicId))
      .groupBy(inTopics.category, topics.id)
      .having(sql`count(*) > 1`)
      .orderBy(
        desc(sql`count(*)`),
        desc(sql`max(${inTopics.occurredOn})`),
        asc(topics.position),
      ),
  ]);

  const byCategory = mistakeCategories
    .flatMap((category) =>
      categoryRows.filter((row) => row.category === category),
    )
    .sort((a, b) => b.total - a.total);
  return {
    total: byCategory.reduce((sum, row) => sum + row.total, 0),
    recent: byCategory.reduce((sum, row) => sum + row.recent, 0),
    byCategory,
    byTopic,
    repeated,
  };
}

export type MistakeStatistics = Awaited<
  ReturnType<typeof getMistakeStatistics>
>;

/** Where recent mistakes happened, for recommendations. */
export function listMistakePlaces(
  db: Database,
  userId: string,
  since: DayString,
) {
  return db
    .select({ problemId: mistakes.problemId, topic: topics.slug })
    .from(mistakes)
    .leftJoin(topics, eq(topics.id, mistakes.topicId))
    .where(and(eq(mistakes.userId, userId), gte(mistakes.occurredOn, since)));
}
