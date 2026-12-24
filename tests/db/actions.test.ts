import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { z } from "zod";

import { isWithinLimit, limits } from "@/lib/actions/rate-limit";
import { UserFacingError } from "@/lib/actions/result";
import { runUserAction } from "@/lib/actions/run-user-action";
import type { Database } from "@/lib/db/types";

import { createTestDatabase, createUser } from "./database";

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  getDb: vi.fn(),
  revalidatePath: vi.fn(),
}));
vi.mock("@/lib/auth/session", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/db", () => ({ getDb: mocks.getDb }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

const schema = z.object({ title: z.string().min(1, "Enter a title.") });
let db: Database;
let close: () => Promise<void>;
let userId: string;

beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
  mocks.getDb.mockReturnValue(db);
});
afterAll(() => close());
beforeEach(async () => {
  userId = await createUser(db);
  mocks.getCurrentUser.mockResolvedValue({ id: userId });
});

it("runs only for a signed-in user, with the id from the session", async () => {
  const handler = vi.fn(async (context: { userId: string }) => context.userId);
  // An id in the input is dropped.
  const input = { title: "x", userId: "somebody-else" };
  expect(await runUserAction(schema, input, handler)).toEqual({
    ok: true,
    data: userId,
  });
  expect(handler.mock.lastCall).toEqual([{ db, userId }, { title: "x" }]);

  mocks.getCurrentUser.mockResolvedValue(null);
  handler.mockClear();
  expect(await runUserAction(schema, input, handler)).toMatchObject({
    ok: false,
  });
  expect(handler).not.toHaveBeenCalled();
});

it("checks input first, and explains only errors made for users", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const handler = vi.fn();
  expect(await runUserAction(schema, { title: "" }, handler)).toEqual({
    ok: false,
    error: "Enter a title.",
  });
  expect(handler).not.toHaveBeenCalled();

  handler.mockRejectedValueOnce(new UserFacingError("Already used."));
  expect(await runUserAction(schema, { title: "x" }, handler)).toEqual({
    ok: false,
    error: "Already used.",
  });
  handler.mockRejectedValueOnce(new Error("host 10.0.0.1 refused"));
  expect(await runUserAction(schema, { title: "x" }, handler)).toEqual({
    ok: false,
    error: "Something went wrong. Try again.",
  });
  log.mockRestore();
});

it("limits each user, counts requests sent together, and starts over", async () => {
  const now = Date.now();
  const { max, seconds } = limits.transfer;
  const results = await Promise.all(
    Array.from({ length: max + 3 }, () =>
      isWithinLimit(db, userId, "transfer", now),
    ),
  );
  expect(results.filter(Boolean)).toHaveLength(max);
  expect(await isWithinLimit(db, userId, "action", now)).toBe(true);
  expect(await isWithinLimit(db, await createUser(db), "transfer", now)).toBe(
    true,
  );

  const handler = vi.fn();
  expect(
    await runUserAction(schema, { title: "x" }, handler, { limit: "transfer" }),
  ).toMatchObject({ error: "Too many requests. Try again in a minute." });
  expect(handler).not.toHaveBeenCalled();
  expect(
    await isWithinLimit(db, userId, "transfer", now + seconds * 1000 + 1),
  ).toBe(true);
});
