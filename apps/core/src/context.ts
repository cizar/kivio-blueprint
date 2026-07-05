import type { Db } from '@kivio/db';

export type Role = 'admin' | 'teacher' | 'student' | 'parent';

// Populated by the tenant/auth middleware in index.ts before any procedure runs —
// procedures read tenantId/role from here, never from client input (see docs/adr/0009
// and docs/adr/0010): a client cannot spoof another tenant's data through the contract.
export interface ORPCContext {
  db: Db;
  tenantId: string;
  role: Role;
  user: { id: string; email: string; name: string };
}
