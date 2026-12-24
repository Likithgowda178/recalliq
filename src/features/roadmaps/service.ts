import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";

import { visibleTo } from "@/features/problems/service";
import type { ProblemStatus } from "@/features/problems/types";
import type { RoadmapInput } from "@/features/roadmaps/schema";
import type { RoadmapCategory } from "@/features/roadmaps/types";
import { UserFacingError } from "@/lib/actions/result";
import { containsText } from "@/lib/db/helpers";
import {
  problems,
  roadmapProblems,
  roadmaps,
  roadmapSections,
  userProblems,
  userRoadmaps,
} from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";

const NOT_FOUND = "This roadmap no longer exists.";

const roadmapVisibleTo = (userId: string) =>
  or(isNull(roadmaps.ownerId), eq(roadmaps.ownerId, userId))!;

/** Curated roadmaps and the user's own, with progress counted in one query. */
export async function listRoadmaps(
  db: Database,
  userId: string,
  {
    search = "",
    category,
    startedOnly = false,
  }: {
    search?: string;
    category?: RoadmapCategory;
    startedOnly?: boolean;
  } = {},
) {
  const rows = await db
    .select({
      id: roadmaps.id,
      ownerId: roadmaps.ownerId,
      title: roadmaps.title,
      description: roadmaps.description,
      category: roadmaps.category,
      sourceName: roadmaps.sourceName,
      startedAt: userRoadmaps.startedAt,
      total: sql<number>`count(${roadmapProblems.problemId})::int`,
      solved: sql<number>`(count(*) filter (where ${userProblems.status} = 'solved'))::int`,
    })
    .from(roadmaps)
    .leftJoin(
      userRoadmaps,
      and(
        eq(userRoadmaps.roadmapId, roadmaps.id),
        eq(userRoadmaps.userId, userId),
      ),
    )
    .leftJoin(roadmapProblems, eq(roadmapProblems.roadmapId, roadmaps.id))
    .leftJoin(
      userProblems,
      and(
        eq(userProblems.problemId, roadmapProblems.problemId),
        eq(userProblems.userId, userId),
      ),
    )
    .where(
      and(
        roadmapVisibleTo(userId),
        containsText(search, roadmaps.title, roadmaps.description),
        category ? eq(roadmaps.category, category) : undefined,
        startedOnly ? eq(userRoadmaps.userId, userId) : undefined,
      ),
    )
    .groupBy(roadmaps.id, userRoadmaps.startedAt)
    .orderBy(
      sql`${userRoadmaps.startedAt} desc nulls last`,
      // The user's own come before curated ones.
      sql`${roadmaps.ownerId} is null`,
      // Curated ones whose problem list is not included come last.
      sql`${roadmaps.ownerId} is null and count(${roadmapProblems.problemId}) = 0`,
      asc(roadmaps.position),
      desc(roadmaps.createdAt),
    );

  return rows.map(({ ownerId, ...row }) => ({
    ...row,
    isOwn: ownerId === userId,
  }));
}

export type RoadmapSummary = Awaited<ReturnType<typeof listRoadmaps>>[number];

export async function getRoadmap(
  db: Database,
  userId: string,
  roadmapId: string,
) {
  const [roadmap] = await db
    .select({
      id: roadmaps.id,
      ownerId: roadmaps.ownerId,
      title: roadmaps.title,
      description: roadmaps.description,
      category: roadmaps.category,
      sourceName: roadmaps.sourceName,
      sourceUrl: roadmaps.sourceUrl,
      updatedAt: roadmaps.updatedAt,
      startedAt: userRoadmaps.startedAt,
    })
    .from(roadmaps)
    .leftJoin(
      userRoadmaps,
      and(
        eq(userRoadmaps.roadmapId, roadmaps.id),
        eq(userRoadmaps.userId, userId),
      ),
    )
    .where(and(eq(roadmaps.id, roadmapId), roadmapVisibleTo(userId)));
  if (!roadmap) return null;

  const [sectionRows, problemRows] = await Promise.all([
    db
      .select({ id: roadmapSections.id, title: roadmapSections.title })
      .from(roadmapSections)
      .where(eq(roadmapSections.roadmapId, roadmapId))
      .orderBy(asc(roadmapSections.position)),
    db
      .select({
        sectionId: roadmapProblems.sectionId,
        id: problems.id,
        title: problems.title,
        url: problems.url,
        platform: problems.platform,
        difficulty: problems.difficulty,
        status: sql<ProblemStatus>`coalesce(${userProblems.status}, 'not_started')`,
      })
      .from(roadmapProblems)
      .innerJoin(problems, eq(problems.id, roadmapProblems.problemId))
      .leftJoin(
        userProblems,
        and(
          eq(userProblems.problemId, problems.id),
          eq(userProblems.userId, userId),
        ),
      )
      .where(and(eq(roadmapProblems.roadmapId, roadmapId), visibleTo(userId)))
      .orderBy(asc(roadmapProblems.position)),
  ]);

  const sections = sectionRows.map((section) => {
    const sectionProblems = problemRows.filter(
      ({ sectionId }) => sectionId === section.id,
    );
    return {
      ...section,
      problems: sectionProblems,
      solved: sectionProblems.filter(({ status }) => status === "solved")
        .length,
    };
  });
  const ordered = sections.flatMap((section) => section.problems);
  const { ownerId, ...details } = roadmap;

  return {
    ...details,
    isOwn: ownerId === userId,
    sections,
    total: ordered.length,
    solved: ordered.filter(({ status }) => status === "solved").length,
    /** Where to continue: the first problem that is not solved yet. */
    next: ordered.find(({ status }) => status !== "solved") ?? null,
  };
}

export type RoadmapDetails = NonNullable<
  Awaited<ReturnType<typeof getRoadmap>>
>;

export async function startRoadmap(
  db: Database,
  userId: string,
  roadmapId: string,
) {
  const [found] = await db
    .select({ id: roadmaps.id })
    .from(roadmaps)
    .where(and(eq(roadmaps.id, roadmapId), roadmapVisibleTo(userId)));
  if (!found) throw new UserFacingError(NOT_FOUND);
  await db
    .insert(userRoadmaps)
    .values({ userId, roadmapId })
    .onConflictDoNothing();
}

/** Takes a roadmap off the user's started list. Solved problems stay solved. */
export async function stopRoadmap(
  db: Database,
  userId: string,
  roadmapId: string,
) {
  await db
    .delete(userRoadmaps)
    .where(
      and(
        eq(userRoadmaps.userId, userId),
        eq(userRoadmaps.roadmapId, roadmapId),
      ),
    );
}

async function insertSections(
  tx: Database,
  userId: string,
  roadmapId: string,
  sections: RoadmapInput["sections"],
) {
  const ids = sections.flatMap(({ problemIds }) => problemIds);
  if (ids.length) {
    const visible = await tx
      .select({ id: problems.id })
      .from(problems)
      .where(and(inArray(problems.id, ids), visibleTo(userId)));
    if (visible.length !== ids.length) {
      throw new UserFacingError(
        "One of these problems no longer exists. Remove it and save again.",
      );
    }
  }

  const saved = await tx
    .insert(roadmapSections)
    .values(
      sections.map(({ title }, position) => ({ roadmapId, title, position })),
    )
    .returning({
      id: roadmapSections.id,
      position: roadmapSections.position,
    });
  const rows = saved.flatMap(({ id: sectionId, position: index }) =>
    sections[index].problemIds.map((problemId, position) => ({
      roadmapId,
      sectionId,
      problemId,
      position,
    })),
  );
  if (rows.length) await tx.insert(roadmapProblems).values(rows);
}

/** Creates a custom roadmap and marks it as started. */
export async function createRoadmap(
  db: Database,
  userId: string,
  { sections, ...details }: RoadmapInput,
) {
  return db.transaction(async (tx) => {
    const [{ id }] = await tx
      .insert(roadmaps)
      .values({ ...details, ownerId: userId, category: "custom" })
      .returning({ id: roadmaps.id });
    await insertSections(tx, userId, id, sections);
    await tx.insert(userRoadmaps).values({ userId, roadmapId: id });
    return { roadmapId: id };
  });
}

export async function updateRoadmap(
  db: Database,
  userId: string,
  roadmapId: string,
  { sections, ...details }: RoadmapInput,
) {
  await db.transaction(async (tx) => {
    const [own] = await tx
      .update(roadmaps)
      .set(details)
      .where(and(eq(roadmaps.id, roadmapId), eq(roadmaps.ownerId, userId)))
      .returning({ id: roadmaps.id });
    if (!own) throw new UserFacingError(NOT_FOUND);
    await tx
      .delete(roadmapSections)
      .where(eq(roadmapSections.roadmapId, roadmapId));
    await insertSections(tx, userId, roadmapId, sections);
  });
}

export async function deleteRoadmap(
  db: Database,
  userId: string,
  roadmapId: string,
) {
  const [deleted] = await db
    .delete(roadmaps)
    .where(and(eq(roadmaps.id, roadmapId), eq(roadmaps.ownerId, userId)))
    .returning({ id: roadmaps.id });
  if (!deleted) throw new UserFacingError(NOT_FOUND);
}
