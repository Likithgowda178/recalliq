export type CsvRow = {
  /** Where the row starts in the file. The header is line 1. */
  line: number;
  cells: string[];
};
export type ParsedCsv =
  { ok: true; header: string[]; rows: CsvRow[] } | { ok: false; error: string };
export type CsvValue = string | number | null | undefined;

/** Spreadsheets saved in some languages separate values with a semicolon. */
const delimiters = [",", ";", "\t"];

const isBlank = ({ cells }: CsvRow) => cells.every((cell) => !cell.trim());

function detectDelimiter(text: string) {
  const firstLine = text.slice(0, text.search(/[\r\n]|$/));
  const uses = (delimiter: string) =>
    firstLine.replace(/"[^"]*"/g, "").split(delimiter).length;
  return delimiters.reduce((best, next) =>
    uses(next) > uses(best) ? next : best,
  );
}

/**
 * Reads CSV as described in RFC 4180: values may be quoted, and quoted values
 * may hold separators, line breaks and doubled quotes. A file with broken
 * quotes is refused as a whole, because every later row would be a guess.
 */
export function parseCsv(input: string): ParsedCsv {
  const text = input.replace(/^\uFEFF/, "");
  if (text.includes("\0")) {
    return { ok: false, error: "This is not a text file. Save it as CSV." };
  }

  const delimiter = detectDelimiter(text);
  const rows: CsvRow[] = [];
  let row: CsvRow = { line: 1, cells: [] };
  let cell = "";
  let line = 1;
  let quoteLine = 0;
  let state: "plain" | "quoted" | "closed" = "plain";

  const endCell = () => {
    row.cells.push(cell);
    cell = "";
    state = "plain";
  };
  const endRow = () => {
    endCell();
    if (!isBlank(row)) rows.push(row);
    row = { line, cells: [] };
  };

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const isBreak =
      char === "\n" || (char === "\r" && text[index + 1] !== "\n");
    if (isBreak) line += 1;

    if (state === "quoted") {
      if (char !== '"') cell += char;
      else if (text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else state = "closed";
    } else if (char === delimiter) endCell();
    else if (isBreak) endRow();
    else if (char === "\r") continue;
    else if (state === "closed") {
      if (char.trim()) {
        return {
          ok: false,
          error: `Line ${line} has text after a closing quote. Quotes inside a value must be doubled.`,
        };
      }
    } else if (char === '"' && !cell.trim()) {
      cell = "";
      state = "quoted";
      quoteLine = line;
    } else cell += char;
  }
  if (state === "quoted") {
    return {
      ok: false,
      error: `The quote opened on line ${quoteLine} is never closed.`,
    };
  }
  endRow();

  const [header, ...body] = rows;
  if (!header) return { ok: false, error: "The file is empty." };
  return {
    ok: true,
    header: header.cells.map((name) => name.trim()),
    rows: body,
  };
}

/** Text that a spreadsheet would run as a formula when it opens the file. */
const FORMULA = /^[=+\-@\t\r\uFF1D\uFF0B\uFF0D\uFF20]/;
const GUARDED = /^'+[=+\-@\t\r\uFF1D\uFF0B\uFF0D\uFF20]/;

/** Puts an apostrophe before such text, which makes it plain text again. */
export function guardFormula(value: string) {
  return FORMULA.test(value) || GUARDED.test(value) ? `'${value}` : value;
}

/** Undoes `guardFormula`, so that exported text can be imported unchanged. */
export function unguardFormula(value: string) {
  return GUARDED.test(value) ? value.slice(1) : value;
}

function toCell(value: CsvValue) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return String(value);
  const text = guardFormula(value);
  return /[",;\t\r\n]|^\s|\s$/.test(text)
    ? `"${text.replaceAll('"', '""')}"`
    : text;
}

/** Starts with a byte order mark, so that Excel reads it as UTF-8. */
export function toCsv(header: readonly string[], rows: CsvValue[][]) {
  return `\uFEFF${[header, ...rows]
    .map((row) => row.map(toCell).join(","))
    .join("\r\n")}\r\n`;
}
