import { describe, expect, it } from "vitest";

import {
  guardFormula,
  parseCsv,
  toCsv,
  unguardFormula,
} from "@/features/data-transfer/csv";
import {
  guessMapping,
  importFields,
  MAX_FILE_BYTES,
} from "@/features/data-transfer/import-fields";
import { checkRow, parseImportDate } from "@/features/data-transfer/import-row";
import { readCsvFile } from "@/features/data-transfer/read-file";
import { importSchema } from "@/features/data-transfer/schema";

const rowsOf = (text: string) => {
  const parsed = parseCsv(text);
  if (!parsed.ok) throw new Error(parsed.error);
  return parsed.rows.map(({ cells }) => cells);
};

describe("parseCsv", () => {
  it("reads quotes, commas, line breaks and doubled quotes", () => {
    const parsed = parseCsv(
      'Title,Remarks\r\n"Sum, two","say ""hi""\nagain"\r\nPlain,é 你好 🎉\r\n',
    );
    expect(parsed).toEqual({
      ok: true,
      header: ["Title", "Remarks"],
      rows: [
        { line: 2, cells: ["Sum, two", 'say "hi"\nagain'] },
        // The row before it takes two lines of the file.
        { line: 4, cells: ["Plain", "é 你好 🎉"] },
      ],
    });
  });

  it("accepts every line ending, a byte order mark and blank lines", () => {
    for (const end of ["\n", "\r\n", "\r"]) {
      expect(rowsOf(`\uFEFFa,b${end}${end}1,2${end}3,`)).toEqual([
        ["1", "2"],
        ["3", ""],
      ]);
    }
    expect(parseCsv("\uFEFFa,b\n1,2")).toMatchObject({ header: ["a", "b"] });
  });

  it("recognises semicolons and tabs", () => {
    expect(rowsOf('a;b\n"1,5";2')).toEqual([["1,5", "2"]]);
    expect(rowsOf("a\tb\n1\t2")).toEqual([["1", "2"]]);
  });

  it("refuses broken files and says where they break", () => {
    const error = (text: string) => {
      const parsed = parseCsv(text);
      return parsed.ok ? "" : parsed.error;
    };
    expect(error('a,b\n1,"open\n2,3')).toContain("line 2 is never closed");
    expect(error('a,b\n1,2\n"x"y,2')).toContain("Line 3 has text after");
    expect(error("a\0b")).toContain("not a text file");
    expect(error("")).toContain("empty");
    expect(error("\n\n")).toContain("empty");
  });
});

describe("formula injection", () => {
  const attacks = [
    '=HYPERLINK("http://evil.test","x")',
    "+1+1",
    "-2+3",
    "@SUM(A1)",
    "\t=1+1",
    "\r=1+1",
    "＝1+1",
  ];

  it("turns formulas into text and leaves the rest alone", () => {
    for (const text of attacks) expect(guardFormula(text)).toBe(`'${text}`);
    for (const text of ["Two Sum", "a=b", "O(n)", "'quoted'", ""]) {
      expect(guardFormula(text)).toBe(text);
    }
  });

  it("can be undone, even for text that already had an apostrophe", () => {
    for (const text of [...attacks, "'=1", "''=1", "'tis", "it's"]) {
      expect(unguardFormula(guardFormula(text))).toBe(text);
    }
  });

  it("applies to every text cell, and not to numbers", () => {
    const csv = toCsv(["Title", "Late"], [["=1+1", -3]]);
    expect(csv).toBe("\uFEFFTitle,Late\r\n'=1+1,-3\r\n");
  });
});

describe("toCsv", () => {
  it("writes what parseCsv reads", () => {
    const cells = ['a "b", c', "line\nbreak", " spaces ", "x;y", "tab\there"];
    expect(rowsOf(toCsv(["1", "2", "3", "4", "5"], [cells]))).toEqual([cells]);
  });
});

describe("column mapping", () => {
  it("finds columns by name, whatever the order or case", () => {
    const mapping = guessMapping(["difficulty", "Problem Name", "URL", "Tags"]);
    expect(mapping).toMatchObject({
      difficulty: 0,
      title: 1,
      url: 2,
      topics: 3,
      status: null,
    });
  });

  it("prefers the exact name and uses a column once", () => {
    const mapping = guessMapping(["Tags", "Topics", "Title", "Name"]);
    expect(mapping).toMatchObject({ topics: 1, title: 2 });
  });

  it("must include the required fields", () => {
    const parse = (header: string[]) =>
      importSchema.safeParse({
        csv: "",
        mapping: guessMapping(header),
        dateFormat: "ymd",
      });
    expect(parse(["Title", "Difficulty", "Topics"]).success).toBe(true);
    expect(parse(["Title", "Topics"]).error?.issues[0].message).toBe(
      "Choose the column for Difficulty.",
    );
  });
});

describe("parseImportDate", () => {
  it("reads the chosen order and always accepts the ISO form", () => {
    expect(parseImportDate("03/04/2026", "dmy")).toBe("2026-04-03");
    expect(parseImportDate("3/4/2026", "mdy")).toBe("2026-03-04");
    expect(parseImportDate("2026-12-23", "mdy")).toBe("2026-12-23");
  });

  it("rejects dates that do not exist or are ambiguous", () => {
    expect(parseImportDate("03/04/2026", "ymd")).toBeUndefined();
    expect(parseImportDate("31/02/2026", "dmy")).toBeUndefined();
    expect(parseImportDate("12/23/2026", "dmy")).toBeUndefined();
    expect(parseImportDate("yesterday", "ymd")).toBeUndefined();
  });
});

describe("checkRow", () => {
  const ID = "7f1b0c1e-3a58-4c0a-9f0e-0d8c3f0a1b2c";
  const header = importFields.map(({ label }) => label);
  const check = (values: Record<string, string>, cells?: string[]) =>
    checkRow(
      { line: 2, cells: cells ?? header.map((name) => values[name] ?? "") },
      {
        columnCount: header.length,
        mapping: guessMapping(header),
        dateFormat: "ymd",
        topics: [{ id: ID, slug: "heap", name: "Heap / Priority Queue" }],
        patterns: [{ id: ID, slug: "dfs", name: "Depth-first search" }],
        today: "2026-12-23",
      },
    );
  const valid = { Title: "T", Difficulty: "easy", Topics: "heap" };
  const errors = (values: Record<string, string>) => {
    const result = check(values);
    return result.ok ? [] : result.errors;
  };

  it("fills in what may be left empty", () => {
    expect(
      check({ ...valid, Link: "https://leetcode.com/problems/x/" }),
    ).toMatchObject({
      ok: true,
      problem: { status: "not_started", platform: "leetcode", topicIds: [ID] },
    });
    expect(check({ ...valid, Status: "Solved" })).toMatchObject({
      ok: true,
      notices: ["No date solved, so today is used."],
    });
  });

  it("names every wrong value in a row, not only the first", () => {
    expect(
      errors({
        Difficulty: "Tricky",
        Status: "Done",
        Platform: "SPOJ",
        Topics: "heap; Magic",
        Pattern: "Guess",
        Link: "not a link",
        "Date solved": "2026-13-01",
      }),
    ).toEqual([
      'Status "Done" is not known. Use Not started, Attempted or Solved.',
      'Difficulty "Tricky" is not known. Use Easy, Medium or Hard.',
      'Platform "SPOJ" is not known. Use LeetCode, GeeksforGeeks, Codeforces, CodeChef, HackerRank or Other.',
      'Topic "Magic" is not in the list of topics.',
      'Pattern "Guess" is not in the list of patterns.',
      'Date solved "2026-13-01" is not a date like 2026-12-23.',
      "Title: Enter the problem title.",
      "Link: Enter a full link that starts with https://",
    ]);
  });

  it("refuses dates that contradict the status or the calendar", () => {
    const solved = { ...valid, Status: "Solved" };
    expect(errors({ ...valid, "Date solved": "2026-12-01" })[0]).toContain(
      "Only a solved problem",
    );
    expect(errors({ ...solved, "Date solved": "2026-12-24" })[0]).toContain(
      "future",
    );
    expect(
      errors({
        ...solved,
        "Date solved": "2026-12-20",
        "Next revision": "2026-12-19",
      })[0],
    ).toContain("before the date solved");
    expect(errors({ ...valid, "Date attempted": "2026-12-01" })[0]).toContain(
      "not started",
    );
  });

  it("reports rows with too few or too many values", () => {
    for (const cells of [
      ["T", "easy"],
      [...header, "one more"],
    ]) {
      expect(check({}, cells)).toMatchObject({
        ok: false,
        errors: [expect.stringContaining("the header has 13")],
      });
    }
  });
});

describe("readCsvFile", () => {
  const read = (...parts: BlobPart[]) => readCsvFile(new Blob(parts));

  it("reads UTF-8 and the UTF-16 that some spreadsheets write", async () => {
    expect(await read("é,ü")).toEqual({ ok: true, text: "é,ü" });
    const utf16 = new Uint8Array([0xff, 0xfe, 0x61, 0, 0x2c, 0]);
    expect(await read(utf16)).toEqual({ ok: true, text: "a," });
  });

  it("explains files it cannot use", async () => {
    const error = async (...parts: BlobPart[]) => {
      const result = await read(...parts);
      return result.ok ? "" : result.error;
    };
    expect(await error()).toContain("empty");
    expect(await error("PK\x03\x04")).toContain("Excel workbook");
    expect(await error(new Uint8Array([0x61, 0xe9, 0x62]))).toContain("UTF-8");
    expect(await error("a".repeat(MAX_FILE_BYTES + 1))).toContain("1 MB");
  });
});
