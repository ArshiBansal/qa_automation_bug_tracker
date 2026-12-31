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

test("late membership responses cannot replace or mutate the currently selected project", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("bugtracker_token", "test-token");
    localStorage.setItem("bugtracker_user", JSON.stringify({
      id: 1,
      email: "admin@example.test",
      role: "admin"
    }));
  });
  await page.route("**/api/projects", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ data: [
        { id: 1, name: "Project Alpha", description: "", creator_id: 1 },
        { id: 2, name: "Project Beta", description: "", creator_id: 1 }
      ] })
    });
  });

  let releaseAlpha!: () => void;
  const alphaResponseGate = new Promise<void>((resolve) => { releaseAlpha = resolve; });
  const alphaRequestStarted = page.waitForRequest((request) => request.url().endsWith("/api/projects/1/members"));
  await page.route("**/api/projects/1/members", async (route) => {
    await alphaResponseGate;
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ data: [
        { id: 10, display_name: "Alpha-only member", email: "alpha@example.test", membership_role: "member" }
      ] })
    });
  });
  await page.route("**/api/projects/2/members", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ data: [
        { id: 11, display_name: "Beta-only member", email: "beta@example.test", membership_role: "member" }
      ] })
    });
  });
  await page.route("**/api/users", async (route) => {
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ data: [] }) });
  });
  let removedPath = "";
  await page.route("**/api/projects/2/members/11", async (route) => {
    removedPath = new URL(route.request().url()).pathname;
    await route.fulfill({ status: 204 });
  });

  await page.goto("/projects");
  await page.locator(".project-card").filter({ hasText: "Project Alpha" }).getByRole("button", { name: "Manage members" }).click();
  await alphaRequestStarted;
  await page.locator(".project-card").filter({ hasText: "Project Beta" }).getByRole("button", { name: "Manage members" }).click();
  await expect(page.getByText("Beta-only member", { exact: true })).toBeVisible();
  await expect(page.getByText("Alpha-only member", { exact: true })).toHaveCount(0);

  const lateAlphaResponse = page.waitForResponse((response) =>
    response.url().endsWith("/api/projects/1/members")
  );
  releaseAlpha();
  await lateAlphaResponse;
  await expect(page.getByText("Alpha-only member", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Remove" }).click();
  expect(removedPath).toBe("/api/projects/2/members/11");
});
