import "server-only";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { env } from "../env";
import { runMigrations } from "./migrate";
import * as schema from "./schema";

export * from "./schema";
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

async function connect(): Promise<Db> {
  if (env.databaseUrl) {
    const [{ default: postgres }, { drizzle }] = await Promise.all([import("postgres"), import("drizzle-orm/postgres-js")]);
    return drizzle(postgres(env.databaseUrl, { max: 10, idle_timeout: 30 }), { schema }) as unknown as Db;
  }
  if (!env.allowEmbeddedDb) throw new Error("DATABASE_URL is required in production");
  const [{ PGlite }, { drizzle }] = await Promise.all([import("@electric-sql/pglite"), import("drizzle-orm/pglite")]);
  const client = await PGlite.create(env.pgliteDir);
  await runMigrations({
    query: async (sql) => (await client.query<{ name: string }>(sql)).rows,
    apply: async (sql) => void (await client.transaction((tx) => tx.exec(sql))),
  });
  return drizzle(client, { schema }) as unknown as Db;
}

// Kept on globalThis so development reloads reuse one connection.
const store = globalThis as typeof globalThis & { linguaDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  store.linguaDb ??= connect().catch((error) => {
    store.linguaDb = undefined;
    throw error;
  });
  return store.linguaDb;
}
