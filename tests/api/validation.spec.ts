import { test, expect, type APIRequestContext } from "@playwright/test";
import { getDemoIssueId, getDemoProjectId } from "../helpers/seeded-data";

async function login(request: APIRequestContext, email: string) {
  const response = await request.post("/api/auth/login", {
    data: { email, password: "ChangeMe123!" }
  });
  expect(response.ok()).toBeTruthy();
  return (await response.json()).token as string;
}

test("malformed and oversized JSON bodies return safe client errors", async ({ request }) => {
  const headers = { "Content-Type": "application/json" };
  const malformed = await request.post("/api/health", { headers, data: "{" });
  expect(malformed.status()).toBe(400);
  const malformedBody = await malformed.json();
  expect(malformedBody.error).toEqual(expect.objectContaining({
    code: "VALIDATION_ERROR",
    message: "Request body must contain valid JSON."
  }));
  expect(malformedBody.error.message).not.toContain("Unexpected end");

  const oversized = await request.post("/api/health", {
    headers,
    data: JSON.stringify({ payload: "x".repeat(100 * 1024) })
  });
  expect(oversized.status()).toBe(413);
  expect((await oversized.json()).error).toEqual(expect.objectContaining({
    code: "PAYLOAD_TOO_LARGE",
    message: "Request body is too large."
  }));
});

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

test("oversized optional bug-report details are rejected on create and update", async ({ request }) => {
  const token = await login(request, "member@example.test");
  const projectId = await getDemoProjectId(request, token);
  const headers = { Authorization: `Bearer ${token}` };
  const tooLongCreate = await request.post(`/api/projects/${projectId}/issues`, {
    headers,
    data: {
      title: "Valid issue title",
      description: "A sufficiently long issue description.",
      priority: "Medium",
      browser: "x".repeat(101)
    }
  });
  expect(tooLongCreate.status()).toBe(400);
  expect((await tooLongCreate.json()).error.code).toBe("VALIDATION_ERROR");

  const issueId = await getDemoIssueId(request, token);
  const tooLongUpdate = await request.patch(`/api/issues/${issueId}`, {
    headers,
    data: { expectedBehavior: "x".repeat(2001) }
  });
  expect(tooLongUpdate.status()).toBe(400);
  expect((await tooLongUpdate.json()).error.code).toBe("VALIDATION_ERROR");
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

test("issue list rejects unsupported filters and pagination instead of silently coercing them", async ({ request }) => {
  const token = await login(request, "member@example.test");
  const projectId = await getDemoProjectId(request, token);
  const headers = { Authorization: `Bearer ${token}` };

  for (const query of [
    "page=0",
    "pageSize=101",
    "page=9007199254740991&pageSize=100",
    "status=Blocked",
    "sortBy=unknown"
  ]) {
    const response = await request.get(`/api/projects/${projectId}/issues?${query}`, { headers });
    expect(response.status(), query).toBe(400);
    expect((await response.json()).error.code).toBe("VALIDATION_ERROR");
  }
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
