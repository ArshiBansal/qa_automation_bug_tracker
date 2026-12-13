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
