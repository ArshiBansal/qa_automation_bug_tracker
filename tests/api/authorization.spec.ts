import { test, expect } from "@playwright/test";
import { getDemoProjectId } from "../helpers/seeded-data";

test("protected API route rejects unauthenticated requests", async ({ request }) => {
  const response = await request.get("/api/projects");
  expect(response.status()).toBe(401);
  const body = await response.json();
  expect(body.error.code).toBe("UNAUTHENTICATED");
});

test("protected API route rejects an invalid bearer token", async ({ request }) => {
  const response = await request.get("/api/projects", {
    headers: { Authorization: "Bearer invalid-token" }
  });
  expect(response.status()).toBe(401);
  expect((await response.json()).error.code).toBe("UNAUTHENTICATED");
});

test("viewer cannot list user accounts", async ({ request }) => {
  const login = await request.post("/api/auth/login", {
    data: { email: "viewer@example.test", password: "ChangeMe123!" }
  });
  expect(login.ok()).toBeTruthy();
  const auth = await login.json();
  const response = await request.get("/api/users", {
    headers: { Authorization: `Bearer ${auth.token}` }
  });
  expect(response.status()).toBe(403);
  expect((await response.json()).error.code).toBe("FORBIDDEN");
});

test("viewer cannot create issues", async ({ request }) => {
  const login = await request.post("/api/auth/login", {
    data: { email: "viewer@example.test", password: "ChangeMe123!" }
  });
  const auth = await login.json();
  const projectId = await getDemoProjectId(request, auth.token);
  const response = await request.post(`/api/projects/${projectId}/issues`, {
    headers: { Authorization: `Bearer ${auth.token}` },
    data: { title: "Forbidden issue", description: "Viewer must not create this issue.", priority: "Low" }
  });
  expect(response.status()).toBe(403);
});
