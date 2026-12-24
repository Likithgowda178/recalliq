import type { roadmapCategories } from "../../src/lib/db/schema";

type Reference = { slug: string; name: string };

export const topicData: Reference[] = [
  { slug: "arrays", name: "Arrays" },
  { slug: "hashing", name: "Hashing" },
  { slug: "strings", name: "Strings" },
  { slug: "matrix", name: "Matrix" },
  { slug: "sorting", name: "Sorting" },
  { slug: "two-pointers", name: "Two Pointers" },
  { slug: "sliding-window", name: "Sliding Window" },
  { slug: "binary-search", name: "Binary Search" },
  { slug: "recursion", name: "Recursion" },
  { slug: "backtracking", name: "Backtracking" },
  { slug: "linked-list", name: "Linked List" },
  { slug: "stack", name: "Stack" },
  { slug: "queue", name: "Queue" },
  { slug: "heap", name: "Heap / Priority Queue" },
  { slug: "trees", name: "Trees" },
  { slug: "binary-search-trees", name: "Binary Search Trees" },
  { slug: "tries", name: "Tries" },
  { slug: "graphs", name: "Graphs" },
  { slug: "greedy", name: "Greedy" },
  { slug: "intervals", name: "Intervals" },
  { slug: "dynamic-programming", name: "Dynamic Programming" },
  { slug: "bit-manipulation", name: "Bit Manipulation" },
  { slug: "math", name: "Math & Geometry" },
  { slug: "design", name: "Design" },
];

export const patternData: Reference[] = [
  { slug: "hash-map", name: "Hash map lookup" },
  { slug: "prefix-sum", name: "Prefix sum" },
  { slug: "two-pointers", name: "Two pointers" },
  { slug: "fast-slow-pointers", name: "Fast and slow pointers" },
  { slug: "sliding-window", name: "Sliding window" },
  { slug: "binary-search", name: "Binary search" },
  { slug: "binary-search-answer", name: "Binary search on the answer" },
  { slug: "monotonic-stack", name: "Monotonic stack" },
  { slug: "in-place-reversal", name: "In-place linked list reversal" },
  { slug: "merge-intervals", name: "Merge intervals" },
  { slug: "cyclic-sort", name: "Cyclic sort" },
  { slug: "top-k", name: "Top K elements" },
  { slug: "two-heaps", name: "Two heaps" },
  { slug: "k-way-merge", name: "K-way merge" },
  { slug: "dfs", name: "Depth-first search" },
  { slug: "bfs", name: "Breadth-first search" },
  { slug: "backtracking", name: "Backtracking" },
  { slug: "divide-and-conquer", name: "Divide and conquer" },
  { slug: "greedy", name: "Greedy choice" },
  { slug: "topological-sort", name: "Topological sort" },
  { slug: "union-find", name: "Union find" },
  { slug: "shortest-path", name: "Shortest path" },
  { slug: "dp-1d", name: "Dynamic programming, one dimension" },
  { slug: "dp-2d", name: "Dynamic programming, two dimensions" },
  { slug: "knapsack", name: "Knapsack" },
  { slug: "trie", name: "Trie" },
  { slug: "bit-manipulation", name: "Bit manipulation" },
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
