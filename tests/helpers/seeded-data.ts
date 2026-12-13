import { expect, type APIRequestContext } from "@playwright/test";
import { randomUUID } from "node:crypto";

interface Project {
  id: number;
  name: string;
}

interface Issue {
  id: number;
  issue_key: string;
}

export function uniqueTestName(label: string): string {
  return `${label} ${randomUUID()}`;
}

export async function getDemoProjectId(
  request: APIRequestContext,
  token: string
): Promise<number> {
  const response = await request.get("/api/projects?page=1&pageSize=100", {
    headers: { Authorization: `Bearer ${token}` }
  });
  expect(response.ok()).toBeTruthy();
  const projects = await response.json() as { data: Project[] };
  const project = projects.data.find((item) => item.name === "Demo Commerce");
  if (!project) throw new Error("The Demo Commerce seed project was not found.");
  return project.id;
}

export async function getDemoIssueId(
  request: APIRequestContext,
  token: string
): Promise<number> {
  const projectId = await getDemoProjectId(request, token);
  const response = await request.get(
    `/api/projects/${projectId}/issues?search=Seeded%20checkout%20defect&page=1&pageSize=100`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  expect(response.ok()).toBeTruthy();
  const issues = await response.json() as { data: Issue[] };
  const issue = issues.data.find((item) => item.issue_key === "DEMO-1");
  if (!issue) throw new Error("The DEMO-1 seed issue was not found.");
  return issue.id;
}
