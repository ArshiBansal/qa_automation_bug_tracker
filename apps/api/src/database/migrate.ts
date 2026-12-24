import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./pool";

const here = path.dirname(fileURLToPath(import.meta.url));
const advisoryLockKeys = [834221, 1];

export interface MigrationFile {
  name: string;
  sql: string;
}

interface MigrationQuery {
  query(
    text: string,
    values?: unknown[]
  ): Promise<{ rows: Array<{ version?: number | string }> }>;
}

export async function applyMigrations(
  client: MigrationQuery,
  migrations: MigrationFile[],
  log: (message: string) => void = console.log
) {
  const parsedMigrations = migrations.map((migration) => {
    const match = /^(\d+)_.*\.sql$/.exec(migration.name);
    if (!match) throw new Error(`Invalid migration filename: ${migration.name}`);
    return { ...migration, version: Number(match[1]) };
  }).sort((left, right) => left.version - right.version);
  if (new Set(parsedMigrations.map(({ version }) => version)).size !== parsedMigrations.length) {
    throw new Error("Migration filenames must have unique numeric versions.");
  }

  await client.query("SELECT pg_advisory_lock($1, $2)", advisoryLockKeys);
  try {
    await client.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         version INTEGER PRIMARY KEY,
         name TEXT NOT NULL,
         applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
       )`
    );

    for (const migration of parsedMigrations) {
      const existing = await client.query(
        "SELECT version FROM schema_migrations WHERE version = $1",
        [migration.version]
      );
      if (existing.rows.length) {
        log(`Skipped migration ${migration.version} (${migration.name}); already applied.`);
        continue;
      }

      await client.query("BEGIN");
      try {
        await client.query(migration.sql);
        await client.query(
          "INSERT INTO schema_migrations (version, name) VALUES ($1, $2)",
          [migration.version, migration.name]
        );
        await client.query("COMMIT");
        log(`Applied migration ${migration.version} (${migration.name}).`);
      } catch (migrationError) {
        await client.query("ROLLBACK");
        throw migrationError;
      }
    }
  } finally {
    await client.query("SELECT pg_advisory_unlock($1, $2)", advisoryLockKeys);
  }
}

async function migrate() {
  const migrationDirectory = path.join(here, "migrations");
  const migrationNames = (await fs.readdir(migrationDirectory)).filter((name) => name.endsWith(".sql"));
  const migrations = await Promise.all(migrationNames.map(async (name) => ({
    name,
    sql: await fs.readFile(path.join(migrationDirectory, name), "utf8")
  })));
  const client = await pool.connect();
  try {
    await applyMigrations(client, migrations);
  } finally {
    client.release();
    await pool.end();
  }
  console.log("Database migrations completed.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  migrate().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
