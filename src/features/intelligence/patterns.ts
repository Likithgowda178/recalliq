import type { PatternGroup } from "@/features/intelligence/types";

const TREE_TOPICS = ["trees", "binary-search-trees"];
/** These two search trees as well as graphs, so the problem decides. */
const SEARCHES = ["dfs", "bfs"];

/**
 * The pattern groups of a problem. Catalogue problems have assigned ones, and
 * problems a user added get theirs from their topics. The primary pattern the
 * user chose always counts as well.
 */
export function resolvePatterns({
  isOwn,
  assigned,
  topics,
  chosen,
}: {
  isOwn: boolean;
  assigned: string[];
  topics: { slug: string; group: string | null }[];
  chosen: { slug: string; group: string | null } | null;
}): string[] {
  const groups = new Set(
    isOwn ? topics.flatMap(({ group }) => (group ? [group] : [])) : assigned,
  );
  if (chosen?.group) groups.add(chosen.group);
  else if (chosen && SEARCHES.includes(chosen.slug)) {
    const isTree = topics.some(({ slug }) => TREE_TOPICS.includes(slug));
    groups.add(isTree ? "tree-traversal" : "graph-traversal");
  }
  return [...groups];
}

export const nameOf = (groups: Pick<PatternGroup, "slug" | "name">[]) => {
  const names = new Map(groups.map(({ slug, name }) => [slug, name]));
  return (slug: string) => names.get(slug) ?? slug;
};
