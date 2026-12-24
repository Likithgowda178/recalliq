import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Outside Next.js this package throws on import, so tests use an empty file.
const alias = { "server-only": path.resolve("tests/server-only.ts") };

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [react()],
        resolve: { tsconfigPaths: true, alias },
        test: {
          name: "unit",
          environment: "jsdom",
          include: ["tests/unit/**/*.test.{ts,tsx}"],
          setupFiles: ["tests/unit/setup.ts"],
        },
      },
      {
        resolve: { tsconfigPaths: true, alias },
        test: {
          name: "db",
          environment: "node",
          include: ["tests/db/**/*.test.ts"],
          // Starting an in-memory Postgres takes a few seconds.
          hookTimeout: 60_000,
          testTimeout: 20_000,
        },
      },
    ],
  },
});
