import { eq } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";

import { getAnalytics } from "@/features/analytics/service";
import {
  getAiNote,
  startGeneration,
  runGeneration,
  saveAiNote,
} from "@/features/ai-revision/service";
import { goalSchema } from "@/features/calendar/schema";
import {
  createGoal,
  getCurrentGoals,
  listDayRecords,
} from "@/features/calendar/service";
import { getDashboard } from "@/features/dashboard/service";
import { buildExport } from "@/features/data-transfer/export-service";
import {
  getInterviewReadiness,
  getPattern,
  getRecommendations,
} from "@/features/intelligence/service";
import { mistakeSchema } from "@/features/mistakes/schema";
import { createMistake } from "@/features/mistakes/service";
import { createNote, listNotes } from "@/features/notes/service";
import { getProblem, updateTracking } from "@/features/problems/service";
import {
  completeRevision,
  getAnswers,
  listRevisions,
} from "@/features/revision/service";
import { getRoadmap, startRoadmap } from "@/features/roadmaps/service";
import * as tables from "@/lib/db/schema";
import type { Database } from "@/lib/db/types";
import { addDays } from "@/lib/utils/dates";

import { seedReferenceData } from "../../scripts/seed/seed";
import { exampleNote } from "../mocks/openai";
import { createTestDatabase, createUser } from "./database";

const DAY = "2026-12-23";
let db: Database;
let close: () => Promise<void>;
beforeAll(async () => {
  ({ db, close } = await createTestDatabase());
  await seedReferenceData(db);
});
afterAll(() => close());

/** One problem, followed through every part of the app. */
it("carries one problem through every module", async () => {
  const alice = await createUser(db);
  const bob = await createUser(db);

  // Roadmap: the problem comes from the shared catalogue.
  const [roadmap] = await db
    .select()
    .from(tables.roadmaps)
    .where(eq(tables.roadmaps.title, "Blind 75"));
  await startRoadmap(db, alice, roadmap.id);
  const [{ id: problemId }] = await db
    .select({ id: tables.problems.id })
    .from(tables.problems)
    .where(eq(tables.problems.title, "Two Sum"));
  const solvedIn = async (userId: string) =>
    (await getRoadmap(db, userId, roadmap.id))!.sections
      .flatMap(({ problems }) => problems)
      .filter(({ status }) => status === "solved").length;
  expect(await solvedIn(alice)).toBe(0);

  await createGoal(
    db,
    alice,
    goalSchema.parse({
      kind: "solve",
      period: "day",
      day: DAY,
      target: "1",
      title: "",
      repeat: "",
    }),
    DAY,
  );

  // Tracker: solving it schedules the first revision.
  await updateTracking(
    db,
    alice,
    problemId,
    {
      status: "solved",
      solvedOn: DAY,
      reviseOn: null,
      patternId: null,
      solvedHow: "independent",
      attempts: 1,
      timeComplexity: "O(n)",
      spaceComplexity: "O(n)",
      remarks: "Look up first",
    },
    DAY,
  );
  const tracked = await getProblem(db, alice, problemId);
  expect(tracked).toMatchObject({ status: "solved", solvedOn: DAY });
  expect(await solvedIn(alice)).toBe(1);
  expect((await getCurrentGoals(db, alice, DAY))[0].status).toBe("completed");

  // Personal note, mistake and AI note about the same problem.
  await createNote(db, alice, {
    title: "My idea",
    content: "A map",
    problemId,
    topicId: null,
    tags: [],
    isFavorite: false,
  });
  await createMistake(
    db,
    alice,
    mistakeSchema.parse({
      category: "edge_case",
      description: "Used one entry twice",
      understanding: "",
      prevention: "",
      problemId,
      topicId: "",
      tags: "",
      occurredOn: DAY,
    }),
    DAY,
  );
  const { generationId } = await startGeneration(db, alice, problemId, "m");
  await runGeneration(
    db,
    alice,
    generationId,
    {
      problemId,
      statement: "",
      constraints: "",
      approach: "",
      includeObservations: true,
    },
    { apiKey: "k", model: "m", provider: "openai" },
    async (_config, input) => {
      expect(input).toContain("Look up first");
      expect(input).toContain("A map");
      return {
        ok: true,
        content: exampleNote,
        inputTokens: 1,
        outputTokens: 1,
      };
    },
  );
  const [{ id: aiNoteId }] = await db
    .select({ id: tables.aiRevisionNotes.id })
    .from(tables.aiRevisionNotes);
  await saveAiNote(db, alice, aiNoteId);

  // Recall mode brings all of them together, and the revision is recorded.
  const answers = await getAnswers(db, alice, problemId);
  expect(answers.aiNote?.id).toBe(aiNoteId);
  expect(JSON.stringify(answers)).toContain("A map");
  const reviseOn = tracked!.reviseOn!;
  expect(reviseOn > DAY).toBe(true);
  await completeRevision(
    db,
    alice,
    { problemId, dueOn: reviseOn, confidence: "easy" },
    reviseOn,
  );
  expect((await getProblem(db, alice, problemId))!.reviseOn! > reviseOn).toBe(
    true,
  );

  // Every overview tells the same story. The list holds the latest entries.
  const dashboard = await getDashboard(db, alice, reviseOn);
  expect(new Set(dashboard.recent.map(({ kind }) => kind))).toEqual(
    new Set(["solved", "note", "ai_note", "revised"]),
  );
  const records = await listDayRecords(
    db,
    alice,
    DAY,
    addDays(DAY, 30),
    reviseOn,
  );
  expect(records.map(({ kind }) => kind)).toEqual([
    "solved",
    "revised",
    "toRevise",
  ]);
  const analytics = JSON.stringify(await getAnalytics(db, alice, reviseOn));
  expect(analytics).toContain('"solved":1');
  const pattern = await getPattern(db, alice, "hashing", reviseOn);
  expect(JSON.stringify(pattern)).toContain("Two Sum");
  const readiness = await getInterviewReadiness(db, alice, reviseOn);
  const newcomer = await getInterviewReadiness(db, bob, reviseOn);
  expect(readiness).not.toEqual(newcomer);
  const recommendations = await getRecommendations(db, alice, reviseOn, {
    problemId,
  });
  expect(recommendations?.anchor?.title).toBe("Two Sum");
  expect(recommendations?.items.length).toBeGreaterThan(0);
  expect(JSON.stringify(recommendations?.items)).not.toContain(problemId);
  for (const [kind, words] of [
    ["problems", "Two Sum"],
    ["revisions", "Two Sum"],
    ["notes", "My idea"],
  ] as const) {
    expect(await buildExport(db, alice, kind, "UTC")).toContain(words);
  }

  // Bob follows the same roadmap and sees none of it.
  expect(await solvedIn(bob)).toBe(0);
  expect(await getProblem(db, bob, problemId)).toMatchObject({
    isTracked: false,
  });
  expect((await listNotes(db, bob)).total).toBe(0);
  expect(await getAiNote(db, bob, aiNoteId)).toBeNull();
  expect((await getDashboard(db, bob, reviseOn)).recent).toEqual([]);
  expect((await listRevisions(db, bob, reviseOn, "due")).items).toEqual([]);

  // Deleting the account removes everything that belongs to it.
  await db.delete(tables.user).where(eq(tables.user.id, alice));
  for (const table of [
    tables.userProblems,
    tables.personalNotes,
    tables.mistakes,
    tables.revisionHistory,
    tables.studyGoals,
    tables.userRoadmaps,
    tables.aiRevisionNotes,
  ]) {
    expect(await db.select().from(table)).toEqual([]);
  }
  expect(await getProblem(db, bob, problemId)).not.toBeNull();
});
