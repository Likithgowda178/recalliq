import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  createProblem,
  deleteProblem,
  searchProblems,
  setProblemStatus,
} from "@/features/problems/service";
import {
  createRoadmap,
  deleteRoadmap,
  getRoadmap,
  listRoadmaps,
  startRoadmap,
  stopRoadmap,
  updateRoadmap,
} from "@/features/roadmaps/service";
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

const find = async (userId: string, title: string) => {
  const found = (await listRoadmaps(db, userId, { search: title })).find(
    (roadmap) => roadmap.title === title,
  );
  if (!found) throw new Error(`Missing roadmap: ${title}`);
  return found;
};

const problemIds = async (search: string, limit: number) =>
  (await searchProblems(db, alice, search, limit)).map(({ id }) => id);

describe("curated roadmaps", () => {
  it("filters by category and search", async () => {
    const titles = async (options: Parameters<typeof listRoadmaps>[2]) =>
      (await listRoadmaps(db, alice, options)).map(({ title }) => title);
    expect(await titles({})).toHaveLength(8);
    expect(await titles({ category: "quick_prep" })).toEqual([
      "Blind 75",
      "Grind 75",
      // Its problem list is not included, so it comes last.
      "Striver 75",
    ]);
    expect(await titles({ search: "neetcode 150" })).toEqual(["NeetCode 150"]);
    expect(await titles({ category: "custom" })).toEqual([]);
  });

  it("counts progress across roadmaps that share a problem", async () => {
    const [{ id }] = await searchProblems(db, alice, "Two Sum");
    await setProblemStatus(db, alice, id, "solved", TODAY);
    for (const title of ["NeetCode 150", "Blind 75", "Grind 75"]) {
      expect((await find(alice, title)).solved).toBe(1);
      expect((await find(bob, title)).solved).toBe(0);
    }
  });

  it("resumes at the first unsolved problem, in order", async () => {
    const { id } = await find(alice, "Grind 75");
    const before = await getRoadmap(db, alice, id);
    expect(before?.sections[0].title).toBe("Week 1");
    expect(before?.next?.title).toBe("Two Sum");
    await setProblemStatus(db, alice, before!.next!.id, "solved", TODAY);
    const after = await getRoadmap(db, alice, id);
    expect(after?.next?.title).toBe("Valid Parentheses");
    expect([after?.solved, after?.total]).toEqual([1, 75]);
  });

  it("starts and stops without touching progress", async () => {
    const { id } = await find(alice, "Blind 75");
    await startRoadmap(db, alice, id);
    await startRoadmap(db, alice, id);
    expect(await listRoadmaps(db, alice, { startedOnly: true })).toHaveLength(
      1,
    );
    expect(await listRoadmaps(db, bob, { startedOnly: true })).toEqual([]);
    await stopRoadmap(db, alice, id);
    expect(await listRoadmaps(db, alice, { startedOnly: true })).toEqual([]);
  });

  it("cannot be edited or deleted", async () => {
    const { id } = await find(alice, "Blind 75");
    await expect(deleteRoadmap(db, alice, id)).rejects.toThrow();
    await expect(
      updateRoadmap(db, alice, id, {
        title: "Mine now",
        description: null,
        sections: [{ title: "A", problemIds: [] }],
      }),
    ).rejects.toThrow();
    expect((await getRoadmap(db, alice, id))?.total).toBe(75);
  });
});

describe("custom roadmaps", () => {
  it("creates, edits and deletes", async () => {
    const [a, b, c] = await problemIds("tree", 3);
    const { roadmapId } = await createRoadmap(db, alice, {
      title: "Trees first",
      description: null,
      sections: [
        { title: "Start", problemIds: [b, a] },
        { title: "Then", problemIds: [c] },
      ],
    });
    const created = await getRoadmap(db, alice, roadmapId);
    expect(created).toMatchObject({
      isOwn: true,
      category: "custom",
      total: 3,
    });
    expect(created?.startedAt).toBeInstanceOf(Date);
    expect(
      created?.sections.map((section) => section.problems.map(({ id }) => id)),
    ).toEqual([[b, a], [c]]);

    await updateRoadmap(db, alice, roadmapId, {
      title: "Only one",
      description: "Shorter",
      sections: [{ title: "Final", problemIds: [c] }],
    });
    expect(await getRoadmap(db, alice, roadmapId)).toMatchObject({
      title: "Only one",
      total: 1,
      sections: [{ title: "Final" }],
    });

    await deleteRoadmap(db, alice, roadmapId);
    expect(await getRoadmap(db, alice, roadmapId)).toBeNull();
    // Master records outlive the roadmap.
    expect(await problemIds("tree", 3)).toEqual([a, b, c]);
  });

  it("belongs to one user", async () => {
    const { roadmapId } = await createRoadmap(db, alice, {
      title: "Private",
      description: null,
      sections: [{ title: "A", problemIds: [] }],
    });
    expect(await getRoadmap(db, bob, roadmapId)).toBeNull();
    expect(await listRoadmaps(db, bob, { category: "custom" })).toEqual([]);
    for (const attempt of [
      () => deleteRoadmap(db, bob, roadmapId),
      () => startRoadmap(db, bob, roadmapId),
      () =>
        updateRoadmap(db, bob, roadmapId, {
          title: "x",
          description: null,
          sections: [{ title: "A", problemIds: [] }],
        }),
    ]) {
      await expect(attempt()).rejects.toThrow("no longer exists");
    }
  });

  it("refuses another user's problem and saves nothing", async () => {
    const result = await createProblem(
      db,
      bob,
      problemInput(topic.arrays, { title: "Bob's own" }),
      TODAY,
    );
    if (result.kind !== "created") throw new Error("Expected a new problem");
    await expect(
      createRoadmap(db, alice, {
        title: "Sneaky",
        description: null,
        sections: [{ title: "A", problemIds: [result.problemId] }],
      }),
    ).rejects.toThrow("no longer exists");
    expect(await listRoadmaps(db, alice, { category: "custom" })).toEqual([]);
  });

  it("drops a problem that its owner deletes", async () => {
    const result = await createProblem(
      db,
      alice,
      problemInput(topic.arrays, { title: "Short-lived" }),
      TODAY,
    );
    if (result.kind !== "created") throw new Error("Expected a new problem");
    const { roadmapId } = await createRoadmap(db, alice, {
      title: "With mine",
      description: null,
      sections: [{ title: "A", problemIds: [result.problemId] }],
    });
    await deleteProblem(db, alice, result.problemId);
    expect((await getRoadmap(db, alice, roadmapId))?.total).toBe(0);
  });
});
