import { test, expect } from "@playwright/test";
import { uniqueTestName } from "../helpers/seeded-data";

test("issue write controls follow project membership rather than global role", async ({ page, request }) => {
  const [adminLogin, memberLogin] = await Promise.all([
    request.post("/api/auth/login", {
      data: { email: "admin@example.test", password: "ChangeMe123!" }
    }),
    request.post("/api/auth/login", {
      data: { email: "member@example.test", password: "ChangeMe123!" }
    })
  ]);
  expect(adminLogin.ok()).toBeTruthy();
  expect(memberLogin.ok()).toBeTruthy();
  const admin = await adminLogin.json();
  const member = await memberLogin.json();

  const projectResponse = await request.post("/api/projects", {
    headers: { Authorization: `Bearer ${admin.token}` },
    data: { name: uniqueTestName("Role-aware UI"), description: "Project role UI coverage." }
  });
  expect(projectResponse.status()).toBe(201);
  const project = await projectResponse.json() as { id: number };

  const issueResponse = await request.post(`/api/projects/${project.id}/issues`, {
    headers: { Authorization: `Bearer ${admin.token}` },
    data: {
      title: uniqueTestName("Viewer issue"),
      description: "An issue available to a project viewer.",
      priority: "Medium"
    }
  });
  expect(issueResponse.status()).toBe(201);
  const issue = await issueResponse.json() as { id: number; title: string };

  const membershipResponse = await request.post(`/api/projects/${project.id}/members`, {
    headers: { Authorization: `Bearer ${admin.token}` },
    data: { userId: member.user.id, role: "viewer" }
  });
  expect(membershipResponse.status()).toBe(201);

  const memberHeaders = { Authorization: `Bearer ${member.token}` };
  const deniedCreate = await request.post(`/api/projects/${project.id}/issues`, {
    headers: memberHeaders,
    data: {
      title: "Viewer cannot create",
      description: "Project viewers cannot create issues.",
      priority: "Low"
    }
  });
  expect(deniedCreate.status()).toBe(403);
  expect((await request.patch(`/api/issues/${issue.id}`, {
    headers: memberHeaders,
    data: { title: "Viewer cannot edit" }
  })).status()).toBe(403);
  expect((await request.post(`/api/issues/${issue.id}/comments`, {
    headers: memberHeaders,
    data: { body: "Project viewers cannot comment." }
  })).status()).toBe(403);

  await page.addInitScript(({ token, user }) => {
    localStorage.setItem("bugtracker_token", token);
    localStorage.setItem("bugtracker_user", JSON.stringify(user));
  }, { token: member.token, user: member.user });

  const listMembershipLoaded = page.waitForResponse((response) =>
    response.url().includes(`/api/projects/${project.id}/members`) &&
    response.request().method() === "GET" &&
    response.ok()
  );
  await page.goto(`/projects/${project.id}/issues`);
  await listMembershipLoaded;
  await expect(page.getByText(issue.title, { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Create issue" })).toHaveCount(0);

  const detailMembershipLoaded = page.waitForResponse((response) =>
    response.url().includes(`/api/projects/${project.id}/members`) &&
    response.request().method() === "GET"
  );
  await page.goto(`/issues/${issue.id}`);
  expect((await detailMembershipLoaded).ok()).toBeTruthy();
  await expect(page.getByRole("heading", { name: issue.title })).toBeVisible();
  await expect(page.getByLabel("Status")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Edit issue" })).toHaveCount(0);
  await expect(page.getByLabel("Add comment")).toHaveCount(0);
});
