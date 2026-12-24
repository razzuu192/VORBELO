import postgres from "postgres";
import { runMigrations } from "../src/server/db/migrate";

// Applies migrations to DATABASE_URL. The embedded development database
// migrates itself when the app starts.
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Set DATABASE_URL first.");
  process.exit(1);
}
const sql = postgres(url, { max: 1 });
await runMigrations({
  query: async (q) => (await sql.unsafe(q)) as unknown as { name: string }[],
  apply: async (q) => void (await sql.begin((tx) => tx.unsafe(q))),
});
await sql.end();
console.log("Migrations are up to date.");
