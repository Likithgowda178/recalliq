import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

import * as schema from "../src/lib/db/schema";
import { seedReferenceData } from "./seed/seed";

/**
 * Runs Postgres on this computer, for development and browser tests. It needs
 * no installation or account, and it answers only to this computer.
 *
 *   npm run db:local               data is kept in .local-db/
 *   npm run db:local -- --memory   data is gone when it stops
 */
const DATA_FOLDER = ".local-db/data";
const inMemory = process.argv.includes("--memory");
const port = Number(process.env.LOCAL_DB_PORT) || 5433;

async function main() {
  if (!inMemory) mkdirSync(DATA_FOLDER, { recursive: true });
  const client = await PGlite.create(inMemory ? "memory://" : DATA_FOLDER);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "drizzle" });
  await seedReferenceData(db);

  const server = new PGLiteSocketServer({
    db: client,
    host: "127.0.0.1",
    port,
    // This server mixes up queries from connections that work side by side, so
    // the app has to use a single one. A real Postgres has no such limit.
    maxConnections: 1,
  });
  await server.start();
  console.log(`Local database ready on port ${port}. Press Ctrl+C to stop.`);
  console.log("Set this in .env.local:");
  console.log(
    `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:${port}/postgres`,
  );
  console.log("DATABASE_POOL_MAX=1");

  const stop = async () => {
    await server.stop();
    await client.close();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
