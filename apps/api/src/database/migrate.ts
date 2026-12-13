import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./pool";

const here = path.dirname(fileURLToPath(import.meta.url));

async function migrate() {
  const migration = await fs.readFile(path.join(here, "migrations", "001_init.sql"), "utf8");
  await pool.query(migration);
  await pool.end();
  console.log("Database migration completed.");
}

migrate().catch((error) => {
  console.error(error);
  process.exit(1);
});
