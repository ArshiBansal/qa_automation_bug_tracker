import { test, expect } from "@playwright/test";
import { uniqueTestName } from "../helpers/seeded-data";

test.use({ timezoneId: "America/Los_Angeles" });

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
  await page.getByLabel("Reproduction steps (optional)").fill("Open the cart and submit an invalid address.");
  await page.getByLabel("Expected behavior (optional)").fill("The invalid address is rejected.");
  await page.getByLabel("Actual behavior (optional)").fill("The submission fails silently.");
  await page.getByLabel("Environment (optional)").fill("Staging on Windows 11.");
  await page.getByLabel("Browser (optional)").fill("Firefox 135");
  await page.getByLabel("App version (optional)").fill("2.4.0");
  await page.locator("#issue-priority").selectOption("High");
  await page.getByRole("button", { name: "Create issue" }).click();

  await expect(page.getByText(issueTitle, { exact: true })).toBeVisible();
  await page.getByText(issueTitle, { exact: true }).first().click();
  const bugReportDetails = page.getByRole("region", { name: "Bug report details" });
  await expect(bugReportDetails.getByText("Open the cart and submit an invalid address.", { exact: true })).toBeVisible();
  await expect(bugReportDetails.getByText("The invalid address is rejected.", { exact: true })).toBeVisible();
  await expect(bugReportDetails.getByText("The submission fails silently.", { exact: true })).toBeVisible();
  await expect(bugReportDetails.getByText("Staging on Windows 11.", { exact: true })).toBeVisible();
  await expect(bugReportDetails.getByText("Firefox 135", { exact: true })).toBeVisible();
  await expect(bugReportDetails.getByText("2.4.0", { exact: true })).toBeVisible();
  await page.getByLabel("Due date").fill("2025-01-02");
  await page.getByRole("button", { name: "Save changes" }).click();
  const expectedDueDate = await page.evaluate(() => new Date(2025, 0, 2).toLocaleDateString());
  await expect(page.getByText(expectedDueDate, { exact: true })).toBeVisible();
  await page.getByLabel("Expected behavior (optional)").fill("The invalid address remains editable.");
  await page.getByLabel("App version (optional)").fill("2.4.1");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(bugReportDetails.getByText("The invalid address remains editable.", { exact: true })).toBeVisible();
  await expect(bugReportDetails.getByText("2.4.1", { exact: true })).toBeVisible();
  await page.getByLabel("Status").selectOption("In Progress");
  await expect(page.getByLabel("Status")).toHaveValue("In Progress");
  await page.reload();
  await expect(page.getByLabel("Status")).toHaveValue("In Progress");
  await expect(bugReportDetails.getByText("The invalid address remains editable.", { exact: true })).toBeVisible();
  await expect(bugReportDetails.getByText("2.4.1", { exact: true })).toBeVisible();

  await page.getByLabel("Add comment").fill("Verified after reloading the issue.");
  await page.getByRole("button", { name: "Add comment" }).click();
  await expect(page.getByText("Verified after reloading the issue.")).toBeVisible();

  await page.getByRole("link", { name: "← Issue list" }).click();
  await page.getByLabel("Search").fill(issueTitle);
  await expect(page.getByText(issueTitle, { exact: true })).toBeVisible();
});
