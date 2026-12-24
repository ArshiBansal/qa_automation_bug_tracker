import { test, expect } from "@playwright/test";
import { uniqueTestName } from "../helpers/seeded-data";

test("empty project dashboard shows zero metrics and an activity empty state", async ({ page, request }) => {
  const login = await request.post("/api/auth/login", {
    data: { email: "admin@example.test", password: "ChangeMe123!" }
  });
  expect(login.ok()).toBeTruthy();
  const auth = await login.json();
  const projectName = uniqueTestName("Empty dashboard");
  const createdProject = await request.post("/api/projects", {
    headers: { Authorization: `Bearer ${auth.token}` },
    data: { name: projectName }
  });
  expect(createdProject.status()).toBe(201);
  const project = await createdProject.json() as { id: number; name: string };

  await page.addInitScript(({ token, user }) => {
    localStorage.setItem("bugtracker_token", token);
    localStorage.setItem("bugtracker_user", JSON.stringify(user));
  }, { token: auth.token, user: auth.user });
  await page.goto(`/projects/${project.id}/dashboard`);

  await expect(page.getByRole("heading", { name: project.name })).toBeVisible();
  await expect(page.getByText("No issue activity has been recorded yet.")).toBeVisible();
  await expect(page.getByText("0", { exact: true })).toHaveCount(11);
});

test("dashboard error state can be retried after the service recovers", async ({ page, request }) => {
  const login = await request.post("/api/auth/login", {
    data: { email: "admin@example.test", password: "ChangeMe123!" }
  });
  expect(login.ok()).toBeTruthy();
  const auth = await login.json();
  const projectName = uniqueTestName("Retry dashboard");
  const createdProject = await request.post("/api/projects", {
    headers: { Authorization: `Bearer ${auth.token}` },
    data: { name: projectName }
  });
  expect(createdProject.status()).toBe(201);
  const project = await createdProject.json() as { id: number };

  await page.addInitScript(({ token, user }) => {
    localStorage.setItem("bugtracker_token", token);
    localStorage.setItem("bugtracker_user", JSON.stringify(user));
  }, { token: auth.token, user: auth.user });
  const dashboardUrl = `**/api/projects/${project.id}/dashboard`;
  await page.route(dashboardUrl, (route) => route.fulfill({
    status: 503,
    contentType: "application/json",
    body: JSON.stringify({ error: { code: "UNAVAILABLE", message: "Dashboard service unavailable." } })
  }));
  await page.goto(`/projects/${project.id}/dashboard`);
  await expect(page.getByRole("alert")).toContainText("Dashboard service unavailable.");

  await page.unroute(dashboardUrl);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: projectName })).toBeVisible();
  await expect(page.getByText("No issue activity has been recorded yet.")).toBeVisible();
});
