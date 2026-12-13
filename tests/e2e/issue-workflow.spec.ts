import { test, expect } from "@playwright/test";

test("member can create an issue and change its status", async ({ page, request }) => {
  const login = await request.post("/api/auth/login", {
    data: { email: "member@example.test", password: "ChangeMe123!" }
  });
  expect(login.ok()).toBeTruthy();
  const auth = await login.json();

  await page.addInitScript(({ token, user }) => {
    localStorage.setItem("bugtracker_token", token);
    localStorage.setItem("bugtracker_user", JSON.stringify(user));
  }, { token: auth.token, user: auth.user });

  await page.goto("/projects/1/issues");
  await page.getByRole("button", { name: "Create issue" }).click();
  await page.getByLabel("Title").fill(`Browser issue ${Date.now()}`);
  await page.getByLabel("Description").fill("Created by the Playwright critical workflow.");
  await page.getByLabel("Priority").selectOption("High");
  await page.getByRole("button", { name: "Create issue" }).click();

  await expect(page.getByText("Browser issue")).toBeVisible();
  await page.getByText("Browser issue").first().click();
  await page.getByLabel("Status").selectOption("In Progress");
  await expect(page.getByLabel("Status")).toHaveValue("In Progress");
  await page.reload();
  await expect(page.getByLabel("Status")).toHaveValue("In Progress");
});
