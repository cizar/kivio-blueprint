import type { Db } from '@kivio/db';
import { resolveHostTenantId } from '@kivio/db';

const CACHE_TTL_SECONDS = 300;

// Mobile sends x-tenant-id explicitly (no meaningful Host header on a native app). Web has
// no DB access (see docs/adr/0010) and can't set Host itself when proxying (fetch treats it
// as forbidden), so it forwards its own incoming hostname as x-forwarded-host instead — this
// is the only place hostname -> tenantId is resolved, cached in KV since it runs per request.
export async function resolveTenantId(
  db: Db,
  headers: Headers,
  kv?: KVNamespace,
): Promise<string | null> {
  const explicitTenantId = headers.get('x-tenant-id');
  if (explicitTenantId) {
    return explicitTenantId;
  }

  const host = headers.get('x-forwarded-host') ?? headers.get('host');
  if (!host) {
    return null;
  }

  if (kv) {
    const cached = await kv.get(host);
    if (cached !== null) {
      return cached === '' ? null : cached;
    }
  }

  const tenantId = await resolveHostTenantId(db, host);

  if (kv) {
    // Cache misses too (empty string sentinel), so a bad/unmapped hostname doesn't hit
    // Postgres on every single request either.
    await kv.put(host, tenantId ?? '', { expirationTtl: CACHE_TTL_SECONDS });
  }

  return tenantId;
}

// Called by the platform router (tenant/domain registration) so a freshly-registered
// hostname is servable immediately, instead of waiting for the first request's cache miss.
export async function cacheTenantDomain(
  kv: KVNamespace | undefined,
  hostname: string,
  tenantId: string,
) {
  if (!kv) return;
  await kv.put(hostname, tenantId, { expirationTtl: CACHE_TTL_SECONDS });
}
