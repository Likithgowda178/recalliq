import { ilike, or, type AnyColumn, type SQL } from "drizzle-orm";

/** Matches text anywhere in any of the columns. `%` and `_` are literal. */
export function containsText(
  search: string,
  ...columns: AnyColumn[]
): SQL | undefined {
  const query = search.trim();
  if (!query) return undefined;
  const pattern = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
  return or(...columns.map((column) => ilike(column, pattern)));
}

/** True for Postgres error 23505, also when Drizzle has wrapped it. */
export function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  if ("code" in error && error.code === "23505") return true;
  return "cause" in error && isUniqueViolation(error.cause);
}
