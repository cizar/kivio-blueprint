import { contract } from '@kivio/contract';
import { forTenant } from '@kivio/db';
import { implement } from '@orpc/server';

import type { ORPCContext } from './context';

const os = implement(contract).$context<ORPCContext>();

export const router = os.router({
  me: os.me.handler(({ context }) => ({
    user: context.user,
    tenantId: context.tenantId,
    role: context.role,
  })),
  tasks: {
    list: os.tasks.list.handler(({ context }) =>
      forTenant(context.db, context.tenantId).tasks.list(),
    ),
    get: os.tasks.get.handler(({ input, context }) =>
      forTenant(context.db, context.tenantId).tasks.get(input.id),
    ),
    create: os.tasks.create.handler(({ input, context }) =>
      forTenant(context.db, context.tenantId).tasks.create(input),
    ),
  },
});
