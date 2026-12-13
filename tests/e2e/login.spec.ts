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
