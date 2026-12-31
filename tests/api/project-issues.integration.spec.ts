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
  data: {
    title: string;
    priority: "Low" | "Medium" | "High" | "Critical";
    assigneeId?: number;
    reproductionSteps?: string;
    expectedBehavior?: string;
    actualBehavior?: string;
    environment?: string;
    browser?: string;
    appVersion?: string;
    resolutionReason?: string;
    fixedVersion?: string;
    labels?: string[];
  }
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

test("membership management returns not-found errors instead of database constraint failures", async ({ request }) => {
  const admin = await login(request, "admin@example.test");
  const member = await login(request, "member@example.test");
  const project = await createProject(request, admin.token, uniqueTestName("QA membership errors"));

  const missingProject = await request.post("/api/projects/2147483647/members", {
    headers: { Authorization: `Bearer ${admin.token}` },
    data: { userId: member.user.id, role: "member" }
  });
  expect(missingProject.status()).toBe(404);
  expect((await missingProject.json()).error.code).toBe("NOT_FOUND");

  const missingUser = await request.post(`/api/projects/${project.id}/members`, {
    headers: { Authorization: `Bearer ${admin.token}` },
    data: { userId: 2147483647, role: "member" }
  });
  expect(missingUser.status()).toBe(404);
  expect((await missingUser.json()).error.code).toBe("NOT_FOUND");

  const missingMembership = await request.delete(
    `/api/projects/${project.id}/members/${member.user.id}`,
    { headers: { Authorization: `Bearer ${admin.token}` } }
  );
  expect(missingMembership.status()).toBe(404);
  expect((await missingMembership.json()).error.code).toBe("NOT_FOUND");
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

test("optional bug-report details persist on create and update", async ({ request }) => {
  const admin = await login(request, "admin@example.test");
  const member = await login(request, "member@example.test");
  const project = await createProject(request, admin.token, uniqueTestName("QA bug report"));
  await addMember(request, admin.token, project.id, member.user.id, "member");

  const created = await createIssue(request, member.token, project.id, {
    title: "Structured bug report",
    priority: "High",
    reproductionSteps: "Open the cart and submit an invalid address.",
    expectedBehavior: "The invalid address is rejected with a clear message.",
    actualBehavior: "The order submission fails without explanation.",
    environment: "Staging on Windows 11",
    browser: "Firefox 135",
    appVersion: "2.4.0"
  });
  expect(created).toMatchObject({
    reproduction_steps: "Open the cart and submit an invalid address.",
    expected_behavior: "The invalid address is rejected with a clear message.",
    actual_behavior: "The order submission fails without explanation.",
    environment: "Staging on Windows 11",
    browser: "Firefox 135",
    app_version: "2.4.0"
  });

  const update = await request.patch(`/api/issues/${created.id}`, {
    headers: { Authorization: `Bearer ${member.token}` },
    data: {
      expectedBehavior: "The order should remain a draft.",
      actualBehavior: null,
      browser: "Chromium 131"
    }
  });
  expect(update.status()).toBe(200);
  const updatedIssue = await request.get(`/api/issues/${created.id}`, {
    headers: { Authorization: `Bearer ${member.token}` }
  });
  expect(updatedIssue.status()).toBe(200);
  expect(await updatedIssue.json()).toMatchObject({
    reproduction_steps: "Open the cart and submit an invalid address.",
    expected_behavior: "The order should remain a draft.",
    actual_behavior: null,
    environment: "Staging on Windows 11",
    browser: "Chromium 131",
    app_version: "2.4.0"
  });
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

test("project dashboard reports totals, breakdowns, overdue issues, and recent history", async ({ request }) => {
  const admin = await login(request, "admin@example.test");
  const member = await login(request, "member@example.test");
  const project = await createProject(request, admin.token, uniqueTestName("QA dashboard"));
  await addMember(request, admin.token, project.id, member.user.id, "viewer");

  const issue = await createIssue(request, admin.token, project.id, {
    title: "Dashboard overdue issue",
    priority: "Critical"
  });
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const dueDate = await request.patch(`/api/issues/${issue.id}`, {
    headers: { Authorization: `Bearer ${admin.token}` },
    data: { status: "In Progress", dueDate: yesterday }
  });
  expect(dueDate.status()).toBe(200);

  const dashboard = await request.get(`/api/projects/${project.id}/dashboard`, {
    headers: { Authorization: `Bearer ${member.token}` }
  });
  expect(dashboard.status()).toBe(200);
  expect(await dashboard.json()).toMatchObject({
    project: { id: project.id },
    summary: { total_issues: 1, open_issues: 1, overdue_issues: 1 },
    byStatus: { "In Progress": 1, Open: 0, Resolved: 0, Closed: 0 },
    byPriority: { Critical: 1, High: 0, Medium: 0, Low: 0 },
    recentActivity: expect.arrayContaining([
      expect.objectContaining({ issue_key: issue.issue_key, field_name: "status", new_value: "In Progress" })
    ])
  });

  const privateProject = await createProject(request, admin.token, uniqueTestName("QA private dashboard"));
  const forbidden = await request.get(`/api/projects/${privateProject.id}/dashboard`, {
    headers: { Authorization: `Bearer ${member.token}` }
  });
  expect(forbidden.status()).toBe(403);
});

test("issue search treats SQL wildcard characters as literal text", async ({ request }) => {
  const admin = await login(request, "admin@example.test");
  const member = await login(request, "member@example.test");
  const project = await createProject(request, admin.token, uniqueTestName("QA literal search"));
  await addMember(request, admin.token, project.id, member.user.id, "member");
  const issue = await createIssue(request, member.token, project.id, {
    title: "Literal 100%_ marker",
    priority: "Low"
  });

  const query = new URLSearchParams({ search: "100%_" });
  const response = await request.get(`/api/projects/${project.id}/issues?${query}`, {
    headers: { Authorization: `Bearer ${member.token}` }
  });
  expect(response.status()).toBe(200);
  expect((await response.json()).data.map((item: { id: number }) => item.id)).toEqual([issue.id]);
});

test("global administrator still follows project-level viewer permissions", async ({ request }) => {
  const admin = await login(request, "admin@example.test");
  const member = await login(request, "member@example.test");
  const project = await createProject(request, admin.token, uniqueTestName("QA scoped role"));
  await addMember(request, admin.token, project.id, member.user.id, "viewer");
  const issue = await createIssue(request, admin.token, project.id, {
    title: "Scoped permission baseline",
    priority: "Medium"
  });

  const update = await request.patch(`/api/issues/${issue.id}`, {
    headers: { Authorization: `Bearer ${admin.token}` },
    data: { title: "Admin membership downgraded" }
  });
  expect(update.status()).toBe(200);
  await addMember(request, admin.token, project.id, admin.user.id, "viewer");
  const adminWrite = await request.patch(`/api/issues/${issue.id}`, {
    headers: { Authorization: `Bearer ${admin.token}` },
    data: { title: "Global admin must still be a project viewer" }
  });
  expect(adminWrite.status()).toBe(403);
});

test("global viewer can write when assigned a project member role", async ({ request }) => {
  const admin = await login(request, "admin@example.test");
  const viewer = await login(request, "viewer@example.test");
  const project = await createProject(request, admin.token, uniqueTestName("QA global viewer"));
  await addMember(request, admin.token, project.id, viewer.user.id, "member");

  const created = await createIssue(request, viewer.token, project.id, {
    title: "Project role grants write access",
    priority: "Low"
  });
  expect(created.reporter_id).toBe(viewer.user.id);

  const updated = await request.patch(`/api/issues/${created.id}`, {
    headers: { Authorization: `Bearer ${viewer.token}` },
    data: { title: "Project role remains authoritative" }
  });
  expect(updated.status()).toBe(200);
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

  const commentHistory = await request.get(`/api/issues/${issue.id}/history`, {
    headers: { Authorization: `Bearer ${member.token}` }
  });
  expect(commentHistory.status()).toBe(200);
  const history = (await commentHistory.json()).data;
  expect(history).toContainEqual(expect.objectContaining({
    field_name: "comment",
    old_value: null,
    new_value: "Comment added"
  }));
  expect(history).not.toEqual(expect.arrayContaining([
    expect.objectContaining({ new_value: "Persisted member comment." })
  ]));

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

test("resolution metadata remains optional while project labels assign, filter, and delete transactionally", async ({ request }) => {
  const admin = await login(request, "admin@example.test");
  const member = await login(request, "member@example.test");
  const viewer = await login(request, "viewer@example.test");
  const project = await createProject(request, admin.token, uniqueTestName("QA triage"));
  await addMember(request, admin.token, project.id, member.user.id, "member");
  await addMember(request, admin.token, project.id, viewer.user.id, "viewer");

  const viewerLabel = await request.post(`/api/projects/${project.id}/labels`, {
    headers: { Authorization: `Bearer ${viewer.token}` },
    data: { name: "Viewer cannot create" }
  });
  expect(viewerLabel.status()).toBe(403);

  const labelResponse = await request.post(`/api/projects/${project.id}/labels`, {
    headers: { Authorization: `Bearer ${member.token}` },
    data: { name: "  Needs review  " }
  });
  expect(labelResponse.status()).toBe(201);
  const label = await labelResponse.json();
  expect(label).toMatchObject({ name: "Needs review", project_id: project.id });
  const duplicateLabel = await request.post(`/api/projects/${project.id}/labels`, {
    headers: { Authorization: `Bearer ${admin.token}` },
    data: { name: "needs REVIEW" }
  });
  expect(duplicateLabel.status()).toBe(409);

  const legacyIssue = await createIssue(request, member.token, project.id, {
    title: "Existing status workflow remains supported",
    priority: "High"
  });
  expect(legacyIssue).toMatchObject({ resolution_reason: null, fixed_version: null, labels: [] });
  const taggedIssue = await createIssue(request, member.token, project.id, {
    title: "Issue with project label",
    priority: "High",
    labels: ["needs review"]
  });
  expect(taggedIssue.labels).toEqual(["Needs review"]);

  const foreignProject = await createProject(request, admin.token, uniqueTestName("QA foreign label"));
  const foreignLabel = await request.post(`/api/projects/${foreignProject.id}/labels`, {
    headers: { Authorization: `Bearer ${admin.token}` },
    data: { name: "Foreign label" }
  });
  expect(foreignLabel.status()).toBe(201);
  const resolutionUpdate = await request.patch(`/api/issues/${legacyIssue.id}`, {
    headers: { Authorization: `Bearer ${member.token}` },
    data: { resolutionReason: "Corrected the validation rule.", fixedVersion: "3.2.1" }
  });
  expect(resolutionUpdate.status()).toBe(200);
  expect(await resolutionUpdate.json()).toMatchObject({
    resolution_reason: "Corrected the validation rule.",
    fixed_version: "3.2.1"
  });
  const statusOnlyUpdate = await request.patch(`/api/issues/${legacyIssue.id}`, {
    headers: { Authorization: `Bearer ${member.token}` },
    data: { status: "In Progress" }
  });
  expect(statusOnlyUpdate.status()).toBe(200);
  const resolveWithoutMetadata = await request.patch(`/api/issues/${taggedIssue.id}`, {
    headers: { Authorization: `Bearer ${member.token}` },
    data: { status: "In Progress" }
  });
  expect(resolveWithoutMetadata.status()).toBe(200);
  const resolvedWithoutMetadata = await request.patch(`/api/issues/${taggedIssue.id}`, {
    headers: { Authorization: `Bearer ${member.token}` },
    data: { status: "Resolved" }
  });
  expect(resolvedWithoutMetadata.status()).toBe(200);
  expect(await resolvedWithoutMetadata.json()).toMatchObject({
    status: "Resolved",
    resolution_reason: null,
    fixed_version: null
  });

  const filtered = await request.get(
    `/api/projects/${project.id}/issues?${new URLSearchParams({ label: "NEEDS review" })}`,
    { headers: { Authorization: `Bearer ${member.token}` } }
  );
  expect(filtered.status()).toBe(200);
  expect((await filtered.json()).data.map((issue: { id: number }) => issue.id)).toEqual([taggedIssue.id]);

  const rejectedForeignLabel = await request.patch(`/api/issues/${taggedIssue.id}`, {
    headers: { Authorization: `Bearer ${member.token}` },
    data: { labels: ["Foreign label"], title: "This title must roll back" }
  });
  expect(rejectedForeignLabel.status()).toBe(400);
  const unchanged = await request.get(`/api/issues/${taggedIssue.id}`, {
    headers: { Authorization: `Bearer ${member.token}` }
  });
  expect(await unchanged.json()).toMatchObject({ title: "Issue with project label", labels: ["Needs review"] });

  const removed = await request.delete(`/api/projects/${project.id}/labels/${label.id}`, {
    headers: { Authorization: `Bearer ${admin.token}` }
  });
  expect(removed.status()).toBe(204);
  const unlabeled = await request.get(`/api/issues/${taggedIssue.id}`, {
    headers: { Authorization: `Bearer ${member.token}` }
  });
  expect((await unlabeled.json()).labels).toEqual([]);
});

test("saved issue filters are validated, project-scoped, and private to their owner", async ({ request }) => {
  const admin = await login(request, "admin@example.test");
  const member = await login(request, "member@example.test");
  const project = await createProject(request, admin.token, uniqueTestName("QA saved filters"));
  await addMember(request, admin.token, project.id, member.user.id, "member");
  const base = `/api/projects/${project.id}/issue-filters`;

  const saved = await request.post(base, {
    headers: { Authorization: `Bearer ${member.token}` },
    data: { name: "High-priority review", filters: { priority: "High", label: "review", sortBy: "updatedAt" } }
  });
  expect(saved.status()).toBe(201);
  const filter = await saved.json();
  expect(filter).toMatchObject({
    project_id: project.id,
    user_id: member.user.id,
    name: "High-priority review",
    filters: { priority: "High", label: "review", sortBy: "updatedAt" }
  });

  const duplicate = await request.post(base, {
    headers: { Authorization: `Bearer ${member.token}` },
    data: { name: "high-PRIORITY REVIEW", filters: {} }
  });
  expect(duplicate.status()).toBe(409);
  const invalid = await request.post(base, {
    headers: { Authorization: `Bearer ${member.token}` },
    data: { name: "Bad filter", filters: { status: "Blocked" } }
  });
  expect(invalid.status()).toBe(400);

  const ownList = await request.get(base, { headers: { Authorization: `Bearer ${member.token}` } });
  expect((await ownList.json()).data).toEqual([expect.objectContaining({ id: filter.id })]);
  const otherList = await request.get(base, { headers: { Authorization: `Bearer ${admin.token}` } });
  expect((await otherList.json()).data).toEqual([]);

  const cannotDeleteOthers = await request.delete(`${base}/${filter.id}`, {
    headers: { Authorization: `Bearer ${admin.token}` }
  });
  expect(cannotDeleteOthers.status()).toBe(404);
  const deleted = await request.delete(`${base}/${filter.id}`, {
    headers: { Authorization: `Bearer ${member.token}` }
  });
  expect(deleted.status()).toBe(204);
});
