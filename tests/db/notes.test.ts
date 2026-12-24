import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { noteSchema, type NoteFormValues } from "@/features/notes/schema";
import {
  createNote,
  deleteNote,
  getNote,
  listNotes,
  listTags,
  setNoteFavorite,
  updateNote,
} from "@/features/notes/service";
import {
  createProblem,
  deleteProblem,
  searchProblems,
} from "@/features/problems/service";
import type { Database } from "@/lib/db/types";

import { seedReferenceData } from "../../scripts/seed/seed";
import {
  createTestDatabase,
  createUser,
  problemInput,
  topicIdsBySlug,
} from "./database";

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

const input = (values: Partial<NoteFormValues> = {}) =>
  noteSchema.parse({
    title: "Note",
    content: "",
    problemId: "",
    topicId: "",
    tags: "",
    isFavorite: false,
    ...values,
  });
const add = async (userId: string, values?: Partial<NoteFormValues>) =>
  (await createNote(db, userId, input(values))).noteId;

describe("personal notes", () => {
  it("creates, edits and deletes a standalone note", async () => {
    const content = "# Idea\n\n```ts\nconst a = 1;\n```\n";
    const id = await add(alice, {
      title: "Sorting",
      content,
      tags: "One, #two",
    });
    expect(await getNote(db, alice, id)).toMatchObject({
      title: "Sorting",
      content,
      tags: ["one", "two"],
      problemId: null,
    });
    await updateNote(db, alice, id, input({ title: "Changed", tags: "" }));
    expect(await getNote(db, alice, id)).toMatchObject({
      title: "Changed",
      tags: [],
    });
    await deleteNote(db, alice, id);
    expect(await getNote(db, alice, id)).toBeNull();
  });

  it("links to a problem and outlives it", async () => {
    const problem = await createProblem(
      db,
      alice,
      problemInput(topic.arrays, { title: "Linked" }),
      "2026-12-23",
    );
    if (problem.kind !== "created") throw new Error("Expected a new problem");
    const { problemId } = problem;
    const id = await add(alice, { problemId, content: "Keep me" });
    expect((await listNotes(db, alice, { problemId })).total).toBe(1);

    await deleteProblem(db, alice, problemId);
    expect(await getNote(db, alice, id)).toMatchObject({
      problemId: null,
      content: "Keep me",
    });
  });

  it("finds notes by text, tag, topic and favourite", async () => {
    const a = await add(alice, {
      title: "Window",
      content: "shrink from the LEFT",
      tags: "array, trick",
      topicId: topic["sliding-window"],
    });
    const b = await add(alice, { title: "Heap", tags: "trick" });
    const ids = async (filters: Parameters<typeof listNotes>[2]) =>
      (await listNotes(db, alice, filters)).items.map(({ id }) => id).sort();

    expect(await ids({ search: "left" })).toEqual([a]);
    expect(await ids({ search: "heap" })).toEqual([b]);
    expect(await ids({ tag: "trick" })).toEqual([a, b].sort());
    expect(await ids({ tag: "tri" })).toEqual([]);
    expect(await ids({ topic: "sliding-window" })).toEqual([a]);
    await setNoteFavorite(db, alice, b, true);
    expect(await ids({ favoritesOnly: true })).toEqual([b]);
    expect(await listTags(db, alice)).toEqual([
      { tag: "trick", uses: 2 },
      { tag: "array", uses: 1 },
    ]);
  });

  it("keeps the edit time when a note becomes a favourite", async () => {
    const id = await add(alice);
    const before = await getNote(db, alice, id);
    await setNoteFavorite(db, alice, id, true);
    const after = await getNote(db, alice, id);
    expect(after?.isFavorite).toBe(true);
    expect(after?.updatedAt).toEqual(before?.updatedAt);
  });

  it("belongs to one user", async () => {
    const id = await add(alice, { title: "Private", tags: "secret" });
    expect(await getNote(db, bob, id)).toBeNull();
    expect((await listNotes(db, bob)).total).toBe(0);
    expect(await listTags(db, bob)).toEqual([]);
    for (const attempt of [
      () => updateNote(db, bob, id, input({ title: "Mine" })),
      () => deleteNote(db, bob, id),
      () => setNoteFavorite(db, bob, id, true),
    ]) {
      await expect(attempt()).rejects.toThrow("no longer exists");
    }
    expect((await getNote(db, alice, id))?.title).toBe("Private");
  });

  it("cannot point at another user's problem", async () => {
    const problem = await createProblem(
      db,
      bob,
      problemInput(topic.arrays, { title: "Bob's" }),
      "2026-12-23",
    );
    if (problem.kind !== "created") throw new Error("Expected a new problem");
    await expect(add(alice, { problemId: problem.problemId })).rejects.toThrow(
      "no longer exists",
    );
    const [shared] = await searchProblems(db, alice, "Two Sum");
    await expect(add(alice, { problemId: shared.id })).resolves.toBeDefined();
  });
});
