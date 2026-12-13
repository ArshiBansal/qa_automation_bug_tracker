import { test, expect, type APIRequestContext } from "@playwright/test";
import { getDemoIssueId, getDemoProjectId } from "../helpers/seeded-data";

async function login(request: APIRequestContext, email: string) {
  const response = await request.post("/api/auth/login", {
    data: { email, password: "ChangeMe123!" }
  });
  expect(response.ok()).toBeTruthy();
  return (await response.json()).token as string;
}

test("issue title boundary: too short is rejected", async ({ request }) => {
  const token = await login(request, "member@example.test");
  const projectId = await getDemoProjectId(request, token);
  const response = await request.post(`/api/projects/${projectId}/issues`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      title: "x",
      description: "Valid description for the boundary test.",
      priority: "Medium"
    }
  });
  expect(response.status()).toBe(400);
  const body = await response.json();
  expect(body.error.code).toBe("VALIDATION_ERROR");
});

test("unsupported issue priority is rejected", async ({ request }) => {
  const token = await login(request, "member@example.test");
  const projectId = await getDemoProjectId(request, token);
  const response = await request.post(`/api/projects/${projectId}/issues`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      title: "Valid title",
      description: "Valid description for the boundary test.",
      priority: "Urgent"
    }
  });
  expect(response.status()).toBe(400);
});

test("whitespace-only comment is rejected", async ({ request }) => {
  const token = await login(request, "member@example.test");
  const projectId = await getDemoProjectId(request, token);
  const createdIssue = await request.post(`/api/projects/${projectId}/issues`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      title: `Whitespace comment ${Date.now()}`,
      description: "A valid issue created for the comment validation test.",
      priority: "Medium"
    }
  });
  expect(createdIssue.status()).toBe(201);
  const issue = await createdIssue.json();
  const response = await request.post(`/api/issues/${issue.id}/comments`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { body: "   " }
  });
  expect(response.status()).toBe(400);
});

test("project and user routes are registered without first listing projects", async ({ request }) => {
  const adminToken = await login(request, "admin@example.test");
  const memberToken = await login(request, "member@example.test");
  const projectId = await getDemoProjectId(request, memberToken);

  const users = await request.get("/api/users", {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  const project = await request.get(`/api/projects/${projectId}`, {
    headers: { Authorization: `Bearer ${memberToken}` }
  });

  expect(users.status()).toBe(200);
  expect(project.status()).toBe(200);
});

test("impossible due dates are rejected", async ({ request }) => {
  const token = await login(request, "member@example.test");
  const projectId = await getDemoProjectId(request, token);
  const response = await request.post(`/api/projects/${projectId}/issues`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      title: "Invalid due date",
      description: "A calendar-invalid due date must not be stored.",
      priority: "Medium",
      dueDate: "2025-02-29"
    }
  });

  expect(response.status()).toBe(400);
});

test("empty issue updates are rejected without changing the seeded issue", async ({ request }) => {
  const token = await login(request, "member@example.test");
  const issueId = await getDemoIssueId(request, token);
  const headers = { Authorization: `Bearer ${token}` };
  const before = await request.get(`/api/issues/${issueId}`, { headers });
  expect(before.status()).toBe(200);
  const originalIssue = await before.json();

  const update = await request.patch(`/api/issues/${issueId}`, {
    headers,
    data: {}
  });
  expect(update.status()).toBe(400);
  expect((await update.json()).error.code).toBe("VALIDATION_ERROR");

  const after = await request.get(`/api/issues/${issueId}`, { headers });
  expect(await after.json()).toEqual(originalIssue);
});

test("concurrent issue creation allocates distinct keys and records history", async ({ request }) => {
  const token = await login(request, "member@example.test");
  const projectId = await getDemoProjectId(request, token);
  const headers = { Authorization: `Bearer ${token}` };
  const creates = await Promise.all(
    ["Concurrent issue one", "Concurrent issue two"].map((title) =>
      request.post(`/api/projects/${projectId}/issues`, {
        headers,
        data: {
          title,
          description: "Created concurrently to verify issue key allocation.",
          priority: "Medium"
        }
      })
    )
  );

  expect(creates.map((response) => response.status())).toEqual([201, 201]);
  const issues = await Promise.all(creates.map((response) => response.json()));
  expect(new Set(issues.map((issue) => issue.issue_key)).size).toBe(2);

  for (const issue of issues) {
    const history = await request.get(`/api/issues/${issue.id}/history`, { headers });
    expect(history.status()).toBe(200);
    expect((await history.json()).data).toContainEqual(
      expect.objectContaining({ field_name: "created", new_value: issue.issue_key })
    );
  }
});
