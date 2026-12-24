import "server-only";

import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { withVerifiedTls } from "./connection";
import { hideValuesInErrors } from "./hide-values";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  recalliqDb?: NodePgDatabase<typeof schema>;
};

/**
 * Connects on first use rather than on import, so `next build` works without
 * a database. The instance is kept on `globalThis` because the development
 * server reloads this module on every edit.
 */
export function getDb() {
  if (globalForDb.recalliqDb) return globalForDb.recalliqDb;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Add it to .env.local as described in docs/DEVELOPMENT_GUIDE.md.",
    );
  }

  hideValuesInErrors();
  const pool = new Pool({
    connectionString: withVerifiedTls(connectionString),
    max: Number(process.env.DATABASE_POOL_MAX) || 10,
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: process.env.VERCEL ? 5_000 : 30_000,
  });
  // Vercel pauses servers that have nothing to do, and a paused server cannot
  // close its connections. This closes them before the pause.
  if (process.env.VERCEL) attachDatabasePool(pool);
  // Neon closes idle connections. Without a listener that would end the process.
  pool.on("error", (error) => {
    console.error("Idle database connection closed:", error.message);
  });

  globalForDb.recalliqDb = drizzle(pool, { schema });
  return globalForDb.recalliqDb;
}
