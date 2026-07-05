import { and, eq } from "drizzle-orm";

import type { Db } from "./client";
import { tasks } from "./schema";

// Every tenant-owned table must be queried through here, never through `db` directly
// (see docs/adr/0009-multi-tenancy-model.md) — requiring tenantId as an argument makes
// it structurally hard to forget the `tenant_id` filter.
export function forTenant(db: Db, tenantId: string) {
  return {
    tasks: {
      list: () => db.select().from(tasks).where(eq(tasks.tenantId, tenantId)),

      get: async (id: string) => {
        const [task] = await db
          .select()
          .from(tasks)
          .where(and(eq(tasks.id, id), eq(tasks.tenantId, tenantId)));
        return task ?? null;
      },

      create: async (input: { title: string }) => {
        const [task] = await db
          .insert(tasks)
          .values({ tenantId, title: input.title })
          .returning();
        return task;
      },
    },
  };
}
