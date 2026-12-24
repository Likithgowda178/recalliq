import type { Page } from "@playwright/test";

import {
  addGoal,
  addProblem,
  expect,
  field,
  logOut,
  recordMistake,
  register,
  test,
  text,
} from "./helpers";

const TODAYS_GOAL = /^Add a goal for (?!this week)/;
const heading = (page: Page, name: string) =>
  page.getByRole("heading", { name, exact: true });
const suggestions = (page: Page) =>
  page.getByRole("region", { name: /Closest|Recommended|Good problems/ });
const toast = (page: Page, message: string) =>
  page.locator("[data-sonner-toast]").filter({ hasText: message });

test("new users get explanations in place of scores", async ({ page }) => {
  await register(page);
  await page.goto("/preparation/pattern-mastery");
  await expect(heading(page, "No scores yet")).toBeVisible();
  await expect(text(page, "Solve 3 more to get a score.")).toHaveCount(16);

  await page.goto("/preparation/interview-readiness");
  await expect(
    heading(page, "Not enough practice for a score yet"),
  ).toBeVisible();
  await expect(text(page, "0 of 20")).toBeVisible();
  await expect(text(page, /does not predict or guarantee/)).toBeVisible();

  await page.goto("/preparation/similar-problems");
  await expect(heading(page, "Good problems to start with")).toBeVisible();
  await expect(text(page, /not based on your practice yet/)).toBeVisible();
  await expect(text(page, /Match \d+ of 100/)).toHaveCount(0);

  await page.goto("/preparation/mistake-journal");
  await expect(heading(page, "No mistakes recorded")).toBeVisible();
});

test("practice gives a pattern a score that explains itself", async ({
  page,
}) => {
  await register(page);
  let address = "";
  for (const title of ["One", "Two", "Three"]) {
    address = await addProblem(page, {
      title,
      topic: "Heap / Priority Queue",
      status: "Solved",
      solvedHow: "On my own",
    });
  }
  await page.goto("/preparation/pattern-mastery");
  await page.getByRole("link", { name: "Heap", exact: true }).click();
  await expect(heading(page, "Your score")).toBeVisible();
  const score = async () =>
    Number(await page.locator("p > .text-3xl:visible").innerText());
  const before = await score();
  await expect(heading(page, "What would help most")).toBeVisible();

  // An honest answer lowers the score.
  await page.goto(address);
  await field(page, "How you solved Three").selectOption(
    "After reading a solution",
  );
  await expect
    .poll(async () => {
      await page.goto("/preparation/pattern-mastery/heap");
      return score();
    })
    .toBeLessThan(before);

  await page.getByRole("link", { name: "Find problems to practise" }).click();
  await expect(heading(page, "Recommended for you")).toBeVisible();
  await expect(field(page, "Pattern", { exact: true })).toHaveValue("heap");
  await expect(suggestions(page).getByRole("listitem").first()).toContainText(
    /Uses Heap/,
  );
});

test("record, change, find and delete mistakes", async ({ page }) => {
  await register(page);
  const problem = await addProblem(page, { title: "Merge lists" });
  await page.getByRole("link", { name: "Record a mistake" }).click();
  await expect(text(page, "Merge lists")).not.toHaveCount(0);

  // The form explains what is missing.
  await page.getByRole("button", { name: "Record mistake" }).click();
  await expect(text(page, "Choose a category.")).toBeVisible();
  await expect(text(page, "Describe what went wrong.")).toBeVisible();

  await recordMistake(page, "Edge-case failure", "Forgot the empty list");
  await page.goto(problem);
  await page.getByRole("link", { name: "Record a mistake" }).click();
  await recordMistake(page, "Edge-case failure", "Lost the last node");

  await page.getByRole("link", { name: "Edit" }).click();
  await field(page, "What went wrong").fill("Dropped the last node");
  await field(page, "Tags (optional)").fill("pointers");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(text(page, "Dropped the last node")).toBeVisible();
  await page.locator("summary").filter({ visible: true }).click();
  await expect(text(page, "Lost the last node")).toBeVisible();

  await page.goto("/preparation/mistake-journal");
  await expect(
    page.getByRole("link", { name: "Edge-case failure in Arrays" }),
  ).toBeVisible();
  await expect(text(page, "2 mistakes", { exact: true })).toBeVisible();
  await field(page, "Search mistakes").fill("empty");
  await expect(text(page, "1 mistake matches")).toBeVisible();
  // On a slow connection, a filter chosen right after typing must survive the
  // search that is sent a moment later.
  const journal = /mistake-journal\?/;
  await page.route(journal, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
  await field(page, "Search mistakes").fill("");
  await field(page, "Tag", { exact: true }).selectOption("pointers");
  await expect(page).toHaveURL("/preparation/mistake-journal?tag=pointers");
  await page.unroute(journal);
  await expect(text(page, "1 mistake matches")).toBeVisible();
  await field(page, "Kind of mistake").selectOption("Logic error");
  await expect(heading(page, "No matching mistakes")).toBeVisible();
  await page.getByRole("button", { name: "Clear search and filters" }).click();
  await expect(text(page, "2 mistakes", { exact: true })).toBeVisible();

  // Both stay on the problem, and deleting one leaves the other.
  await page.goto(problem);
  await page.getByRole("link", { name: "Edge-case failure" }).first().click();
  await expect(heading(page, "What happened")).toBeVisible();
  await page.getByRole("button", { name: "Delete" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(page).toHaveURL("/preparation/mistake-journal");
  await expect(text(page, "1 mistake", { exact: true })).toBeVisible();
});

test("find similar problems, and see others with refresh", async ({ page }) => {
  await register(page);
  await page.goto("/preparation/similar-problems");
  await field(page, "Find problems similar to").fill("3sum");
  await page.getByRole("button", { name: /^3Sum/ }).first().click();
  await expect(text(page, "Similar to 3Sum")).toBeVisible();
  const names = () =>
    suggestions(page).getByRole("heading", { level: 3 }).allInnerTexts();
  await expect(suggestions(page)).toContainText("Closest matches");
  const first = await names();
  expect(first).toHaveLength(6);

  await page.getByRole("button", { name: "Refresh" }).click();
  await expect(page).toHaveURL(/batch=1/);
  await expect(text(page, /This is set 2 of/)).toBeVisible();
  const second = await names();
  expect(second.filter((name) => first.includes(name))).toEqual([]);

  // A new filter starts again from the best matches.
  await field(page, "Difficulty").selectOption("Easy");
  await expect(page).not.toHaveURL(/batch/);
  await expect(page).toHaveURL(/difficulty=easy/);
  await expect(
    suggestions(page).getByText("Medium", { exact: true }),
  ).toHaveCount(0);

  // Solved problems leave the list until they are asked for.
  await expect.poll(names).not.toEqual(first);
  const [title] = await names();
  await suggestions(page)
    .getByRole("link", { name: title, exact: true })
    .click();
  await field(page, "Status").selectOption("Solved");
  await expect(field(page, `How you solved ${title}`)).toBeVisible();
  await page.goBack();
  await expect.poll(names).not.toContain(title);
  await page.getByRole("button", { name: "Include solved" }).click();
  await expect.poll(names).toContain(title);
});

test("plan goals and see them completed", async ({ page }) => {
  await register(page);
  await page.goto("/calendar");
  await addGoal(page, TODAYS_GOAL, { amount: "1", repeat: "2" });
  await expect(toast(page, "2 goals added")).toBeVisible();
  await expect(text(page, "0 of 1", { exact: true })).toBeVisible();
  await addGoal(page, /^Add a goal for this week/, {
    kind: "Something else",
    title: "Read about tries",
  });

  // The same target twice for one day would be a contradiction.
  await page.getByRole("button", { name: TODAYS_GOAL }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Add goal" }).click();
  await expect(dialog.getByText("Enter how many problems.")).toBeVisible();
  await dialog.getByLabel("Problems to solve").fill("3");
  await dialog.getByRole("button", { name: "Add goal" }).click();
  await expect(dialog.getByRole("alert")).toContainText("already have a goal");
  await dialog.getByRole("button", { name: "Cancel" }).click();

  await page.getByRole("checkbox", { name: "Read about tries" }).check();
  await expect(tile(page, "Goals reached")).toContainText("1");

  // Solving a problem completes the target, and plans its revision.
  await addProblem(page, { title: "Counted", status: "Solved" });
  await page.goto("/calendar");
  await expect(text(page, "1 of 1", { exact: true })).toBeVisible();
  await expect(tile(page, "Goals reached")).toContainText("2");
  await expect(
    page.getByRole("link", {
      name: /today: 1 activity completed, 1 of 1 goal reached$/,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /: 1 revision planned, 0 of 1 goal/ }),
  ).toBeVisible();

  await page.goto("/dashboard");
  await expect(text(page, "Solve 1 problem")).toBeVisible();
  await expect(text(page, "Read about tries")).toBeVisible();

  await page.goto("/calendar");
  await page
    .getByRole("button", { name: "Change goal: Solve 1 problem" })
    .click();
  await page.getByRole("dialog").getByLabel("Problems to solve").fill("4");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(text(page, "1 of 4")).toBeVisible();
  await page
    .getByRole("button", { name: "Delete goal: Solve 4 problems" })
    .click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete" })
    .click();
  await expect(text(page, "Solve 4 problems")).toHaveCount(0);
});

test("move through months and weeks", async ({ page }) => {
  await register(page);
  await page.goto("/calendar?date=2026-02-10");
  await expect(heading(page, "February 2026")).toBeVisible();
  await page.getByRole("link", { name: "Next month" }).click();
  await expect(heading(page, "March 2026")).toBeVisible();
  await page.getByRole("link", { name: /^Tuesday 31 March 2026/ }).click();
  await expect(heading(page, "Tuesday 31 March 2026")).toBeVisible();
  // Days that are over cannot get goals.
  await expect(page.getByRole("button", { name: TODAYS_GOAL })).toHaveCount(0);

  await page.getByRole("link", { name: "Week", exact: true }).click();
  await expect(heading(page, "30 Mar to 5 Apr 2026")).toBeVisible();
  await expect(heading(page, "Sunday 5 April 2026")).toBeVisible();
  await page.getByRole("link", { name: "Previous week" }).click();
  await expect(heading(page, "23 Mar to 29 Mar 2026")).toBeVisible();
});

test("other accounts cannot open a mistake", async ({ page }) => {
  await register(page);
  await page.goto("/preparation/mistake-journal/new");
  const address = await recordMistake(page, "Logic error", "Private words");
  await logOut(page);

  await register(page);
  for (const path of [address, `${address}/edit`]) {
    await page.goto(path);
    await expect(text(page, "Private words")).toHaveCount(0);
    expect(await page.content()).not.toContain("Private words");
  }
  await page.goto("/preparation/mistake-journal");
  await expect(heading(page, "No mistakes recorded")).toBeVisible();
});

const tile = (page: Page, name: string) =>
  page.locator("dl > div").filter({ hasText: name, visible: true });
