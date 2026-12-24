import { and, asc, count, desc, eq, sql } from "drizzle-orm";

import type { NoteInput } from "@/features/notes/schema";
import { PROBLEM_NOT_FOUND, visibleTo } from "@/features/problems/service";
import { UserFacingError } from "@/lib/actions/result";
import { containsText } from "@/lib/db/helpers";
import { personalNotes, problems, topics } from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";

export const NOTES_PAGE_SIZE = 12;
const NOT_FOUND = "This note no longer exists.";

export type NoteFilters = {
  search?: string;
  tag?: string;
  /** Topic slug. */
  topic?: string;
  favoritesOnly?: boolean;
  problemId?: string;
  page?: number;
};

const ownNote = (userId: string, noteId: string) =>
  and(eq(personalNotes.id, noteId), eq(personalNotes.userId, userId));

export async function listNotes(
  db: Database,
  userId: string,
  filters: NoteFilters = {},
) {
  const where = and(
    eq(personalNotes.userId, userId),
    containsText(
      filters.search ?? "",
      personalNotes.title,
      personalNotes.content,
    ),
    filters.tag
      ? sql`${personalNotes.tags} @> array[${filters.tag}]::text[]`
      : undefined,
    filters.topic ? eq(topics.slug, filters.topic) : undefined,
    filters.favoritesOnly ? eq(personalNotes.isFavorite, true) : undefined,
    filters.problemId
      ? eq(personalNotes.problemId, filters.problemId)
      : undefined,
  );

  const [{ total }] = await db
    .select({ total: count() })
    .from(personalNotes)
    .leftJoin(topics, eq(topics.id, personalNotes.topicId))
    .where(where);
  const pageCount = Math.max(1, Math.ceil(total / NOTES_PAGE_SIZE));
  const page = Math.min(filters.page ?? 1, pageCount);

  const items = await db
    .select({
      id: personalNotes.id,
      title: personalNotes.title,
      // Enough for a preview, so long notes are not loaded for a list.
      excerpt: sql<string>`left(${personalNotes.content}, 400)`,
      tags: personalNotes.tags,
      isFavorite: personalNotes.isFavorite,
      updatedAt: personalNotes.updatedAt,
      problemTitle: problems.title,
      topicName: topics.name,
    })
    .from(personalNotes)
    .leftJoin(problems, eq(problems.id, personalNotes.problemId))
    .leftJoin(topics, eq(topics.id, personalNotes.topicId))
    .where(where)
    .orderBy(desc(personalNotes.updatedAt), asc(personalNotes.id))
    .limit(NOTES_PAGE_SIZE)
    .offset((page - 1) * NOTES_PAGE_SIZE);

  return { items, total, page };
}

export type NoteSummary = Awaited<
  ReturnType<typeof listNotes>
>["items"][number];

/** Every tag the user has used, most used first. */
export function listTags(db: Database, userId: string) {
  const tag = sql<string>`unnest(${personalNotes.tags})`.as("tag");
  const used = db
    .select({ tag })
    .from(personalNotes)
    .where(eq(personalNotes.userId, userId))
    .as("used");
  return db
    .select({ tag: used.tag, uses: count() })
    .from(used)
    .groupBy(used.tag)
    .orderBy(desc(count()), asc(used.tag))
    .limit(100);
}

export async function getNote(db: Database, userId: string, noteId: string) {
  const [note] = await db
    .select({
      id: personalNotes.id,
      title: personalNotes.title,
      content: personalNotes.content,
      tags: personalNotes.tags,
      isFavorite: personalNotes.isFavorite,
      createdAt: personalNotes.createdAt,
      updatedAt: personalNotes.updatedAt,
      problemId: personalNotes.problemId,
      problemTitle: problems.title,
      topicId: personalNotes.topicId,
      topicName: topics.name,
    })
    .from(personalNotes)
    .leftJoin(problems, eq(problems.id, personalNotes.problemId))
    .leftJoin(topics, eq(topics.id, personalNotes.topicId))
    .where(ownNote(userId, noteId));
  return note ?? null;
}

export type NoteDetails = NonNullable<Awaited<ReturnType<typeof getNote>>>;

/** Refuses links to problems the user cannot see and to unknown topics. */
export async function checkLinks(
  db: Database,
  userId: string,
  { problemId, topicId }: { problemId: string | null; topicId: string | null },
) {
  if (problemId) {
    const [found] = await db
      .select({ id: problems.id })
      .from(problems)
      .where(and(eq(problems.id, problemId), visibleTo(userId)));
    if (!found) throw new UserFacingError(PROBLEM_NOT_FOUND);
  }
  if (topicId) {
    const [found] = await db
      .select({ id: topics.id })
      .from(topics)
      .where(eq(topics.id, topicId));
    if (!found) throw new UserFacingError("Choose a topic from the list.");
  }
}

export async function createNote(
  db: Database,
  userId: string,
  input: NoteInput,
) {
  return db.transaction(async (tx) => {
    await checkLinks(tx, userId, input);
    const [{ id }] = await tx
      .insert(personalNotes)
      .values({ ...input, userId })
      .returning({ id: personalNotes.id });
    return { noteId: id };
  });
}

export async function updateNote(
  db: Database,
  userId: string,
  noteId: string,
  input: NoteInput,
) {
  await db.transaction(async (tx) => {
    await checkLinks(tx, userId, input);
    const [updated] = await tx
      .update(personalNotes)
      .set(input)
      .where(ownNote(userId, noteId))
      .returning({ id: personalNotes.id });
    if (!updated) throw new UserFacingError(NOT_FOUND);
  });
}

export async function setNoteFavorite(
  db: Database,
  userId: string,
  noteId: string,
  isFavorite: boolean,
) {
  const [updated] = await db
    .update(personalNotes)
    // Marking a favourite is not an edit, so the note keeps its place.
    .set({ isFavorite, updatedAt: sql`${personalNotes.updatedAt}` })
    .where(ownNote(userId, noteId))
    .returning({ id: personalNotes.id });
  if (!updated) throw new UserFacingError(NOT_FOUND);
}

export async function deleteNote(db: Database, userId: string, noteId: string) {
  const [deleted] = await db
    .delete(personalNotes)
    .where(ownNote(userId, noteId))
    .returning({ id: personalNotes.id });
  if (!deleted) throw new UserFacingError(NOT_FOUND);
}
