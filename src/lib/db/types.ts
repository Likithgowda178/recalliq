import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import type * as schema from "./schema";

/**
 * Accepts the real database, a transaction, and the in-memory database used
 * by the tests.
 */
export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;
