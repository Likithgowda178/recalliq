import { DrizzleQueryError } from "drizzle-orm/errors";
import { PgPreparedQuery } from "drizzle-orm/pg-core/session";

const HIDDEN = "values are not logged";

function hideValues(error: DrizzleQueryError) {
  const message = `Failed query: ${error.query}\nparams: ${HIDDEN}`;
  // The stack begins with a copy of the message.
  error.stack = error.stack?.replace(error.message, () => message);
  error.message = message;
  error.params = [];
  // Postgres repeats the values of a row in the first two, and PGlite adds them.
  const { cause } = error;
  if (cause) {
    for (const field of ["detail", "where", "params"]) {
      if (field in cause) Object.assign(cause, { [field]: HIDDEN });
    }
  }
}

type RunQuery = (
  this: unknown,
  text: string,
  params: unknown[],
  query: () => Promise<unknown>,
) => Promise<unknown>;

/**
 * Drizzle puts the values of a failed query into the error message: notes,
 * email addresses, session tokens. Next.js logs errors as they are, so the
 * values are taken out here, where every query passes. Drizzle has no setting
 * for this. A test fails if an update of Drizzle moves the method.
 */
export function hideValuesInErrors() {
  const prototype = PgPreparedQuery.prototype as unknown as {
    queryWithCache: RunQuery & { hidesValues?: true };
  };
  const original = prototype.queryWithCache;
  if (original.hidesValues) return;
  const replacement: typeof original = async function (text, params, query) {
    try {
      return await original.call(this, text, params, query);
    } catch (error) {
      if (error instanceof DrizzleQueryError) hideValues(error);
      throw error;
    }
  };
  replacement.hidesValues = true;
  prototype.queryWithCache = replacement;
}
