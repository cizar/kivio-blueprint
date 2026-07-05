import { createDb } from '@kivio/db';
import { Hono } from 'hono';

import { AuthContextError, createAuthFromEnv, resolveContext } from './auth-context';
import type { ORPCContext } from './context';
import type { Env } from './env';
import { createMcpTransport } from './mcp';
import { generateOpenApiSpec, openApiHandler, platformOpenApiHandler } from './openapi';
import type { PlatformContext } from './platform-router';

const app = new Hono<{
  Bindings: Env;
  Variables: { orpcContext: ORPCContext; platformContext: PlatformContext };
}>();

app.get('/openapi.json', async (c) => c.json(await generateOpenApiSpec()));

app.on(['GET', 'POST'], '/auth/*', (c) => {
  const db = createDb(c.env.DATABASE_URL);
  const auth = createAuthFromEnv(c.env, db);
  return auth.handler(c.req.raw);
});

// Resolves session + tenant + role before any procedure runs — an MCP tool call goes
// through this exact same middleware, never a side channel around it (see docs/adr/0007).
app.use('/rpc/*', async (c, next) => {
  try {
    const context = await resolveContext(c.env, c.req.raw.headers);
    c.set('orpcContext', context);
    await next();
  } catch (err) {
    if (err instanceof AuthContextError) {
      return c.json({ error: err.message }, err.status as 400 | 401 | 403);
    }
    throw err;
  }
});

app.use('/rpc/*', async (c) => {
  const { response } = await openApiHandler.handle(c.req.raw, {
    prefix: '/rpc',
    context: c.get('orpcContext'),
  });
  return response ?? c.notFound();
});

app.all('/mcp', async (c) => {
  const transport = await createMcpTransport(c.env);
  return transport.handleRequest(c.req.raw);
});

// Auth-only, deliberately NOT tenant-resolved — creating a tenant can't require a tenant
// to already exist (see platform-router.ts). addDomain checks admin membership itself,
// per-request, since which tenant it applies to is the request's own {tenantId} param.
app.use('/platform/*', async (c, next) => {
  const db = createDb(c.env.DATABASE_URL);
  const auth = createAuthFromEnv(c.env, db);

  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) {
    return c.json({ error: 'unauthenticated' }, 401);
  }

  c.set('platformContext', {
    db,
    user: session.user,
    kv: c.env.TENANT_DOMAINS_KV,
    rootDomain: c.env.KIVIO_ROOT_DOMAIN,
  });
  await next();
});

app.use('/platform/*', async (c) => {
  const { response } = await platformOpenApiHandler.handle(c.req.raw, {
    prefix: '/platform',
    context: c.get('platformContext'),
  });
  return response ?? c.notFound();
});

export default app;
