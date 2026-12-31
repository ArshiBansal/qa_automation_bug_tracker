import { test, expect } from "@playwright/test";

test("member can sign in and sign out", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("member@example.test");
  await page.getByLabel("Password").fill("ChangeMe123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("invalid credentials do not expose account existence", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("unknown@example.test");
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert")).toContainText("Email or password is incorrect");
});

test("corrupt stored sessions sign out safely and clear session keys", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("bugtracker_token", "stale-token");
    localStorage.setItem("bugtracker_user", "{not valid JSON");
  });
  await page.goto("/projects");

  await expect(page).toHaveURL(/\/login$/);
  const sessionKeys = await page.evaluate(() => ({
    token: localStorage.getItem("bugtracker_token"),
    user: localStorage.getItem("bugtracker_user")
  }));
  expect(sessionKeys).toEqual({ token: null, user: null });
});

test("stored users with an invalid shape sign out safely and clear session keys", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("bugtracker_token", "stale-token");
    localStorage.setItem("bugtracker_user", JSON.stringify({
      id: "2",
      email: "member@example.test",
      role: "member"
    }));
  });
  await page.goto("/projects");

  await expect(page).toHaveURL(/\/login$/);
  const sessionKeys = await page.evaluate(() => ({
    token: localStorage.getItem("bugtracker_token"),
    user: localStorage.getItem("bugtracker_user")
  }));
  expect(sessionKeys).toEqual({ token: null, user: null });
});
