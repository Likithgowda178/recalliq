import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import {
  addProblem,
  expect,
  field,
  newAccount,
  register,
  STATE_FILE,
  test,
  text,
} from "./helpers";

test("answers carry security headers and hide the framework", async ({
  request,
}) => {
  for (const url of ["/", "/login", "/api/export/notes"]) {
    const headers = (await request.get(url)).headers();
    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-powered-by"]).toBeUndefined();
  }
});

test("exports need a login", async ({ request }) => {
  for (const kind of ["problems", "revisions", "notes"]) {
    expect((await request.get(`/api/export/${kind}`)).status()).toBe(401);
  }
});

test("other websites cannot act for a user", async ({ page, request }) => {
  const foreign = { origin: "https://evil.test" };
  const account = newAccount();
  const signUp = await request.post("/api/auth/sign-up/email", {
    headers: { ...foreign, cookie: "a=b" },
    data: account,
  });
  expect(signUp.status()).toBe(403);

  // Repeats a real server action, as if another page had sent it.
  await register(page);
  const address = await addProblem(page, { title: "Stays unsolved" });
  const sent = page.waitForRequest(
    (sentRequest) =>
      sentRequest.method() === "POST" &&
      Boolean(sentRequest.headers()["next-action"]),
  );
  await page.goto(`${address}/edit`);
  await field(page, "Title").fill("Changed once");
  await page.getByRole("button", { name: "Save changes" }).click();
  const action = await sent;
  await expect(
    page.getByRole("heading", { level: 1, name: "Changed once" }),
  ).toBeVisible();
  const forged = await page.request.post(action.url(), {
    headers: {
      ...foreign,
      "next-action": action.headers()["next-action"],
      "content-type": action.headers()["content-type"],
    },
    data: action.postData()!.replace("Changed once", "Changed by a stranger"),
  });
  expect(forged.ok()).toBe(false);
  await page.goto(address);
  await expect(text(page, "Changed by a stranger")).toHaveCount(0);
});

test("guessing a password is slowed down", async ({ request }) => {
  const statuses: number[] = [];
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const response = await request.post("/api/auth/sign-in/email", {
      data: { email: "nobody@example.test", password: `guess-${attempt}` },
    });
    statuses.push(response.status());
  }
  expect(statuses[0]).toBe(401);
  expect(statuses.at(-1)).toBe(429);
});

test("code sent to the browser holds no server settings", () => {
  // Better Auth's browser code mentions the name of its secret, not the value.
  const folder = ".next/static";
  const files = readdirSync(folder, { recursive: true, encoding: "utf8" });
  const scripts = files.filter((file) => file.endsWith(".js"));
  expect(scripts.length).toBeGreaterThan(10);
  for (const file of scripts) {
    const source = readFileSync(path.join(folder, file), "utf8");
    expect(source, file).not.toMatch(
      /OPENAI_|GROQ_|groq\.com|DATABASE_URL|api\.openai\.com|postgres(ql)?:\/\//,
    );
  }
});

test.describe("links", () => {
  test.use({ storageState: STATE_FILE });

  test("no page links to an address that does not exist", async ({ page }, {
    project,
  }) => {
    test.skip(project.name !== "desktop", "Links are the same at every size");
    test.setTimeout(180_000);
    // These two send a signed-in user on to the dashboard.
    const seen = new Set(["/login", "/register"]);
    const broken: string[] = [];
    const queue = ["/dashboard"];
    const samples = new Map<string, number>();
    while (queue.length) {
      const url = queue.shift()!;
      await page.goto(url);
      if (await page.getByRole("heading", { name: "Page not found" }).count()) {
        broken.push(url);
        continue;
      }
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      const links = await page
        .locator("a[href^='/']")
        .evaluateAll((all) => all.map((a) => a.getAttribute("href")!));
      for (const link of links) {
        if (link.startsWith("/api/") || seen.has(link)) continue;
        seen.add(link);
        // Three pages of each kind are enough, such as three problems.
        const kind = link
          .replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, "id")
          .replace(/=[^&]*/g, "=")
          .replace(/(pattern-mastery)\/.+/, "$1/slug");
        const used = samples.get(kind) ?? 0;
        samples.set(kind, used + 1);
        if (used < 3) queue.push(link);
      }
    }
    expect(broken).toEqual([]);
    expect(samples.size).toBeGreaterThan(30);
  });
});
