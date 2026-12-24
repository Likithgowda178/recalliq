import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import {
  addProblem,
  expect,
  RECORDS_FILE,
  register,
  STATE_FILE,
  test,
  type Records,
  field,
} from "./helpers";

test("create an account with some records", async ({ page }) => {
  await register(page);

  await addProblem(page, {
    title: "A long title that has to wrap on narrow phones without overflowing",
    difficulty: "Hard",
    topic: "Graphs",
    status: "Attempted",
  });
  const problem = await addProblem(page, {
    title: "Setup problem",
    url: "https://codeforces.com/problemset/problem/4/A",
    status: "Solved",
  });

  await page.getByRole("link", { name: "Add note" }).click();
  await field(page, "Title").fill("Setup note");
  await field(page, "Note", { exact: true }).fill(
    "## Idea\n\nUse a [map](https://example.test).\n\n```python\nseen = {value: index for index, value in enumerate(a_very_long_list_name_that_does_not_fit)}\n```\n\n| Case | Cost |\n| --- | --- |\n| Best | O(1) |",
  );
  await field(page, "Tags (optional)").fill("maps, edge cases");
  await page.getByRole("button", { name: "Create note" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Setup note" }),
  ).toBeVisible();
  const note = new URL(page.url()).pathname;

  // One completed revision, and one that is overdue.
  for (const [title, date] of [
    ["Revised problem", "2020-01-02"],
    ["Overdue problem", "2020-01-03"],
  ]) {
    const address = await addProblem(page, { title, status: "Solved" });
    await page.goto(`${address}/edit`);
    await field(page, "Date solved").fill("2020-01-01");
    await field(page, "Revise on").fill(date);
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("link", { name: "Revise" })).toBeVisible();
  }
  await page.goto("/revision/recall");
  await page.getByRole("button", { name: /^Needed hints/ }).click();
  await expect(
    page.getByRole("heading", { name: "Overdue problem" }),
  ).toBeVisible();

  await page.goto("/roadmaps");
  await page.getByRole("link", { name: "Blind 75" }).click();
  await page.getByRole("button", { name: "Start roadmap" }).click();
  await expect(
    page.getByRole("button", { name: "Stop following" }),
  ).toBeVisible();
  const roadmap = new URL(page.url()).pathname;

  mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  await page.context().storageState({ path: STATE_FILE });
  writeFileSync(
    RECORDS_FILE,
    JSON.stringify({ problem, note, roadmap } satisfies Records),
  );
});
