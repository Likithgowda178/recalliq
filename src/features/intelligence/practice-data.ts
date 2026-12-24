import { and, asc, eq, isNotNull, sql } from "drizzle-orm";

import { resolvePatterns } from "@/features/intelligence/patterns";
import type { PracticeProblem } from "@/features/intelligence/types";
import { visibleTo } from "@/features/problems/service";
import type { ProblemStatus } from "@/features/problems/types";
import {
  patternGroups,
  patterns,
  problemPatternGroups,
  problems,
  problemTopics,
  revisionHistory,
  topics,
  userProblems,
} from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";

type SlugWithGroup = { slug: string; group: string | null };

const topicSlugs = sql<SlugWithGroup[]>`(
  select coalesce(json_agg(json_build_object('slug', ${topics.slug}, 'group', ${patternGroups.slug}) order by ${topics.position}), '[]'::json)
  from ${problemTopics}
  inner join ${topics} on ${topics.id} = ${problemTopics.topicId}
  left join ${patternGroups} on ${patternGroups.id} = ${topics.groupId}
  where ${problemTopics.problemId} = ${problems.id}
)`;

const assignedGroups = sql<string[]>`(
  select coalesce(json_agg(${patternGroups.slug} order by ${patternGroups.position}), '[]'::json)
  from ${problemPatternGroups}
  inner join ${patternGroups} on ${patternGroups.id} = ${problemPatternGroups.groupId}
  where ${problemPatternGroups.problemId} = ${problems.id}
)`;

const chosenPattern = sql<SlugWithGroup | null>`(
  select json_build_object('slug', ${patterns.slug}, 'group', ${patternGroups.slug})
  from ${patterns}
  left join ${patternGroups} on ${patternGroups.id} = ${patterns.groupId}
  where ${patterns.id} = ${userProblems.patternId}
)`;

/**
 * The user's problems with their results. With `includeUntracked` it also
 * returns the other problems they can see, which recommendations choose from.
 */
export async function loadPractice(
  db: Database,
  userId: string,
  { includeUntracked = false }: { includeUntracked?: boolean } = {},
): Promise<PracticeProblem[]> {
  const [rows, revisions] = await Promise.all([
    db
      .select({
        id: problems.id,
        ownerId: problems.ownerId,
        title: problems.title,
        titleKey: problems.titleKey,
        url: problems.url,
        platform: problems.platform,
        difficulty: problems.difficulty,
        status: sql<ProblemStatus>`coalesce(${userProblems.status}, 'not_started')`,
        attemptedOn: userProblems.attemptedOn,
        solvedOn: userProblems.solvedOn,
        solvedHow: userProblems.solvedHow,
        attempts: userProblems.attempts,
        topics: topicSlugs,
        assigned: assignedGroups,
        chosen: chosenPattern,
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
          includeUntracked ? undefined : isNotNull(userProblems.id),
        ),
      )
      .orderBy(asc(problems.titleKey), asc(problems.id)),
    db
      .select({
        problemId: revisionHistory.problemId,
        on: revisionHistory.revisedOn,
        confidence: revisionHistory.confidence,
      })
      .from(revisionHistory)
      .where(eq(revisionHistory.userId, userId))
      .orderBy(asc(revisionHistory.revisedOn), asc(revisionHistory.createdAt)),
  ]);

  const byProblem = new Map<string, PracticeProblem["revisions"]>();
  for (const { problemId, ...revision } of revisions) {
    if (!problemId) continue;
    const list = byProblem.get(problemId);
    if (list) list.push(revision);
    else byProblem.set(problemId, [revision]);
  }

  return rows.map(({ ownerId, assigned, chosen, topics, ...row }) => ({
    ...row,
    topics: topics.map(({ slug }) => slug),
    patterns: resolvePatterns({
      isOwn: ownerId !== null,
      assigned,
      topics,
      chosen,
    }),
    revisions: byProblem.get(row.id) ?? [],
  }));
}

export function listPatternGroups(db: Database) {
  return db
    .select({
      slug: patternGroups.slug,
      name: patternGroups.name,
      description: patternGroups.description,
    })
    .from(patternGroups)
    .orderBy(asc(patternGroups.position));
}
