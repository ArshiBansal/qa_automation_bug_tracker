import express from "express";
import { pool } from "../database/pool";
import {
  parsePositiveId,
  projectIdSchema,
  projectLabelSchema,
  savedIssueFilterCreateSchema,
} from "./schemas";
import { error, membership } from "./shared";

export const triageRoutes = express.Router();

triageRoutes.get("/projects/:projectId/labels", async (req, res) => {
  const parsedId = projectIdSchema.safeParse(req.params.projectId);
  if (!parsedId.success) return error(res, 400, "VALIDATION_ERROR", "Invalid project id.");
  if (!(await membership(parsedId.data, req.user!.id))) {
    return error(res, 403, "FORBIDDEN", "You do not have access to this project.");
  }
  const result = await pool.query(
    "SELECT id, project_id, name, created_at FROM project_labels WHERE project_id = $1 ORDER BY name, id",
    [parsedId.data]
  );
  res.json({ data: result.rows });
});

triageRoutes.post("/projects/:projectId/labels", async (req, res) => {
  const parsedId = projectIdSchema.safeParse(req.params.projectId);
  if (!parsedId.success) return error(res, 400, "VALIDATION_ERROR", "Invalid project id.");
  const role = await membership(parsedId.data, req.user!.id);
  if (!role || role === "viewer") {
    return error(res, 403, "FORBIDDEN", "You cannot manage labels in this project.");
  }
  const parsed = projectLabelSchema.safeParse(req.body);
  if (!parsed.success) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid project label.", parsed.error.flatten());
  }
  try {
    const result = await pool.query(
      "INSERT INTO project_labels (project_id, name) VALUES ($1, $2) RETURNING id, project_id, name, created_at",
      [parsedId.data, parsed.data.name]
    );
    res.status(201).json(result.rows[0]);
  } catch (labelError) {
    if (typeof labelError === "object" && labelError !== null && "code" in labelError &&
      labelError.code === "23505") {
      return error(res, 409, "CONFLICT", "A label with this name already exists in the project.");
    }
    throw labelError;
  }
});

triageRoutes.delete("/projects/:projectId/labels/:labelId", async (req, res) => {
  const projectId = projectIdSchema.safeParse(req.params.projectId);
  const labelId = parsePositiveId(req.params.labelId);
  if (!projectId.success || !labelId.success) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid project or label id.");
  }
  const role = await membership(projectId.data, req.user!.id);
  if (!role || role === "viewer") {
    return error(res, 403, "FORBIDDEN", "You cannot manage labels in this project.");
  }
  const deleted = await pool.query(
    "DELETE FROM project_labels WHERE id = $1 AND project_id = $2",
    [labelId.data, projectId.data]
  );
  if (!deleted.rowCount) return error(res, 404, "NOT_FOUND", "Project label not found.");
  res.status(204).send();
});

triageRoutes.get("/projects/:projectId/issue-filters", async (req, res) => {
  const parsedId = projectIdSchema.safeParse(req.params.projectId);
  if (!parsedId.success) return error(res, 400, "VALIDATION_ERROR", "Invalid project id.");
  if (!(await membership(parsedId.data, req.user!.id))) {
    return error(res, 403, "FORBIDDEN", "You do not have access to this project.");
  }
  const result = await pool.query(
    `SELECT id, project_id, user_id, name, filters, created_at
     FROM saved_issue_filters WHERE project_id = $1 AND user_id = $2
     ORDER BY name, id`,
    [parsedId.data, req.user!.id]
  );
  res.json({ data: result.rows });
});

triageRoutes.post("/projects/:projectId/issue-filters", async (req, res) => {
  const parsedId = projectIdSchema.safeParse(req.params.projectId);
  if (!parsedId.success) return error(res, 400, "VALIDATION_ERROR", "Invalid project id.");
  if (!(await membership(parsedId.data, req.user!.id))) {
    return error(res, 403, "FORBIDDEN", "You do not have access to this project.");
  }
  const parsed = savedIssueFilterCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid saved issue filter.", parsed.error.flatten());
  }
  try {
    const result = await pool.query(
      `INSERT INTO saved_issue_filters (user_id, project_id, name, filters)
       VALUES ($1, $2, $3, $4) RETURNING id, project_id, user_id, name, filters, created_at`,
      [req.user!.id, parsedId.data, parsed.data.name, JSON.stringify(parsed.data.filters)]
    );
    res.status(201).json(result.rows[0]);
  } catch (filterError) {
    if (typeof filterError === "object" && filterError !== null && "code" in filterError &&
      filterError.code === "23505") {
      return error(res, 409, "CONFLICT", "A saved filter with this name already exists in the project.");
    }
    throw filterError;
  }
});

triageRoutes.delete("/projects/:projectId/issue-filters/:filterId", async (req, res) => {
  const projectId = projectIdSchema.safeParse(req.params.projectId);
  const filterId = parsePositiveId(req.params.filterId);
  if (!projectId.success || !filterId.success) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid project or filter id.");
  }
  if (!(await membership(projectId.data, req.user!.id))) {
    return error(res, 403, "FORBIDDEN", "You do not have access to this project.");
  }
  const deleted = await pool.query(
    "DELETE FROM saved_issue_filters WHERE id = $1 AND project_id = $2 AND user_id = $3",
    [filterId.data, projectId.data, req.user!.id]
  );
  if (!deleted.rowCount) return error(res, 404, "NOT_FOUND", "Saved issue filter not found.");
  res.status(204).send();
});
