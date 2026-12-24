import type { Page } from "@playwright/test";

import {
  addProblem,
  expect,
  logOut,
  register,
  test,
  field,
  text,
} from "./helpers";

/** The phone list and the table both exist, but only one is visible. */
const problemLink = (page: Page, name: string) =>
  page.locator("main").getByRole("link", { name }).filter({ visible: true });

const confirm = (page: Page, name: string) =>
  page.getByRole("alertdialog").getByRole("button", { name }).click();

test("problems: add, find, edit, detect duplicates and delete", async ({
  page,
}) => {
  await register(page);
  await page.goto("/problems");
  await expect(text(page, "No problems yet")).toBeVisible();

  await page.goto("/problems/new");
  await page.getByRole("button", { name: "Add problem" }).click();
  await expect(text(page, "Enter the problem title.")).toBeVisible();
  await expect(text(page, "Choose at least one topic.")).toBeVisible();

  await addProblem(page, {
    title: "Watermelon",
    url: "https://codeforces.com/problemset/problem/4/A",
    status: "Solved",
  });
  await expect(page.getByRole("link", { name: /Codeforces/ })).toHaveAttribute(
    "href",
    "https://codeforces.com/problemset/problem/4/A",
  );
  await addProblem(page, {
    title: "Maze",
    difficulty: "Hard",
    topic: "Graphs",
  });

  // The same problem through another address.
  await page.goto("/problems/new");
  await field(page, "Title").fill("Watermelon again");
  await field(page, "Link (optional)").fill(
    "https://codeforces.com/contest/4/problem/A",
  );
  await text(page, "Arrays", { exact: true }).click();
  await page.getByRole("button", { name: "Add problem" }).click();
  await expect(text(page, /already in your list/)).toBeVisible();

  // The same title is only a warning.
  await field(page, "Title").fill("maze!");
  await field(page, "Link (optional)").fill("");
  await field(page, "Platform").selectOption("LeetCode");
  await page.getByRole("button", { name: "Add problem" }).click();
  await page.getByRole("button", { name: "Add as a separate problem" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "maze!" }),
  ).toBeVisible();

  await page.goto("/problems");
  await expect(text(page, "3 problems", { exact: true })).toBeVisible();
  await field(page, "Search problems").fill("water");
  await expect(page).toHaveURL("/problems?q=water");
  await expect(text(page, "1 of 3 problems match")).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await page.getByRole("button", { name: "Filters" }).click();
  await page.getByRole("checkbox", { name: "Hard" }).click();
  await page.getByRole("checkbox", { name: "Graphs" }).click();
  await page.getByRole("button", { name: "Show results" }).click();
  await expect(page).toHaveURL("/problems?difficulty=hard&topic=graphs");
  await expect(text(page, "1 of 3 problems match")).toBeVisible();
  await page.reload();
  await expect(problemLink(page, "Maze")).toBeVisible();
  await expect(problemLink(page, "Watermelon")).toHaveCount(0);

  await problemLink(page, "Maze").click();
  await page.getByRole("link", { name: "Edit" }).click();
  await field(page, "Title").fill("Maze runner");
  await field(page, "Status").selectOption("Solved");
  await field(page, "Primary pattern").selectOption({ index: 1 });
  await field(page, "Time complexity").fill("O(V + E)");
  await field(page, "Personal remarks").fill("Mark cells when queued.");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Maze runner" }),
  ).toBeVisible();
  await expect(text(page, "O(V + E)")).toBeVisible();
  await expect(text(page, "Mark cells when queued.")).toBeVisible();

  await page.getByRole("button", { name: "Delete" }).click();
  await confirm(page, "Delete");
  await expect(page).toHaveURL("/problems");
  await expect(text(page, "2 problems", { exact: true })).toBeVisible();
});

test("the dashboard follows what is recorded", async ({ page }) => {
  await register(page);
  await expect(
    text(page, "Your numbers start with your first problem"),
  ).toBeVisible();

  const today = await addProblem(page, { title: "One", status: "Solved" });
  await addProblem(page, { title: "Two", status: "Attempted" });
  await addProblem(page, { title: "Three", difficulty: "Hard" });
  await page.goto(`${today}/edit`);
  await field(page, "Date solved").fill("2020-01-01");
  await field(page, "Revise on").fill("2020-01-08");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(text(page, "8 Jan 2020")).toBeVisible();

  await page.goto("/dashboard");
  const tile = (name: string) =>
    page.locator("dl > div").filter({ hasText: name });
  await expect(tile("Solved").first()).toContainText("1of 3 problems");
  await expect(tile("Attempted").first()).toContainText("1");
  await expect(tile("Unsolved")).toContainText("2");
  await expect(tile("Overdue revisions")).toContainText("1");
  await expect(tile("Current streak")).toContainText("1 day");
  await expect(
    page.getByRole("table", { name: "Problems by difficulty and status" }),
  ).toContainText("Hard");
  await expect(page.locator(".recharts-bar-rectangle").first()).toBeVisible();

  await page.goto("/revision");
  await expect(text(page, "Overdue since 8 Jan 2020")).toBeVisible();
});

test("roadmaps: follow a curated one and build your own", async ({ page }) => {
  await register(page);
  await page.goto("/roadmaps");
  await field(page, "Search roadmaps").fill("blind");
  await expect(page).toHaveURL("/roadmaps?q=blind");
  await expect(
    page.getByRole("link", { name: "LeetCode Top Interview 150" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Blind 75" }).click();
  await page.getByRole("button", { name: "Start roadmap" }).click();
  await expect(text(page, "0 of 75", { exact: true })).toBeVisible();

  const first = await page
    .getByRole("link", { name: /^Begin with/ })
    .textContent();
  await field(page, /^Status of/)
    .first()
    .selectOption("Solved");
  await expect(text(page, "1 of 75", { exact: true })).toBeVisible();
  const next = page.getByRole("link", { name: /^Continue with/ });
  await expect(next).toBeVisible();
  expect((await next.textContent())?.replace("Continue", "Begin")).not.toBe(
    first,
  );

  // The same problem is already solved in another roadmap.
  await page.goto("/roadmaps?q=neetcode");
  await expect(
    page.locator("main article").filter({ hasText: "NeetCode 150" }),
  ).toContainText("1 of 150");

  await page.goto("/roadmaps/new");
  await page.getByRole("button", { name: "Create roadmap" }).click();
  await expect(text(page, "Enter a name for the roadmap.")).toBeVisible();
  await field(page, "Name", { exact: true }).fill("Weekend plan");
  await field(page, "Topic name").fill("Warm up");
  const picker = field(page, "Add a problem to Warm up");
  await picker.fill("two sum");
  await page.getByRole("button", { name: /^Two Sum Easy/ }).click();
  await picker.fill("3sum");
  await page.getByRole("button", { name: /^3Sum/ }).first().click();
  await page.getByRole("button", { name: "Move 3Sum up" }).click();
  await page.getByRole("button", { name: "Create roadmap" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Weekend plan" }),
  ).toBeVisible();
  await expect(page.locator("details li").first()).toContainText("3Sum");

  await page.getByRole("link", { name: "Edit" }).click();
  await field(page, "Name", { exact: true }).fill("Weekday plan");
  await page.getByRole("button", { name: "Remove 3Sum" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Weekday plan" }),
  ).toBeVisible();
  await expect(page.locator("details li")).toHaveCount(1);
  await page.getByRole("button", { name: "Delete" }).click();
  await confirm(page, "Delete");
  await expect(page).toHaveURL("/roadmaps");
  await expect(text(page, "Weekday plan")).toHaveCount(0);
});

test("notes: write, preview, find, favourite, edit and delete", async ({
  page,
}) => {
  await register(page);
  const problem = await addProblem(page, { title: "Linked problem" });
  await page.getByRole("link", { name: "Add note" }).click();
  await expect(page.locator("form").filter({ visible: true })).toContainText(
    "Linked problem",
  );
  await field(page, "Title").fill("Hash maps");
  await field(page, "Note", { exact: true }).fill("seen = {}");
  await field(page, "Note", { exact: true }).selectText();
  await page.getByRole("button", { name: "Code block" }).click();
  await expect(field(page, "Note", { exact: true })).toHaveValue(
    "```\nseen = {}\n```",
  );
  await page.getByRole("tab", { name: "Preview" }).click();
  await expect(page.locator(".markdown pre code")).toHaveText("seen = {}\n");
  await field(page, "Tags (optional)").fill("Maps");
  await page.getByRole("button", { name: "Create note" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Hash maps" }),
  ).toBeVisible();

  await page.goto(problem);
  await expect(page.getByRole("link", { name: "Hash maps" })).toBeVisible();

  await page.goto("/notes/new");
  await field(page, "Title").fill("Standalone thought");
  await page.getByRole("button", { name: "Create note" }).click();
  await expect(text(page, "This note is empty.")).toBeVisible();

  await page.goto("/notes");
  await expect(text(page, "2 notes", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Favourite: Hash maps" }).click();
  await page.getByRole("button", { name: "Favourites", exact: true }).click();
  await expect(text(page, "1 note matches")).toBeVisible();
  await field(page, "Tag", { exact: true }).selectOption("maps");
  await expect(page).toHaveURL("/notes?favorites=1&tag=maps");
  await field(page, "Search notes").fill("nothing like this");
  await expect(text(page, "No matching notes")).toBeVisible();
  await page.getByRole("button", { name: "Clear search and filters" }).click();
  await expect(text(page, "2 notes", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Hash maps" }).click();
  await page.getByRole("link", { name: "Edit" }).click();
  await field(page, "Title").fill("Hash maps and sets");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Hash maps and sets" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Delete" }).click();
  await confirm(page, "Delete");
  await expect(page).toHaveURL("/notes");
  await expect(text(page, "1 note", { exact: true })).toBeVisible();
});

test("one user cannot open another user's records", async ({ page }) => {
  await register(page);
  const problem = await addProblem(page, { title: "Private problem" });
  await page.getByRole("link", { name: "Add note" }).click();
  await field(page, "Title").fill("Private note");
  await page.getByRole("button", { name: "Create note" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Private note" }),
  ).toBeVisible();
  const note = new URL(page.url()).pathname;
  await logOut(page);

  await register(page);
  for (const path of [
    problem,
    `${problem}/edit`,
    note,
    `${note}/edit`,
    "/problems/not-an-id",
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    await expect(text(page, /^Private/)).toHaveCount(0);
  }
  await page.goto("/problems");
  await expect(text(page, "No problems yet")).toBeVisible();
  await page.goto("/notes");
  await expect(text(page, "No notes yet")).toBeVisible();
});
