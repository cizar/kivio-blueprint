import { platformContract } from '@kivio/contract';
import type { Db } from '@kivio/db';
import { domains, memberships, tenants } from '@kivio/db';
import { implement, ORPCError } from '@orpc/server';
import { and, eq } from 'drizzle-orm';

import { cacheTenantDomain } from './tenant';

export interface PlatformContext {
  db: Db;
  user: { id: string; email: string; name: string };
  kv?: KVNamespace;
  rootDomain: string;
}

const os = implement(platformContract).$context<PlatformContext>();

export const platformRouter = os.router({
  tenants: {
    // Registering a tenant provisions its subdomain and makes the caller its first admin
    // in one step — there's no separate "invite the first admin" flow for a brand-new school.
    create: os.tenants.create.handler(async ({ input, context }) => {
      const [tenant] = await context.db
        .insert(tenants)
        .values({ name: input.name, slug: input.slug })
        .returning();

      const hostname = `${input.slug}.${context.rootDomain}`;
      const [domain] = await context.db
        .insert(domains)
        .values({ hostname, tenantId: tenant.id })
        .returning();

      await context.db.insert(memberships).values({
        userId: context.user.id,
        tenantId: tenant.id,
        role: 'admin',
      });

      await cacheTenantDomain(context.kv, hostname, tenant.id);

      return { tenant, domain };
    }),

    addDomain: os.tenants.addDomain.handler(async ({ input, context }) => {
      const [membership] = await context.db
        .select()
        .from(memberships)
        .where(
          and(eq(memberships.userId, context.user.id), eq(memberships.tenantId, input.tenantId)),
        );

      if (!membership || membership.role !== 'admin') {
        throw new ORPCError('FORBIDDEN', {
          message: 'only a tenant admin can register a custom domain',
        });
      }

      const [domain] = await context.db
        .insert(domains)
        .values({ hostname: input.hostname, tenantId: input.tenantId })
        .returning();

      await cacheTenantDomain(context.kv, input.hostname, input.tenantId);

      return domain;
    }),
  },

  me: {
    // Powers the mobile app's tenant picker — mobile has no Host header to resolve a
    // tenant from (see docs/adr/0010), so it needs to ask which schools the user is in.
    tenants: os.me.tenants.handler(async ({ context }) => {
      return context.db
        .select({ tenant: tenants, role: memberships.role })
        .from(memberships)
        .innerJoin(tenants, eq(memberships.tenantId, tenants.id))
        .where(eq(memberships.userId, context.user.id));
    }),
  },
});
