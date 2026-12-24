import { eq } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  DAILY_LIMIT,
  HOURLY_LIMIT,
  STALE_AFTER_MS,
} from "@/features/ai-revision/limits";
import {
  getAiConfig,
  requestNote,
  type AiConfig,
} from "@/features/ai-revision/openai";
import {
  deleteAiNote,
  getAiNote,
  getLatestGeneration,
  getUsage,
  listAiNotes,
  listVersions,
  runGeneration,
  saveAiNote,
  startGeneration,
  updateAiNote,
} from "@/features/ai-revision/service";
import { getDashboard } from "@/features/dashboard/service";
import { createNote, getNote, listNotes } from "@/features/notes/service";
import {
  createProblem,
  deleteProblem,
  getProblem,
  listProblems,
} from "@/features/problems/service";
import { parseProblemListParams } from "@/features/problems/list-params";
import {
  completeRevision,
  getAnswers,
  listHistory,
} from "@/features/revision/service";
import {
  aiGenerations,
  aiRevisionNotes,
  problems,
  user,
} from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";

import { seedReferenceData } from "../../scripts/seed/seed";
import { exampleNote, startOpenAiMock } from "../mocks/openai";
import {
  createTestDatabase,
  createUser,
  problemInput,
  topicIdsBySlug,
} from "./database";

const TODAY = "2026-12-24";
const config: AiConfig = {
  apiKey: "test-key",
  model: "test-model",
  provider: "openai",
};
let db: Database;
let close: () => Promise<void>;
let topic: Record<string, string>;
let mock: Awaited<ReturnType<typeof startOpenAiMock>>;
let alice: string;
let bob: string;

beforeAll(async () => {
  mock = await startOpenAiMock();
  vi.stubEnv("OPENAI_BASE_URL", mock.url);
  ({ db, close } = await createTestDatabase());
  await seedReferenceData(db);
  topic = await topicIdsBySlug(db);
});
afterAll(async () => {
  await close();
  await mock.close();
  vi.unstubAllEnvs();
});
beforeEach(async () => {
  alice = await createUser(db);
  bob = await createUser(db);
  // The limit for the whole app must not depend on earlier tests.
  await db.delete(aiGenerations);
  mock.received.length = 0;
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

async function addProblem(title = "Pair sum", userId = alice, values = {}) {
  const result = await createProblem(
    db,
    userId,
    problemInput(topic.arrays, { title, ...values }),
    TODAY,
    true,
  );
  if (result.kind !== "created") throw new Error("Not created");
  return result.problemId;
}

const input = (problemId: string, values = {}) => ({
  problemId,
  statement: "",
  constraints: "",
  approach: "",
  includeObservations: false,
  ...values,
});

async function generate(problemId: string, values = {}, userId = alice) {
  const { generationId } = await startGeneration(
    db,
    userId,
    problemId,
    config.model,
  );
  await runGeneration(
    db,
    userId,
    generationId,
    input(problemId, values),
    config,
    requestNote,
  );
  return (await getLatestGeneration(db, userId))!;
}

const statuses = async (problemId: string, userId = alice) =>
  (await listVersions(db, userId, problemId)).map(({ status }) => status);

describe("generating", () => {
  it("makes a draft from a checked answer and records its use", async () => {
    const problemId = await addProblem();
    const generation = await generate(problemId, {
      statement: "Find a pair.",
      approach: "Two loops",
    });
    expect(generation).toMatchObject({ status: "succeeded", message: null });

    const note = await getAiNote(db, alice, generation.noteId!);
    expect(note).toMatchObject({
      status: "draft",
      title: "Pair sum",
      problemId,
      aiModel: "test-model",
      editedAt: null,
      content: exampleNote,
    });
    const [usage] = await db.select().from(aiGenerations);
    expect(usage).toMatchObject({ inputTokens: 900, outputTokens: 1200 });

    const [request] = mock.received;
    expect(JSON.parse(request.input!)).toMatchObject({
      title: "Pair sum",
      statement: "Find a pair.",
      userApproach: "Two loops",
    });
    // The user id is only sent as a hash.
    expect(JSON.stringify(request)).not.toContain(alice);
  });

  it("sends personal notes only when asked, and never changes them", async () => {
    const problemId = await addProblem("Mine", alice, { remarks: "My remark" });
    const { noteId } = await createNote(db, alice, {
      title: "My note",
      content: "My own words",
      problemId,
      topicId: null,
      tags: ["mine"],
      isFavorite: true,
    });
    await createNote(db, bob, {
      title: "Other",
      content: "Words of Bob",
      problemId: null,
      topicId: null,
      tags: [],
      isFavorite: false,
    });
    const before = await getNote(db, alice, noteId);

    await generate(problemId);
    expect(mock.received[0].input).not.toMatch(/My own words|My remark/);
    const { noteId: aiNoteId } = await generate(problemId, {
      includeObservations: true,
    });
    expect(mock.received[1].input).toMatch(/My remark[\s\S]*My own words/);
    expect(mock.received[1].input).not.toContain("Bob");

    await saveAiNote(db, alice, aiNoteId!);
    await updateAiNote(db, alice, aiNoteId!, {
      ...exampleNote,
      intuition: "Changed",
    });
    await deleteAiNote(db, alice, aiNoteId!);
    expect(await getNote(db, alice, noteId)).toEqual(before);
    expect((await listNotes(db, alice)).total).toBe(1);
  });

  it("adds a catalogue problem to the user's list", async () => {
    const [{ id }] = await db
      .select({ id: problems.id })
      .from(problems)
      .where(eq(problems.title, "Two Sum"));
    await generate(id);
    expect(await getProblem(db, alice, id)).toMatchObject({
      isTracked: true,
      status: "not_started",
    });
    const list = await listProblems(db, alice, parseProblemListParams({}));
    expect(list.total).toBe(1);
  });

  it.each([
    ["mock-outage", "could not be reached"],
    ["mock-busy", "could not be reached"],
    ["mock-bad-key", "refused the settings"],
    ["mock-quota", "refused the settings"],
    ["mock-refusal", "declined"],
    ["mock-malformed", "wrong form"],
    ["mock-empty-part", "wrong form"],
    ["mock-cut-off", "too long"],
  ])("explains %s and keeps no part of the answer", async (title, words) => {
    const problemId = await addProblem(title);
    const generation = await generate(problemId);
    expect(generation).toMatchObject({ status: "failed", noteId: null });
    expect(generation.message).toContain(words);
    expect(generation.message).not.toMatch(/RAW|SECRET/);
    expect(await statuses(problemId)).toEqual([]);

    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(logged).not.toMatch(/RAW|SECRET|test-key/);
  });

  it("gives up when nothing answers", async () => {
    vi.stubEnv("OPENAI_BASE_URL", "http://127.0.0.1:9/v1");
    const generation = await generate(await addProblem());
    vi.stubEnv("OPENAI_BASE_URL", mock.url);
    expect(generation.message).toContain("could not be reached");
  });

  it("is off without a key or a model", () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("OPENAI_MODEL", "some-model");
    expect(getAiConfig()).toBeNull();
    vi.stubEnv("OPENAI_API_KEY", "key");
    expect(getAiConfig()).toEqual({
      apiKey: "key",
      model: "some-model",
      provider: "openai",
    });
    vi.stubEnv("OPENAI_MODEL", " ");
    expect(getAiConfig()).toBeNull();
  });
});

describe("OpenAI's open model at Groq", () => {
  beforeEach(() => {
    vi.stubEnv("GROQ_API_KEY", "free-key");
    vi.stubEnv("GROQ_BASE_URL", mock.url);
  });
  afterEach(() => {
    vi.stubEnv("GROQ_API_KEY", "");
    vi.stubEnv("GROQ_BASE_URL", "");
  });

  it("is used in place of OpenAI, even when there is a paid key", async () => {
    vi.stubEnv("OPENAI_API_KEY", "paid-key");
    vi.stubEnv("OPENAI_MODEL", "paid-model");
    const groq = getAiConfig()!;
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.stubEnv("OPENAI_MODEL", "");
    expect(groq).toEqual({
      apiKey: "free-key",
      model: "openai/gpt-oss-120b",
      provider: "groq",
    });

    const result = await requestNote(groq, "Pair sum", alice);
    expect(result).toMatchObject({ ok: true, content: exampleNote });
  });

  it("stays inside the free plan's tokens for one minute", async () => {
    await requestNote(getAiConfig()!, "Pair sum", alice);
    await requestNote(getAiConfig()!, "x".repeat(3500), alice);
    const [short, long] = mock.received.map(
      ({ max_output_tokens }) => max_output_tokens!,
    );
    expect(short).toBeLessThan(7000);
    expect(short).toBeGreaterThan(4000);
    expect(short - long).toBeGreaterThan(900);
  });

  it.each([
    ["mock-schema", "invalid"],
    ["mock-too-large", "too_long"],
    ["mock-bad-key", "configuration"],
  ])("explains %s", async (title, failure) => {
    const result = await requestNote(getAiConfig()!, title, alice);
    expect(result).toMatchObject({ ok: false, failure });
  });
});

describe("limits", () => {
  const start = (problemId: string, userId = alice, now?: Date) =>
    startGeneration(db, userId, problemId, "m", now);

  it("allows one generation at a time, and frees one that was cut off", async () => {
    const problemId = await addProblem();
    const results = await Promise.allSettled([
      start(problemId),
      start(problemId),
    ]);
    expect(results.map(({ status }) => status).sort()).toEqual([
      "fulfilled",
      "rejected",
    ]);
    // Another user is not held up.
    await start(await addProblem("Bob's", bob), bob);

    const later = new Date(Date.now() + STALE_AFTER_MS + 1000);
    expect(await getLatestGeneration(db, alice, later)).toMatchObject({
      status: "failed",
      message: expect.stringContaining("too long"),
    });
    await start(problemId, alice, later);
  });

  it("ignores an answer that arrives after the generation was given up", async () => {
    const problemId = await addProblem();
    const { generationId } = await start(problemId);
    await start(problemId, alice, new Date(Date.now() + STALE_AFTER_MS + 1000));
    await runGeneration(
      db,
      alice,
      generationId,
      input(problemId),
      config,
      requestNote,
    );
    expect(await statuses(problemId)).toEqual([]);
  });

  async function use(
    userId: string,
    amount: number,
    hoursAgo: number,
    failure: "invalid" | "unavailable" = "invalid",
  ) {
    const at = new Date(Date.now() - hoursAgo * 3_600_000);
    await db.insert(aiGenerations).values(
      Array.from({ length: amount }, () => ({
        userId,
        aiModel: "m",
        status: "failed" as const,
        failure,
        startedAt: at,
        finishedAt: at,
      })),
    );
  }

  it("limits each user by the hour and by the day", async () => {
    const problemId = await addProblem();
    // Attempts that cost nothing do not count.
    await use(alice, 30, 0, "unavailable");
    await use(alice, HOURLY_LIMIT - 1, 0);
    expect((await getUsage(db, alice)).blocked).toBeNull();
    await use(alice, 1, 0);
    await expect(start(problemId)).rejects.toThrow(/in an hour/);
    expect((await getUsage(db, bob)).blocked).toBeNull();

    await db.delete(aiGenerations);
    await use(alice, DAILY_LIMIT, 25);
    expect((await getUsage(db, alice)).today).toBe(0);
    await use(alice, DAILY_LIMIT, 2);
    await expect(start(problemId)).rejects.toThrow(/last 24 hours/);
  });

  it("limits the whole app, also after an account is deleted", async () => {
    vi.stubEnv("OPENAI_DAILY_LIMIT", "2");
    await use(bob, 2, 1);
    await db.delete(user).where(eq(user.id, bob));
    const problemId = await addProblem();
    await expect(start(problemId)).rejects.toThrow(/daily limit/);
    vi.stubEnv("OPENAI_DAILY_LIMIT", "3");
    await start(problemId);
    vi.stubEnv("OPENAI_DAILY_LIMIT", "");
  });
});

describe("managing notes", () => {
  it("keeps the saved note until the new one is approved, and after that as an earlier version", async () => {
    const problemId = await addProblem();
    const first = (await generate(problemId)).noteId!;
    await saveAiNote(db, alice, first);
    await updateAiNote(db, alice, first, {
      ...exampleNote,
      intuition: "My correction",
    });

    const second = (await generate(problemId, { approach: "second try" }))
      .noteId!;
    expect(await getAiNote(db, alice, first)).toMatchObject({
      status: "saved",
      content: { intuition: "My correction" },
    });
    expect(await statuses(problemId)).toEqual(["draft", "saved"]);

    await saveAiNote(db, alice, second);
    expect(await getAiNote(db, alice, second)).toMatchObject({
      status: "saved",
      content: { keyConcept: "The second version of the concept." },
    });
    expect(await getAiNote(db, alice, first)).toMatchObject({
      status: "archived",
      content: { intuition: "My correction" },
    });
    await expect(updateAiNote(db, alice, first, exampleNote)).rejects.toThrow();

    // The earlier version can be used again.
    await saveAiNote(db, alice, first);
    expect(await statuses(problemId)).toEqual(["saved", "archived"]);
    expect((await getAiNote(db, alice, first))?.status).toBe("saved");
  });

  it("keeps the saved note when a new generation fails", async () => {
    const problemId = await addProblem();
    const first = (await generate(problemId)).noteId!;
    await saveAiNote(db, alice, first);
    await generate(problemId, { approach: "mock-malformed" });
    expect(await statuses(problemId)).toEqual(["saved"]);
  });

  it("replaces an unsaved draft and keeps the original answer after edits", async () => {
    const problemId = await addProblem();
    await generate(problemId);
    const { noteId } = await generate(problemId);
    expect(await statuses(problemId)).toEqual(["draft"]);
    await updateAiNote(db, alice, noteId!, {
      ...exampleNote,
      keyConcept: "Mine",
    });
    const [row] = await db
      .select()
      .from(aiRevisionNotes)
      .where(eq(aiRevisionNotes.id, noteId!));
    expect(row.keyConcept).toBe("Mine");
    expect(row.editedAt).not.toBeNull();
    expect(row.rawStructuredOutput).toEqual(exampleNote);
  });

  it("saves once when two approvals arrive together", async () => {
    const problemId = await addProblem();
    const { noteId } = await generate(problemId);
    await Promise.all([
      saveAiNote(db, alice, noteId!),
      saveAiNote(db, alice, noteId!),
    ]);
    expect(await statuses(problemId)).toEqual(["saved"]);
  });

  it("finds notes by title and status", async () => {
    const one = (await generate(await addProblem("Graph walk"))).noteId!;
    await generate(await addProblem("100% heap"));
    await saveAiNote(db, alice, one);
    const titles = async (filters: Parameters<typeof listAiNotes>[2]) =>
      (await listAiNotes(db, alice, filters)).items.map((n) => n.problemTitle);
    expect(await titles({ search: "graph" })).toEqual(["Graph walk"]);
    expect(await titles({ search: "%" })).toEqual(["100% heap"]);
    expect(await titles({ status: "saved" })).toEqual(["Graph walk"]);
    expect(await titles({})).toHaveLength(2);
  });

  it("outlives the problem, and goes with the account", async () => {
    const problemId = await addProblem("Short-lived");
    const { noteId } = await generate(problemId);
    await deleteProblem(db, alice, problemId);
    expect(await getAiNote(db, alice, noteId!)).toMatchObject({
      title: "Short-lived",
      problemId: null,
    });
    await saveAiNote(db, alice, noteId!);

    await db.delete(user).where(eq(user.id, alice));
    expect(
      await db
        .select()
        .from(aiRevisionNotes)
        .where(eq(aiRevisionNotes.id, noteId!)),
    ).toEqual([]);
  });
});

describe("other modules", () => {
  it("shows saved notes in Recall mode and on the dashboard, without a request", async () => {
    const problemId = await addProblem("Revised", alice, {
      status: "solved",
      solvedOn: "2026-12-20",
      reviseOn: TODAY,
    });
    const { noteId } = await generate(problemId);
    expect((await getAnswers(db, alice, problemId)).aiNote).toBeNull();
    const kinds = async () =>
      (await getDashboard(db, alice, TODAY)).recent.map(({ kind }) => kind);
    expect(await kinds()).not.toContain("ai_note");

    await saveAiNote(db, alice, noteId!);
    const requests = mock.received.length;
    expect((await getAnswers(db, alice, problemId)).aiNote).toEqual({
      id: noteId,
      quickRevision: exampleNote.quickRevision,
    });
    await completeRevision(
      db,
      alice,
      { problemId, dueOn: TODAY, confidence: "easy" },
      TODAY,
    );
    expect(await kinds()).toContain("ai_note");
    expect(mock.received).toHaveLength(requests);

    // The next note remembers the revision it came after.
    const next = await generate(problemId);
    const [row] = await db
      .select()
      .from(aiRevisionNotes)
      .where(eq(aiRevisionNotes.id, next.noteId!));
    const history = await listHistory(db, alice, { problemId });
    expect(row.revisionRecordId).toBe(history.items[0].id);
  });
});

describe("separation of users", () => {
  it("hides notes and generations from everybody else", async () => {
    const problemId = await addProblem("Private");
    const { noteId } = await generate(problemId);
    const id = noteId!;
    expect(await getAiNote(db, bob, id)).toBeNull();
    expect((await listAiNotes(db, bob)).total).toBe(0);
    expect(await listVersions(db, bob, problemId)).toEqual([]);
    expect(await getLatestGeneration(db, bob)).toBeNull();
    await expect(saveAiNote(db, bob, id)).rejects.toThrow(/no longer exists/);
    await expect(updateAiNote(db, bob, id, exampleNote)).rejects.toThrow();
    await expect(deleteAiNote(db, bob, id)).rejects.toThrow();
    await expect(startGeneration(db, bob, problemId, "m")).rejects.toThrow(
      /no longer exists/,
    );
    expect(await getAiNote(db, alice, id)).toMatchObject({ status: "draft" });
  });
});
