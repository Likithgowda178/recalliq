import {
  addProblem,
  expect,
  field,
  generateAiNote,
  logOut,
  register,
  test,
  text,
  withoutAi,
} from "./helpers";

test.describe("with OpenAI", () => {
  test.skip(withoutAi, "This server has no OpenAI key");

  test("generate, save, edit, regenerate, approve and delete", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await register(page);
    const problem = await addProblem(page, {
      title: "Studio problem",
      status: "Solved",
    });
    await page.goto(`/notes/new?problem=${problem.split("/").pop()}`);
    await field(page, "Title").fill("Written by me");
    await field(page, "Note", { exact: true }).fill("Only my own words");
    await page.getByRole("button", { name: "Create note" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Written by me" }),
    ).toBeVisible();
    const personalNote = new URL(page.url()).pathname;

    // Opening the page generates nothing.
    await page.goto("/ai-studio");
    await expect(text(page, /^0 of \d+ generations used/)).toBeVisible();
    await page.getByRole("link", { name: "Generate notes" }).click();
    await field(page, "Find a problem by title").fill("Studio");
    await page.getByRole("button", { name: /Studio problem/ }).click();
    await expect(page).toHaveURL(/problem=/);

    const first = await generateAiNote(page, problem);
    await expect(
      page.getByRole("heading", { name: "Pattern recognition clues" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("button", { name: "Delete" })).toBeVisible();

    await page.getByRole("link", { name: "Edit", exact: true }).click();
    await field(page, "Intuition").fill("My better explanation");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page).toHaveURL(first);
    await expect(text(page, "My better explanation")).toBeVisible();

    // The saved note stays until the new one is approved.
    const second = await generateAiNote(page, problem, "second try");
    await expect(text(page, /stay in use until you approve/)).toBeVisible();
    await page.goto(first);
    await expect(text(page, "My better explanation")).toBeVisible();
    await expect(text(page, "Saved", { exact: true }).first()).toBeVisible();
    await page.goto(second);
    await page.getByRole("button", { name: "Approve and replace" }).click();
    await expect(
      page.getByRole("button", { name: "Approve and replace" }),
    ).toBeHidden();
    await page.reload();
    await expect(text(page, /second version of the concept/)).toBeVisible();

    await page.goto(first);
    await expect(text(page, /This is an earlier version/)).toBeVisible();
    await expect(text(page, "My better explanation")).toBeVisible();

    // The problem page keeps both kinds apart.
    await page.goto(problem);
    await expect(
      page.getByRole("heading", { name: "My personal notes" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "AI revision notes" }),
    ).toBeVisible();

    await page.goto(second);
    await page.getByRole("button", { name: "Delete" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete" })
      .click();
    await expect(page).toHaveURL("/ai-studio");
    await expect(text(page, "1 AI note")).toBeVisible();
    await page.goto(personalNote);
    await expect(text(page, "Only my own words")).toBeVisible();
  });

  test("a failure is explained and leaves everything as it was", async ({
    page,
  }) => {
    await register(page);
    for (const [title, words] of [
      ["mock-outage", /could not be reached/],
      ["mock-malformed", /wrong form/],
    ] as const) {
      const problem = await addProblem(page, { title });
      await page.goto(`/ai-studio/new?problem=${problem.split("/").pop()}`);
      await page
        .getByRole("button", { name: "Generate AI Revision Notes" })
        .click();
      await expect(text(page, words)).toBeVisible({ timeout: 20_000 });
      await expect(text(page, /RAW|SECRET/)).toHaveCount(0);
      await page.goto(problem);
      await expect(text(page, "No AI notes for this problem")).toBeVisible();
    }
  });

  test("other accounts cannot open AI notes", async ({ page }) => {
    await register(page);
    const problem = await addProblem(page, { title: "Private problem" });
    const note = await generateAiNote(page, problem);
    await logOut(page);
    await register(page);
    for (const path of [
      note,
      `${note}/edit`,
      `/ai-studio/new?problem=${problem.split("/").pop()}`,
    ]) {
      await page.goto(path);
      await expect(
        page.getByRole("heading", { name: "Page not found" }),
      ).toBeVisible();
    }
    await page.goto("/ai-studio");
    await expect(text(page, "No AI notes yet")).toBeVisible();
  });
});

test("without OpenAI the studio explains itself", async ({ page }) => {
  test.skip(!withoutAi, "Run with E2E_WITHOUT_AI=1");
  await register(page);
  for (const path of ["/ai-studio", "/ai-studio/new"]) {
    await page.goto(path);
    await expect(
      text(page, /Generating is not set up on this server/),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Generate AI Revision Notes" }),
    ).toHaveCount(0);
  }
});
