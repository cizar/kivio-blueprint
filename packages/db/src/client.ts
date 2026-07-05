import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "./schema";

export type Db = ReturnType<typeof createDb>;

// Takes the connection string as an argument (rather than reading process.env)
// because apps/core reads it from a Workers binding, not from a Node process env.
export function createDb(databaseUrl: string) {
  const sql = neon(databaseUrl);
  return drizzle(sql, { schema });
}
