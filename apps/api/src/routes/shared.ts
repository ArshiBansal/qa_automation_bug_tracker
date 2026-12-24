import type { Response } from "express";
import type { PoolClient } from "pg";
import { pool } from "../database/pool";

export function error(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown
) {
  return res.status(status).json({ error: { code, message, ...(details ? { details } : {}) } });
}

export async function membership(projectId: number, userId: number) {
  const result = await pool.query(
    "SELECT membership_role FROM project_memberships WHERE project_id = $1 AND user_id = $2",
    [projectId, userId]
  );
  return result.rows[0]?.membership_role as "admin" | "member" | "viewer" | undefined;
}

export async function issueById(issueId: number) {
  const result = await pool.query(
    `SELECT i.*, r.display_name AS reporter_name, a.display_name AS assignee_name,
            COALESCE((
              SELECT ARRAY_AGG(pl.name ORDER BY pl.name)
              FROM issue_labels il
              JOIN project_labels pl ON pl.id = il.label_id
              WHERE il.issue_id = i.id
            ), ARRAY[]::VARCHAR[]) AS labels
     FROM issues i
     JOIN users r ON r.id = i.reporter_id
     LEFT JOIN users a ON a.id = i.assignee_id
     WHERE i.id = $1`,
    [issueId]
  );
  return result.rows[0];
}

export async function replaceIssueLabels(
  client: PoolClient,
  issueId: number,
  projectId: number,
  names: string[]
) {
  const labels = names.length
    ? await client.query(
      `SELECT id, name FROM project_labels
       WHERE project_id = $1 AND LOWER(name) = ANY($2::text[])`,
      [projectId, names.map((name) => name.toLowerCase())]
    )
    : { rows: [] as Array<{ id: number; name: string }> };
  if (labels.rows.length !== names.length) return null;

  await client.query("DELETE FROM issue_labels WHERE issue_id = $1", [issueId]);
  for (const label of labels.rows) {
    await client.query("INSERT INTO issue_labels (issue_id, label_id) VALUES ($1, $2)", [issueId, label.id]);
  }
  return labels.rows.map(({ name }) => name).sort((left, right) => left.localeCompare(right));
}
