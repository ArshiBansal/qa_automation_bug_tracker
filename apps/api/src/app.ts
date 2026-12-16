import bcrypt from "bcryptjs";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "./config/env";
import { pool } from "./database/pool";
import { authenticate } from "./middleware/auth";
import { isValidDateOnly } from "./rules/date";
import { allowedStatuses, canTransition } from "./rules/status";

export const app = express();
app.use(helmet());
app.use(cors({ origin: env.corsOrigin }));
app.use(express.json({ limit: "100kb" }));

const allowedPriorities = ["Low", "Medium", "High", "Critical"] as const;

const issueCreateSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(5000),
  priority: z.enum(allowedPriorities),
  severity: z.enum(["Low", "Medium", "High", "Critical"]).optional(),
  assigneeId: z.number().int().positive().nullable().optional(),
  dueDate: z.string().refine(isValidDateOnly, "Must be a valid calendar date.").nullable().optional()
});

const issueUpdateSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().min(10).max(5000).optional(),
  priority: z.enum(allowedPriorities).optional(),
  severity: z.enum(["Low", "Medium", "High", "Critical"]).nullable().optional(),
  assigneeId: z.number().int().positive().nullable().optional(),
  dueDate: z.string().refine(isValidDateOnly, "Must be a valid calendar date.").nullable().optional(),
  status: z.enum(allowedStatuses).optional()
}).refine((value) => Object.keys(value).length > 0, { message: "At least one field is required." });

function error(res: Response, status: number, code: string, message: string, details?: unknown) {
  return res.status(status).json({ error: { code, message, ...(details ? { details } : {}) } });
}

async function membership(projectId: number, userId: number) {
  const result = await pool.query(
    "SELECT membership_role FROM project_memberships WHERE project_id = $1 AND user_id = $2",
    [projectId, userId]
  );
  return result.rows[0]?.membership_role as "admin" | "member" | "viewer" | undefined;
}

async function issueById(issueId: number) {
  const result = await pool.query(
    `SELECT i.*, r.display_name AS reporter_name, a.display_name AS assignee_name
     FROM issues i
     JOIN users r ON r.id = i.reporter_id
     LEFT JOIN users a ON a.id = i.assignee_id
     WHERE i.id = $1`,
    [issueId]
  );
  return result.rows[0];
}

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.post("/api/auth/login", async (req, res) => {
  const parsed = z.object({
    email: z.string().email(),
    password: z.string().min(1).max(200)
  }).safeParse(req.body);

  if (!parsed.success) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid login details.", parsed.error.flatten());
  }

  const result = await pool.query(
    "SELECT id, email, password_hash, role, active FROM users WHERE email = $1",
    [parsed.data.email.toLowerCase()]
  );
  const user = result.rows[0];
  if (!user || !user.active || !(await bcrypt.compare(parsed.data.password, user.password_hash))) {
    return error(res, 401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"] }
  );
  res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
});

app.get("/api/projects", authenticate, async (req, res) => {
  const page = Math.max(1, Number(req.query.page ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize ?? 20) || 20));
  const offset = (page - 1) * pageSize;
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
  res.json({
    data: result.rows,
    pagination: { page, pageSize, total: count.rows[0].total }
  });
});

app.get("/api/users", authenticate, async (req, res) => {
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

app.get("/api/projects/:projectId", authenticate, async (req, res) => {
  const projectId = Number(req.params.projectId);
  if (!(await membership(projectId, req.user!.id))) {
    return error(res, 403, "FORBIDDEN", "You do not have access to this project.");
  }
  const project = await pool.query("SELECT * FROM projects WHERE id = $1", [projectId]);
  if (!project.rows[0]) return error(res, 404, "NOT_FOUND", "Project not found.");
  res.json(project.rows[0]);
});

app.get("/api/projects/:projectId/members", authenticate, async (req, res) => {
  const projectId = Number(req.params.projectId);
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

app.post("/api/projects", authenticate, async (req, res) => {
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
  } catch (projectError: any) {
    if (projectError.code === "23505") {
      return error(res, 409, "CONFLICT", "A project with this name already exists.");
    }
    throw projectError;
  }
});

app.post("/api/projects/:projectId/members", authenticate, async (req, res) => {
  if (req.user!.role !== "admin") {
    return error(res, 403, "FORBIDDEN", "Only admins can manage membership.");
  }
  const projectId = Number(req.params.projectId);
  const parsed = z.object({
    userId: z.number().int().positive(),
    role: z.enum(["admin", "member", "viewer"])
  }).safeParse(req.body);
  if (!parsed.success) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid membership details.", parsed.error.flatten());
  }
  await pool.query(
    `INSERT INTO project_memberships (user_id, project_id, membership_role)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, project_id) DO UPDATE SET membership_role = EXCLUDED.membership_role`,
    [parsed.data.userId, projectId, parsed.data.role]
  );
  res.status(201).json({ userId: parsed.data.userId, projectId, role: parsed.data.role });
});

app.delete("/api/projects/:projectId/members/:userId", authenticate, async (req, res) => {
  if (req.user!.role !== "admin") {
    return error(res, 403, "FORBIDDEN", "Only admins can manage membership.");
  }
  await pool.query("DELETE FROM project_memberships WHERE project_id = $1 AND user_id = $2", [
    Number(req.params.projectId),
    Number(req.params.userId)
  ]);
  res.status(204).send();
});

app.get("/api/projects/:projectId/issues", authenticate, async (req, res) => {
  const projectId = Number(req.params.projectId);
  if (!(await membership(projectId, req.user!.id))) {
    return error(res, 403, "FORBIDDEN", "You do not have access to this project.");
  }
  const page = Math.max(1, Number(req.query.page ?? 1) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize ?? 20) || 20));
  const offset = (page - 1) * pageSize;
  const values: unknown[] = [projectId];
  const clauses = ["i.project_id = $1"];

  if (req.query.search) {
    values.push(`%${String(req.query.search)}%`);
    clauses.push(`(i.title ILIKE $${values.length} OR i.description ILIKE $${values.length})`);
  }
  if (req.query.status) {
    values.push(String(req.query.status));
    clauses.push(`i.status = $${values.length}`);
  }
  if (req.query.priority) {
    values.push(String(req.query.priority));
    clauses.push(`i.priority = $${values.length}`);
  }
  if (req.query.assigneeId) {
    values.push(Number(req.query.assigneeId));
    clauses.push(`i.assignee_id = $${values.length}`);
  }

  const sortMap: Record<string, string> = {
    createdAt: "i.created_at",
    updatedAt: "i.updated_at",
    title: "i.title",
    priority: "i.priority"
  };
  const sort = sortMap[String(req.query.sortBy)] ?? "i.created_at";
  const direction = req.query.sortDirection === "asc" ? "ASC" : "DESC";
  values.push(pageSize, offset);
  const result = await pool.query(
    `SELECT i.*, u.display_name AS reporter_name, a.display_name AS assignee_name
     FROM issues i
     JOIN users u ON u.id = i.reporter_id
     LEFT JOIN users a ON a.id = i.assignee_id
     WHERE ${clauses.join(" AND ")}
     ORDER BY ${sort} ${direction}, i.id ASC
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

app.post("/api/projects/:projectId/issues", authenticate, async (req, res) => {
  const projectId = Number(req.params.projectId);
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
    while (
      (await client.query("SELECT 1 FROM issues WHERE issue_key = $1", [issueKey])).rowCount
    ) {
      number += 1;
      issueKey = `${prefix}-${number}`;
    }
    const created = await client.query(
      `INSERT INTO issues
        (issue_key, project_id, title, description, status, priority, severity, reporter_id, assignee_id, due_date)
       VALUES ($1,$2,$3,$4,'Open',$5,$6,$7,$8,$9)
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
        parsed.data.dueDate ?? null
      ]
    );
    await client.query(
      "INSERT INTO issue_history (issue_id, actor_id, field_name, old_value, new_value) VALUES ($1,$2,'created',NULL,$3)",
      [created.rows[0].id, req.user!.id, issueKey]
    );
    await client.query("COMMIT");
    res.status(201).json(created.rows[0]);
  } catch (creationError) {
    await client.query("ROLLBACK");
    throw creationError;
  } finally {
    client.release();
  }
});

app.get("/api/issues/:issueId", authenticate, async (req, res) => {
  const issue = await issueById(Number(req.params.issueId));
  if (!issue) return error(res, 404, "NOT_FOUND", "Issue not found.");
  if (!(await membership(issue.project_id, req.user!.id))) {
    return error(res, 403, "FORBIDDEN", "You do not have access to this issue.");
  }
  res.json(issue);
});

app.patch("/api/issues/:issueId", authenticate, async (req, res) => {
  const issue = await issueById(Number(req.params.issueId));
  if (!issue) return error(res, 404, "NOT_FOUND", "Issue not found.");
  const role = await membership(issue.project_id, req.user!.id);
  if (!role || role === "viewer") return error(res, 403, "FORBIDDEN", "You cannot update this issue.");
  const parsed = issueUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid issue update.", parsed.error.flatten());
  }
  if (parsed.data.status && !canTransition(issue.status, parsed.data.status)) {
    return error(res, 400, "INVALID_TRANSITION", "This status transition is not allowed.");
  }
  if (parsed.data.assigneeId) {
    const assigneeRole = await membership(issue.project_id, parsed.data.assigneeId);
    if (!assigneeRole) return error(res, 400, "VALIDATION_ERROR", "Assignee must be a project member.");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const fields: string[] = [];
    const values: unknown[] = [];
    const mapping: Array<[keyof typeof parsed.data, string, string]> = [
      ["title", "title", "title"],
      ["description", "description", "description"],
      ["priority", "priority", "priority"],
      ["severity", "severity", "severity"],
      ["assigneeId", "assignee_id", "assignee"],
      ["dueDate", "due_date", "dueDate"],
      ["status", "status", "status"]
    ];
    for (const [inputKey, column, historyKey] of mapping) {
      if (parsed.data[inputKey] !== undefined) {
        values.push(parsed.data[inputKey]);
        fields.push(`${column} = $${values.length}`);
        await client.query(
          "INSERT INTO issue_history (issue_id, actor_id, field_name, old_value, new_value) VALUES ($1,$2,$3,$4,$5)",
          [issue.id, req.user!.id, historyKey, issue[column] ?? null, String(parsed.data[inputKey])]
        );
      }
    }
    values.push(issue.id);
    const updated = await client.query(
      `UPDATE issues SET ${fields.join(", ")}, updated_at = NOW() WHERE id = $${values.length} RETURNING *`,
      values
    );
    await client.query("COMMIT");
    res.json(updated.rows[0]);
  } catch (updateError) {
    await client.query("ROLLBACK");
    throw updateError;
  } finally {
    client.release();
  }
});

app.post("/api/issues/:issueId/comments", authenticate, async (req, res) => {
  const issue = await issueById(Number(req.params.issueId));
  if (!issue) return error(res, 404, "NOT_FOUND", "Issue not found.");
  const role = await membership(issue.project_id, req.user!.id);
  if (!role) return error(res, 403, "FORBIDDEN", "You do not have access to this issue.");
  if (role === "viewer") return error(res, 403, "FORBIDDEN", "Viewers cannot add comments.");
  const parsed = z.object({ body: z.string().trim().min(1).max(2000) }).safeParse(req.body);
  if (!parsed.success) {
    return error(res, 400, "VALIDATION_ERROR", "Comment is invalid.", parsed.error.flatten());
  }
  const comment = await pool.query(
    "INSERT INTO comments (issue_id, author_id, body) VALUES ($1,$2,$3) RETURNING *",
    [issue.id, req.user!.id, parsed.data.body]
  );
  res.status(201).json(comment.rows[0]);
});

app.get("/api/issues/:issueId/history", authenticate, async (req, res) => {
  const issue = await issueById(Number(req.params.issueId));
  if (!issue) return error(res, 404, "NOT_FOUND", "Issue not found.");
  if (!(await membership(issue.project_id, req.user!.id))) {
    return error(res, 403, "FORBIDDEN", "You do not have access to this issue.");
  }
  const history = await pool.query(
    `SELECT ih.*, u.display_name AS actor_name
     FROM issue_history ih LEFT JOIN users u ON u.id = ih.actor_id
     WHERE ih.issue_id = $1 ORDER BY ih.created_at ASC, ih.id ASC`,
    [issue.id]
  );
  res.json({ data: history.rows });
});

app.get("/api/issues/:issueId/comments", authenticate, async (req, res) => {
  const issue = await issueById(Number(req.params.issueId));
  if (!issue) return error(res, 404, "NOT_FOUND", "Issue not found.");
  if (!(await membership(issue.project_id, req.user!.id))) {
    return error(res, 403, "FORBIDDEN", "You do not have access to this issue.");
  }
  const comments = await pool.query(
    `SELECT c.*, u.display_name AS author_name
     FROM comments c JOIN users u ON u.id = c.author_id
     WHERE c.issue_id = $1 ORDER BY c.created_at ASC, c.id ASC`,
    [issue.id]
  );
  res.json({ data: comments.rows });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  error(res, 500, "INTERNAL_ERROR", "An unexpected error occurred.");
});
