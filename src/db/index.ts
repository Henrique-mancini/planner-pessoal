import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres, { type Sql } from "postgres";
import * as schema from "@/db/schema";
import { getDatabaseUrl } from "@/lib/env";

export type Database = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __plannerSqlV2?: Sql;
  __plannerDbV2?: Database;
};

export function getDb(): Database {
  if (globalForDb.__plannerDbV2) {
    return globalForDb.__plannerDbV2;
  }

  const client =
    globalForDb.__plannerSqlV2 ??
    postgres(getDatabaseUrl(), {
      // Obrigatório para o Transaction Pooler do Supabase (porta 6543):
      // - prepare: false desativa prepared statements
      // - max_pipeline: 1 desativa pipelining de queries na mesma conexão (Supavisor trava com pipelining)
      prepare: false,
      max_pipeline: 1,
      max: process.env.NODE_ENV === "production" ? 3 : 5,
      idle_timeout: 20,
      connect_timeout: 10,
    });

  const instance = drizzle(client, { schema });

  globalForDb.__plannerSqlV2 = client;
  globalForDb.__plannerDbV2 = instance;

  return instance;
}
