import { expect, logIn, logOut, register, test, field, text } from "./helpers";

test("register, stay signed in, log out and back in", async ({
  page,
  context,
}) => {
  const account = await register(page);

  await page.reload();
  await expect(page).toHaveURL("/dashboard");
  const session = (await context.cookies()).find(({ name }) =>
    name.includes("session_token"),
  );
  expect(session?.httpOnly).toBe(true);
  expect(session?.sameSite).toBe("Lax");
  // The session outlives the browser window.
  expect(session!.expires * 1000).toBeGreaterThan(Date.now() + 6 * 86_400_000);

  await logOut(page);
  await page.goto("/notes?tag=maps");
  await expect(page).toHaveURL("/login?next=%2Fnotes%3Ftag%3Dmaps");

  await logIn(page, { ...account, password: "not-the-password" });
  await expect(page.getByRole("alert").first()).toContainText(/password/i);
  await logIn(page, account);
  await expect(page).toHaveURL("/notes?tag=maps");
});

test("an email address can be used once", async ({ page }) => {
  const account = await register(page);
  await logOut(page);
  await page.goto("/register");
  await field(page, "Name").fill("Someone else");
  await field(page, "Email").fill(account.email);
  await field(page, "Password", { exact: true }).fill("another-password");
  await field(page, "Confirm password").fill("another-password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.locator("form").getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL("/register");
});

test("a forged cookie does not open a page", async ({ page, context }) => {
  await context.addCookies([
    {
      name: "better-auth.session_token",
      value: "forged.value",
      domain: "localhost",
      path: "/",
    },
  ]);
  await page.goto("/problems");
  await expect(page).toHaveURL("/login");
});

test("profile and theme are saved to the account", async ({
  page,
  browser,
  extraHTTPHeaders,
}) => {
  const account = await register(page);
  await page.goto("/settings");
  // The form can still be loading, which would mix the old and the new name.
  await expect(async () => {
    await field(page, "Display name").fill("Asha Rao");
    await expect(field(page, "Display name")).toHaveValue("Asha Rao", {
      timeout: 500,
    });
  }).toPass();
  await field(page, "College (optional)").fill("Test College");
  await field(page, "Graduation year (optional)").fill("1800");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(text(page, "Enter a number from 1950 to 2100.")).toBeVisible();
  await field(page, "Graduation year (optional)").fill("2028");
  await field(page, "Daily study target").fill("4");
  await field(page, "Time zone").selectOption("Asia/Tokyo");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(text(page, "Profile saved")).toBeVisible();

  await page.getByRole("button", { name: "Choose theme" }).click();
  await page.getByRole("menuitemradio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await page.waitForLoadState("networkidle");

  // Another browser knows nothing but the account.
  const other = await browser.newContext({
    colorScheme: "light",
    extraHTTPHeaders,
  });
  const second = await other.newPage();
  await second.goto("/login?next=/settings");
  await logIn(second, account);
  await expect(field(second, "Display name")).toHaveValue("Asha Rao");
  await expect(field(second, "Daily study target")).toHaveValue("4");
  await expect(field(second, "Time zone")).toHaveValue("Asia/Tokyo");
  await expect(second.locator("html")).toHaveClass(/\bdark\b/);
  await other.close();
});

test("change the password, then delete the account", async ({ page }) => {
  const account = await register(page);
  const password = `${account.password}-new`;
  await page.goto("/settings");
  await page.getByRole("tab", { name: "Account" }).click();
  await field(page, "Current password").fill(account.password);
  await field(page, "New password", { exact: true }).fill(password);
  await field(page, "Confirm new password").fill(password);
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(text(page, "Password changed")).toBeVisible();

  await field(page, "Your password").fill(password);
  await page.getByRole("button", { name: "Delete account" }).click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Delete account" })
    .click();
  await expect(page).toHaveURL("/");
  await page.goto("/login");
  await logIn(page, { ...account, password });
  await expect(page.locator("form").getByRole("alert")).toBeVisible();
});

test("a login typed before the page is ready is not lost", async ({ page }) => {
  const account = await register(page);
  await logOut(page);
  await page.route("**/_next/static/**/*.js*", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  // Not awaited, because it ends only after the scripts have loaded.
  const loaded = page.goto("/login");
  const button = page.getByRole("button", { name: "Log in" });
  await expect(button).toBeDisabled();
  await field(page, "Email").fill(account.email);
  await field(page, "Password", { exact: true }).fill(account.password);
  await loaded;
  await button.click();
  await expect(page).toHaveURL("/dashboard");
});
