import { getTitleKey } from "@/features/problems/problem-url";

export const MAX_FILE_BYTES = 1_000_000;
export const MAX_ROWS = 2000;
export const MAX_COLUMNS = 100;

type ImportField = {
  id: string;
  /** Also the column name in exported files. */
  label: string;
  required?: boolean;
  /** Other column names that are recognised. */
  aliases?: string[];
};

export const importFields = [
  {
    id: "title",
    label: "Title",
    required: true,
    aliases: ["Problem", "Problem name", "Name", "Question"],
  },
  { id: "url", label: "Link", aliases: ["URL", "Problem link"] },
  { id: "platform", label: "Platform", aliases: ["Site", "Source"] },
  {
    id: "difficulty",
    label: "Difficulty",
    required: true,
    aliases: ["Level"],
  },
  {
    id: "topics",
    label: "Topics",
    required: true,
    aliases: ["Topic", "Tags", "Category"],
  },
  { id: "status", label: "Status", aliases: ["Progress"] },
  { id: "attemptedOn", label: "Date attempted", aliases: ["Attempted on"] },
  {
    id: "solvedOn",
    label: "Date solved",
    aliases: ["Solved on", "Solved date"],
  },
  {
    id: "reviseOn",
    label: "Next revision",
    aliases: ["Revise on", "Revision date"],
  },
  { id: "pattern", label: "Pattern", aliases: ["Primary pattern"] },
  { id: "timeComplexity", label: "Time complexity", aliases: ["Time"] },
  { id: "spaceComplexity", label: "Space complexity", aliases: ["Space"] },
  { id: "remarks", label: "Remarks", aliases: ["Personal remarks", "Comment"] },
] as const satisfies ImportField[];

export type ImportFieldId = (typeof importFields)[number]["id"];

/** The column of each field, counted from 0. Null when the file has none. */
export type ColumnMapping = Record<ImportFieldId, number | null>;

export const dateFormats = ["ymd", "dmy", "mdy"] as const;
export type DateFormat = (typeof dateFormats)[number];
export const dateFormatLabels: Record<DateFormat, string> = {
  ymd: "Year first, 2026-12-23",
  dmy: "Day first, 23/12/2026",
  mdy: "Month first, 12/23/2026",
};

/** Picks columns by their names. A column is used for one field at most. */
export function guessMapping(header: string[]): ColumnMapping {
  const keys = header.map(getTitleKey);
  const used = new Set<number>();
  const find = (names: string[]) => {
    const index = keys.findIndex(
      (key, position) =>
        !used.has(position) && names.some((name) => getTitleKey(name) === key),
    );
    if (index < 0) return null;
    used.add(index);
    return index;
  };
  // Exact names first, so that "Topics" wins over "Tags" wherever it stands.
  const exact = importFields.map(({ label }) => find([label]));
  return Object.fromEntries(
    importFields.map((field, index) => [
      field.id,
      exact[index] ?? find("aliases" in field ? [...field.aliases] : []),
    ]),
  ) as ColumnMapping;
}
