import { eq } from 'drizzle-orm';

import type { Db } from './client';
import { domains } from './schema';

// Shared by apps/core (API) and apps/web (which must resolve the same way before
// proxying to the API, since its own incoming Host is the only place the tenant's
// real hostname is visible — see docs/adr/0010).
export async function resolveHostTenantId(db: Db, hostname: string): Promise<string | null> {
  const [domain] = await db.select().from(domains).where(eq(domains.hostname, hostname));
  return domain?.tenantId ?? null;
}
