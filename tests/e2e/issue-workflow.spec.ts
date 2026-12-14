import { test, expect } from "@playwright/test";
import { uniqueTestName } from "../helpers/seeded-data";

test("member can create an issue and change its status", async ({ page, request }) => {
  const login = await request.post("/api/auth/login", {
    data: { email: "member@example.test", password: "ChangeMe123!" }
  });
  expect(login.ok()).toBeTruthy();
  const auth = await login.json();
  const projects = await request.get("/api/projects?page=1&pageSize=100", {
    headers: { Authorization: `Bearer ${auth.token}` }
  });
  expect(projects.ok()).toBeTruthy();
  const projectList = await projects.json();
  const project = projectList.data.find(
    (item: { name: string }) => item.name === "Demo Commerce"
  );
  expect(project).toBeDefined();

  await page.addInitScript(({ token, user }) => {
    localStorage.setItem("bugtracker_token", token);
    localStorage.setItem("bugtracker_user", JSON.stringify(user));
  }, { token: auth.token, user: auth.user });

  const issueTitle = uniqueTestName("Browser issue");
  await page.goto(`/projects/${project.id}/issues`);
  await page.getByRole("button", { name: "Create issue" }).click();
  await page.getByLabel("Title").fill(issueTitle);
  await page.getByLabel("Description").fill("Created by the Playwright critical workflow.");
  await page.locator("#issue-priority").selectOption("High");
  await page.getByRole("button", { name: "Create issue" }).click();

  await expect(page.getByText("Browser issue")).toBeVisible();
  await page.getByText("Browser issue").first().click();
  await page.getByLabel("Status").selectOption("In Progress");
  await expect(page.getByLabel("Status")).toHaveValue("In Progress");
  await page.reload();
  await expect(page.getByLabel("Status")).toHaveValue("In Progress");

  await page.getByLabel("Add comment").fill("Verified after reloading the issue.");
  await page.getByRole("button", { name: "Add comment" }).click();
  await expect(page.getByText("Verified after reloading the issue.")).toBeVisible();

  await page.getByRole("link", { name: "← Issue list" }).click();
  await page.getByLabel("Search").fill(issueTitle);
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText(issueTitle)).toBeVisible();
});
