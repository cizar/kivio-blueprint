import { oc } from '@orpc/contract';
import { z } from 'zod';

import {
  addDomainInputSchema,
  createTenantInputSchema,
  domainSchema,
  myTenantsOutputSchema,
  tenantSchema,
} from './schemas';

// Separate from `contract` (packages/contract/src/contract.ts) on purpose: creating a
// tenant can't require an already-resolved tenant/membership context the way every other
// procedure does (see docs/adr/0009) — these are "platform" actions, scoped to the
// authenticated user only, not any single tenant.

export const createTenantContract = oc
  .route({ method: 'POST', path: '/tenants' })
  .input(createTenantInputSchema)
  .output(z.object({ tenant: tenantSchema, domain: domainSchema }));

export const addDomainContract = oc
  .route({ method: 'POST', path: '/tenants/{tenantId}/domains' })
  .input(addDomainInputSchema)
  .output(domainSchema);

export const myTenantsContract = oc
  .route({ method: 'GET', path: '/me/tenants' })
  .output(myTenantsOutputSchema);

export const platformContract = {
  tenants: {
    create: createTenantContract,
    addDomain: addDomainContract,
  },
  me: {
    tenants: myTenantsContract,
  },
};
