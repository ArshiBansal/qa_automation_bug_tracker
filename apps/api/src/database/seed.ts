import bcrypt from "bcryptjs";
import { pool } from "./pool";

async function seed() {
  const passwordHash = await bcrypt.hash("ChangeMe123!", 10);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const users = await client.query(
      `INSERT INTO users (display_name, email, password_hash, role)
       VALUES
         ('Local Admin', 'admin@example.test', $1, 'admin'),
         ('Local Member', 'member@example.test', $1, 'member'),
         ('Local Viewer', 'viewer@example.test', $1, 'viewer')
       ON CONFLICT (email) DO UPDATE SET
         display_name = EXCLUDED.display_name,
         password_hash = EXCLUDED.password_hash,
         role = EXCLUDED.role,
         active = TRUE
       RETURNING id, email, role`,
      [passwordHash]
    );

    const admin = users.rows.find((user) => user.role === "admin");
    const member = users.rows.find((user) => user.role === "member");
    const viewer = users.rows.find((user) => user.role === "viewer");
    const project = await client.query(
      `INSERT INTO projects (name, description, creator_id)
       VALUES ('Demo Commerce', 'Fictional portfolio application', $1)
       ON CONFLICT (name) DO UPDATE SET
         description = EXCLUDED.description,
         creator_id = EXCLUDED.creator_id
       RETURNING id`,
      [admin.id]
    );
    const projectId = project.rows[0].id;

    await client.query(
      `INSERT INTO project_memberships (user_id, project_id, membership_role)
       VALUES ($1, $3, 'admin'), ($2, $3, 'member'), ($4, $3, 'viewer')
       ON CONFLICT (user_id, project_id) DO UPDATE SET membership_role = EXCLUDED.membership_role`,
      [admin.id, member.id, projectId, viewer.id]
    );

    const issue = await client.query(
      `INSERT INTO issues
         (issue_key, project_id, title, description, status, priority, reporter_id, assignee_id)
       VALUES
         ('DEMO-1', $1, 'Seeded checkout defect',
          'A fictional defect used to demonstrate issue detail and history.',
          'Open', 'High', $2, $2)
       ON CONFLICT (issue_key) DO UPDATE SET
         project_id = EXCLUDED.project_id,
         title = EXCLUDED.title,
         description = EXCLUDED.description,
         status = EXCLUDED.status,
         priority = EXCLUDED.priority,
         severity = NULL,
         reporter_id = EXCLUDED.reporter_id,
         assignee_id = EXCLUDED.assignee_id,
         due_date = NULL
       RETURNING id`,
      [projectId, member.id]
    );
    await client.query("DELETE FROM comments WHERE issue_id = $1", [issue.rows[0].id]);
    await client.query("DELETE FROM issue_history WHERE issue_id = $1", [issue.rows[0].id]);
    await client.query("COMMIT");
    console.log("Development database seeded.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
