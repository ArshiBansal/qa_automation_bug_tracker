import { expect, type APIRequestContext } from "@playwright/test";

interface Project {
  id: number;
  name: string;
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
