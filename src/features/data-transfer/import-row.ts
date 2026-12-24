import { unguardFormula, type CsvRow } from "@/features/data-transfer/csv";
import {
  importFields,
  type ColumnMapping,
  type DateFormat,
  type ImportFieldId,
} from "@/features/data-transfer/import-fields";
import { detectPlatform, getTitleKey } from "@/features/problems/problem-url";
import { problemSchema, type ProblemInput } from "@/features/problems/schema";
import {
  difficulties,
  difficultyLabels,
  platformLabels,
  platforms,
  problemStatuses,
  statusLabels,
  type ReferenceOption,
} from "@/features/problems/types";
import { isDay, type DayString } from "@/lib/utils/dates";

export type ImportedProblem = ProblemInput & { attemptedOn: DayString | null };

export type CheckedRow =
  | { ok: true; problem: ImportedProblem; notices: string[] }
  | { ok: false; title: string; errors: string[] };

/** Finds an option by name, ignoring case, spaces and punctuation. */
function findOption<Value extends string>(
  text: string,
  values: readonly Value[],
  labels: Record<Value, string>,
) {
  const key = getTitleKey(text);
  return values.find(
    (value) => getTitleKey(value) === key || getTitleKey(labels[value]) === key,
  );
}

const listLabels = <Value extends string>(
  values: readonly Value[],
  labels: Record<Value, string>,
) => {
  const names = values.map((value) => labels[value]);
  return `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
};

/** Returns undefined for text that is not a date in the chosen format. */
export function parseImportDate(
  text: string,
  format: DateFormat,
): DayString | undefined {
  // "2026-12-23" can only mean one thing, so it is always accepted.
  const iso = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  const local = text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  let parts: string[] | undefined;
  if (iso) parts = iso.slice(1);
  else if (local && format === "dmy") parts = [local[3], local[2], local[1]];
  else if (local && format === "mdy") parts = [local[3], local[1], local[2]];
  if (!parts) return undefined;
  const day = `${parts[0]}-${parts[1].padStart(2, "0")}-${parts[2].padStart(2, "0")}`;
  return isDay(day) ? day : undefined;
}

const formatExamples: Record<DateFormat, string> = {
  ymd: "2026-12-23",
  dmy: "23/12/2026",
  mdy: "12/23/2026",
};

/**
 * Turns one row into a problem, or lists everything that is wrong with it.
 * The result passes the same schema as the form for adding a problem.
 */
export function checkRow(
  { cells }: CsvRow,
  {
    columnCount,
    mapping,
    dateFormat,
    topics,
    patterns,
    today,
  }: {
    columnCount: number;
    mapping: ColumnMapping;
    dateFormat: DateFormat;
    topics: ReferenceOption[];
    patterns: ReferenceOption[];
    today: DayString;
  },
): CheckedRow {
  const read = (field: ImportFieldId) => {
    const column = mapping[field];
    return column === null
      ? ""
      : unguardFormula((cells[column] ?? "").trim()).trim();
  };
  const title = read("title");
  const errors: string[] = [];
  const notices: string[] = [];

  const extra = cells.slice(columnCount).some((cell) => cell.trim());
  if (cells.length < columnCount || extra) {
    return {
      ok: false,
      title,
      errors: [
        `This row has ${cells.length} values, but the header has ${columnCount}. A value with a comma in it needs quotes.`,
      ],
    };
  }

  const status =
    read("status") === ""
      ? "not_started"
      : findOption(read("status"), problemStatuses, statusLabels);
  if (!status) {
    errors.push(
      `Status "${read("status")}" is not known. Use ${listLabels(problemStatuses, statusLabels)}.`,
    );
  }

  const difficulty = findOption(
    read("difficulty"),
    difficulties,
    difficultyLabels,
  );
  if (!difficulty) {
    const options = listLabels(difficulties, difficultyLabels);
    errors.push(
      read("difficulty")
        ? `Difficulty "${read("difficulty")}" is not known. Use ${options}.`
        : `Difficulty is empty. Use ${options}.`,
    );
  }

  const url = read("url");
  const platform = read("platform")
    ? findOption(read("platform"), platforms, platformLabels)
    : (url && detectPlatform(url)) || "other";
  if (!platform) {
    errors.push(
      `Platform "${read("platform")}" is not known. Use ${listLabels(platforms, platformLabels)}.`,
    );
  }

  const byName = (options: ReferenceOption[], name: string) =>
    options.find((option) =>
      [option.name, option.slug].some(
        (text) => getTitleKey(text) === getTitleKey(name),
      ),
    )?.id;
  const topicNames = read("topics")
    .split(/[;,|]/)
    .map((name) => name.trim())
    .filter(Boolean);
  const topicIds: string[] = [];
  for (const name of topicNames) {
    const id = byName(topics, name);
    if (id) topicIds.push(id);
    else errors.push(`Topic "${name}" is not in the list of topics.`);
  }

  const patternName = read("pattern");
  const patternId = patternName ? byName(patterns, patternName) : "";
  if (patternName && !patternId) {
    errors.push(`Pattern "${patternName}" is not in the list of patterns.`);
  }

  const readDate = (field: "attemptedOn" | "solvedOn" | "reviseOn") => {
    const text = read(field);
    if (!text) return "";
    const day = parseImportDate(text, dateFormat);
    if (day) return day;
    const { label } = importFields.find(({ id }) => id === field)!;
    errors.push(
      `${label} "${text}" is not a date like ${formatExamples[dateFormat]}.`,
    );
    return "";
  };
  const attemptedOn = readDate("attemptedOn");
  const solvedOn = readDate("solvedOn");
  const reviseOn = readDate("reviseOn");
  if (status && status !== "solved" && (solvedOn || reviseOn)) {
    errors.push("Only a solved problem can have a date solved or a revision.");
  }
  if (status === "not_started" && attemptedOn) {
    errors.push("A problem that is not started cannot have a date attempted.");
  }
  if (attemptedOn > (solvedOn || today)) {
    errors.push(
      solvedOn
        ? "The date attempted cannot be after the date solved."
        : "The date attempted cannot be in the future.",
    );
  }
  if (solvedOn > today) {
    errors.push("The date solved cannot be in the future.");
  }
  if (reviseOn && reviseOn < (solvedOn || today)) {
    errors.push("The next revision cannot be before the date solved.");
  }

  const parsed = problemSchema.safeParse({
    title,
    url,
    // A stand-in where the real value was already reported above.
    platform: platform ?? "other",
    difficulty: difficulty ?? "easy",
    topicIds,
    status: status ?? "not_started",
    solvedOn,
    reviseOn,
    patternId: patternId ?? "",
    timeComplexity: read("timeComplexity"),
    spaceComplexity: read("spaceComplexity"),
    remarks: read("remarks"),
  });
  if (!parsed.success) {
    for (const { path, message } of parsed.error.issues) {
      // An unknown topic or platform was already reported by name.
      if (path[0] === "topicIds" && topicNames.length > topicIds.length) {
        continue;
      }
      if (path[0] === "platform" && !platform) continue;
      const field = importFields.find(({ id }) => id === path[0]);
      errors.push(field ? `${field.label}: ${message}` : message);
    }
  }
  if (errors.length || !parsed.success) return { ok: false, title, errors };

  if (status === "solved" && !solvedOn) {
    notices.push("No date solved, so today is used.");
  }
  return {
    ok: true,
    problem: { ...parsed.data, attemptedOn: attemptedOn || null },
    notices,
  };
}
