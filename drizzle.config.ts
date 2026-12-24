import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

import { withVerifiedTls } from "./src/lib/db/connection";

// Variables already set in the shell win over the file.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: {
    // Neon's pooled address does not suit migrations, so prefer the direct one.
    url: withVerifiedTls(
      process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "",
    ),
  },
});
