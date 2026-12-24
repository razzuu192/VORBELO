import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

/** Runs migrations/*.sql once each, in order. Works with any executor. */
export async function runMigrations(db: {
  query(sql: string): Promise<{ name: string }[]>;
  /** Runs several statements in one transaction. */
  apply(sql: string): Promise<void>;
}) {
  const dir = path.join(process.cwd(), "migrations");
  await db.apply("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  const done = new Set((await db.query("SELECT name FROM schema_migrations")).map((r) => r.name));
  const files = (await readdir(dir)).filter((f) => /^\d+_[a-z0-9_]+\.sql$/.test(f)).sort();
  for (const file of files) {
    if (done.has(file)) continue;
    const sql = await readFile(path.join(dir, file), "utf8");
    await db.apply(`${sql}\nINSERT INTO schema_migrations (name) VALUES ('${file}');`);
  }
}
