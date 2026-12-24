import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

import {
  expect,
  RECORDS_FILE,
  register,
  STATE_FILE,
  test,
  type Records,
  text,
  withoutAi,
} from "./helpers";

test.use({ storageState: STATE_FILE });

const publicRoutes = ["/", "/login", "/register"];
const routes = [
  ...publicRoutes,
  "/dashboard",
  "/roadmaps",
  "/problems",
  "/revision",
  "/revision?view=overdue",
  "/revision?view=upcoming",
  "/revision?view=history",
  "/revision/recall",
  "/notes",
  "/analytics",
  "/preparation",
  "/preparation/pattern-mastery",
  "/preparation/mistake-journal",
  "/preparation/similar-problems",
  "/preparation/interview-readiness",
  "/preparation/pattern-mastery/heap",
  "/preparation/mistake-journal/new",
  "/preparation/mistake-journal?q=nothing-has-this-text",
  "/preparation/similar-problems?weak=1",
  "/calendar",
  "/calendar?view=week",
  "/ai-studio",
  "/ai-studio?q=nothing-has-this-title",
  "/ai-studio/new",
  "/settings",
  "/settings?tab=revision",
  "/problems/import",
  "/problems/export",
  "/problems/new",
  "/problems?q=nothing-has-this-title",
  "/notes/new",
  "/roadmaps/new",
  // Replaced by the records that setup.ts made.
  "[problem]",
  "[problem]/edit",
  "[note]",
  "[note]/edit",
  "[roadmap]",
  "[mistake]",
  "[mistake]/edit",
  ...(withoutAi
    ? []
    : [
        "/ai-studio/new?problem=[problem]",
        "[aiNote]",
        "[aiNote]/edit",
        "[aiDraft]",
      ]),
];

const toPath = (route: string) =>
  route.replace(/\[(\w+)\]/, (_, name: keyof Records) => {
    const records = JSON.parse(readFileSync(RECORDS_FILE, "utf8")) as Records;
    // As a parameter only the id is needed.
    return route.startsWith("[")
      ? records[name]
      : records[name].split("/").pop()!;
  });

const sidebar = (page: Page) => page.locator('[data-slot="sidebar-container"]');
const toggle = (page: Page) =>
  page.getByRole("button", { name: "Toggle Sidebar" }).first();

for (const route of routes) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${route} fits the screen and is accessible in ${colorScheme}`, async ({
      page,
      context,
    }) => {
      if (publicRoutes.includes(route)) await context.clearCookies();
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });

      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      const response = await page.goto(toPath(route));
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.locator("html")).toHaveClass(
        new RegExp(`\\b${colorScheme}\\b`),
      );

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);

      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations.map(({ id, nodes }) => [id, nodes.map((n) => n.html)]),
      ).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
}

test("sidebar matches the screen size", async ({ page }, { project }) => {
  await page.goto("/dashboard");

  if (project.name === "mobile") {
    await expect(sidebar(page)).toHaveCount(0);
    await toggle(page).click();
    const drawer = page.getByRole("dialog", { name: "Navigation" });
    await expect(drawer).toBeVisible();
    await drawer.getByRole("link", { name: "Mistake Journal" }).click();
    await expect(page).toHaveURL("/preparation/mistake-journal");
    await expect(drawer).toBeHidden();
    return;
  }

  const initial = project.name === "desktop" ? 256 : 48;
  const toggled = project.name === "desktop" ? 48 : 256;
  const width = async () => (await sidebar(page).boundingBox())?.width;

  await expect.poll(width).toBe(initial);
  await toggle(page).click();
  await expect.poll(width).toBe(toggled);
  await page.reload();
  await expect.poll(width).toBe(toggled);
  await page.keyboard.press("Control+b");
  await expect.poll(width).toBe(initial);
});

test("breadcrumbs lead back to the parent page", async ({ page }, {
  project,
}) => {
  test.skip(project.name === "mobile", "Phones show only the current page");
  await page.goto("/preparation/pattern-mastery");
  const breadcrumb = page.getByRole("navigation", { name: "breadcrumb" });
  await breadcrumb
    .getByRole("link", { name: "Intelligent Preparation" })
    .click();
  await expect(page).toHaveURL("/preparation");
});

test("theme choice persists and can be reset", async ({ page, context }) => {
  // The theme belongs to the account, so the shared one stays untouched.
  await context.clearCookies();
  await page.emulateMedia({ colorScheme: "light" });
  await register(page);
  await page.goto("/settings");
  await page.getByRole("button", { name: "Choose theme" }).click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await page.getByRole("tab", { name: "Appearance" }).click();
  await expect(page.getByRole("radio", { name: /^Dark/ })).toBeChecked();

  await page.getByRole("button", { name: "Reset appearance" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Reset appearance" })
    .click();
  await expect(text(page, "Appearance reset")).toBeVisible();
  await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
});

test("unknown addresses and the development gallery are not found", async ({
  page,
}) => {
  for (const path of ["/no-such-page", "/design-system"]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
  }
});
