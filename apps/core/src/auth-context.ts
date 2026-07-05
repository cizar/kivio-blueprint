import { createAuth } from '@kivio/auth';
import { createDb, memberships } from '@kivio/db';
import { and, eq } from 'drizzle-orm';

import type { ORPCContext, Role } from './context';
import type { Env } from './env';
import { resolveTenantId } from './tenant';

export class AuthContextError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

// Single place createAuth() is constructed from env — used by both the /auth/* Hono route
// and resolveContext() below, so trustedOrigins/secrets can't drift between them.
export function createAuthFromEnv(env: Env, db: ReturnType<typeof createDb>) {
  return createAuth({
    db,
    secret: env.BETTER_AUTH_SECRET,
    baseUrl: env.BETTER_AUTH_URL,
    trustedOrigins: env.TRUSTED_ORIGINS.split(',').map((origin) => origin.trim()),
  });
}

// Shared by both the /rpc/* Hono middleware and the /mcp tool callbacks, so an MCP tool
// call is authorized by the exact same code path as the equivalent HTTP request, not a
// parallel implementation that could silently drift (see docs/adr/0006, docs/adr/0007).
export async function resolveContext(env: Env, headers: Headers): Promise<ORPCContext> {
  const db = createDb(env.DATABASE_URL);
  const auth = createAuthFromEnv(env, db);

  const session = await auth.api.getSession({ headers });
  if (!session) {
    throw new AuthContextError('unauthenticated', 401);
  }

  const tenantId = await resolveTenantId(db, headers, env.TENANT_DOMAINS_KV);
  if (!tenantId) {
    throw new AuthContextError('tenant could not be resolved', 400);
  }

  const [membership] = await db
    .select()
    .from(memberships)
    .where(and(eq(memberships.userId, session.user.id), eq(memberships.tenantId, tenantId)));
  if (!membership) {
    throw new AuthContextError('no membership in this tenant', 403);
  }

  return {
    db,
    tenantId,
    role: membership.role as Role,
    user: session.user,
  };
}
