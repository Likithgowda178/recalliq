import { defineConfig } from "@playwright/test";

const port = 3100;

// Windows already has Edge, so no browser download is needed there.
// Elsewhere run `npx playwright install chromium` once.
const channel =
  process.env.PLAYWRIGHT_CHANNEL ??
  (process.platform === "win32" ? "msedge" : undefined);

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: `http://localhost:${port}`, channel },
  projects: [
    { name: "mobile", use: { viewport: { width: 390, height: 844 } } },
    { name: "tablet", use: { viewport: { width: 820, height: 1180 } } },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
  ],
  // Tests the production build, so run `npm run build` first.
  webServer: {
    command: `npm run start -- --port ${port}`,
    port,
    reuseExistingServer: false,
  },
});
