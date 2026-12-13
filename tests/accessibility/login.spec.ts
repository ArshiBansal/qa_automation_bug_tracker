import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { getDemoProjectId } from "../helpers/seeded-data";

async function expectNoSeriousViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .disableRules(["color-contrast"])
    .analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical"
  );
  expect(serious).toEqual([]);
}

test("login page has no automatically detectable serious accessibility violations", async ({ page }) => {
  await page.goto("/login");
  await expectNoSeriousViolations(page);
});

test("projects page has no automatically detectable serious accessibility violations", async ({ page, request }) => {
  const login = await request.post("/api/auth/login", {
    data: { email: "admin@example.test", password: "ChangeMe123!" }
  });
  expect(login.ok()).toBeTruthy();
  const auth = await login.json();
  await page.addInitScript(({ token, user }) => {
    localStorage.setItem("bugtracker_token", token);
    localStorage.setItem("bugtracker_user", JSON.stringify(user));
  }, { token: auth.token, user: auth.user });
  await getDemoProjectId(request, auth.token);
  await page.goto("/projects");
  await expect(page.getByRole("heading", { name: "Projects" })).toBeVisible();
  await expectNoSeriousViolations(page);
});

test("issue list and detail pages have no automatically detectable serious accessibility violations", async ({ page, request }) => {
  const login = await request.post("/api/auth/login", {
    data: { email: "member@example.test", password: "ChangeMe123!" }
  });
  expect(login.ok()).toBeTruthy();
  const auth = await login.json();
  const projectId = await getDemoProjectId(request, auth.token);
  const issueTitle = `Accessibility issue ${Date.now()}`;
  const createdIssue = await request.post(`/api/projects/${projectId}/issues`, {
    headers: { Authorization: `Bearer ${auth.token}` },
    data: {
      title: issueTitle,
      description: "A unique issue created for accessibility coverage.",
      priority: "Medium"
    }
  });
  expect(createdIssue.status()).toBe(201);
  const issue = await createdIssue.json();
  await page.addInitScript(({ token, user }) => {
    localStorage.setItem("bugtracker_token", token);
    localStorage.setItem("bugtracker_user", JSON.stringify(user));
  }, { token: auth.token, user: auth.user });

  await page.goto(`/projects/${projectId}/issues`);
  await expect(page.getByRole("heading", { name: "Issues" })).toBeVisible();
  await expectNoSeriousViolations(page);

  await page.goto(`/issues/${issue.id}`);
  await expect(page.getByRole("heading", { name: issueTitle })).toBeVisible();
  await expectNoSeriousViolations(page);
});
