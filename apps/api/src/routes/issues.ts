import express from "express";
import { z } from "zod";
import { pool } from "../database/pool";
import { canTransition } from "../rules/status";
import { issueIdSchema, issueUpdateSchema } from "./schemas";
import { error, issueById, membership, replaceIssueLabels } from "./shared";

export const issueRoutes = express.Router();

issueRoutes.get("/issues/:issueId", async (req, res) => {
  const parsedId = issueIdSchema.safeParse(req.params.issueId);
  if (!parsedId.success) return error(res, 400, "VALIDATION_ERROR", "Invalid issue id.");
  const issue = await issueById(parsedId.data);
  if (!issue) return error(res, 404, "NOT_FOUND", "Issue not found.");
  if (!(await membership(issue.project_id, req.user!.id))) {
    return error(res, 403, "FORBIDDEN", "You do not have access to this issue.");
  }
  res.json(issue);
});

issueRoutes.patch("/issues/:issueId", async (req, res) => {
  const parsedId = issueIdSchema.safeParse(req.params.issueId);
  if (!parsedId.success) return error(res, 400, "VALIDATION_ERROR", "Invalid issue id.");
  const issue = await issueById(parsedId.data);
  if (!issue) return error(res, 404, "NOT_FOUND", "Issue not found.");
  const role = await membership(issue.project_id, req.user!.id);
  if (!role || role === "viewer") {
    return error(res, 403, "FORBIDDEN", "You cannot update this issue.");
  }
  const parsed = issueUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return error(res, 400, "VALIDATION_ERROR", "Invalid issue update.", parsed.error.flatten());
  }
  if (parsed.data.status && !canTransition(issue.status, parsed.data.status)) {
    return error(res, 400, "INVALID_TRANSITION", "This status transition is not allowed.");
  }
  if (parsed.data.assigneeId) {
    const assigneeRole = await membership(issue.project_id, parsed.data.assigneeId);
    if (!assigneeRole) {
      return error(res, 400, "VALIDATION_ERROR", "Assignee must be a project member.");
    }
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const fields: string[] = [];
    const values: unknown[] = [];
    let responseLabels: string[] = issue.labels ?? [];
    const mapping: Array<[keyof typeof parsed.data, string, string]> = [
      ["title", "title", "title"],
      ["description", "description", "description"],
      ["priority", "priority", "priority"],
      ["severity", "severity", "severity"],
      ["assigneeId", "assignee_id", "assignee"],
      ["dueDate", "due_date", "dueDate"],
      ["reproductionSteps", "reproduction_steps", "reproductionSteps"],
      ["expectedBehavior", "expected_behavior", "expectedBehavior"],
      ["actualBehavior", "actual_behavior", "actualBehavior"],
      ["environment", "environment", "environment"],
      ["browser", "browser", "browser"],
      ["appVersion", "app_version", "appVersion"],
      ["resolutionReason", "resolution_reason", "resolutionReason"],
      ["fixedVersion", "fixed_version", "fixedVersion"],
      ["status", "status", "status"]
    ];
    for (const [inputKey, column, historyKey] of mapping) {
      if (parsed.data[inputKey] !== undefined) {
        values.push(parsed.data[inputKey]);
        fields.push(`${column} = $${values.length}`);
        const newValue = parsed.data[inputKey] === null ? null : String(parsed.data[inputKey]);
        await client.query(
          "INSERT INTO issue_history (issue_id, actor_id, field_name, old_value, new_value) VALUES ($1,$2,$3,$4,$5)",
          [issue.id, req.user!.id, historyKey, issue[column] ?? null, newValue]
        );
      }
    }
    if (parsed.data.labels !== undefined) {
      const previousLabels = await client.query(
        `SELECT pl.name FROM issue_labels il
         JOIN project_labels pl ON pl.id = il.label_id
         WHERE il.issue_id = $1 ORDER BY pl.name`,
        [issue.id]
      );
      const updatedLabels = await replaceIssueLabels(client, issue.id, issue.project_id, parsed.data.labels);
      if (!updatedLabels) {
        await client.query("ROLLBACK");
        return error(res, 400, "VALIDATION_ERROR", "Every label must belong to this project.");
      }
      responseLabels = updatedLabels;
      const previousLabelNames = previousLabels.rows.map((row) => row.name)
        .sort((left, right) => left.localeCompare(right));
      if (previousLabelNames.join("\n") !== updatedLabels.join("\n")) {
        await client.query(
          "INSERT INTO issue_history (issue_id, actor_id, field_name, old_value, new_value) VALUES ($1,$2,'labels',$3,$4)",
          [
            issue.id,
            req.user!.id,
            previousLabelNames.join(", ") || null,
            updatedLabels.join(", ") || null
          ]
        );
      }
    }
    values.push(issue.id);
    let updatedIssue: { rows: Array<Record<string, unknown>> };
    if (fields.length) {
      updatedIssue = await client.query(
        `UPDATE issues SET ${fields.join(", ")}, updated_at = NOW() WHERE id = $${values.length} RETURNING *`,
        values
      );
    } else {
      updatedIssue = await client.query(
        "UPDATE issues SET updated_at = NOW() WHERE id = $1 RETURNING *",
        [issue.id]
      );
    }
    await client.query("COMMIT");
    res.json({ ...updatedIssue.rows[0], labels: responseLabels });
  } catch (updateError) {
    await client.query("ROLLBACK");
    throw updateError;
  } finally {
    client.release();
  }
});

issueRoutes.post("/issues/:issueId/comments", async (req, res) => {
  const parsedId = issueIdSchema.safeParse(req.params.issueId);
  if (!parsedId.success) return error(res, 400, "VALIDATION_ERROR", "Invalid issue id.");
  const issue = await issueById(parsedId.data);
  if (!issue) return error(res, 404, "NOT_FOUND", "Issue not found.");
  const role = await membership(issue.project_id, req.user!.id);
  if (!role) return error(res, 403, "FORBIDDEN", "You do not have access to this issue.");
  if (role === "viewer") return error(res, 403, "FORBIDDEN", "Viewers cannot add comments.");
  const parsed = z.object({ body: z.string().trim().min(1).max(2000) }).safeParse(req.body);
  if (!parsed.success) {
    return error(res, 400, "VALIDATION_ERROR", "Comment is invalid.", parsed.error.flatten());
  }
  const client = await pool.connect();
  let createdComment: unknown;
  try {
    await client.query("BEGIN");
    const comment = await client.query(
      "INSERT INTO comments (issue_id, author_id, body) VALUES ($1,$2,$3) RETURNING *",
      [issue.id, req.user!.id, parsed.data.body]
    );
    await client.query(
      "INSERT INTO issue_history (issue_id, actor_id, field_name, old_value, new_value) VALUES ($1,$2,'comment',NULL,$3)",
      [issue.id, req.user!.id, "Comment added"]
    );
    await client.query("COMMIT");
    createdComment = comment.rows[0];
  } catch (commentError) {
    await client.query("ROLLBACK");
    throw commentError;
  } finally {
    client.release();
  }
  res.status(201).json(createdComment);
});

issueRoutes.get("/issues/:issueId/history", async (req, res) => {
  const parsedId = issueIdSchema.safeParse(req.params.issueId);
  if (!parsedId.success) return error(res, 400, "VALIDATION_ERROR", "Invalid issue id.");
  const issue = await issueById(parsedId.data);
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

issueRoutes.get("/issues/:issueId/comments", async (req, res) => {
  const parsedId = issueIdSchema.safeParse(req.params.issueId);
  if (!parsedId.success) return error(res, 400, "VALIDATION_ERROR", "Invalid issue id.");
  const issue = await issueById(parsedId.data);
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
