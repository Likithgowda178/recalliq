import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { parseProblemListParams } from "@/features/problems/list-params";
import { trackingSchema } from "@/features/problems/schema";
import {
  createProblem,
  deleteProblem,
  getProblem,
  listProblems,
  searchProblems,
  setProblemStatus,
  updateProblem,
  updateTracking,
} from "@/features/problems/service";
import { listRevisions } from "@/features/revision/service";
import { problems, userProblems } from "@/lib/db/schema";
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

const list = (userId: string, params: Record<string, string> = {}) =>
  listProblems(db, userId, parseProblemListParams(params));

async function add(
  userId: string,
  values: Parameters<typeof problemInput>[1] = {},
  allowSimilar = false,
) {
  const result = await createProblem(
    db,
    userId,
    problemInput(topic.arrays, values),
    TODAY,
    allowSimilar,
  );
  if (result.kind !== "created") throw new Error("Expected a new problem");
  return result.problemId;
}

describe("create, edit and delete", () => {
  it("stores every field and reads it back", async () => {
    const id = await add(alice, {
      title: "  Chef and Arrays ",
      url: "https://www.codechef.com/problems/ABC",
      platform: "codechef",
      difficulty: "hard",
      topicIds: [topic.graphs, topic.arrays],
      status: "solved",
      solvedOn: "2026-12-20",
      reviseOn: "2026-12-27",
      timeComplexity: "O(n)",
      spaceComplexity: "O(1)",
      remarks: "Watch the last index.",
    });
    expect(await getProblem(db, alice, id)).toMatchObject({
      title: "Chef and Arrays",
      platform: "codechef",
      difficulty: "hard",
      status: "solved",
      solvedOn: "2026-12-20",
      reviseOn: "2026-12-27",
      timeComplexity: "O(n)",
      remarks: "Watch the last index.",
      isOwn: true,
      isTracked: true,
      topics: [{ slug: "arrays" }, { slug: "graphs" }],
    });
  });

  it("edits the problem and its topics", async () => {
    const id = await add(alice);
    await updateProblem(
      db,
      alice,
      id,
      problemInput(topic.trees, { title: "Renamed", difficulty: "medium" }),
      TODAY,
    );
    expect(await getProblem(db, alice, id)).toMatchObject({
      title: "Renamed",
      difficulty: "medium",
      topics: [{ slug: "trees" }],
    });
  });

  it("deletes the user's own problem completely", async () => {
    const id = await add(alice);
    await deleteProblem(db, alice, id);
    expect(await getProblem(db, alice, id)).toBeNull();
    expect(await db.select().from(problems).where(eq(problems.id, id))).toEqual(
      [],
    );
  });

  it("rejects dates that make no sense", async () => {
    await expect(
      add(alice, { status: "solved", solvedOn: "2026-12-24" }),
    ).rejects.toThrow("future");
    await expect(
      add(alice, {
        status: "solved",
        solvedOn: "2026-12-20",
        reviseOn: "2026-12-19",
      }),
    ).rejects.toThrow("before the date solved");
  });

  it("saves nothing when part of the input is wrong", async () => {
    await expect(
      add(alice, { topicIds: ["00000000-0000-4000-8000-000000000000"] }),
    ).rejects.toThrow("Choose topics");
    expect((await list(alice)).trackedTotal).toBe(0);
  });
});

describe("status", () => {
  it("sets and clears the matching dates", async () => {
    const id = await add(alice);
    const dates = async () => {
      const found = await getProblem(db, alice, id);
      return [found?.status, found?.attemptedOn, found?.solvedOn];
    };
    await setProblemStatus(db, alice, id, "attempted", "2026-12-20");
    expect(await dates()).toEqual(["attempted", "2026-12-20", null]);
    await setProblemStatus(db, alice, id, "solved", TODAY);
    expect(await dates()).toEqual(["solved", "2026-12-20", TODAY]);
    await setProblemStatus(db, alice, id, "solved", "2026-12-25");
    expect(await dates()).toEqual(["solved", "2026-12-20", TODAY]);
    await setProblemStatus(db, alice, id, "not_started", TODAY);
    expect(await dates()).toEqual(["not_started", null, null]);
  });

  it("lists revisions by due date and drops them when unsolved", async () => {
    const due = await add(alice, {
      title: "Due",
      status: "solved",
      solvedOn: "2026-12-01",
      reviseOn: "2026-12-10",
    });
    await add(alice, {
      title: "Later",
      status: "solved",
      reviseOn: "2026-12-30",
    });
    const titles = async (when: "due" | "upcoming") =>
      (await listRevisions(db, alice, TODAY, when)).items.map(
        ({ title }) => title,
      );
    expect(await titles("due")).toEqual(["Due"]);
    expect(await titles("upcoming")).toEqual(["Later"]);
    await setProblemStatus(db, alice, due, "attempted", TODAY);
    expect(await titles("due")).toEqual([]);
  });
});

describe("duplicate detection", () => {
  const twoSum = {
    title: "Two Sum",
    platform: "leetcode" as const,
    url: "https://leetcode.com/problems/two-sum/description/?envType=x",
  };

  it("tracks the catalogue record instead of copying it", async () => {
    const id = await add(alice, twoSum);
    expect(await getProblem(db, alice, id)).toMatchObject({
      isOwn: false,
      isTracked: true,
    });
    // A second user shares the master record, with their own progress.
    expect(await add(bob, { ...twoSum, status: "solved" })).toBe(id);
    expect((await getProblem(db, alice, id))?.status).toBe("not_started");
  });

  it("refuses the same link twice, whatever its spelling", async () => {
    await add(alice, twoSum);
    const again = await createProblem(
      db,
      alice,
      problemInput(topic.arrays, {
        ...twoSum,
        title: "Another name",
        url: "http://www.leetcode.com/problems/Two-Sum",
      }),
      TODAY,
      true,
    );
    expect(again).toMatchObject({ kind: "duplicate", exact: true });
  });

  it("asks about a similar title, then allows it", async () => {
    await add(alice, { title: "Max Sub-Array" });
    const input = problemInput(topic.arrays, { title: "max sub array" });
    expect(await createProblem(db, alice, input, TODAY)).toMatchObject({
      kind: "duplicate",
      exact: false,
      problem: { title: "Max Sub-Array", isTracked: true },
    });
    expect(await createProblem(db, alice, input, TODAY, true)).toMatchObject({
      kind: "created",
    });
  });

  it("stops an edit from taking another problem's link", async () => {
    await add(alice, { title: "A", url: "https://example.com/a" });
    const id = await add(alice, { title: "B", url: "https://example.com/b" });
    await expect(
      updateProblem(
        db,
        alice,
        id,
        problemInput(topic.arrays, {
          title: "B",
          url: "https://example.com/a/",
        }),
        TODAY,
      ),
    ).rejects.toThrow("already uses this link: A");
  });
});

describe("search, filters, sorting and pages", () => {
  beforeEach(async () => {
    await add(alice, {
      title: "Zebra 100%",
      difficulty: "easy",
      platform: "codeforces",
      status: "solved",
    });
    await add(alice, {
      title: "apple",
      difficulty: "hard",
      topicIds: [topic.graphs],
      status: "attempted",
    });
    await add(alice, {
      title: "Mango",
      difficulty: "medium",
      topicIds: [topic.graphs, topic.trees],
    });
  });
  const titles = async (params: Record<string, string>) =>
    (await list(alice, params)).items.map(({ title }) => title);

  it("searches titles, treating wildcards as text", async () => {
    expect(await titles({ q: " APP " })).toEqual(["apple"]);
    expect(await titles({ q: "%" })).toEqual(["Zebra 100%"]);
    expect(await titles({ q: "_" })).toEqual([]);
  });

  it("filters by each field and combines them", async () => {
    expect(await titles({ platform: "codeforces" })).toEqual(["Zebra 100%"]);
    expect(await titles({ status: "attempted" })).toEqual(["apple"]);
    expect(await titles({ topic: "graphs", sort: "title" })).toEqual([
      "apple",
      "Mango",
    ]);
    expect(await titles({ topic: "graphs,trees", sort: "title" })).toEqual([
      "apple",
      "Mango",
    ]);
    expect(await titles({ topic: "graphs", difficulty: "medium" })).toEqual([
      "Mango",
    ]);
    expect(await titles({ difficulty: "bogus" })).toHaveLength(3);
  });

  it("sorts by name without case, and by natural order", async () => {
    expect(await titles({ sort: "title" })).toEqual([
      "apple",
      "Mango",
      "Zebra 100%",
    ]);
    expect(await titles({ sort: "-difficulty" })).toEqual([
      "apple",
      "Mango",
      "Zebra 100%",
    ]);
    expect(await titles({ sort: "status" })).toEqual([
      "Mango",
      "apple",
      "Zebra 100%",
    ]);
  });

  it("pages through results and corrects a page that is too high", async () => {
    for (let index = 0; index < 20; index += 1) {
      await add(alice, { title: `Extra ${index}` });
    }
    const first = await list(alice);
    const second = await list(alice, { page: "2" });
    expect([first.items.length, second.items.length, first.total]).toEqual([
      20, 3, 23,
    ]);
    const ids = [...first.items, ...second.items].map(({ id }) => id);
    expect(new Set(ids).size).toBe(23);
    expect((await list(alice, { page: "99" })).page).toBe(2);
  });
});

describe("user isolation", () => {
  it("hides one user's problem from another everywhere", async () => {
    const id = await add(alice, { title: "Alice secret" });
    const input = problemInput(topic.arrays, { title: "Taken over" });
    const tracking = trackingSchema.parse({
      status: "solved",
      solvedOn: "",
      reviseOn: "",
      patternId: "",
      timeComplexity: "",
      spaceComplexity: "",
      remarks: "",
    });

    expect(await getProblem(db, bob, id)).toBeNull();
    expect((await list(bob)).items).toEqual([]);
    expect(await searchProblems(db, bob, "Alice secret")).toEqual([]);
    for (const attempt of [
      () => updateProblem(db, bob, id, input, TODAY),
      () => deleteProblem(db, bob, id),
      () => setProblemStatus(db, bob, id, "solved", TODAY),
      () => updateTracking(db, bob, id, tracking, TODAY),
    ]) {
      await expect(attempt()).rejects.toThrow("no longer exists");
    }
    expect((await getProblem(db, alice, id))?.title).toBe("Alice secret");
  });

  it("lets both users add the same private link", async () => {
    const values = { title: "Same", url: "https://example.com/same" };
    expect(await add(alice, values)).not.toBe(await add(bob, values));
  });

  it("protects the catalogue, and removes only the user's own record", async () => {
    const [{ id }] = await searchProblems(db, alice, "Two Sum");
    await setProblemStatus(db, alice, id, "solved", TODAY);
    await setProblemStatus(db, bob, id, "attempted", TODAY);
    await expect(
      updateProblem(db, alice, id, problemInput(topic.arrays), TODAY),
    ).rejects.toThrow("cannot be changed");

    await deleteProblem(db, alice, id);
    expect(await getProblem(db, alice, id)).toMatchObject({
      isTracked: false,
      status: "not_started",
    });
    const rows = await db
      .select({ userId: userProblems.userId })
      .from(userProblems)
      .where(eq(userProblems.problemId, id));
    const users = rows.map(({ userId }) => userId);
    expect(users).toContain(bob);
    expect(users).not.toContain(alice);
  });
});
