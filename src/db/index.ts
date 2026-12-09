import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres, { type Sql } from "postgres";
import * as schema from "@/db/schema";
import { getDatabaseUrl } from "@/lib/env";

export type Database = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __plannerSql?: Sql;
  __plannerDb?: Database;
};

export function getDb(): Database {
  if (globalForDb.__plannerDb) {
    return globalForDb.__plannerDb;
  }

  const client =
    globalForDb.__plannerSql ??
    postgres(getDatabaseUrl(), {
      // Obrigatório para o Transaction Pooler do Supabase (porta 6543)
      prepare: false,
      max: process.env.NODE_ENV === "production" ? 1 : 5,
    });

  const instance = drizzle(client, { schema });

  globalForDb.__plannerSql = client;
  globalForDb.__plannerDb = instance;

  return instance;
}
