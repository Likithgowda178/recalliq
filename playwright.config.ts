import { randomBytes } from "node:crypto";
import { defineConfig } from "@playwright/test";

// Set E2E_SLOT to 1, 2 and so on to run parts of the suite side by side. Each
// slot has its own server, database and output, so they cannot disturb another.
const slot = Number(process.env.E2E_SLOT) || 0;
const port = 3100 + slot;
const databasePort = 5434 + slot;
const openAiPort = 5534 + slot;
const baseURL = `http://localhost:${port}`;

// Set E2E_WITHOUT_AI=1 to run the suite on a server without an OpenAI key. That
// proves that everything else works without it.
const withoutAi = process.env.E2E_WITHOUT_AI === "1";

// Windows already has Edge, so no browser download is needed there.
// Elsewhere run `npx playwright install chromium` once.
const channel =
  process.env.PLAYWRIGHT_CHANNEL ??
  (process.platform === "win32" ? "msedge" : undefined);

export default defineConfig({
  testDir: "tests/e2e",
  outputDir: `test-results/slot-${slot}`,
  fullyParallel: true,
  // Every request shares one database connection, so more would only wait.
  workers: 4,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: "list",
  use: { baseURL, channel },
  projects: [
    { name: "setup", testMatch: "setup.ts" },
    ...[
      { name: "mobile", viewport: { width: 390, height: 844 } },
      { name: "tablet", viewport: { width: 820, height: 1180 } },
      { name: "desktop", viewport: { width: 1440, height: 900 } },
    ].map(({ name, viewport }) => ({
      name,
      use: { viewport },
      dependencies: ["setup"],
    })),
  ],
  webServer: [
    {
      // An empty database for this run only. Real data is never touched.
      command: "npm run db:local -- --memory",
      env: { LOCAL_DB_PORT: String(databasePort) },
      port: databasePort,
      reuseExistingServer: false,
    },
    {
      // Stands in for OpenAI.
      command: "npx tsx tests/mocks/openai-server.ts",
      env: { OPENAI_MOCK_PORT: String(openAiPort) },
      port: openAiPort,
      reuseExistingServer: false,
    },
    {
      // Tests the production build, so run `npm run build` first.
      command: `npm run start -- --port ${port}`,
      // These win over .env.local.
      env: {
        DATABASE_URL: `postgresql://postgres:postgres@127.0.0.1:${databasePort}/postgres`,
        DATABASE_POOL_MAX: "1",
        BETTER_AUTH_SECRET: randomBytes(32).toString("hex"),
        BETTER_AUTH_URL: baseURL,
        // Never the real service, even when .env.local has a key.
        OPENAI_BASE_URL: `http://127.0.0.1:${openAiPort}/v1`,
        OPENAI_API_KEY: withoutAi ? "" : "not-a-real-key",
        OPENAI_MODEL: withoutAi ? "" : "mock-model",
        OPENAI_DAILY_LIMIT: "",
        GROQ_API_KEY: "",
      },
      port,
      reuseExistingServer: false,
    },
  ],
});
