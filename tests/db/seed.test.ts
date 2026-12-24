import { count, eq, isNull } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { problems, roadmapProblems, roadmaps } from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";

import { seedReferenceData } from "../../scripts/seed/seed";
import { createTestDatabase } from "./database";

let db: Database;
let close: () => Promise<void>;

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
  await seedReferenceData(db);
});
afterAll(() => close());

const sizes = async () =>
  Object.fromEntries(
    (
      await db
        .select({ slug: roadmaps.slug, size: count(roadmapProblems.problemId) })
        .from(roadmaps)
        .leftJoin(roadmapProblems, eq(roadmapProblems.roadmapId, roadmaps.id))
        .groupBy(roadmaps.id)
    ).map(({ slug, size }) => [slug, size]),
  );

describe("seedReferenceData", () => {
  it("loads complete lists, and leaves unverified ones empty", async () => {
    expect(await sizes()).toEqual({
      "striver-a2z": 0,
      "striver-sde-sheet": 0,
      "striver-75": 0,
      "neetcode-150": 150,
      "blind-75": 75,
      "love-babbar-450": 0,
      "grind-75": 75,
      "leetcode-top-interview-150": 0,
    });
  });

  it("shares one master record between roadmaps, and can run twice", async () => {
    const before = await db
      .select({ id: problems.id, urlKey: problems.urlKey })
      .from(problems)
      .where(isNull(problems.ownerId));
    expect(new Set(before.map(({ urlKey }) => urlKey)).size).toBe(167);

    const first = await sizes();
    await seedReferenceData(db);
    const after = await db
      .select({ id: problems.id, urlKey: problems.urlKey })
      .from(problems)
      .where(isNull(problems.ownerId));
    expect(new Set(after.map(({ id }) => id))).toEqual(
      new Set(before.map(({ id }) => id)),
    );
    expect(await sizes()).toEqual(first);
  });
});
