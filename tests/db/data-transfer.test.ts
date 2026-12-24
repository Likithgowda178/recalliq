import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { parseCsv } from "@/features/data-transfer/csv";
import {
  buildExport,
  countExports,
  type ExportKind,
} from "@/features/data-transfer/export-service";
import { guessMapping, MAX_ROWS } from "@/features/data-transfer/import-fields";
import {
  previewImport,
  runImport,
} from "@/features/data-transfer/import-service";
import { createNote } from "@/features/notes/service";
import { parseProblemListParams } from "@/features/problems/list-params";
import {
  createProblem,
  getProblem,
  listProblems,
  searchProblems,
} from "@/features/problems/service";
import {
  completeRevision,
  getRevisionSummary,
} from "@/features/revision/service";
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

const file = (csv: string) => {
  const parsed = parseCsv(csv);
  return {
    csv,
    mapping: guessMapping(parsed.ok ? parsed.header : []),
    dateFormat: "ymd" as const,
  };
};
const preview = (csv: string, userId = alice) =>
  previewImport(db, userId, file(csv), TODAY);
const run = (csv: string, userId = alice) =>
  runImport(db, userId, file(csv), TODAY);
const list = async (userId = alice) =>
  (await listProblems(db, userId, parseProblemListParams({ sort: "title" })))
    .items;
const table = async (kind: ExportKind, userId = alice) => {
  const parsed = parseCsv(await buildExport(db, userId, kind, "UTC"));
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.rows.map(({ cells }) =>
    Object.fromEntries(
      parsed.header.map((name, index) => [name, cells[index]]),
    ),
  );
};

const HEADER = "Title,Link,Platform,Difficulty,Topics,Status,Date solved";

describe("import", () => {
  it("previews without saving, then saves the same rows", async () => {
    const csv = [
      HEADER,
      'Maze runner,https://example.com/maze,Other,Hard,"Graphs; Matrix",Solved,2026-12-01',
      "Wrong,,Other,Impossible,Graphs,,",
      "Two Sum,https://leetcode.com/problems/two-sum/,,easy,arrays,attempted,",
      "Maze again,https://example.com/maze/,Other,Hard,Graphs,,",
      "maze RUNNER!,,Other,Easy,Graphs,,",
    ].join("\n");
    const expected = {
      counts: { add: 2, duplicate: 2, error: 1 },
      rows: [
        { line: 2, outcome: "add", messages: [] },
        { line: 3, outcome: "error" },
        {
          line: 4,
          outcome: "add",
          messages: [expect.stringContaining("shared catalogue")],
        },
        {
          line: 5,
          outcome: "duplicate",
          messages: ["The same problem as on line 2."],
        },
        { line: 6, outcome: "duplicate" },
      ],
    };
    expect(await preview(csv)).toMatchObject(expected);
    expect(await list()).toEqual([]);
    expect(await run(csv)).toMatchObject(expected);
    expect(await list()).toMatchObject([
      {
        title: "Maze runner",
        difficulty: "hard",
        topics: ["Matrix", "Graphs"],
        status: "solved",
      },
      { title: "Two Sum", status: "attempted" },
    ]);
  });

  it("tracks the catalogue problem instead of copying it", async () => {
    // Without a link, the title and platform decide.
    await run(`${HEADER}\nTwo Sum,,LeetCode,Hard,Graphs,,`);
    const [found, ...others] = await searchProblems(db, alice, "Two Sum");
    expect(await getProblem(db, alice, found.id)).toMatchObject({
      isOwn: false,
      isTracked: true,
      difficulty: "easy",
    });
    expect(others.filter(({ title }) => title === "Two Sum")).toEqual([]);
  });

  it("reports everything as a duplicate the second time", async () => {
    const csv = `${HEADER}\nOne,,Other,Easy,Arrays,,\nTwo Sum,,LeetCode,Easy,Arrays,,`;
    const [first, second] = await Promise.all([run(csv), run(csv)]);
    expect([first.counts.add, second.counts.add].sort()).toEqual([0, 2]);
    expect((await preview(csv)).rows[0].messages).toEqual([
      'Already in your list as "One".',
    ]);
    expect(await list()).toHaveLength(2);
  });

  it("keeps two links with the same title apart", async () => {
    const csv = `${HEADER}\nSame,https://a.test/1,Other,Easy,Arrays,,\nSame,https://a.test/2,Other,Easy,Arrays,,`;
    expect((await run(csv)).counts.add).toBe(2);
  });

  it("leaves solved problems without a date for the user to spread out", async () => {
    await run(`${HEADER}\nOld,,Other,Easy,Arrays,Solved,2020-01-01`);
    expect(await getRevisionSummary(db, alice, TODAY)).toMatchObject({
      due: 0,
      unscheduled: 1,
    });
  });

  it("refuses files it cannot read, and says why", async () => {
    const mapping = file(HEADER).mapping;
    const attempt = (csv: string) =>
      previewImport(db, alice, { csv, mapping, dateFormat: "ymd" }, TODAY);
    await expect(attempt(`${HEADER}\n"open`)).rejects.toThrow("never closed");
    await expect(attempt(HEADER)).rejects.toThrow("no rows");
    await expect(attempt("Title,Link\na,b")).rejects.toThrow(
      "Choose the columns again",
    );
    const long = `${HEADER}\n${"x,,,,,,\n".repeat(MAX_ROWS + 1)}`;
    await expect(attempt(long)).rejects.toThrow("at most 2000");
  });

  it("handles a file of the largest size", async () => {
    const rows = Array.from(
      { length: MAX_ROWS },
      (_, index) =>
        `Problem ${index},https://big.test/${index},Other,Easy,Arrays; Graphs,Solved,2026-01-01`,
    );
    const { counts } = await run([HEADER, ...rows].join("\n"));
    expect(counts).toEqual({ add: MAX_ROWS, duplicate: 0, error: 0 });
    expect((await countExports(db, alice)).problems).toBe(MAX_ROWS);
  });
});

describe("export", () => {
  async function addRecords(userId: string, title: string) {
    const result = await createProblem(
      db,
      userId,
      problemInput(topic.arrays, {
        title,
        url: "https://example.com/x",
        topicIds: [topic.arrays, topic.graphs],
        status: "solved",
        solvedOn: "2026-12-01",
        reviseOn: "2026-12-20",
        timeComplexity: "O(n)",
        remarks: '=cmd|"x"!A1, then\n"quotes" é',
      }),
      TODAY,
    );
    if (result.kind !== "created") throw new Error("Expected a new problem");
    await completeRevision(
      db,
      userId,
      {
        problemId: result.problemId,
        dueOn: "2026-12-20",
        confidence: "needed_hints",
      },
      TODAY,
    );
    await createNote(db, userId, {
      title: "@note",
      content: "# Idea\n\n```\na, b\n```",
      problemId: result.problemId,
      topicId: null,
      tags: ["maps", "edge cases"],
      isFavorite: true,
    });
  }

  it("writes problems, history and notes with safe text", async () => {
    await addRecords(alice, "+Plus");
    expect(await table("problems")).toEqual([
      {
        Title: "'+Plus",
        Link: "https://example.com/x",
        Platform: "Other",
        Difficulty: "Easy",
        Topics: "Arrays; Graphs",
        Status: "Solved",
        "Date attempted": "",
        "Date solved": "2026-12-01",
        "Next revision": "2026-12-24",
        Pattern: "",
        "Time complexity": "O(n)",
        "Space complexity": "",
        Remarks: `'=cmd|"x"!A1, then\n"quotes" é`,
        "Date added": expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        "Times revised": "1",
        "Last revised": TODAY,
        "Last rating": "Needed hints",
        "How solved": "",
        Attempts: "",
      },
    ]);
    expect(await table("revisions")).toEqual([
      {
        Problem: "'+Plus",
        "Revised on": TODAY,
        "Due on": "2026-12-20",
        "Days late": "3",
        Rating: "Needed hints",
        "Days until next": "1",
        "Next revision": "2026-12-24",
      },
    ]);
    expect(await table("notes")).toMatchObject([
      {
        Title: "'@note",
        Note: "# Idea\n\n```\na, b\n```",
        Problem: "'+Plus",
        Tags: "maps, edge cases",
        Favourite: "Yes",
      },
    ]);
  });

  it("can be imported by someone else without changes", async () => {
    await addRecords(alice, "=Tricky, title");
    await createProblem(
      db,
      alice,
      problemInput(topic.trees, { title: "Tried", status: "attempted" }),
      "2026-12-10",
    );
    const csv = await buildExport(db, alice, "problems", "UTC");
    expect((await run(csv, bob)).counts).toEqual({
      add: 2,
      duplicate: 0,
      error: 0,
    });
    const strip = (rows: Record<string, string>[]) =>
      rows
        .map((row) =>
          Object.fromEntries(
            Object.entries(row).filter(
              // The history belongs to Alice and is not imported.
              ([name]) => !/revised|rating|added/.test(name),
            ),
          ),
        )
        .sort((a, b) => a.Title.localeCompare(b.Title));
    expect(strip(await table("problems", bob))).toEqual(
      strip(await table("problems")),
    );
    expect(await table("revisions", bob)).toEqual([]);
  });

  it("contains only the user's own records", async () => {
    await addRecords(alice, "Alice's problem");
    for (const kind of ["problems", "revisions", "notes"] as const) {
      expect(await table(kind, bob)).toEqual([]);
      expect(await buildExport(db, alice, kind, "UTC")).not.toContain(alice);
    }
    expect(await countExports(db, bob)).toEqual({
      problems: 0,
      revisions: 0,
      notes: 0,
    });
  });

  it("does not reveal that another user has the same private link", async () => {
    await addRecords(alice, "Alice's problem");
    const csv = `${HEADER}\nMine,https://example.com/x,Other,Easy,Arrays,,`;
    expect((await run(csv, bob)).rows[0]).toMatchObject({
      outcome: "add",
      messages: [],
    });
  });
});
