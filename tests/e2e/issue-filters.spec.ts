import { test, expect } from "@playwright/test";

test("issue filters update automatically and reset pagination", async ({ page }) => {
  const requests: URL[] = [];
  await page.addInitScript(() => {
    localStorage.setItem("bugtracker_token", "test-token");
    localStorage.setItem("bugtracker_user", JSON.stringify({
      id: 2,
      email: "member@example.test",
      role: "member"
    }));
  });

  await page.route("**/api/projects/1/issues**", async (route) => {
    const url = new URL(route.request().url());
    requests.push(url);
    const filtered = url.searchParams.has("status") || url.searchParams.has("search");
    const issue = {
      id: 1,
      issue_key: filtered ? "DEMO-2" : "DEMO-1",
      project_id: 1,
      title: filtered ? "Filtered issue" : "Existing issue",
      description: "An issue returned by the browser test.",
      status: url.searchParams.get("status") ?? "Open",
      priority: "Medium",
      reporter_id: 2,
      created_at: "2025-01-01T00:00:00.000Z",
      updated_at: "2025-01-01T00:00:00.000Z"
    };

    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        data: [issue],
        pagination: {
          page: Number(url.searchParams.get("page")),
          pageSize: 20,
          total: filtered ? 1 : 40
        }
      })
    });
  });
  await page.route("**/api/projects/1/labels", async (route) => {
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ data: [{ id: 1, name: "bug" }] }) });
  });
  await page.route("**/api/projects/1/issue-filters", async (route) => {
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ data: [] }) });
  });

  await page.goto("/projects/1/issues");
  await expect(page.getByText("Page 1 · 40 issues")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Page 2 · 40 issues")).toBeVisible();

  await page.locator("#status-filter").selectOption("Resolved");
  await expect(page.getByText("Page 1 · 1 issue")).toBeVisible();
  expect(requests.at(-1)?.searchParams.get("status")).toBe("Resolved");
  expect(requests.at(-1)?.searchParams.get("page")).toBe("1");

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page.getByText("Page 1 · 40 issues")).toBeVisible();

  await page.getByLabel("Search").fill("filtered");
  await expect(page.getByText("Page 1 · 1 issue")).toBeVisible();
  expect(requests.at(-1)?.searchParams.get("search")).toBe("filtered");
});

test("issue labels filter correctly and saved filters can be applied and deleted", async ({ page }) => {
  const requests: URL[] = [];
  const savedPayloads: Array<{ id: number; name: string; filters: Record<string, string | number> }> = [];
  await page.addInitScript(() => {
    localStorage.setItem("bugtracker_token", "test-token");
    localStorage.setItem("bugtracker_user", JSON.stringify({
      id: 2,
      email: "member@example.test",
      role: "member"
    }));
  });
  await page.route("**/api/projects/1/issues**", async (route) => {
    const url = new URL(route.request().url());
    requests.push(url);
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        data: [],
        pagination: { page: Number(url.searchParams.get("page")), pageSize: 20, total: 0 }
      })
    });
  });
  await page.route("**/api/projects/1/labels", async (route) => {
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ data: [{ id: 1, name: "bug" }] }) });
  });
  await page.route("**/api/projects/1/members", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ data: [
        { id: 2, display_name: "Local Member", membership_role: "member" },
        { id: 3, display_name: "Local Viewer", membership_role: "viewer" }
      ] })
    });
  });
  await page.route("**/api/projects/1/issue-filters", async (route) => {
    if (route.request().method() === "POST") {
      const body = route.request().postDataJSON() as { name: string; filters: Record<string, string | number> };
      const saved = { id: 7, ...body };
      savedPayloads.push(saved);
      await route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify(saved) });
      return;
    }
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ data: savedPayloads.length ? [savedPayloads[0]] : [] })
    });
  });
  await page.route("**/api/projects/1/issue-filters/7", async (route) => {
    await route.fulfill({ status: 204 });
    savedPayloads.length = 0;
  });

  await page.goto("/projects/1/issues");
  await page.locator("#label-filter").selectOption("bug");
  await expect.poll(() => requests.at(-1)?.searchParams.get("label")).toBe("bug");
  await expect(page.locator("#assignee-filter option[value='3']")).toBeAttached();
  await page.locator("#assignee-filter").selectOption("3");
  await expect.poll(() => requests.at(-1)?.searchParams.get("assigneeId")).toBe("3");
  await page.getByLabel("Save current filters as").fill("Triage queue");
  await page.getByRole("button", { name: "Save filter" }).click();
  await expect(page.getByRole("option", { name: "Triage queue" })).toBeAttached();
  expect(savedPayloads[0].filters).toMatchObject({ label: "bug", assigneeId: 3 });

  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.locator("#saved-filter").selectOption("7");
  await expect.poll(() => requests.at(-1)?.searchParams.get("label")).toBe("bug");
  await expect.poll(() => requests.at(-1)?.searchParams.get("assigneeId")).toBe("3");
  await page.getByRole("button", { name: "Delete saved filter" }).click();
  await expect(page.getByRole("option", { name: "Triage queue" })).toHaveCount(0);
});

test("create assignee is independent from the issue-list assignee filter", async ({ page }) => {
  const listRequests: URL[] = [];
  const createdIssues: Array<Record<string, unknown>> = [];
  await page.addInitScript(() => {
    localStorage.setItem("bugtracker_token", "test-token");
    localStorage.setItem("bugtracker_user", JSON.stringify({
      id: 2,
      email: "member@example.test",
      role: "member"
    }));
  });
  await page.route("**/api/projects/1/issues**", async (route) => {
    if (route.request().method() === "POST") {
      createdIssues.push(route.request().postDataJSON() as Record<string, unknown>);
      await route.fulfill({ status: 201, contentType: "application/json", body: "{}" });
      return;
    }
    const url = new URL(route.request().url());
    listRequests.push(url);
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ data: [], pagination: { page: 1, pageSize: 20, total: 0 } })
    });
  });
  await page.route("**/api/projects/1/labels", async (route) => {
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ data: [] }) });
  });
  await page.route("**/api/projects/1/issue-filters", async (route) => {
    await route.fulfill({ contentType: "application/json", body: JSON.stringify({ data: [] }) });
  });
  await page.route("**/api/projects/1/members", async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ data: [
        { id: 2, display_name: "Local Member", membership_role: "member" },
        { id: 3, display_name: "Local Viewer", membership_role: "viewer" }
      ] })
    });
  });

  await page.goto("/projects/1/issues");
  await page.getByRole("button", { name: "Create issue" }).first().click();
  await page.locator("#issue-title").fill("Issue with an assignee");
  await page.locator("#issue-description").fill("A valid issue description for this test.");
  await page.locator("#issue-assignee").selectOption("3");
  await expect(page.locator("#assignee-filter")).toHaveValue("");
  await page.getByRole("button", { name: "Create issue" }).last().click();
  await expect.poll(() => createdIssues.length).toBe(1);
  expect(createdIssues[0]).toMatchObject({ assigneeId: 3 });
  await expect.poll(() => listRequests.length).toBeGreaterThan(0);
  expect(listRequests.at(-1)?.searchParams.has("assigneeId")).toBe(false);

  await page.locator("#assignee-filter").selectOption("3");
  await expect.poll(() => listRequests.at(-1)?.searchParams.get("assigneeId")).toBe("3");
});
