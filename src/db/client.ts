import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

let db: ReturnType<typeof createDatabase> | undefined;

function createDatabase() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL no configurada.");
  const pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 10_000 });
  if (process.env.VERCEL) attachDatabasePool(pool);
  return drizzle(pool, { schema });
}

export function getDatabase() {
  return db ??= createDatabase();
}
