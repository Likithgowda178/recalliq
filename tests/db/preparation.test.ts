import { count, eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { goalSchema } from "@/features/calendar/schema";
import {
  createGoal,
  deleteGoal,
  getCalendar,
  getCurrentGoals,
  listDayRecords,
  setGoalDone,
  updateGoal,
} from "@/features/calendar/service";
import {
  getInterviewReadiness,
  getPattern,
  getPatternMastery,
  getRecommendations,
} from "@/features/intelligence/service";
import { mistakeSchema } from "@/features/mistakes/schema";
import {
  createMistake,
  deleteMistake,
  getMistake,
  getMistakeStatistics,
  listMistakes,
  listMistakeTags,
  updateMistake,
} from "@/features/mistakes/service";
import {
  createProblem,
  deleteProblem,
  getProblem,
  setProblemStatus,
  setSolveMethod,
} from "@/features/problems/service";
import { completeRevision } from "@/features/revision/service";
import { getToday, setInitialTimeZone } from "@/features/settings/service";
import {
  mistakeVersions,
  problemPatternGroups,
  problems,
  studyGoals,
  userProblems,
} from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";
import { addDays } from "@/lib/utils/dates";

import { seedReferenceData } from "../../scripts/seed/seed";
import {
  createTestDatabase,
  createUser,
  problemInput,
  topicIdsBySlug,
} from "./database";

/** A Wednesday. */
const TODAY = "2026-12-23";
const MONDAY = "2026-12-21";
let db: Database;
let close: () => Promise<void>;
let topic: Record<string, string>;
let alice: string;
let bob: string;

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
  await seedReferenceData(db);
  topic = await topicIdsBySlug(db);
});
afterAll(() => close());
beforeEach(async () => {
  alice = await createUser(db);
  bob = await createUser(db);
});

let titles = 0;
async function add(
  values: Parameters<typeof problemInput>[1] = {},
  { userId = alice, topicId = topic.heap, today = TODAY } = {},
) {
  titles += 1;
  const result = await createProblem(
    db,
    userId,
    problemInput(topicId, {
      title: `Exercise ${titles}`,
      status: "solved",
      ...values,
    }),
    today,
  );
  if (result.kind !== "created") throw new Error("Expected a new problem");
  return result.problemId;
}
const mistake = (values: Record<string, unknown> = {}) =>
  mistakeSchema.parse({
    category: "edge_case",
    description: "Forgot the empty list",
    understanding: "",
    prevention: "",
    problemId: "",
    topicId: "",
    tags: "",
    occurredOn: TODAY,
    ...values,
  });
const goal = (values: Record<string, unknown> = {}) =>
  goalSchema.parse({
    kind: "solve",
    period: "day",
    day: TODAY,
    target: "2",
    title: "",
    repeat: "",
    ...values,
  });

describe("pattern mastery", () => {
  const heap = async (userId = alice, today = TODAY) =>
    (await getPatternMastery(db, userId, today)).find(
      ({ slug }) => slug === "heap",
    )!;

  it("lists all 16 patterns, and scores none for a new user", async () => {
    const results = await getPatternMastery(db, alice, TODAY);
    expect(results).toHaveLength(16);
    expect(results.every(({ assessment }) => assessment.score === null)).toBe(
      true,
    );
  });

  it("leaves only maths, bit and matrix exercises without a pattern", async () => {
    const unmapped = await db
      .select({ title: problems.title })
      .from(problems)
      .leftJoin(
        problemPatternGroups,
        eq(problemPatternGroups.problemId, problems.id),
      )
      .groupBy(problems.id)
      .having(eq(count(problemPatternGroups.groupId), 0));
    // None of the 16 patterns describes them, and a guess would mislead.
    expect(unmapped).toHaveLength(15);
  });

  it("scores a pattern from the user's own practice only", async () => {
    const ids = [];
    for (let index = 0; index < 3; index += 1) {
      ids.push(await add({ solvedHow: "independent", attempts: "1" }));
    }
    const before = await heap();
    expect(before.assessment).toMatchObject({ solved: 3, rated: 3 });
    expect(before.assessment.score).not.toBeNull();
    expect(before.earlierScore).toBeNull();
    expect((await heap(bob)).assessment.solved).toBe(0);

    await setSolveMethod(db, alice, ids[0], "from_solution");
    expect((await heap()).assessment.score!).toBeLessThan(
      before.assessment.score!,
    );
    await expect(
      setSolveMethod(db, bob, ids[0], "independent"),
    ).rejects.toThrow();
  });

  it("forgets how a problem was solved once it is not solved any more", async () => {
    const id = await add({ solvedHow: "independent", attempts: "2" });
    await setProblemStatus(db, alice, id, "attempted", TODAY);
    expect(await getProblem(db, alice, id)).toMatchObject({ solvedHow: null });
  });

  it("recalculates earlier weeks from dates", async () => {
    for (let index = 0; index < 3; index += 1) {
      await add(
        { solvedHow: "independent" },
        { today: addDays(TODAY, -21 + index) },
      );
    }
    const pattern = await getPattern(db, alice, "heap", TODAY);
    const scored = pattern!.history.map(({ score }) => score !== null);
    expect(scored).toEqual([
      false,
      false,
      false,
      false,
      false,
      true,
      true,
      true,
    ]);
    expect(pattern!.history.at(-1)!.day).toBe(TODAY);
    expect(pattern!.problems).toHaveLength(3);
    expect(await getPattern(db, alice, "nothing", TODAY)).toBeNull();
  });
});

describe("mistake journal", () => {
  it("creates, reads, changes and deletes", async () => {
    const problemId = await add();
    const { mistakeId } = await createMistake(
      db,
      alice,
      mistake({ problemId, tags: "lists, pointers" }),
      TODAY,
    );
    const saved = await getMistake(db, alice, mistakeId);
    expect(saved).toMatchObject({
      category: "edge_case",
      problemId,
      tags: ["lists", "pointers"],
      versions: [],
    });

    await updateMistake(
      db,
      alice,
      mistakeId,
      mistake({ category: "logic_error", description: "Second look" }),
      TODAY,
    );
    const changed = await getMistake(db, alice, mistakeId);
    expect(changed).toMatchObject({
      category: "logic_error",
      description: "Second look",
      problemId: null,
    });
    // What was written before is never overwritten.
    expect(changed!.versions).toMatchObject([
      { category: "edge_case", description: "Forgot the empty list" },
    ]);

    await deleteMistake(db, alice, mistakeId);
    expect(await getMistake(db, alice, mistakeId)).toBeNull();
    const [{ left }] = await db
      .select({ left: count() })
      .from(mistakeVersions)
      .where(eq(mistakeVersions.mistakeId, mistakeId));
    expect(left).toBe(0);
  });

  it("keeps several mistakes for one problem", async () => {
    const problemId = await add();
    await createMistake(db, alice, mistake({ problemId }), TODAY);
    await createMistake(db, alice, mistake({ problemId }), TODAY);
    expect((await listMistakes(db, alice, { problemId })).total).toBe(2);
  });

  it("does not save a version when no text changed", async () => {
    const { mistakeId } = await createMistake(db, alice, mistake(), TODAY);
    await updateMistake(
      db,
      alice,
      mistakeId,
      mistake({ occurredOn: MONDAY }),
      TODAY,
    );
    const saved = await getMistake(db, alice, mistakeId);
    expect(saved).toMatchObject({ occurredOn: MONDAY, versions: [] });
  });

  it("keeps the title of a deleted problem, also through an edit", async () => {
    const problemId = await add({ title: "Gone soon" });
    const { mistakeId } = await createMistake(
      db,
      alice,
      mistake({ problemId }),
      TODAY,
    );
    await deleteProblem(db, alice, problemId);
    await updateMistake(
      db,
      alice,
      mistakeId,
      mistake({ description: "Edited" }),
      TODAY,
    );
    expect(await getMistake(db, alice, mistakeId)).toMatchObject({
      problemId: null,
      problemTitle: "Gone soon",
    });
  });

  it("searches and filters", async () => {
    const problemId = await add({ title: "Merge heaps" });
    await createMistake(db, alice, mistake({ problemId, tags: "A" }), TODAY);
    await createMistake(
      db,
      alice,
      mistake({
        category: "time_limit",
        description: "100% too slow",
        topicId: topic.graphs,
      }),
      TODAY,
    );
    const total = async (filters: Parameters<typeof listMistakes>[2]) =>
      (await listMistakes(db, alice, filters)).total;
    expect(await total({})).toBe(2);
    expect(await total({ search: "merge" })).toBe(1);
    expect(await total({ search: "0%" })).toBe(1);
    expect(await total({ search: "_" })).toBe(0);
    expect(await total({ category: "time_limit" })).toBe(1);
    expect(await total({ topic: "graphs" })).toBe(1);
    expect(await total({ topic: "heap" })).toBe(1);
    const [{ tag }] = await listMistakeTags(db, alice);
    expect(await total({ tag })).toBe(1);
    expect(await total({ page: 99 })).toBe(2);
  });

  it("counts kinds, topics and repeated mistakes", async () => {
    const problemId = await add();
    await createMistake(db, alice, mistake({ problemId }), TODAY);
    await createMistake(
      db,
      alice,
      mistake({ topicId: topic.heap, occurredOn: "2026-10-01" }),
      TODAY,
    );
    await createMistake(
      db,
      alice,
      mistake({ category: "debugging", topicId: topic.graphs }),
      TODAY,
    );
    const statistics = await getMistakeStatistics(db, alice, TODAY);
    expect(statistics).toMatchObject({
      total: 3,
      recent: 2,
      byCategory: [
        { category: "edge_case", total: 2, recent: 1 },
        { category: "debugging", total: 1, recent: 1 },
      ],
      repeated: [
        { category: "edge_case", slug: "heap", total: 2, lastOn: TODAY },
      ],
    });
    expect(statistics.byTopic.map(({ slug, total }) => [slug, total])).toEqual([
      ["heap", 2],
      ["graphs", 1],
    ]);
  });

  it("keeps users apart", async () => {
    const problemId = await add();
    const { mistakeId } = await createMistake(
      db,
      alice,
      mistake({ problemId, tags: "secret" }),
      TODAY,
    );
    expect(await getMistake(db, bob, mistakeId)).toBeNull();
    expect((await listMistakes(db, bob)).total).toBe(0);
    expect(await listMistakeTags(db, bob)).toEqual([]);
    expect((await getMistakeStatistics(db, bob, TODAY)).total).toBe(0);
    await expect(
      updateMistake(db, bob, mistakeId, mistake(), TODAY),
    ).rejects.toThrow("no longer exists");
    await expect(deleteMistake(db, bob, mistakeId)).rejects.toThrow(
      "no longer exists",
    );
    // Nor can a mistake be linked to somebody else's problem.
    await expect(
      createMistake(db, bob, mistake({ problemId }), TODAY),
    ).rejects.toThrow();
    expect(await getMistake(db, alice, mistakeId)).not.toBeNull();
  });

  it("does not accept a date in the future", async () => {
    await expect(
      createMistake(
        db,
        alice,
        mistake({ occurredOn: addDays(TODAY, 1) }),
        TODAY,
      ),
    ).rejects.toThrow("future");
  });
});

describe("recommendations", () => {
  it("start new users with roadmap problems, and claim nothing", async () => {
    const result = await getRecommendations(db, alice, TODAY);
    expect(result!.mode).toBe("starter");
    expect(result!.items.length).toBeGreaterThan(20);
    expect(result!.items[0].problem.difficulty).toBe("easy");
  });

  it("find similar problems, without solved ones or duplicates", async () => {
    const [anchor] = await db
      .select({ id: problems.id })
      .from(problems)
      .where(eq(problems.title, "Kth Largest Element in an Array"));
    const run = async (values = {}) =>
      (await getRecommendations(db, alice, TODAY, {
        problemId: anchor.id,
        ...values,
      }))!.items;
    const first = await run();
    expect(first[0].problem.patterns).toContain("heap");
    const ids = first.map(({ problem }) => problem.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain(anchor.id);

    await setProblemStatus(db, alice, ids[0], "solved", TODAY);
    expect((await run()).map(({ problem }) => problem.id)).not.toContain(
      ids[0],
    );
    expect(
      (await run({ includeSolved: true })).map(({ problem }) => problem.id),
    ).toContain(ids[0]);
    const hard = await run({ difficulty: "hard" });
    expect(hard.length).toBeGreaterThan(0);
    expect(hard.every(({ problem }) => problem.difficulty === "hard")).toBe(
      true,
    );
  });

  it("follow the user's weak patterns and mistakes", async () => {
    for (let index = 0; index < 3; index += 1) {
      const id = await add({ solvedHow: "from_solution", attempts: "5" });
      await createMistake(db, alice, mistake({ problemId: id }), TODAY);
    }
    const result = await getRecommendations(db, alice, TODAY, {
      weakOnly: true,
    });
    expect(result!.mode).toBe("personal");
    expect(result!.weakPatterns.map(({ slug }) => slug)).toEqual(["heap"]);
    expect(result!.items.length).toBeGreaterThan(0);
    const [top] = result!.items;
    expect(top.reasons.join(" ")).toMatch(/weak pattern.*3 recent mistakes/);
  });

  it("never show or start from somebody else's problem", async () => {
    const hidden = await add({ status: "not_started" }, { userId: bob });
    expect(
      await getRecommendations(db, alice, TODAY, { problemId: hidden }),
    ).toBeNull();
    for (let index = 0; index < 3; index += 1) await add();
    const { items } = (await getRecommendations(db, alice, TODAY))!;
    expect(items.map(({ problem }) => problem.id)).not.toContain(hidden);
  });
});

describe("interview readiness", () => {
  it("gives new users no score", async () => {
    const readiness = await getInterviewReadiness(db, alice, TODAY);
    expect(readiness.result).toBeNull();
    expect(readiness.topics).toHaveLength(14);
    expect(readiness.patterns).toHaveLength(16);
  });

  it("scores enough practice, for its owner only", async () => {
    const topicIds = ["arrays", "heap", "graphs", "trees", "stack"];
    for (let index = 0; index < 20; index += 1) {
      const id = await add(
        {
          solvedHow: "independent",
          reviseOn: TODAY,
          difficulty: "medium",
        },
        { topicId: topic[topicIds[index % 5]] },
      );
      if (index < 10) {
        await completeRevision(
          db,
          alice,
          { problemId: id, confidence: "easy", dueOn: TODAY },
          TODAY,
        );
      }
    }
    const { result, requirements } = await getInterviewReadiness(
      db,
      alice,
      TODAY,
    );
    expect(requirements.map(({ value }) => value)).toEqual([20, 5, 10, 20]);
    expect(result!.score).toBeGreaterThan(0);
    expect(result!.score).toBeLessThanOrEqual(100);
    expect((await getInterviewReadiness(db, bob, TODAY)).result).toBeNull();
  });
});

describe("study calendar", () => {
  const calendar = (userId = alice, start = MONDAY, weeks = 1) =>
    getCalendar(db, userId, { start, weeks, today: TODAY });

  it("tells planned revisions from completed work", async () => {
    await add({ reviseOn: addDays(TODAY, 1) }, { today: MONDAY });
    const late = await add({ reviseOn: MONDAY }, { today: MONDAY });
    const { days } = await calendar();
    expect(days.map(({ solved }) => solved)).toEqual([2, 0, 0, 0, 0, 0, 0]);
    // A missed revision waits on today, and is not shown twice.
    expect(days.map(({ toRevise }) => toRevise)).toEqual([0, 0, 1, 1, 0, 0, 0]);

    await completeRevision(
      db,
      alice,
      { problemId: late, confidence: "easy", dueOn: MONDAY },
      TODAY,
    );
    const after = (await calendar()).days;
    expect(after[2]).toMatchObject({ revised: 1, toRevise: 0 });
    const records = await listDayRecords(
      db,
      alice,
      MONDAY,
      addDays(MONDAY, 6),
      TODAY,
    );
    expect(records.map(({ kind, day }) => [day, kind])).toEqual([
      [MONDAY, "solved"],
      [MONDAY, "solved"],
      [TODAY, "revised"],
      [addDays(TODAY, 1), "toRevise"],
      // The date that the revision engine set after "easy".
      [addDays(TODAY, 3), "toRevise"],
    ]);
    expect((await calendar(bob)).days.some(({ solved }) => solved > 0)).toBe(
      false,
    );
    expect(
      await listDayRecords(db, bob, MONDAY, addDays(MONDAY, 6), TODAY),
    ).toEqual([]);
  });

  it("does not store or change any revision date", async () => {
    await add({ reviseOn: addDays(TODAY, 1) });
    const dates = () =>
      db
        .select({ reviseOn: userProblems.reviseOn })
        .from(userProblems)
        .where(eq(userProblems.userId, alice));
    const before = await dates();
    await createGoal(db, alice, goal({ kind: "revise" }), TODAY);
    await calendar();
    expect(await dates()).toEqual(before);
  });

  it("counts progress from solved problems and revisions", async () => {
    await createGoal(db, alice, goal(), TODAY);
    await createGoal(
      db,
      alice,
      goal({ period: "week", target: "3", day: "2026-12-27" }),
      TODAY,
    );
    await add({}, { today: MONDAY });
    await add();
    await add();
    const goals = await getCurrentGoals(db, alice, TODAY);
    expect(
      goals.map(({ period, startsOn, progress, status }) => [
        period,
        startsOn,
        progress,
        status,
      ]),
    ).toEqual([
      ["week", MONDAY, 3, "completed"],
      ["day", TODAY, 2, "completed"],
    ]);
    const { weekGoals, days, summary } = await calendar();
    expect(weekGoals).toHaveLength(1);
    expect(days[2].goals).toHaveLength(1);
    expect(summary).toEqual({ completed: 2, missed: 0, open: 0 });
  });

  it("repeats goals, and keeps targets that exist", async () => {
    await createGoal(
      db,
      alice,
      goal({ day: addDays(TODAY, 1), target: "9" }),
      TODAY,
    );
    expect(await createGoal(db, alice, goal({ repeat: "5" }), TODAY)).toEqual({
      created: 4,
      skipped: 1,
    });
    await expect(createGoal(db, alice, goal(), TODAY)).rejects.toThrow(
      "already have a goal",
    );
    const { days } = await calendar();
    expect(days.map(({ goals }) => goals[0]?.target)).toEqual([
      undefined,
      undefined,
      2,
      9,
      2,
      2,
      2,
    ]);
  });

  it("does not plan in the past, and leaves ended goals alone", async () => {
    await expect(
      createGoal(db, alice, goal({ day: MONDAY }), TODAY),
    ).rejects.toThrow("not over yet");
    // This week has started, but it is not over.
    await createGoal(db, alice, goal({ day: MONDAY, period: "week" }), TODAY);
    await createGoal(db, alice, goal({ day: MONDAY }), MONDAY);
    const { days, summary } = await calendar();
    const [missed] = days[0].goals;
    expect(missed.status).toBe("missed");
    expect(summary).toEqual({ completed: 0, missed: 1, open: 1 });
    await expect(
      updateGoal(db, alice, missed.id, goal({ target: "1" }), TODAY),
    ).rejects.toThrow("is over");
    await deleteGoal(db, alice, missed.id);
    expect((await calendar()).days[0].goals).toEqual([]);
  });

  it("changes and ticks off goals", async () => {
    await createGoal(db, alice, goal(), TODAY);
    await createGoal(
      db,
      alice,
      goal({ kind: "custom", title: "Read about tries" }),
      TODAY,
    );
    const [solve, custom] = await getCurrentGoals(db, alice, TODAY);
    await updateGoal(
      db,
      alice,
      solve.id,
      goal({ target: "4", day: addDays(TODAY, 1) }),
      TODAY,
    );
    await setGoalDone(db, alice, custom.id, true, TODAY);
    // A target is counted, so it cannot be ticked off.
    await expect(
      setGoalDone(db, alice, solve.id, true, TODAY),
    ).rejects.toThrow();
    const { days } = await calendar();
    expect(days[3].goals).toMatchObject([{ target: 4, status: "planned" }]);
    expect(days[2].goals).toMatchObject([
      { title: "Read about tries", status: "completed", completedOn: TODAY },
    ]);
    await setGoalDone(db, alice, custom.id, false, TODAY);
    expect((await getCurrentGoals(db, alice, TODAY))[0].status).toBe("active");
  });

  it("does not move a target onto another one", async () => {
    await createGoal(db, alice, goal({ repeat: "2" }), TODAY);
    const [first] = await getCurrentGoals(db, alice, TODAY);
    await expect(
      updateGoal(db, alice, first.id, goal({ day: addDays(TODAY, 1) }), TODAY),
    ).rejects.toThrow("already have a goal");
  });

  it("keeps users apart", async () => {
    await createGoal(db, alice, goal({ kind: "custom", title: "Mine" }), TODAY);
    const [{ id }] = await getCurrentGoals(db, alice, TODAY);
    expect(await getCurrentGoals(db, bob, TODAY)).toEqual([]);
    for (const attempt of [
      updateGoal(db, bob, id, goal({ kind: "custom", title: "x" }), TODAY),
      setGoalDone(db, bob, id, true, TODAY),
      deleteGoal(db, bob, id),
    ]) {
      await expect(attempt).rejects.toThrow("no longer exists");
    }
    const [kept] = await db
      .select()
      .from(studyGoals)
      .where(eq(studyGoals.id, id));
    expect(kept).toMatchObject({ title: "Mine", completedOn: null });
  });

  it("starts the day in the user's time zone", async () => {
    await setInitialTimeZone(db, alice, "Asia/Kolkata");
    await setInitialTimeZone(db, bob, "America/Los_Angeles");
    // Only the clock is replaced, so that the database keeps working.
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-23T20:00Z") });
    try {
      const status = async (userId: string) => {
        const today = await getToday(db, userId);
        await createGoal(db, userId, goal(), TODAY);
        const { days } = await getCalendar(db, userId, {
          start: MONDAY,
          weeks: 1,
          today,
        });
        return [today, days[2].goals[0].status];
      };
      expect(await status(alice)).toEqual(["2026-12-24", "missed"]);
      expect(await status(bob)).toEqual(["2026-12-23", "active"]);
    } finally {
      vi.useRealTimers();
    }
  });
});
