import { eq, isNull, sql } from "drizzle-orm";

import {
  getTitleKey,
  getUrlKey,
} from "../../src/features/problems/problem-url";
import {
  patternGroups,
  patterns,
  problemPatternGroups,
  problems,
  problemTopics,
  roadmapProblems,
  roadmaps,
  roadmapSections,
  topics,
  type difficulties,
} from "../../src/lib/db/schema";
import type { Database } from "../../src/lib/db/types";
import lists from "./leetcode-lists.json";
import { problemPatterns } from "./problem-patterns";
import {
  curatedRoadmaps,
  patternData,
  patternGroupData,
  topicData,
} from "./reference-data";

type ListedProblem = {
  slug: string;
  title: string;
  difficulty: (typeof difficulties)[number];
  topics: string[];
};
type ListedSection = { title: string; problems: string[] };

/**
 * Loads topics, patterns, the problem catalogue and curated roadmaps. It is
 * safe to run again: rows are matched by slug or link, and nothing that
 * belongs to a user is changed.
 */
export async function seedReferenceData(database: Database) {
  return database.transaction(async (db) => {
    const groups = await db
      .insert(patternGroups)
      .values(patternGroupData.map((row, position) => ({ ...row, position })))
      .onConflictDoUpdate({
        target: patternGroups.slug,
        set: {
          name: sql`excluded.name`,
          description: sql`excluded.description`,
          position: sql`excluded.position`,
        },
      })
      .returning({ id: patternGroups.id, slug: patternGroups.slug });
    const groupIds = new Map(groups.map(({ slug, id }) => [slug, id]));
    const groupId = (slug: string) => {
      const id = groupIds.get(slug);
      if (!id) throw new Error(`Unknown pattern group: ${slug}`);
      return id;
    };

    for (const [table, rows] of [
      [topics, topicData],
      [patterns, patternData],
    ] as const) {
      await db
        .insert(table)
        .values(
          rows.map(({ slug, name, group }, position) => ({
            slug,
            name,
            position,
            groupId: group ? groupId(group) : null,
          })),
        )
        .onConflictDoUpdate({
          target: table.slug,
          set: {
            groupId: sql`excluded.group_id`,
            name: sql`excluded.name`,
            position: sql`excluded.position`,
          },
        });
    }

    const topicIds = new Map(
      (await db.select().from(topics)).map(({ slug, id }) => [slug, id]),
    );

    const listed = lists.problems as ListedProblem[];
    const saved = await db
      .insert(problems)
      .values(
        listed.map(({ slug, title, difficulty }) => {
          const url = `https://leetcode.com/problems/${slug}/`;
          return {
            title,
            titleKey: getTitleKey(title),
            url,
            urlKey: getUrlKey(url),
            platform: "leetcode" as const,
            difficulty,
          };
        }),
      )
      .onConflictDoUpdate({
        target: problems.urlKey,
        targetWhere: isNull(problems.ownerId),
        set: {
          title: sql`excluded.title`,
          titleKey: sql`excluded.title_key`,
          url: sql`excluded.url`,
          difficulty: sql`excluded.difficulty`,
        },
      })
      .returning({ id: problems.id, urlKey: problems.urlKey });

    const problemIds = new Map(saved.map(({ id, urlKey }) => [urlKey, id]));
    const problemId = (slug: string) => {
      const id = problemIds.get(`leetcode:${slug}`);
      if (!id) throw new Error(`Unknown problem in a seed list: ${slug}`);
      return id;
    };

    await db
      .insert(problemTopics)
      .values(
        listed.flatMap((problem) =>
          problem.topics.map((topic) => {
            const topicId = topicIds.get(topic);
            if (!topicId) throw new Error(`Unknown topic: ${topic}`);
            return { problemId: problemId(problem.slug), topicId };
          }),
        ),
      )
      .onConflictDoNothing();

    // Users cannot change these rows, so they are replaced as a whole.
    await db.delete(problemPatternGroups);
    await db.insert(problemPatternGroups).values(
      listed.flatMap(({ slug }) => {
        const assigned = problemPatterns[slug];
        if (!assigned) throw new Error(`No patterns listed for: ${slug}`);
        return assigned.map((group) => ({
          problemId: problemId(slug),
          groupId: groupId(group),
        }));
      }),
    );

    const roadmapLists = lists.roadmaps as Record<string, ListedSection[]>;
    for (const [position, roadmap] of curatedRoadmaps.entries()) {
      const [{ id: roadmapId }] = await db
        .insert(roadmaps)
        .values({ ...roadmap, position })
        .onConflictDoUpdate({
          target: roadmaps.slug,
          set: { ...roadmap, position },
        })
        .returning({ id: roadmaps.id });

      // Progress lives in user_problems, so sections can be rebuilt freely.
      await db
        .delete(roadmapSections)
        .where(eq(roadmapSections.roadmapId, roadmapId));

      for (const [index, section] of (
        roadmapLists[roadmap.slug] ?? []
      ).entries()) {
        const [{ id: sectionId }] = await db
          .insert(roadmapSections)
          .values({ roadmapId, title: section.title, position: index })
          .returning({ id: roadmapSections.id });
        await db.insert(roadmapProblems).values(
          section.problems.map((slug, order) => ({
            roadmapId,
            sectionId,
            problemId: problemId(slug),
            position: order,
          })),
        );
      }
    }

    const [catalogue] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(problems)
      .where(isNull(problems.ownerId));
    return { problems: catalogue.count, roadmaps: curatedRoadmaps.length };
  });
}
