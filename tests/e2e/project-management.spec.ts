import { test, expect } from "@playwright/test";
import { uniqueTestName } from "../helpers/seeded-data";

test("admin creates a project and manages its members", async ({ page, request }) => {
  const login = await request.post("/api/auth/login", {
    data: { email: "admin@example.test", password: "ChangeMe123!" }
  });
  expect(login.ok()).toBeTruthy();
  const auth = await login.json();

  await page.addInitScript(({ token, user }) => {
    localStorage.setItem("bugtracker_token", token);
    localStorage.setItem("bugtracker_user", JSON.stringify(user));
  }, { token: auth.token, user: auth.user });

  const projectName = uniqueTestName("Browser project");
  await page.goto("/projects");
  await page.getByLabel("Project name").fill(projectName);
  await page.getByLabel("Description").fill("Created by the project-management browser test.");
  await page.getByRole("button", { name: "Create project" }).click();

  const projectCard = page.locator(".project-card").filter({ hasText: projectName });
  await expect(projectCard).toBeVisible();
  await projectCard.getByRole("button", { name: "Manage members" }).click();

  await page.getByLabel("User").selectOption({ label: "Local Viewer (viewer@example.test)" });
  await page.getByLabel("Membership role").selectOption("viewer");
  await page.getByRole("button", { name: "Add or update member" }).click();
  await expect(page.getByText("viewer@example.test · viewer")).toBeVisible();
});
