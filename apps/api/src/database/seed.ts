import bcrypt from "bcryptjs";
import { pool } from "./pool";

async function seed() {
  const passwordHash = await bcrypt.hash("ChangeMe123!", 10);
  const users = await pool.query(
    `INSERT INTO users (display_name, email, password_hash, role)
     VALUES
       ('Local Admin', 'admin@example.test', $1, 'admin'),
       ('Local Member', 'member@example.test', $1, 'member'),
       ('Local Viewer', 'viewer@example.test', $1, 'viewer')
     ON CONFLICT (email) DO UPDATE SET display_name = EXCLUDED.display_name
     RETURNING id, email, role`,
    [passwordHash]
  );

  const admin = users.rows.find((user) => user.role === "admin");
  const member = users.rows.find((user) => user.role === "member");
  const viewer = users.rows.find((user) => user.role === "viewer");
  const project = await pool.query(
    `INSERT INTO projects (name, description, creator_id)
     VALUES ('Demo Commerce', 'Fictional portfolio application', $1)
     ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description
     RETURNING id`,
    [admin.id]
  );
  const projectId = project.rows[0].id;

  await pool.query(
    `INSERT INTO project_memberships (user_id, project_id, membership_role)
     VALUES ($1, $3, 'admin'), ($2, $3, 'member'), ($4, $3, 'viewer')
     ON CONFLICT (user_id, project_id) DO UPDATE SET membership_role = EXCLUDED.membership_role`,
    [admin.id, member.id, projectId, viewer.id]
  );

  await pool.query(
    `INSERT INTO issues (issue_key, project_id, title, description, status, priority, reporter_id, assignee_id)
     VALUES ('DEMO-1', $1, 'Seeded checkout defect', 'A fictional defect used to demonstrate issue detail and history.', 'Open', 'High', $2, $2)
     ON CONFLICT (issue_key) DO UPDATE SET title = EXCLUDED.title`,
    [projectId, member.id]
  );

  await pool.end();
  console.log("Development database seeded.");
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
