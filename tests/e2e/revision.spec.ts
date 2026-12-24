import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import {
  addProblem,
  expect,
  field,
  logOut,
  register,
  test,
  text,
} from "./helpers";

async function addDueProblem(page: Page, title: string, reviseOn: string) {
  const address = await addProblem(page, { title, status: "Solved" });
  await page.goto(`${address}/edit`);
  await field(page, "Date solved").fill("2020-01-01");
  await field(page, "Revise on").fill(reviseOn);
  await field(page, "Personal remarks").fill(`Trick for ${title}`);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("link", { name: "Revise" })).toBeVisible();
  return address;
}
const tile = (page: Page, name: string) =>
  page.locator("dl > div").filter({ hasText: name, visible: true });
const view = (page: Page, name: RegExp) =>
  page.getByRole("navigation", { name: "Revision lists" }).getByRole("link", {
    name,
  });

test("revise in recall mode, and see it everywhere", async ({ page }) => {
  await register(page);
  await page.goto("/revision");
  await expect(text(page, "Nothing due today")).toBeVisible();

  // Solving a problem schedules its first revision for tomorrow.
  const fresh = await addProblem(page, { title: "Fresh", status: "Solved" });
  await page.goto("/revision?view=upcoming");
  await expect(
    page.getByRole("link", { name: "Fresh", exact: true }),
  ).toBeVisible();

  const first = await addDueProblem(page, "First", "2020-01-08");
  await addDueProblem(page, "Second", "2020-01-09");
  await page.goto("/revision");
  await expect(text(page, "Overdue since 8 Jan 2020")).toBeVisible();
  await page.getByRole("link", { name: "Start revising" }).click();
  await expect(page).toHaveURL("/revision/recall");

  await expect(page.getByRole("heading", { name: "First" })).toBeVisible();
  expect(await page.content()).not.toContain("Trick for First");
  await page.getByRole("button", { name: "Show my notes" }).click();
  await expect(text(page, "Trick for First")).toBeVisible();
  await page.getByRole("button", { name: /^Easy.*Again in 3 days/ }).click();

  await expect(page.getByRole("heading", { name: "Second" })).toBeVisible();
  await expect(text(page, "Trick for First")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Show my notes" }),
  ).toBeVisible();
  await expect(text(page, "1 of 2", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /^Forgot.*Again tomorrow/ }).click();
  await expect(text(page, "You are done for today")).toBeVisible();

  await page.goto("/revision");
  await expect(tile(page, "Revised today")).toContainText("2");
  await expect(tile(page, "Revision streak")).toContainText("1 day");
  await view(page, /^History/).click();
  await expect(page).toHaveURL("/revision?view=history");
  await expect(text(page, "Needed hints", { exact: true })).toHaveCount(0);
  await expect(
    page
      .locator("main")
      .getByText("Forgot", { exact: true })
      .filter({ visible: true }),
  ).toBeVisible();

  await page.goto(first);
  await expect(
    page.getByRole("heading", { name: "Revision history" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Revise" })).toHaveCount(0);

  await page.goto("/analytics");
  await expect(tile(page, "Success rate")).toContainText("50%");
  await expect(tile(page, "Done on time")).toContainText("0%");
  await expect(
    page.getByRole("table", { name: /^Revisions on each/ }),
  ).toContainText("Forgot");
  await page.goto("/dashboard");
  await expect(tile(page, "To revise today")).toContainText("2 done today");

  // A problem that is not due cannot be opened in recall mode.
  await page.goto(`/revision/recall?problem=${fresh.split("/").at(-1)}`);
  await expect(text(page, "You are done for today")).toBeVisible();
});

test("a second tab cannot save the same revision twice", async ({
  page,
  context,
}) => {
  await register(page);
  await addDueProblem(page, "Twice", "2020-01-08");
  const other = await context.newPage();
  for (const tab of [page, other]) {
    await tab.goto("/revision/recall");
    await expect(tab.getByRole("heading", { name: "Twice" })).toBeVisible();
  }
  await page.getByRole("button", { name: /^Easy/ }).click();
  await expect(text(page, "You are done for today")).toBeVisible();
  await other.getByRole("button", { name: /^Forgot/ }).click();
  await expect(text(other, /^Already saved/)).toBeVisible();
  await page.goto("/revision?view=history");
  await expect(text(page, /^Revised \d/)).toHaveCount(1);
  await expect(
    page
      .locator("main")
      .getByText("Easy", { exact: true })
      .filter({ visible: true }),
  ).toBeVisible();
});

test("the user's own intervals are used", async ({ page }) => {
  await register(page);
  await page.goto("/settings?tab=revision");
  const intervals = field(page, "Days between revisions");
  await expect(intervals).toHaveValue("1, 3, 7, 14, 30, 60");
  await intervals.fill("5, 2");
  await page.getByRole("button", { name: "Save intervals" }).click();
  await expect(
    text(page, "Each interval must be longer than the one before it."),
  ).toBeVisible();
  await intervals.fill("2, 5");
  await page.getByRole("button", { name: "Save intervals" }).click();
  await expect(text(page, "Intervals saved")).toBeVisible();
  await addDueProblem(page, "Custom", "2020-01-08");
  await page.goto("/revision/recall");
  await expect(
    page.getByRole("button", { name: /Again in 5 days/ }),
  ).toBeVisible();
});

const CSV = [
  "Problem name,URL,Level,Tags,Status,Date solved,Comment",
  'Imported one,https://example.test/1,Easy,"Arrays; Graphs",Solved,03/04/2020,"Fine, thanks"',
  "Broken,,Impossible,Arrays,,,=1+1",
  "Imported one,https://example.test/1,Easy,Arrays,,,",
].join("\r\n");

test("import a file, get the rows left out, and export", async ({ page }) => {
  await register(page);
  await page.goto("/problems/import");
  // A file chosen before the page is interactive would be ignored.
  await page.waitForLoadState("networkidle");
  const choose = (name: string, content: string | Buffer) =>
    page.getByLabel("CSV file").setInputFiles({
      name,
      mimeType: "text/csv",
      buffer: Buffer.from(content),
    });
  await choose("broken.csv", 'a,b\n"open');
  await expect(text(page, /quote opened on line 2/)).toBeVisible();
  await choose("problems.csv", CSV);

  // The columns are recognised by their names.
  await expect(field(page, "Title")).toHaveValue("0");
  await expect(field(page, "Remarks (optional)")).toHaveValue("6");
  await field(page, "Difficulty").selectOption("Not in the file");
  await expect(page.getByRole("button", { name: "Check rows" })).toBeDisabled();
  await field(page, "Difficulty").selectOption("Level");
  await page.getByRole("button", { name: "Check rows" }).click();
  await expect(tile(page, "Rows with errors")).toContainText("2");
  await expect(text(page, /"03\/04\/2020" is not a date like/)).toBeVisible();

  await page.getByRole("button", { name: "Back to columns" }).click();
  await field(page, "Dates in this file").selectOption("Day first, 23/12/2026");
  await page.getByRole("button", { name: "Check rows" }).click();
  await expect(tile(page, "Ready to import")).toContainText("1");
  await expect(tile(page, "Duplicates")).toContainText("1");
  await expect(
    text(page, /Difficulty "Impossible" is not known/),
  ).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  await page.getByRole("button", { name: "Import 1 problem" }).click();
  await expect(
    page.getByRole("heading", { name: "1 problem imported" }),
  ).toBeVisible();
  const leftOut = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download rows not imported" })
    .click();
  const report = readFileSync(await (await leftOut).path(), "utf8");
  expect(report).toContain("Line,Reason,Problem name");
  expect(report).toContain('"Difficulty ""Impossible"" is not known.');
  expect(report).toContain(",'=1+1");
  expect(report).toContain("The same problem as on line 2.");

  // Imported problems wait until the user spreads them out.
  await page.goto("/revision");
  await expect(
    text(page, "1 solved problem has no revision date."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Schedule them" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Schedule" })
    .click();
  await expect(text(page, "1 problem scheduled")).toBeVisible();
  await expect(view(page, /^Upcoming/)).toContainText("1");

  await page.goto("/problems");
  await page.getByRole("link", { name: "Export" }).click();
  await expect(text(page, "Nothing to export yet.").first()).toBeVisible();
  const exported = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download 1 problem" }).click();
  const download = await exported;
  expect(download.suggestedFilename()).toMatch(
    /^recalliq-problems-\d{4}-\d{2}-\d{2}\.csv$/,
  );
  const csv = readFileSync(await download.path(), "utf8");
  expect(csv).toContain("Imported one,https://example.test/1,Other,Easy");
  expect(csv).toContain("2020-04-03");

  await logOut(page);
  const response = await page.request.get("/api/export/problems");
  expect(response.status()).toBe(401);
  expect(await response.text()).not.toContain("Imported");
  await register(page);
  expect((await page.request.get("/api/export/secrets")).status()).toBe(404);
  expect(
    await (await page.request.get("/api/export/problems")).text(),
  ).not.toContain("Imported");
});
