import { randomBytes, randomInt } from "node:crypto";
import { test as base, expect, type Page } from "@playwright/test";

/** A signed-in browser and some records, made once by setup.ts. */
const folder = `test-results/auth-${Number(process.env.E2E_SLOT) || 0}`;
export const STATE_FILE = `${folder}/state.json`;
export const RECORDS_FILE = `${folder}/records.json`;

export type Records = {
  problem: string;
  note: string;
  roadmap: string;
  mistake: string;
  /** Empty without AI. */
  aiNote: string;
  aiDraft: string;
};

export const withoutAi = process.env.E2E_WITHOUT_AI === "1";

/**
 * Login attempts are limited per address, so every test gets its own. This
 * works because no proxy sits in front of the test server.
 */
export const test = base.extend({
  extraHTTPHeaders: async ({}, provide) => {
    const part = () => randomInt(1, 255);
    await provide({ "x-forwarded-for": `10.${part()}.${part()}.${part()}` });
  },
});
export { expect };

/**
 * Recent pages stay in the document while hidden, so these only find what the
 * user sees. `getByRole` already does.
 */
export const field = (page: Page, label: string | RegExp, options = {}) =>
  page.getByLabel(label, options).filter({ visible: true });
export const text = (page: Page, content: string | RegExp, options = {}) =>
  page.getByText(content, options).filter({ visible: true });

export function newAccount() {
  const id = randomBytes(6).toString("hex");
  return {
    name: `Tester ${id.slice(0, 4)}`,
    email: `tester-${id}@example.test`,
    password: randomBytes(12).toString("hex"),
  };
}
export type Account = ReturnType<typeof newAccount>;

export async function register(page: Page, account = newAccount()) {
  await page.goto("/register");
  await field(page, "Name").fill(account.name);
  await field(page, "Email").fill(account.email);
  await field(page, "Password", { exact: true }).fill(account.password);
  await field(page, "Confirm password").fill(account.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/dashboard");
  return account;
}

export async function logIn(page: Page, { email, password }: Account) {
  await field(page, "Email").fill(email);
  await field(page, "Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

export async function logOut(page: Page) {
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page).toHaveURL("/login");
}

/** Records a mistake on the page that is open, and returns its address. */
export async function recordMistake(
  page: Page,
  kind: string,
  description: string,
) {
  await field(page, "Kind of mistake").selectOption(kind);
  await field(page, "What went wrong").fill(description);
  await page.getByRole("button", { name: "Record mistake" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: kind }),
  ).toBeVisible();
  return new URL(page.url()).pathname;
}

/** Adds a goal in the dialog that `trigger` opens. */
export async function addGoal(
  page: Page,
  trigger: RegExp,
  values: { kind?: string; amount?: string; title?: string; repeat?: string },
) {
  await page.getByRole("button", { name: trigger }).click();
  const dialog = page.getByRole("dialog");
  if (values.kind) await dialog.getByLabel("Goal").selectOption(values.kind);
  if (values.amount)
    await dialog.getByLabel(/^Problems to/).fill(values.amount);
  if (values.title) {
    await dialog.getByLabel("What you want to do").fill(values.title);
  }
  if (values.repeat) await dialog.getByLabel(/in a row$/).fill(values.repeat);
  await dialog.getByRole("button", { name: "Add goal" }).click();
  await expect(dialog).toBeHidden();
}

/** Generates AI notes for the problem at `address`; returns the draft's address. */
export async function generateAiNote(
  page: Page,
  address: string,
  approach = "",
) {
  await page.goto(`/ai-studio/new?problem=${address.split("/").pop()}`);
  await field(page, "Your approach (optional)").fill(approach);
  await page
    .getByRole("button", { name: "Generate AI Revision Notes" })
    .click();
  await expect(page).toHaveURL(/\/ai-studio\/[0-9a-f-]{36}$/, {
    timeout: 20_000,
  });
  return new URL(page.url()).pathname;
}

/** Adds a problem through the form and returns its address. */
export async function addProblem(
  page: Page,
  values: {
    title: string;
    url?: string;
    difficulty?: string;
    topic?: string;
    status?: string;
    solvedHow?: string;
    solvedOn?: string;
  },
) {
  await page.goto("/problems/new");
  await field(page, "Title").fill(values.title);
  if (values.url) await field(page, "Link (optional)").fill(values.url);
  await field(page, "Difficulty").selectOption(values.difficulty ?? "Easy");
  await text(page, values.topic ?? "Arrays", { exact: true }).click();
  await field(page, "Status").selectOption(values.status ?? "Not started");
  if (values.solvedHow) {
    await field(page, "How you solved it (optional)").selectOption(
      values.solvedHow,
    );
  }
  if (values.solvedOn) await field(page, "Date solved").fill(values.solvedOn);
  await page.getByRole("button", { name: "Add problem" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: values.title }),
  ).toBeVisible();
  return new URL(page.url()).pathname;
}
