import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { getAnalytics } from "@/features/analytics/service";
import { getDashboard } from "@/features/dashboard/service";
import { createMistake } from "@/features/mistakes/service";
import { createNote } from "@/features/notes/service";
import {
  createProblem,
  deleteProblem,
  getProblem,
  setProblemStatus,
  updateProblem,
} from "@/features/problems/service";
import { startRoadmap, listRoadmaps } from "@/features/roadmaps/service";
import {
  completeRevision,
  getAnswers,
  getRecall,
  getRevisionSummary,
  listHistory,
  listRevisions,
  scheduleUnscheduled,
} from "@/features/revision/service";
import type { Confidence } from "@/features/revision/types";
import { updateRevisionIntervals } from "@/features/settings/service";
import { revisionHistory, userProblems } from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";
import { addDays, getWeekStart } from "@/lib/utils/dates";

import { seedReferenceData } from "../../scripts/seed/seed";
import {
  createTestDatabase,
  createUser,
  problemInput,
  topicIdsBySlug,
} from "./database";

const TODAY = "2026-12-23";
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
  userId = alice,
  today = TODAY,
) {
  titles += 1;
  const result = await createProblem(
    db,
    userId,
    problemInput(topic.arrays, {
      title: `Problem ${titles}`,
      status: "solved",
      ...values,
    }),
    today,
  );
  if (result.kind !== "created") throw new Error("Expected a new problem");
  return result.problemId;
}
const addDue = (reviseOn = TODAY, values = {}, userId = alice) =>
  add({ solvedOn: "2026-01-01", reviseOn, ...values }, userId);

const complete = (
  problemId: string,
  confidence: Confidence = "easy",
  { dueOn = TODAY, today = TODAY, userId = alice } = {},
) => completeRevision(db, userId, { problemId, dueOn, confidence }, today);

const state = async (problemId: string, userId = alice) => {
  const rows = await db
    .select()
    .from(userProblems)
    .where(eq(userProblems.problemId, problemId));
  const row = rows.find((entry) => entry.userId === userId);
  return [row?.reviseOn, row?.revisionStep];
};
const history = async (userId = alice) =>
  (await listHistory(db, userId, {})).items;

describe("first scheduling", () => {
  it("happens when a problem is solved, and only then", async () => {
    const id = await add({ status: "not_started" });
    expect(await state(id)).toEqual([null, 0]);
    await setProblemStatus(db, alice, id, "attempted", TODAY);
    expect(await state(id)).toEqual([null, 0]);
    await setProblemStatus(db, alice, id, "solved", TODAY);
    expect(await state(id)).toEqual(["2026-12-24", 0]);
    // Saving the same status again must not start over.
    await setProblemStatus(db, alice, id, "solved", "2026-12-30");
    expect(await state(id)).toEqual(["2026-12-24", 0]);
  });

  it("respects a date the user picked, or removed later", async () => {
    expect(await state(await addDue("2027-02-01"))).toEqual(["2027-02-01", 0]);
    const id = await add({ title: "Stop revising" });
    await updateProblem(
      db,
      alice,
      id,
      problemInput(topic.arrays, { title: "Stop revising", status: "solved" }),
      TODAY,
    );
    expect(await state(id)).toEqual([null, 0]);
  });

  it("starts over when a problem is solved again", async () => {
    const id = await addDue();
    await complete(id);
    expect(await state(id)).toEqual(["2026-12-26", 1]);
    await setProblemStatus(db, alice, id, "attempted", TODAY);
    expect(await state(id)).toEqual([null, 0]);
    await setProblemStatus(db, alice, id, "solved", TODAY);
    expect(await state(id)).toEqual(["2026-12-24", 0]);
  });

  it("uses the user's own intervals", async () => {
    await updateRevisionIntervals(db, alice, [4, 9]);
    const id = await add();
    expect(await state(id)).toEqual(["2026-12-27", 0]);
    await complete(id, "easy", { dueOn: "2026-12-27", today: "2026-12-27" });
    expect(await state(id)).toEqual(["2027-01-05", 1]);
    expect(await state(await add({}, bob), bob)).toEqual(["2026-12-24", 0]);
  });

  it("spreads problems without a date over the coming days", async () => {
    const ids = [];
    for (const solvedOn of ["2026-03-01", "2026-01-01", "2026-02-01"]) {
      ids.push(await add({ solvedOn }));
    }
    const other = await add({}, bob);
    await db.update(userProblems).set({ reviseOn: null });
    expect(await scheduleUnscheduled(db, alice, TODAY)).toEqual({
      scheduled: 3,
    });
    // Two a day is the default target, and the oldest come first.
    expect((await state(ids[1]))[0]).toBe("2026-12-24");
    expect((await state(ids[2]))[0]).toBe("2026-12-24");
    expect((await state(ids[0]))[0]).toBe("2026-12-25");
    expect((await state(other, bob))[0]).toBeNull();
    expect(await scheduleUnscheduled(db, alice, TODAY)).toEqual({
      scheduled: 0,
    });
  });
});

describe("completing a revision", () => {
  it("saves the rating and moves the date for each rating", async () => {
    const id = await addDue();
    expect(await complete(id, "easy")).toEqual({
      saved: true,
      nextOn: "2026-12-26",
    });
    const next = (confidence: Confidence, day: string) =>
      complete(id, confidence, { dueOn: day, today: day });
    expect((await next("easy", "2026-12-26")).nextOn).toBe("2027-01-02");
    expect((await next("needed_hints", "2027-01-02")).nextOn).toBe(
      "2027-01-05",
    );
    expect((await next("forgot", "2027-01-05")).nextOn).toBe("2027-01-06");
    expect(await state(id)).toEqual(["2027-01-06", 0]);

    // Earlier entries are exactly as they were written.
    expect(
      (await history()).map(({ confidence, dueOn, nextOn }) => [
        confidence,
        dueOn,
        nextOn,
      ]),
    ).toEqual([
      ["forgot", "2027-01-05", "2027-01-06"],
      ["needed_hints", "2027-01-02", "2027-01-05"],
      ["easy", "2026-12-26", "2027-01-02"],
      ["easy", "2026-12-23", "2026-12-26"],
    ]);
  });

  it("counts from today when it was overdue", async () => {
    const id = await addDue("2026-11-01");
    const { nextOn } = await complete(id, "easy", { dueOn: "2026-11-01" });
    expect(nextOn).toBe("2026-12-26");
    expect((await history())[0]).toMatchObject({
      dueOn: "2026-11-01",
      revisedOn: TODAY,
    });
  });

  it("saves a revision once, however often it is sent", async () => {
    const id = await addDue();
    const results = await Promise.all([
      complete(id, "easy"),
      complete(id, "forgot"),
      complete(id, "easy"),
    ]);
    expect(results.filter(({ saved }) => saved)).toHaveLength(1);
    expect(new Set(results.map(({ nextOn }) => nextOn)).size).toBe(1);
    expect(await history()).toHaveLength(1);
  });

  it("refuses problems that cannot be revised", async () => {
    const early = await addDue("2026-12-24");
    await expect(
      complete(early, "easy", { dueOn: "2026-12-24" }),
    ).rejects.toThrow("not due yet");
    await expect(complete(early, "easy")).rejects.toThrow("has changed");

    const unsolved = await addDue();
    await setProblemStatus(db, alice, unsolved, "attempted", TODAY);
    await expect(complete(unsolved)).rejects.toThrow("Only solved problems");
    await expect(
      complete("00000000-0000-4000-8000-000000000000"),
    ).rejects.toThrow("no longer exists");
    expect(await history()).toEqual([]);
  });

  it("changes nothing when the history cannot be written", async () => {
    const id = await addDue();
    // Breaks a rule of the history table after the date was planned.
    await expect(complete(id, "not-a-rating" as Confidence)).rejects.toThrow();
    expect(await state(id)).toEqual([TODAY, 0]);
  });

  it("keeps the history when the problem is deleted", async () => {
    const id = await addDue(TODAY, { title: "Short-lived" });
    await complete(id);
    await deleteProblem(db, alice, id);
    expect(await history()).toMatchObject([
      { title: "Short-lived", problemId: null },
    ]);
  });
});

describe("lists, summary and recall", () => {
  it("separates due, overdue and upcoming", async () => {
    await addDue("2026-12-20", { title: "Late" });
    await addDue(TODAY, { title: "Now" });
    await addDue("2026-12-24", { title: "Next" });
    const list = async (queue: "due" | "overdue" | "upcoming") =>
      (await listRevisions(db, alice, TODAY, queue)).items.map(
        ({ title }) => title,
      );
    expect(await list("due")).toEqual(["Late", "Now"]);
    expect(await list("overdue")).toEqual(["Late"]);
    expect(await list("upcoming")).toEqual(["Next"]);
    // A day later, everything has moved on by itself.
    expect(
      (await listRevisions(db, alice, "2026-12-24", "overdue")).total,
    ).toBe(2);
  });

  it("pages through long lists", async () => {
    for (let index = 0; index < 21; index += 1) await addDue();
    const second = await listRevisions(db, alice, TODAY, "due", 2);
    expect([second.items.length, second.total]).toEqual([1, 21]);
    expect((await listRevisions(db, alice, TODAY, "due", 9)).page).toBe(2);
  });

  it("counts today's work and the revision streak", async () => {
    for (const day of ["2026-12-19", "2026-12-21", "2026-12-22", TODAY]) {
      await complete(await addDue(day), "easy", { dueOn: day, today: day });
    }
    await addDue("2026-12-20");
    await add({ reviseOn: "" });
    await db
      .update(userProblems)
      .set({ reviseOn: null })
      .where(eq(userProblems.problemId, await add()));
    // Three of the revised problems, and the new one, are due later.
    expect(await getRevisionSummary(db, alice, TODAY)).toMatchObject({
      overdue: 2,
      unscheduled: 1,
      doneToday: 1,
      streak: 3,
    });
  });

  it("hides anything that gives the answer away until it is asked for", async () => {
    const id = await addDue(TODAY, {
      title: "Secretive",
      remarks: "Use a heap",
      timeComplexity: "O(n log k)",
    });
    await createNote(db, alice, {
      title: "Idea",
      content: "Keep k items",
      problemId: id,
      topicId: null,
      tags: [],
      isFavorite: false,
    });
    await createMistake(
      db,
      alice,
      {
        category: "logic_error",
        description: "Popped the wrong end",
        understanding: null,
        prevention: null,
        problemId: id,
        topicId: null,
        tags: [],
        occurredOn: TODAY,
      },
      TODAY,
    );
    const recall = await getRecall(db, alice, TODAY, id);
    expect(recall).toMatchObject({
      remaining: 1,
      intervals: { easy: 3, needed_hints: 1, forgot: 1 },
    });
    expect(JSON.stringify(recall)).not.toMatch(
      /heap|log k|Keep k|Arrays|Popped/,
    );
    expect(await getAnswers(db, alice, id)).toMatchObject({
      remarks: "Use a heap",
      topics: ["Arrays"],
      mistakes: [{ description: "Popped the wrong end" }],
      notes: [{ content: "Keep k items" }],
    });
  });

  it("starts with the oldest and can skip through the queue", async () => {
    const newer = await addDue("2026-12-22");
    const older = await addDue("2026-12-01");
    const first = await getRecall(db, alice, TODAY);
    expect([first?.problem.id, first?.skipTo]).toEqual([older, newer]);
    const second = await getRecall(db, alice, TODAY, newer);
    expect([second?.problem.id, second?.skipTo]).toEqual([newer, older]);
    expect(await getRecall(db, bob, TODAY, newer)).toBeNull();
  });
});

describe("analytics", () => {
  it("knows the Monday of each week", () => {
    expect(getWeekStart("2026-12-21")).toBe("2026-12-21");
    expect(getWeekStart("2026-12-27")).toBe("2026-12-21");
    expect(getWeekStart("2027-01-01")).toBe("2026-12-28");
  });

  it("shows zeros for a new user", async () => {
    const analytics = await getAnalytics(db, alice, TODAY);
    expect(analytics.totals.total).toBe(0);
    expect(analytics.revisions.total).toBe(0);
    expect(analytics.weeks).toHaveLength(12);
    expect(analytics.revisionDays).toHaveLength(14);
    expect(analytics.studyStreak).toEqual({ current: 0, longest: 0 });
  });

  it("matches a count by hand, and leaves other users out", async () => {
    // Bob does the same things, so any leak would double the numbers.
    for (const userId of [alice, bob]) {
      const done = async (
        dueOn: string,
        today: string,
        confidence: Confidence,
      ) =>
        complete(
          await add({ solvedOn: "2026-06-01", reviseOn: dueOn }, userId),
          confidence,
          { dueOn, today, userId },
        );
      await done(TODAY, TODAY, "easy");
      await done("2026-12-22", TODAY, "forgot");
      await done("2026-12-14", "2026-12-14", "easy");
      await done("2026-12-01", "2026-12-01", "needed_hints");
      // Sunday and Monday belong to different weeks.
      await add({ solvedOn: "2026-12-20" }, userId);
      await add({ solvedOn: "2026-12-21", difficulty: "hard" }, userId);
      await add(
        { status: "attempted", topicIds: [topic.graphs] },
        userId,
        "2026-12-22",
      );
      await add({ status: "not_started", topicIds: [topic.graphs] }, userId);
    }

    const analytics = await getAnalytics(db, alice, TODAY);
    expect(analytics.totals).toMatchObject({
      total: 8,
      solved: 6,
      attempted: 1,
      unsolved: 2,
    });
    expect(analytics.revisions).toEqual({
      total: 4,
      easy: 2,
      neededHints: 1,
      forgot: 1,
      onTime: 3,
    });
    expect(analytics.weeks.slice(-4)).toEqual([
      { day: "2026-11-30", solved: 0, attempted: 0, revised: 1 },
      { day: "2026-12-07", solved: 0, attempted: 0, revised: 0 },
      { day: "2026-12-14", solved: 1, attempted: 0, revised: 1 },
      { day: "2026-12-21", solved: 1, attempted: 1, revised: 2 },
    ]);
    expect(analytics.revisionDays.at(-1)).toEqual({
      day: TODAY,
      easy: 1,
      neededHints: 0,
      forgot: 1,
    });
    // The first of the 14 days is the 10th, so the 1st is not included.
    expect(analytics.revisionDays[0].day).toBe("2026-12-10");
    expect(
      analytics.revisionDays.reduce(
        (sum, { easy, neededHints, forgot }) =>
          sum + easy + neededHints + forgot,
        0,
      ),
    ).toBe(3);
    expect(analytics.byTopic).toEqual([
      { slug: "arrays", name: "Arrays", total: 6, solved: 6, attempted: 0 },
      { slug: "graphs", name: "Graphs", total: 2, solved: 0, attempted: 1 },
    ]);
    // 20 and 21 solved, 22 attempted, 23 revised.
    expect(analytics.studyStreak).toEqual({ current: 4, longest: 4 });
    expect(analytics.revisionStreak).toEqual({ current: 1, longest: 1 });
  });

  it("remembers the longest streak after it ends", async () => {
    for (let index = 0; index < 5; index += 1) {
      await add({ solvedOn: addDays("2026-10-01", index) });
    }
    await add({ solvedOn: TODAY });
    const { studyStreak } = await getAnalytics(db, alice, TODAY);
    expect(studyStreak).toEqual({ current: 1, longest: 5 });
  });

  it("follows started roadmaps", async () => {
    const [grind] = await listRoadmaps(db, alice, { search: "Grind 75" });
    await startRoadmap(db, alice, grind.id);
    const { roadmaps } = await getAnalytics(db, alice, TODAY);
    expect(roadmaps).toMatchObject([{ title: "Grind 75", solved: 0 }]);
  });

  it("agrees with the dashboard", async () => {
    const waiting = await addDue();
    await addDue("2026-12-20");
    await complete(waiting);
    const dashboard = await getDashboard(db, alice, TODAY);
    const analytics = await getAnalytics(db, alice, TODAY);
    expect(dashboard.totals).toEqual(analytics.totals);
    expect(dashboard.byTopic).toEqual(analytics.byTopic);
    expect(dashboard.totals).toMatchObject({ dueToday: 0, overdue: 1 });
    expect(dashboard).toMatchObject({ revisedToday: 1, streak: 1 });
    expect(dashboard.recent[0]).toMatchObject({ kind: "revised" });
  });
});

describe("user isolation", () => {
  it("keeps schedules and history apart on a shared problem", async () => {
    const id = await addDue(TODAY, { title: "Alice's own" });
    for (const attempt of [
      () => complete(id, "easy", { userId: bob }),
      () => getAnswers(db, bob, id),
    ]) {
      await expect(attempt()).rejects.toThrow("no longer exists");
    }
    expect(await getRecall(db, bob, TODAY, id)).toBeNull();
    await complete(id);
    expect(await history(bob)).toEqual([]);
    expect((await listHistory(db, bob, { problemId: id })).total).toBe(0);
    expect((await getProblem(db, alice, id))?.reviseOn).toBe("2026-12-26");
    const rows = await db
      .select({ userId: revisionHistory.userId })
      .from(revisionHistory)
      .where(eq(revisionHistory.problemId, id));
    expect(rows).toEqual([{ userId: alice }]);
  });
});
