import { describe, expect, it, vi } from "vitest";
import { applyMigrations, type MigrationFile } from "./migrate";

function createMigrationClient(appliedVersions: number[] = []) {
  const queries: Array<{ text: string; values?: unknown[] }> = [];
  const client = {
    async query(text: string, values?: unknown[]) {
      queries.push({ text, values });
      if (text.startsWith("SELECT version FROM schema_migrations")) {
        return {
          rows: appliedVersions.includes(Number(values?.[0]))
            ? [{ version: Number(values?.[0]) }]
            : []
        };
      }
      if (text.startsWith("INSERT INTO schema_migrations")) {
        appliedVersions.push(Number(values?.[0]));
      }
      return { rows: [] };
    }
  };
  return { client, queries, appliedVersions };
}

describe("database migrations", () => {
  it("bootstraps an empty history by applying numbered files in order and reporting versions", async () => {
    const { client, queries, appliedVersions } = createMigrationClient();
    const log = vi.fn();
    const migrations: MigrationFile[] = [
      { name: "003_details.sql", sql: "SELECT 3" },
      { name: "001_init.sql", sql: "SELECT 1" },
      { name: "002_constraints.sql", sql: "SELECT 2" }
    ];

    await applyMigrations(client, migrations, log);

    expect(appliedVersions).toEqual([1, 2, 3]);
    expect(queries.filter(({ text }) => text.startsWith("SELECT pg_advisory_"))).toHaveLength(2);
    expect(queries.filter(({ text }) => text === "BEGIN")).toHaveLength(3);
    expect(queries.filter(({ text }) => text === "COMMIT")).toHaveLength(3);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("Applied migration 1"));
    expect(log).toHaveBeenCalledWith(expect.stringContaining("Applied migration 3"));
  });

  it("skips previously recorded versions while applying later migrations", async () => {
    const { client, queries, appliedVersions } = createMigrationClient([1]);
    const log = vi.fn();

    await applyMigrations(client, [
      { name: "001_init.sql", sql: "SELECT 1" },
      { name: "002_constraints.sql", sql: "SELECT 2" }
    ], log);

    expect(queries.some(({ text }) => text.startsWith("CREATE TABLE IF NOT EXISTS schema_migrations"))).toBe(true);
    expect(appliedVersions).toEqual([1, 2]);
    expect(queries.filter(({ text }) => text === "BEGIN")).toHaveLength(1);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("Skipped migration 1"));
  });

  it("rolls back a failed migration without recording its version and always releases the lock", async () => {
    const { client, queries, appliedVersions } = createMigrationClient();
    const failingClient = {
      async query(text: string, values?: unknown[]) {
        if (text === "SELECT 2") throw new Error("migration failed");
        return client.query(text, values);
      }
    };

    await expect(applyMigrations(failingClient, [
      { name: "001_init.sql", sql: "SELECT 1" },
      { name: "002_broken.sql", sql: "SELECT 2" }
    ])).rejects.toThrow("migration failed");

    expect(appliedVersions).toEqual([1]);
    expect(queries.some(({ text }) => text === "ROLLBACK")).toBe(true);
    expect(queries.some(({ text }) => text.startsWith("SELECT pg_advisory_unlock"))).toBe(true);
  });

  it("rejects unnumbered or duplicate migration versions before applying them", async () => {
    const { client, queries } = createMigrationClient();

    await expect(applyMigrations(client, [{ name: "init.sql", sql: "" }])).rejects.toThrow(
      "Invalid migration filename"
    );
    await expect(applyMigrations(client, [
      { name: "001_init.sql", sql: "" },
      { name: "001_duplicate.sql", sql: "" }
    ])).rejects.toThrow("unique numeric versions");
    expect(queries).toHaveLength(0);
  });
});
