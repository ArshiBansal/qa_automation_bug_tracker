import express from "express";
import { z } from "zod";
import { pool } from "../database/pool";
import {
  issueCreateSchema,
  issueListQuerySchema,
  paginationSchema,
  parsePositiveId,
  projectIdSchema,
  toLikeSearchPattern
} from "./schemas";
import { error, membership, replaceIssueLabels } from "./shared";

export const projectRoutes = express.Router();

projectRoutes.get("/projects", async (req, res) => {
  const parsed = paginationSchema.safeParse(req.query);
  if (!parsed.success) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid pagination.", parsed.error.flatten());
  }
  const { page, pageSize } = parsed.data;
  const offset = (page - 1) * pageSize;
  if (!Number.isSafeInteger(offset)) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid pagination.");
  }
  const result = await pool.query(
    `SELECT p.id, p.name, p.description, p.creator_id, p.created_at
     FROM projects p
     JOIN project_memberships pm ON pm.project_id = p.id
     WHERE pm.user_id = $1
     ORDER BY p.name ASC, p.id ASC
     LIMIT $2 OFFSET $3`,
    [req.user!.id, pageSize, offset]
  );
  const count = await pool.query(
    "SELECT COUNT(*)::int AS total FROM project_memberships WHERE user_id = $1",
    [req.user!.id]
  );
  res.json({ data: result.rows, pagination: { page, pageSize, total: count.rows[0].total } });
});

projectRoutes.get("/users", async (req, res) => {
  if (req.user!.role !== "admin") {
    return error(res, 403, "FORBIDDEN", "Only admins can list accounts.");
  }
  const users = await pool.query(
    `SELECT id, display_name, email, role, active
     FROM users
     WHERE active = TRUE
     ORDER BY display_name ASC, id ASC`
  );
  res.json({ data: users.rows });
});

projectRoutes.get("/projects/:projectId", async (req, res) => {
  const parsedId = projectIdSchema.safeParse(req.params.projectId);
  if (!parsedId.success) return error(res, 400, "VALIDATION_ERROR", "Invalid project id.");
  const projectId = parsedId.data;
  if (!(await membership(projectId, req.user!.id))) {
    return error(res, 403, "FORBIDDEN", "You do not have access to this project.");
  }
  const project = await pool.query("SELECT * FROM projects WHERE id = $1", [projectId]);
  if (!project.rows[0]) return error(res, 404, "NOT_FOUND", "Project not found.");
  res.json(project.rows[0]);
});

projectRoutes.get("/projects/:projectId/members", async (req, res) => {
  const parsedId = projectIdSchema.safeParse(req.params.projectId);
  if (!parsedId.success) return error(res, 400, "VALIDATION_ERROR", "Invalid project id.");
  const projectId = parsedId.data;
  if (!(await membership(projectId, req.user!.id))) {
    return error(res, 403, "FORBIDDEN", "You do not have access to this project.");
  }
  const members = await pool.query(
    `SELECT u.id, u.display_name, u.email, u.role, u.active,
            pm.membership_role, pm.created_at
     FROM project_memberships pm
     JOIN users u ON u.id = pm.user_id
     WHERE pm.project_id = $1
     ORDER BY u.display_name ASC, u.id ASC`,
    [projectId]
  );
  res.json({ data: members.rows });
});

projectRoutes.post("/projects", async (req, res) => {
  if (req.user!.role !== "admin") {
    return error(res, 403, "FORBIDDEN", "Only admins can create projects.");
  }
  const parsed = z.object({
    name: z.string().trim().min(3).max(100),
    description: z.string().trim().max(1000).default("")
  }).safeParse(req.body);
  if (!parsed.success) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid project details.", parsed.error.flatten());
  }
  try {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const project = await client.query(
        "INSERT INTO projects (name, description, creator_id) VALUES ($1, $2, $3) RETURNING *",
        [parsed.data.name, parsed.data.description, req.user!.id]
      );
      await client.query(
        "INSERT INTO project_memberships (user_id, project_id, membership_role) VALUES ($1, $2, 'admin')",
        [req.user!.id, project.rows[0].id]
      );
      await client.query("COMMIT");
      res.status(201).json(project.rows[0]);
    } catch (transactionError) {
      await client.query("ROLLBACK");
      throw transactionError;
    } finally {
      client.release();
    }
  } catch (projectError) {
    if (typeof projectError === "object" && projectError !== null && "code" in projectError &&
      projectError.code === "23505") {
      return error(res, 409, "CONFLICT", "A project with this name already exists.");
    }
    throw projectError;
  }
});

projectRoutes.post("/projects/:projectId/members", async (req, res) => {
  if (req.user!.role !== "admin") {
    return error(res, 403, "FORBIDDEN", "Only admins can manage membership.");
  }
  const parsedId = projectIdSchema.safeParse(req.params.projectId);
  if (!parsedId.success) return error(res, 400, "VALIDATION_ERROR", "Invalid project id.");
  const projectId = parsedId.data;
  const parsed = z.object({
    userId: z.number().int().min(1).max(2147483647),
    role: z.enum(["admin", "member", "viewer"])
  }).safeParse(req.body);
  if (!parsed.success) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid membership details.", parsed.error.flatten());
  }
  const project = await pool.query("SELECT id FROM projects WHERE id = $1", [projectId]);
  if (!project.rows[0]) return error(res, 404, "NOT_FOUND", "Project not found.");
  const user = await pool.query("SELECT id FROM users WHERE id = $1 AND active = TRUE", [parsed.data.userId]);
  if (!user.rows[0]) return error(res, 404, "NOT_FOUND", "User not found.");
  await pool.query(
    `INSERT INTO project_memberships (user_id, project_id, membership_role)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, project_id) DO UPDATE SET membership_role = EXCLUDED.membership_role`,
    [parsed.data.userId, projectId, parsed.data.role]
  );
  res.status(201).json({ userId: parsed.data.userId, projectId, role: parsed.data.role });
});

projectRoutes.delete("/projects/:projectId/members/:userId", async (req, res) => {
  if (req.user!.role !== "admin") {
    return error(res, 403, "FORBIDDEN", "Only admins can manage membership.");
  }
  const projectId = projectIdSchema.safeParse(req.params.projectId);
  const userId = parsePositiveId(req.params.userId);
  if (!projectId.success || !userId.success) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid project or user id.");
  }
  const project = await pool.query("SELECT id FROM projects WHERE id = $1", [projectId.data]);
  if (!project.rows[0]) return error(res, 404, "NOT_FOUND", "Project not found.");
  const user = await pool.query("SELECT id FROM users WHERE id = $1", [userId.data]);
  if (!user.rows[0]) return error(res, 404, "NOT_FOUND", "User not found.");
  const deleted = await pool.query("DELETE FROM project_memberships WHERE project_id = $1 AND user_id = $2", [
    projectId.data,
    userId.data
  ]);
  if (!deleted.rowCount) return error(res, 404, "NOT_FOUND", "Project membership not found.");
  res.status(204).send();
});

projectRoutes.get("/projects/:projectId/dashboard", async (req, res) => {
  const parsedId = projectIdSchema.safeParse(req.params.projectId);
  if (!parsedId.success) return error(res, 400, "VALIDATION_ERROR", "Invalid project id.");
  const projectId = parsedId.data;
  if (!(await membership(projectId, req.user!.id))) {
    return error(res, 403, "FORBIDDEN", "You do not have access to this project.");
  }
  const project = await pool.query("SELECT id, name FROM projects WHERE id = $1", [projectId]);
  if (!project.rows[0]) return error(res, 404, "NOT_FOUND", "Project not found.");

  const totals = await pool.query(
    `SELECT COUNT(*)::int AS total_issues,
            COUNT(*) FILTER (WHERE status IN ('Open', 'In Progress'))::int AS open_issues,
            COUNT(*) FILTER (
              WHERE due_date < CURRENT_DATE AND status NOT IN ('Resolved', 'Closed')
            )::int AS overdue_issues
     FROM issues WHERE project_id = $1`,
    [projectId]
  );
  const statuses = await pool.query(
    "SELECT status, COUNT(*)::int AS count FROM issues WHERE project_id = $1 GROUP BY status",
    [projectId]
  );
  const priorities = await pool.query(
    "SELECT priority, COUNT(*)::int AS count FROM issues WHERE project_id = $1 GROUP BY priority",
    [projectId]
  );
  const activity = await pool.query(
    `SELECT i.issue_key, i.title, ih.field_name, ih.old_value, ih.new_value,
            ih.created_at, u.display_name AS actor_name
     FROM issue_history ih
     JOIN issues i ON i.id = ih.issue_id
     LEFT JOIN users u ON u.id = ih.actor_id
     WHERE i.project_id = $1
     ORDER BY ih.created_at DESC, ih.id DESC
     LIMIT 8`,
    [projectId]
  );
  const statusCounts = Object.fromEntries(statuses.rows.map((row) => [row.status, row.count]));
  const priorityCounts = Object.fromEntries(priorities.rows.map((row) => [row.priority, row.count]));
  res.json({
    project: project.rows[0],
    summary: totals.rows[0],
    byStatus: Object.fromEntries(["Open", "In Progress", "Resolved", "Closed"].map(
      (status) => [status, statusCounts[status] ?? 0]
    )),
    byPriority: Object.fromEntries(["Low", "Medium", "High", "Critical"].map(
      (priority) => [priority, priorityCounts[priority] ?? 0]
    )),
    recentActivity: activity.rows
  });
});

projectRoutes.get("/projects/:projectId/issues", async (req, res) => {
  const parsedId = projectIdSchema.safeParse(req.params.projectId);
  if (!parsedId.success) return error(res, 400, "VALIDATION_ERROR", "Invalid project id.");
  const projectId = parsedId.data;
  if (!(await membership(projectId, req.user!.id))) {
    return error(res, 403, "FORBIDDEN", "You do not have access to this project.");
  }
  const parsedQuery = issueListQuerySchema.safeParse(req.query);
  if (!parsedQuery.success) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid issue filters.", parsedQuery.error.flatten());
  }
  const { page, pageSize, search, status, priority, assigneeId, label, sortBy, sortDirection } = parsedQuery.data;
  const offset = (page - 1) * pageSize;
  if (!Number.isSafeInteger(offset)) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid issue filters.");
  }
  const values: unknown[] = [projectId];
  const clauses = ["i.project_id = $1"];

  if (search) {
    values.push(toLikeSearchPattern(search));
    clauses.push(`(i.title ILIKE $${values.length} OR i.description ILIKE $${values.length})`);
  }
  if (status) {
    values.push(status);
    clauses.push(`i.status = $${values.length}`);
  }
  if (priority) {
    values.push(priority);
    clauses.push(`i.priority = $${values.length}`);
  }
  if (assigneeId !== undefined) {
    values.push(assigneeId);
    clauses.push(`i.assignee_id = $${values.length}`);
  }
  if (label) {
    values.push(label);
    clauses.push(`EXISTS (
      SELECT 1 FROM issue_labels il JOIN project_labels pl ON pl.id = il.label_id
      WHERE il.issue_id = i.id AND LOWER(pl.name) = LOWER($${values.length})
    )`);
  }

  const sortMap: Record<typeof sortBy, string> = {
    createdAt: "i.created_at",
    updatedAt: "i.updated_at",
    title: "i.title",
    priority: "i.priority"
  };
  values.push(pageSize, offset);
  const result = await pool.query(
    `SELECT i.*, u.display_name AS reporter_name, a.display_name AS assignee_name,
            COALESCE((
              SELECT ARRAY_AGG(pl.name ORDER BY pl.name)
              FROM issue_labels il
              JOIN project_labels pl ON pl.id = il.label_id
              WHERE il.issue_id = i.id
            ), ARRAY[]::VARCHAR[]) AS labels
     FROM issues i
     JOIN users u ON u.id = i.reporter_id
     LEFT JOIN users a ON a.id = i.assignee_id
     WHERE ${clauses.join(" AND ")}
     ORDER BY ${sortMap[sortBy]} ${sortDirection.toUpperCase()}, i.id ASC
     LIMIT $${values.length - 1} OFFSET $${values.length}`,
    values
  );
  const countValues = values.slice(0, -2);
  const count = await pool.query(
    `SELECT COUNT(*)::int AS total FROM issues i WHERE ${clauses.join(" AND ")}`,
    countValues
  );
  res.json({ data: result.rows, pagination: { page, pageSize, total: count.rows[0].total } });
});

projectRoutes.post("/projects/:projectId/issues", async (req, res) => {
  const parsedId = projectIdSchema.safeParse(req.params.projectId);
  if (!parsedId.success) return error(res, 400, "VALIDATION_ERROR", "Invalid project id.");
  const projectId = parsedId.data;
  const role = await membership(projectId, req.user!.id);
  if (!role || role === "viewer") {
    return error(res, 403, "FORBIDDEN", "You cannot create issues in this project.");
  }
  const parsed = issueCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid issue details.", parsed.error.flatten());
  }
  if (parsed.data.assigneeId) {
    const assigneeRole = await membership(projectId, parsed.data.assigneeId);
    if (!assigneeRole) {
      return error(res, 400, "VALIDATION_ERROR", "Assignee must be a project member.");
    }
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const project = await client.query(
      "SELECT name FROM projects WHERE id = $1 FOR UPDATE",
      [projectId]
    );
    if (!project.rows[0]) {
      await client.query("ROLLBACK");
      return error(res, 404, "NOT_FOUND", "Project not found.");
    }
    const nextKey = await client.query(
      "SELECT issue_key FROM issues WHERE project_id = $1 ORDER BY id DESC LIMIT 1",
      [projectId]
    );
    const prefix = String(project.rows[0].name).replace(/[^A-Za-z]/g, "").slice(0, 6).toUpperCase() || "ISSUE";
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [prefix]);
    let number = nextKey.rows[0] ? Number(nextKey.rows[0].issue_key.split("-").pop()) + 1 : 1;
    let issueKey = `${prefix}-${number}`;
    while ((await client.query("SELECT 1 FROM issues WHERE issue_key = $1", [issueKey])).rowCount) {
      number += 1;
      issueKey = `${prefix}-${number}`;
    }
    const created = await client.query(
      `INSERT INTO issues
        (issue_key, project_id, title, description, status, priority, severity, reporter_id, assignee_id, due_date,
         reproduction_steps, expected_behavior, actual_behavior, environment, browser, app_version,
         resolution_reason, fixed_version)
       VALUES ($1,$2,$3,$4,'Open',$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
       RETURNING *`,
      [
        issueKey,
        projectId,
        parsed.data.title,
        parsed.data.description,
        parsed.data.priority,
        parsed.data.severity ?? null,
        req.user!.id,
        parsed.data.assigneeId ?? null,
        parsed.data.dueDate ?? null,
        parsed.data.reproductionSteps ?? null,
        parsed.data.expectedBehavior ?? null,
        parsed.data.actualBehavior ?? null,
        parsed.data.environment ?? null,
        parsed.data.browser ?? null,
        parsed.data.appVersion ?? null,
        parsed.data.resolutionReason ?? null,
        parsed.data.fixedVersion ?? null
      ]
    );
    const labels = await replaceIssueLabels(client, created.rows[0].id, projectId, parsed.data.labels ?? []);
    if (!labels) {
      await client.query("ROLLBACK");
      return error(res, 400, "VALIDATION_ERROR", "Every label must belong to this project.");
    }
    await client.query(
      "INSERT INTO issue_history (issue_id, actor_id, field_name, old_value, new_value) VALUES ($1,$2,'created',NULL,$3)",
      [created.rows[0].id, req.user!.id, issueKey]
    );
    await client.query("COMMIT");
    res.status(201).json({ ...created.rows[0], labels });
  } catch (creationError) {
    await client.query("ROLLBACK");
    throw creationError;
  } finally {
    client.release();
  }
});
