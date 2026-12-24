import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { getDashboard } from "@/features/dashboard/service";
import {
  createProblem,
  searchProblems,
  setProblemStatus,
} from "@/features/problems/service";
import { listRoadmaps, startRoadmap } from "@/features/roadmaps/service";
import {
  getProfile,
  setInitialTimeZone,
  updateProfile,
  updateTheme,
} from "@/features/settings/service";
import type { Database } from "@/lib/db/types";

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

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
  await seedReferenceData(db);
  topic = await topicIdsBySlug(db);
});
afterAll(() => close());
beforeEach(async () => {
  alice = await createUser(db);
});

let titles = 0;
async function add(values: Parameters<typeof problemInput>[1], userId = alice) {
  titles += 1;
  await createProblem(
    db,
    userId,
    problemInput(topic.arrays, { title: `Problem ${titles}`, ...values }),
    TODAY,
  );
}
const solvedOn = (day: string) => add({ status: "solved", solvedOn: day });

describe("getDashboard", () => {
  it("shows zeros for a new user", async () => {
    const dashboard = await getDashboard(db, alice, TODAY);
    expect(dashboard.totals).toEqual({
      total: 0,
      solved: 0,
      attempted: 0,
      unsolved: 0,
      dueToday: 0,
      overdue: 0,
    });
    expect(dashboard.streak).toBe(0);
    expect(dashboard.week).toHaveLength(7);
    expect(dashboard.byTopic).toEqual([]);
    expect(dashboard.recent).toEqual([]);
    expect(dashboard.roadmaps).toEqual([]);
  });

  it("counts by status, difficulty, topic and revision date", async () => {
    await add({ status: "solved", difficulty: "easy", reviseOn: TODAY });
    await add({
      status: "solved",
      solvedOn: "2026-12-01",
      reviseOn: "2026-12-22",
      difficulty: "hard",
      topicIds: [topic.arrays, topic.graphs],
    });
    await add({ status: "solved", reviseOn: "2026-12-24" });
    await add({ status: "attempted", difficulty: "hard" });
    await add({});
    // Another user's records must not be counted.
    await add({ status: "solved", reviseOn: TODAY }, await createUser(db));

    const dashboard = await getDashboard(db, alice, TODAY);
    expect(dashboard.totals).toEqual({
      total: 5,
      solved: 3,
      attempted: 1,
      unsolved: 2,
      dueToday: 1,
      overdue: 1,
    });
    expect(dashboard.byDifficulty).toEqual([
      { difficulty: "easy", solved: 2, attempted: 0, notStarted: 1 },
      { difficulty: "medium", solved: 0, attempted: 0, notStarted: 0 },
      { difficulty: "hard", solved: 1, attempted: 1, notStarted: 0 },
    ]);
    expect(dashboard.byTopic).toEqual([
      { slug: "arrays", name: "Arrays", total: 5, solved: 3, attempted: 1 },
      { slug: "graphs", name: "Graphs", total: 1, solved: 1, attempted: 0 },
    ]);
  });

  it("places activity on the right days of the week", async () => {
    await solvedOn(TODAY);
    await solvedOn(TODAY);
    await solvedOn("2026-12-17");
    await solvedOn("2026-12-16");
    await add({ status: "attempted" });
    const { week, solvedToday } = await getDashboard(db, alice, TODAY);
    expect(week[0]).toEqual({
      day: "2026-12-17",
      solved: 1,
      attempted: 0,
      revised: 0,
    });
    expect(week[6]).toEqual({
      day: TODAY,
      solved: 2,
      attempted: 1,
      revised: 0,
    });
    expect(week.reduce((sum, day) => sum + day.solved, 0)).toBe(3);
    expect(solvedToday).toBe(2);
  });

  it("counts a problem attempted and solved on one day once", async () => {
    const [{ id }] = await searchProblems(db, alice, "Two Sum");
    await setProblemStatus(db, alice, id, "attempted", TODAY);
    await setProblemStatus(db, alice, id, "solved", TODAY);
    const { week } = await getDashboard(db, alice, TODAY);
    expect(week[6]).toEqual({
      day: TODAY,
      solved: 1,
      attempted: 0,
      revised: 0,
    });
  });

  it("counts a streak of days in a row", async () => {
    const streak = async (today = TODAY) =>
      (await getDashboard(db, alice, today)).streak;
    await solvedOn("2026-12-18");
    expect(await streak()).toBe(0);
    await solvedOn("2026-12-21");
    await solvedOn("2026-12-22");
    await solvedOn("2026-12-22");
    // Today has no activity yet, so yesterday keeps the streak alive.
    expect(await streak()).toBe(2);
    await add({ status: "attempted" });
    expect(await streak()).toBe(3);
    expect(await streak("2026-12-24")).toBe(3);
    expect(await streak("2026-12-25")).toBe(0);
  });

  it("lists recent activity once per problem, and started roadmaps", async () => {
    await add({ status: "solved", title: "Done" });
    await add({ title: "Waiting" });
    const [grind] = await listRoadmaps(db, alice, { search: "Grind 75" });
    await startRoadmap(db, alice, grind.id);
    const [twoSum] = await searchProblems(db, alice, "Two Sum");
    await setProblemStatus(db, alice, twoSum.id, "solved", TODAY);

    const { recent, roadmaps } = await getDashboard(db, alice, TODAY);
    expect(recent.map(({ kind, title }) => [kind, title])).toEqual([
      ["solved", "Two Sum"],
      ["added", "Waiting"],
      ["solved", "Done"],
    ]);
    expect(roadmaps).toMatchObject([{ title: "Grind 75", solved: 1 }]);
  });
});

describe("profile", () => {
  it("starts with defaults and saves changes for one user only", async () => {
    const other = await createUser(db);
    await setInitialTimeZone(db, alice, "Asia/Kolkata");
    expect(await getProfile(db, alice)).toMatchObject({
      timeZone: "Asia/Kolkata",
      dailyTarget: 2,
      theme: "system",
    });
    await updateTheme(db, alice, "dark");
    await updateProfile(db, alice, {
      name: "Alice",
      image: null,
      college: "BIT",
      graduationYear: 2028,
      dailyTarget: 5,
      timeZone: "Europe/Paris",
    });
    expect(await getProfile(db, alice)).toMatchObject({
      college: "BIT",
      graduationYear: 2028,
      dailyTarget: 5,
      timeZone: "Europe/Paris",
      theme: "dark",
    });
    expect(await getProfile(db, other)).toMatchObject({
      college: null,
      timeZone: "UTC",
    });
  });
});
