import type { roadmapCategories } from "../../src/lib/db/schema";

type Reference = { slug: string; name: string };
/** `group` is the slug of the pattern group it counts towards. */
type GroupedReference = Reference & { group?: string };

/** The patterns that Pattern Mastery reports on, in display order. */
export const patternGroupData: (Reference & { description: string })[] = [
  [
    "two-pointers",
    "Two Pointers",
    "Two positions that move through the data, towards each other or at different speeds.",
  ],
  [
    "sliding-window",
    "Sliding Window",
    "A range that grows and shrinks as it moves, for the best or longest part.",
  ],
  [
    "binary-search",
    "Binary Search",
    "Halving a sorted range, or a range of possible answers.",
  ],
  [
    "sorting",
    "Sorting",
    "Putting items in order first, so that neighbours can be compared.",
  ],
  [
    "greedy",
    "Greedy",
    "Taking the best choice at each step, where that is proven to be enough.",
  ],
  [
    "hashing",
    "Hashing",
    "Looking up values, counts or positions in constant time.",
  ],
  [
    "prefix-sum",
    "Prefix Sum",
    "Running totals, so that the sum of any range is a subtraction.",
  ],
  [
    "backtracking",
    "Backtracking",
    "Building every candidate step by step and undoing choices that fail.",
  ],
  [
    "dynamic-programming",
    "Dynamic Programming",
    "Saving answers to smaller parts that come up again.",
  ],
  [
    "graph-traversal",
    "Graph Traversal",
    "Visiting connected nodes or cells with depth-first or breadth-first search.",
  ],
  [
    "tree-traversal",
    "Tree Traversal",
    "Visiting the nodes of a tree and combining results from its branches.",
  ],
  [
    "stack",
    "Stack",
    "Handling the most recent item first, as in nested structures.",
  ],
  [
    "queue",
    "Queue",
    "Handling the oldest item first, as in searches level by level.",
  ],
  [
    "monotonic-stack",
    "Monotonic Stack",
    "A stack kept in order, to find the next larger or smaller item.",
  ],
  ["heap", "Heap", "Always having the smallest or largest item at hand."],
  ["linked-list", "Linked List", "Following and rewiring links between nodes."],
].map(([slug, name, description]) => ({ slug, name, description }));

export const topicData: GroupedReference[] = [
  { slug: "arrays", name: "Arrays" },
  { slug: "hashing", name: "Hashing", group: "hashing" },
  { slug: "strings", name: "Strings" },
  { slug: "matrix", name: "Matrix" },
  { slug: "sorting", name: "Sorting", group: "sorting" },
  { slug: "two-pointers", name: "Two Pointers", group: "two-pointers" },
  { slug: "sliding-window", name: "Sliding Window", group: "sliding-window" },
  { slug: "binary-search", name: "Binary Search", group: "binary-search" },
  { slug: "recursion", name: "Recursion" },
  { slug: "backtracking", name: "Backtracking", group: "backtracking" },
  { slug: "linked-list", name: "Linked List", group: "linked-list" },
  { slug: "stack", name: "Stack", group: "stack" },
  { slug: "queue", name: "Queue", group: "queue" },
  { slug: "heap", name: "Heap / Priority Queue", group: "heap" },
  { slug: "trees", name: "Trees", group: "tree-traversal" },
  {
    slug: "binary-search-trees",
    name: "Binary Search Trees",
    group: "tree-traversal",
  },
  { slug: "tries", name: "Tries" },
  { slug: "graphs", name: "Graphs", group: "graph-traversal" },
  { slug: "greedy", name: "Greedy", group: "greedy" },
  { slug: "intervals", name: "Intervals" },
  {
    slug: "dynamic-programming",
    name: "Dynamic Programming",
    group: "dynamic-programming",
  },
  { slug: "bit-manipulation", name: "Bit Manipulation" },
  { slug: "math", name: "Math & Geometry" },
  { slug: "design", name: "Design" },
];

export const patternData: GroupedReference[] = [
  { slug: "hash-map", name: "Hash map lookup", group: "hashing" },
  { slug: "prefix-sum", name: "Prefix sum", group: "prefix-sum" },
  { slug: "two-pointers", name: "Two pointers", group: "two-pointers" },
  {
    slug: "fast-slow-pointers",
    name: "Fast and slow pointers",
    group: "two-pointers",
  },
  { slug: "sliding-window", name: "Sliding window", group: "sliding-window" },
  { slug: "binary-search", name: "Binary search", group: "binary-search" },
  {
    slug: "binary-search-answer",
    name: "Binary search on the answer",
    group: "binary-search",
  },
  {
    slug: "monotonic-stack",
    name: "Monotonic stack",
    group: "monotonic-stack",
  },
  {
    slug: "in-place-reversal",
    name: "In-place linked list reversal",
    group: "linked-list",
  },
  { slug: "merge-intervals", name: "Merge intervals", group: "sorting" },
  { slug: "cyclic-sort", name: "Cyclic sort", group: "sorting" },
  { slug: "top-k", name: "Top K elements", group: "heap" },
  { slug: "two-heaps", name: "Two heaps", group: "heap" },
  { slug: "k-way-merge", name: "K-way merge", group: "heap" },
  // No group: these two count as tree or graph traversal, by the problem.
  { slug: "dfs", name: "Depth-first search" },
  { slug: "bfs", name: "Breadth-first search" },
  { slug: "backtracking", name: "Backtracking", group: "backtracking" },
  { slug: "divide-and-conquer", name: "Divide and conquer" },
  { slug: "greedy", name: "Greedy choice", group: "greedy" },
  {
    slug: "topological-sort",
    name: "Topological sort",
    group: "graph-traversal",
  },
  { slug: "union-find", name: "Union find", group: "graph-traversal" },
  { slug: "shortest-path", name: "Shortest path", group: "graph-traversal" },
  {
    slug: "dp-1d",
    name: "Dynamic programming, one dimension",
    group: "dynamic-programming",
  },
  {
    slug: "dp-2d",
    name: "Dynamic programming, two dimensions",
    group: "dynamic-programming",
  },
  { slug: "knapsack", name: "Knapsack", group: "dynamic-programming" },
  { slug: "trie", name: "Trie" },
  { slug: "bit-manipulation", name: "Bit manipulation" },
  { slug: "sorting", name: "Sort first", group: "sorting" },
  { slug: "stack", name: "Stack", group: "stack" },
  { slug: "queue", name: "Queue", group: "queue" },
  { slug: "heap", name: "Heap", group: "heap" },
  { slug: "linked-list", name: "Linked list", group: "linked-list" },
  { slug: "tree-traversal", name: "Tree traversal", group: "tree-traversal" },
  {
    slug: "graph-traversal",
    name: "Graph traversal",
    group: "graph-traversal",
  },
];

export type CuratedRoadmap = {
  slug: string;
  title: string;
  description: string;
  category: Exclude<(typeof roadmapCategories)[number], "custom">;
  sourceName: string;
  sourceUrl: string;
};

/**
 * Problem lists are included only where a licensed source could be checked.
 * See "Roadmap content" in docs/ARCHITECTURE.md before adding one.
 */
export const curatedRoadmaps: CuratedRoadmap[] = [
  {
    slug: "striver-a2z",
    title: "Striver A2Z",
    description: "A full course that starts with programming basics.",
    category: "full_course",
    sourceName: "takeUforward",
    sourceUrl: "https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet",
  },
  {
    slug: "striver-sde-sheet",
    title: "Striver SDE Sheet",
    description:
      "Frequently asked interview problems. The publisher now sends this sheet's address to its 180-problem sheet.",
    category: "interview_prep",
    sourceName: "takeUforward",
    sourceUrl:
      "https://takeuforward.org/prep-hub/strivers-180-master-dsa-patterns",
  },
  {
    slug: "striver-75",
    title: "Striver 75",
    description: "A short sheet for the last weeks before interviews.",
    category: "quick_prep",
    sourceName: "takeUforward",
    sourceUrl: "https://takeuforward.org/prep-hub/strivers-75-sheet",
  },
  {
    slug: "neetcode-150",
    title: "NeetCode 150",
    description: "Blind 75 with 75 more problems, grouped by topic.",
    category: "interview_prep",
    sourceName: "NeetCode",
    sourceUrl: "https://neetcode.io/practice",
  },
  {
    slug: "blind-75",
    title: "Blind 75",
    description:
      "The well-known short list of 75 problems, in NeetCode's topic order.",
    category: "quick_prep",
    sourceName: "NeetCode",
    sourceUrl: "https://neetcode.io/practice",
  },
  {
    slug: "love-babbar-450",
    title: "Love Babbar 450",
    description: "A long practice sheet that covers every major DSA topic.",
    category: "interview_prep",
    sourceName: "GeeksforGeeks",
    sourceUrl: "https://www.geeksforgeeks.org/dsa-sheet-by-love-babbar/",
  },
  {
    slug: "grind-75",
    title: "Grind 75",
    description:
      "An eight-week plan by the author of Blind 75, in the suggested order.",
    category: "quick_prep",
    sourceName: "Tech Interview Handbook",
    sourceUrl: "https://www.techinterviewhandbook.org/grind75/",
  },
  {
    slug: "leetcode-top-interview-150",
    title: "LeetCode Top Interview 150",
    description: "LeetCode's own interview study plan.",
    category: "interview_prep",
    sourceName: "LeetCode",
    sourceUrl: "https://leetcode.com/studyplan/top-interview-150/",
  },
];
