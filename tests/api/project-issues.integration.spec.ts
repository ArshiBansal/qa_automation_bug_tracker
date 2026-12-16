import { test, expect, type APIRequestContext } from "@playwright/test";
import { uniqueTestName } from "../helpers/seeded-data";

interface Auth {
  token: string;
  user: { id: number };
}

async function login(request: APIRequestContext, email: string): Promise<Auth> {
  const response = await request.post("/api/auth/login", {
    data: { email, password: "ChangeMe123!" }
  });
  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function createProject(request: APIRequestContext, token: string, name: string) {
  const response = await request.post("/api/projects", {
    headers: { Authorization: `Bearer ${token}` },
    data: { name, description: "Created by database-backed integration coverage." }
  });
  expect(response.status()).toBe(201);
  return response.json() as Promise<{ id: number; name: string }>;
}

async function addMember(
  request: APIRequestContext,
  token: string,
  projectId: number,
  userId: number,
  role: "admin" | "member" | "viewer"
) {
  const response = await request.post(`/api/projects/${projectId}/members`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { userId, role }
  });
  expect(response.status()).toBe(201);
}

async function createIssue(
  request: APIRequestContext,
  token: string,
  projectId: number,
  data: { title: string; priority: "Low" | "Medium" | "High" | "Critical"; assigneeId?: number }
) {
  const response = await request.post(`/api/projects/${projectId}/issues`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      ...data,
      description: "A database-backed issue created for integration coverage."
    }
  });
  expect(response.status()).toBe(201);
  return response.json();
}

test("project creation persists owner membership and enforces unique names", async ({ request }) => {
  const admin = await login(request, "admin@example.test");
  const name = uniqueTestName("QA project");
  const project = await createProject(request, admin.token, name);

  const storedProject = await request.get(`/api/projects/${project.id}`, {
    headers: { Authorization: `Bearer ${admin.token}` }
  });
  expect(storedProject.status()).toBe(200);
  expect((await storedProject.json()).name).toBe(name);

  const members = await request.get(`/api/projects/${project.id}/members`, {
    headers: { Authorization: `Bearer ${admin.token}` }
  });
  expect((await members.json()).data).toContainEqual(
    expect.objectContaining({ id: admin.user.id, membership_role: "admin" })
  );

  const duplicate = await request.post("/api/projects", {
    headers: { Authorization: `Bearer ${admin.token}` },
    data: { name }
  });
  expect(duplicate.status()).toBe(409);
  expect((await duplicate.json()).error.code).toBe("CONFLICT");
});

test("issue keys remain unique across projects with the same name prefix", async ({ request }) => {
  const admin = await login(request, "admin@example.test");
  const member = await login(request, "member@example.test");
  const first = await createProject(request, admin.token, uniqueTestName("QA collision"));
  const second = await createProject(request, admin.token, uniqueTestName("QA collision"));
  await addMember(request, admin.token, first.id, member.user.id, "member");
  await addMember(request, admin.token, second.id, member.user.id, "member");

  const firstIssue = await createIssue(request, member.token, first.id, {
    title: "First colliding-prefix issue",
    priority: "Medium"
  });
  const secondIssue = await createIssue(request, member.token, second.id, {
    title: "Second colliding-prefix issue",
    priority: "Medium"
  });

  expect(firstIssue.issue_key).not.toBe(secondIssue.issue_key);
});

test("issue updates and history persist while rejected transitions leave both unchanged", async ({ request }) => {
  const admin = await login(request, "admin@example.test");
  const member = await login(request, "member@example.test");
  const project = await createProject(request, admin.token, uniqueTestName("QA updates"));
  await addMember(request, admin.token, project.id, member.user.id, "member");

  const created = await createIssue(request, member.token, project.id, {
    title: "Transactional update baseline",
    priority: "High"
  });
  const firstUpdate = await request.patch(`/api/issues/${created.id}`, {
    headers: { Authorization: `Bearer ${member.token}` },
    data: { title: "Persisted issue update", status: "In Progress" }
  });
  expect(firstUpdate.status()).toBe(200);

  const close = await request.patch(`/api/issues/${created.id}`, {
    headers: { Authorization: `Bearer ${member.token}` },
    data: { status: "Closed" }
  });
  expect(close.status()).toBe(200);

  const rejected = await request.patch(`/api/issues/${created.id}`, {
    headers: { Authorization: `Bearer ${member.token}` },
    data: { title: "Must not persist", status: "Resolved" }
  });
  expect(rejected.status()).toBe(400);
  expect((await rejected.json()).error.code).toBe("INVALID_TRANSITION");

  const stored = await request.get(`/api/issues/${created.id}`, {
    headers: { Authorization: `Bearer ${member.token}` }
  });
  expect(await stored.json()).toEqual(expect.objectContaining({
    title: "Persisted issue update",
    status: "Closed"
  }));

  const historyResponse = await request.get(`/api/issues/${created.id}/history`, {
    headers: { Authorization: `Bearer ${member.token}` }
  });
  const history = (await historyResponse.json()).data;
  expect(historyResponse.status()).toBe(200);
  expect(history).toEqual(expect.arrayContaining([
    expect.objectContaining({ field_name: "created", new_value: created.issue_key }),
    expect.objectContaining({ field_name: "title", new_value: "Persisted issue update" }),
    expect.objectContaining({ field_name: "status", new_value: "In Progress" }),
    expect.objectContaining({ field_name: "status", new_value: "Closed" })
  ]));
  expect(history).not.toEqual(expect.arrayContaining([
    expect.objectContaining({ field_name: "title", new_value: "Must not persist" })
  ]));
});

test("project issue filters and pagination return matching persisted records", async ({ request }) => {
  const admin = await login(request, "admin@example.test");
  const member = await login(request, "member@example.test");
  const project = await createProject(request, admin.token, uniqueTestName("QA filters"));
  await addMember(request, admin.token, project.id, member.user.id, "member");

  const tag = uniqueTestName("QA filter").replaceAll(" ", "-");
  const alpha = await createIssue(request, member.token, project.id, {
    title: `${tag} Alpha`,
    priority: "High",
    assigneeId: member.user.id
  });
  const beta = await createIssue(request, member.token, project.id, {
    title: `${tag} Beta`,
    priority: "High",
    assigneeId: member.user.id
  });
  await createIssue(request, member.token, project.id, {
    title: `${tag} Gamma`,
    priority: "Low"
  });

  const query = new URLSearchParams({
    search: tag,
    status: "Open",
    priority: "High",
    assigneeId: String(member.user.id),
    pageSize: "1",
    sortBy: "title",
    sortDirection: "asc"
  });
  const firstPageResponse = await request.get(`/api/projects/${project.id}/issues?${query}`, {
    headers: { Authorization: `Bearer ${member.token}` }
  });
  const firstPage = await firstPageResponse.json();
  expect(firstPageResponse.status()).toBe(200);
  expect(firstPage.data.map((issue: { id: number }) => issue.id)).toEqual([alpha.id]);
  expect(firstPage.pagination).toEqual({ page: 1, pageSize: 1, total: 2 });

  query.set("page", "2");
  const secondPageResponse = await request.get(`/api/projects/${project.id}/issues?${query}`, {
    headers: { Authorization: `Bearer ${member.token}` }
  });
  const secondPage = await secondPageResponse.json();
  expect(secondPageResponse.status()).toBe(200);
  expect(secondPage.data.map((issue: { id: number }) => issue.id)).toEqual([beta.id]);
  expect(secondPage.pagination).toEqual({ page: 2, pageSize: 1, total: 2 });
});

test("membership roles and cross-project boundaries are enforced for issue and comment routes", async ({ request }) => {
  const admin = await login(request, "admin@example.test");
  const member = await login(request, "member@example.test");
  const viewer = await login(request, "viewer@example.test");
  const project = await createProject(request, admin.token, uniqueTestName("QA roles"));
  const otherProject = await createProject(request, admin.token, uniqueTestName("QA private"));
  await addMember(request, admin.token, project.id, member.user.id, "member");
  await addMember(request, admin.token, project.id, viewer.user.id, "viewer");

  const issue = await createIssue(request, member.token, project.id, {
    title: "Role protected comment",
    priority: "Medium"
  });
  const privateIssue = await createIssue(request, admin.token, otherProject.id, {
    title: "Cross project private issue",
    priority: "Low"
  });

  const memberComment = await request.post(`/api/issues/${issue.id}/comments`, {
    headers: { Authorization: `Bearer ${member.token}` },
    data: { body: "Persisted member comment." }
  });
  expect(memberComment.status()).toBe(201);

  const readableComment = await request.get(`/api/issues/${issue.id}/comments`, {
    headers: { Authorization: `Bearer ${viewer.token}` }
  });
  expect((await readableComment.json()).data).toEqual(
    expect.arrayContaining([expect.objectContaining({ body: "Persisted member comment." })])
  );

  const viewerCreate = await request.post(`/api/projects/${project.id}/issues`, {
    headers: { Authorization: `Bearer ${viewer.token}` },
    data: {
      title: "Viewer cannot create",
      description: "A viewer cannot create issues in this project.",
      priority: "Low"
    }
  });
  expect(viewerCreate.status()).toBe(403);

  const viewerUpdate = await request.patch(`/api/issues/${issue.id}`, {
    headers: { Authorization: `Bearer ${viewer.token}` },
    data: { title: "Viewer cannot update" }
  });
  expect(viewerUpdate.status()).toBe(403);

  const viewerComment = await request.post(`/api/issues/${issue.id}/comments`, {
    headers: { Authorization: `Bearer ${viewer.token}` },
    data: { body: "Viewers cannot comment." }
  });
  expect(viewerComment.status()).toBe(403);

  const memberManage = await request.post(`/api/projects/${project.id}/members`, {
    headers: { Authorization: `Bearer ${member.token}` },
    data: { userId: viewer.user.id, role: "member" }
  });
  expect(memberManage.status()).toBe(403);

  const projectResponse = await request.get(`/api/projects/${otherProject.id}`, {
    headers: { Authorization: `Bearer ${member.token}` }
  });
  const issueList = await request.get(`/api/projects/${otherProject.id}/issues`, {
    headers: { Authorization: `Bearer ${member.token}` }
  });
  expect(projectResponse.status()).toBe(403);
  expect(issueList.status()).toBe(403);

  for (const suffix of ["", "/comments", "/history"]) {
    const response = await request.get(`/api/issues/${privateIssue.id}${suffix}`, {
      headers: { Authorization: `Bearer ${member.token}` }
    });
    expect(response.status()).toBe(403);
  }
});
