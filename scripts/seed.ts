import { existsSync } from "node:fs";
import { drizzle } from "drizzle-orm/node-postgres";

import { withVerifiedTls } from "../src/lib/db/connection";
import * as schema from "../src/lib/db/schema";
import { seedReferenceData } from "./seed/seed";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set in .env.local.");

  const db = drizzle(withVerifiedTls(url), { schema });
  try {
    const result = await seedReferenceData(db);
    console.log(
      `Catalogue ready: ${result.problems} problems, ${result.roadmaps} roadmaps.`,
    );
  } finally {
    await db.$client.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
