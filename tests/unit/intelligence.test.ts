import { describe, expect, it } from "vitest";

import {
  assess,
  getImprovements,
  getLevel,
  getMissingData,
  masteryRules,
} from "@/features/intelligence/mastery";
import { resolvePatterns } from "@/features/intelligence/patterns";
import {
  getReadiness,
  readinessRules,
} from "@/features/intelligence/readiness";
import {
  BATCH_SIZE,
  getTargetDifficulty,
  pickBatch,
  recommend,
  recommendationWeights,
  type Candidate,
  type RecommendationContext,
} from "@/features/intelligence/recommendations";
import type { PracticeProblem } from "@/features/intelligence/types";
import type { Confidence } from "@/features/revision/types";
import { addDays } from "@/lib/utils/dates";

const TODAY = "2026-12-23";
let ids = 0;

function problem(values: Partial<Candidate> = {}): Candidate {
  ids += 1;
  return {
    id: `id-${String(ids).padStart(4, "0")}`,
    title: `Problem ${ids}`,
    titleKey: `problem${String(ids).padStart(4, "0")}`,
    url: null,
    platform: "leetcode",
    difficulty: "easy",
    status: "not_started",
    attemptedOn: null,
    solvedOn: null,
    solvedHow: null,
    attempts: null,
    topics: [],
    patterns: [],
    revisions: [],
    roadmaps: [],
    ...values,
  };
}
const solved = (values: Partial<Candidate> = {}) =>
  problem({
    status: "solved",
    attemptedOn: TODAY,
    solvedOn: TODAY,
    ...values,
  });
const rated = (...ratings: Confidence[]) =>
  ratings.map((confidence, index) => ({
    on: addDays(TODAY, index - ratings.length + 1),
    confidence,
  }));
const times = <T>(count: number, make: (index: number) => T) =>
  Array.from({ length: count }, (_, index) => make(index));

describe("mastery score", () => {
  it("has weights that add up to 100", () => {
    const sum = Object.values(masteryRules.weights).reduce((a, b) => a + b, 0);
    expect(sum).toBe(100);
  });

  it("gives no score without enough practice", () => {
    expect(assess([], TODAY)).toMatchObject({ score: null, level: null });
    const two = times(2, () => solved({ solvedHow: "independent" }));
    expect(assess(two, TODAY).score).toBeNull();
    expect(getMissingData(assess(two, TODAY))).toBe(
      "Solve 1 more to get a score.",
    );
    expect(getImprovements(assess(two, TODAY))).toEqual([]);
  });

  it("gives no score for solved problems it knows nothing else about", () => {
    const result = assess(
      times(5, () => solved()),
      TODAY,
    );
    expect(result).toMatchObject({ solved: 5, rated: 0, score: null });
    expect(getMissingData(result)).toContain("Revise 3 more problems");
    const almost = assess(
      [solved(), ...times(2, () => solved({ solvedHow: "with_hints" }))],
      TODAY,
    );
    expect(getMissingData(almost)).toContain("Revise 1 more problem,");
  });

  it("adds up the parts by their weights", () => {
    // One easy, one medium and one hard problem weigh 1, 2 and 3.
    const result = assess(
      [
        solved({
          difficulty: "easy",
          solvedHow: "from_solution",
          attempts: 1,
          revisions: rated("forgot", "easy"),
        }),
        solved({
          difficulty: "medium",
          solvedHow: "with_hints",
          attempts: 3,
          revisions: rated("needed_hints"),
        }),
        solved({ difficulty: "hard", solvedHow: "independent", attempts: 9 }),
      ],
      TODAY,
    );
    expect(result.components.independence).toBeCloseTo((0 + 1 + 3) / 6);
    expect(result.components.revision).toBeCloseTo((0 + 1 + 1) / 4);
    expect(result.components.confidence).toBeCloseTo((1 + 1) / 3);
    expect(result.components.attempts).toBeCloseTo((1 + 1 + 0.75) / 6);
    expect(result.components.coverage).toBeCloseTo(6 / 12);
    expect(result.components.difficulty).toBeCloseTo(3 / 5);
    // 16.67 + 10 + 10 + 4.58 + 10 + 6
    expect(result.score).toBe(57);
    expect(result.level).toBe("improving");
  });

  it("reaches 100 for perfect practice and 0 parts never lift it", () => {
    const perfect = times(4, () =>
      solved({
        difficulty: "hard",
        solvedHow: "independent",
        attempts: 1,
        revisions: rated("easy", "easy"),
      }),
    );
    expect(assess(perfect, TODAY)).toMatchObject({
      score: 100,
      level: "strong",
    });
    expect(getImprovements(assess(perfect, TODAY))).toEqual([]);

    const poor = times(3, () =>
      solved({ solvedHow: "from_solution", revisions: rated("forgot") }),
    );
    const result = assess(poor, TODAY);
    expect(result.level).toBe("weak");
    expect(getImprovements(result).map(({ id }) => id)).toEqual([
      "independence",
      "revision",
    ]);
  });

  it("shares the weight of a part without data among the others", () => {
    const independent = times(4, () =>
      solved({ difficulty: "hard", solvedHow: "independent" }),
    );
    const result = assess(independent, TODAY);
    expect(result.components.revision).toBeNull();
    expect(result.score).toBe(100);
  });

  it("counts problems that were started and never solved against attempts", () => {
    const practice = times(3, () =>
      solved({ solvedHow: "independent", attempts: 1 }),
    );
    const stuck = problem({ status: "attempted", attemptedOn: TODAY });
    const before = assess(practice, TODAY);
    const after = assess([...practice, stuck], TODAY);
    expect(after.attempted).toBe(1);
    expect(after.components.attempts).toBeCloseTo(0.75);
    expect(after.score!).toBeLessThan(before.score!);
  });

  it("ignores everything after the day it is asked about", () => {
    const practice = times(3, (index) =>
      solved({
        solvedOn: addDays(TODAY, -10 + index),
        attemptedOn: addDays(TODAY, -10 + index),
        solvedHow: "independent",
        revisions: rated("easy"),
      }),
    );
    expect(assess(practice, addDays(TODAY, -9)).solved).toBe(2);
    const earlier = assess(practice, addDays(TODAY, -1));
    expect(earlier.components.revision).toBeNull();
    expect(assess(practice, TODAY).components.revision).toBe(1);
  });

  it("draws the levels at 50 and 75", () => {
    expect([49, 50, 74, 75].map((score) => getLevel(score))).toEqual([
      "weak",
      "improving",
      "improving",
      "strong",
    ]);
  });
});

describe("patterns of a problem", () => {
  const trees = { slug: "trees", group: "tree-traversal" };
  it("uses the assigned ones for the catalogue", () => {
    const input = {
      isOwn: false,
      assigned: ["hashing"],
      topics: [trees],
      chosen: null,
    };
    expect(resolvePatterns(input)).toEqual(["hashing"]);
    expect(
      resolvePatterns({
        ...input,
        chosen: { slug: "sort", group: "sorting" },
      }),
    ).toEqual(["hashing", "sorting"]);
  });
  it("uses the topics for the user's own problems", () => {
    expect(
      resolvePatterns({
        isOwn: true,
        assigned: [],
        topics: [trees, trees, { slug: "arrays", group: null }],
        chosen: null,
      }),
    ).toEqual(["tree-traversal"]);
  });
  it("decides by the topic what a search walks through", () => {
    const search = (topics: (typeof trees)[]) =>
      resolvePatterns({
        isOwn: false,
        assigned: [],
        topics,
        chosen: { slug: "dfs", group: null },
      });
    expect(search([trees])).toEqual(["tree-traversal"]);
    expect(search([])).toEqual(["graph-traversal"]);
  });
});

describe("recommendations", () => {
  const context = (
    values: Partial<RecommendationContext> = {},
  ): RecommendationContext => ({
    mode: "similar",
    anchors: [],
    weakPatterns: new Map(),
    mistakes: { patterns: new Map(), topics: new Map() },
    targetDifficulty: "easy",
    patternName: (slug) => slug,
    topicName: (slug) => slug,
    ...values,
  });
  const titles = (items: ReturnType<typeof recommend>) =>
    items.map((item) => item.problem.title);

  it("has weights that add up to 100", () => {
    const sum = Object.values(recommendationWeights).reduce((a, b) => a + b, 0);
    expect(sum).toBe(100);
  });

  it("puts problems with the same patterns first, and says why", () => {
    const anchor = problem({ patterns: ["heap"], topics: ["arrays"] });
    const both = problem({ patterns: ["heap"], topics: ["arrays"] });
    const topicOnly = problem({ patterns: ["stack"], topics: ["arrays"] });
    const unrelated = problem({ patterns: ["stack"], topics: ["strings"] });
    const items = recommend(
      [unrelated, topicOnly, both, anchor],
      context({ anchors: [anchor] }),
    );
    expect(titles(items)).toEqual([both.title, topicOnly.title]);
    expect(items[0].score).toBe(60);
    expect(items[0].reasons).toEqual([
      `Uses heap, like ${anchor.title}.`,
      "The same difficulty, easy.",
    ]);
  });

  it("leaves out solved problems until asked, also under another entry", () => {
    const anchor = problem({ patterns: ["heap"] });
    const done = solved({ patterns: ["heap"], titleKey: "twosum" });
    const twin = problem({ patterns: ["heap"], titleKey: "twosum" });
    const all = [anchor, done, twin];
    expect(recommend(all, context({ anchors: [anchor] }))).toEqual([]);
    const items = recommend(all, context({ anchors: [anchor] }), {
      includeSolved: true,
    });
    expect(items).toHaveLength(1);
  });

  it("raises weak patterns and recent mistakes", () => {
    const weak = problem({ patterns: ["greedy"], difficulty: "hard" });
    const mistaken = problem({ topics: ["graphs"], difficulty: "hard" });
    const items = recommend(
      [weak, mistaken, problem({ patterns: ["heap"] })],
      context({
        mode: "personal",
        weakPatterns: new Map([["greedy", 20]]),
        mistakes: {
          patterns: new Map(),
          topics: new Map([["graphs", 5]]),
        },
      }),
    );
    expect(items.map(({ score }) => score)).toEqual([16, 10]);
    expect(items[0].reasons[0]).toContain("greedy is a weak pattern");
    expect(items[1].reasons[0]).toBe(
      "You recorded 5 recent mistakes with graphs.",
    );
  });

  it("applies every filter", () => {
    const anchor = problem({ patterns: ["heap"] });
    const match = problem({
      patterns: ["heap", "greedy"],
      topics: ["graphs"],
      difficulty: "hard",
      roadmaps: [{ id: "r1", title: "List", isFollowed: false }],
    });
    const others = times(3, () => problem({ patterns: ["heap"] }));
    const run = (filters: Parameters<typeof recommend>[2]) =>
      titles(
        recommend(
          [anchor, ...others, match],
          context({
            anchors: [anchor],
            weakPatterns: new Map([["greedy", 10]]),
          }),
          filters,
        ),
      );
    expect(run({})).toHaveLength(4);
    for (const filters of [
      { difficulty: "hard" as const },
      { topic: "graphs" },
      { pattern: "greedy" },
      { roadmapId: "r1" },
      { weakOnly: true },
    ]) {
      expect(run(filters)).toEqual([match.title]);
    }
  });

  it("claims nothing personal for new users", () => {
    const listed = problem({
      roadmaps: [{ id: "r1", title: "Blind 75", isFollowed: false }],
    });
    const items = recommend([listed, problem()], context({ mode: "starter" }));
    expect(titles(items)).toEqual([listed.title]);
    expect(items[0].reasons).toEqual(["Easy, and part of Blind 75."]);
  });

  it("gives the same list every time", () => {
    const anchor = problem({ patterns: ["heap"] });
    const list = times(20, () => problem({ patterns: ["heap"] }));
    const run = (input: Candidate[]) =>
      titles(recommend(input, context({ anchors: [anchor] })));
    expect(run(list)).toEqual(run([...list].reverse()));
  });

  it("raises the difficulty with experience", () => {
    expect(getTargetDifficulty([])).toBe("easy");
    expect(getTargetDifficulty(times(5, () => solved()))).toBe("medium");
    expect(
      getTargetDifficulty(times(10, () => solved({ difficulty: "medium" }))),
    ).toBe("hard");
  });

  it("refreshes through all batches without repeating any", () => {
    const items = times(BATCH_SIZE * 2 + 1, (index) => index);
    const shown = [0, 1, 2].flatMap((batch) => pickBatch(items, batch).items);
    expect(shown).toEqual(items);
    expect(pickBatch(items, 3)).toMatchObject({ batch: 0, batchCount: 3 });
    expect(pickBatch([], 4)).toEqual({ items: [], batch: 0, batchCount: 1 });
  });
});

describe("interview readiness", () => {
  const topics = readinessRules.coreTopics.map((slug) => ({
    slug,
    name: slug,
  }));
  const run = (problems: PracticeProblem[], activeDays = 0) =>
    getReadiness({
      problems,
      patterns: ["heap", "greedy"].map((slug) => ({
        slug,
        name: slug,
        assessment: assess(
          problems.filter(({ patterns }) => patterns.includes(slug)),
          TODAY,
        ),
      })),
      topics,
      activeDays,
      today: TODAY,
    });
  const practice = (count: number, values: Partial<Candidate> = {}) =>
    times(count, (index) =>
      solved({
        topics: [topics[index % topics.length].slug],
        solvedHow: "independent",
        revisions: rated("easy"),
        ...values,
      }),
    );

  it("has weights that add up to 100", () => {
    const sum = Object.values(readinessRules.weights).reduce(
      (a, b) => a + b,
      0,
    );
    expect(sum).toBe(100);
  });

  it("shows what is missing in place of a score", () => {
    const { result, requirements } = run(practice(19));
    expect(result).toBeNull();
    expect(requirements.map(({ value }) => value)).toEqual([19, 14, 19, 19]);
    expect(run([]).result).toBeNull();
    // Each requirement counts on its own.
    expect(run(practice(30, { revisions: [] })).result).toBeNull();
    expect(run(practice(30, { solvedHow: null })).result).toBeNull();
    expect(run(practice(30, { topics: ["arrays"] })).result).toBeNull();
  });

  it("adds up the parts by their weights", () => {
    const { result } = run(practice(28), 10);
    const scores = Object.fromEntries(
      result!.components.map(({ id, score }) => [id, score]),
    );
    expect(scores).toEqual({
      topicCoverage: 40,
      patternMastery: 0,
      independence: 100,
      revision: 100,
      difficulty: 25,
      consistency: 50,
    });
    // 8 + 0 + 20 + 15 + 2.5 + 5
    expect(result!.score).toBe(51);
    expect(result!.label).toBe("Building up");
    expect(result!.priorities.map(({ id, gain }) => [id, gain])).toEqual([
      ["patternMastery", 25],
      ["topicCoverage", 12],
      ["difficulty", 8],
    ]);
  });

  it("never exceeds 100", () => {
    const complete = (["easy", "medium", "hard"] as const).flatMap(
      (difficulty) =>
        practice(70, {
          difficulty,
          patterns: ["heap", "greedy"],
          attempts: 1,
        }),
    );
    const { result } = run(complete, 28);
    expect(result).toMatchObject({ score: 100, label: "Well prepared" });
    expect(result!.priorities).toEqual([]);
  });

  it("lists only areas with a score as weak", () => {
    const weak = times(3, () =>
      solved({
        topics: ["graphs"],
        patterns: ["heap"],
        solvedHow: "from_solution",
        revisions: rated("forgot"),
      }),
    );
    const { weakAreas } = run([...weak, solved({ topics: ["greedy"] })]);
    expect(weakAreas.map(({ kind, slug }) => [kind, slug])).toEqual([
      ["pattern", "heap"],
      ["topic", "graphs"],
    ]);
  });
});
