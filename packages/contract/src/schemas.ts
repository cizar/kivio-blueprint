import { z } from 'zod';

export const roleSchema = z.enum(['admin', 'teacher', 'student', 'parent']);

export const taskSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  title: z.string(),
  done: z.boolean(),
  createdAt: z.coerce.date(),
});

export const meSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string().email(),
    name: z.string(),
  }),
  tenantId: z.string().uuid(),
  role: roleSchema,
});

// Shared between contract.ts (server-side validation) and apps/web (client-side form
// validation), so both stay in sync with a single definition rather than two.
export const getTaskInputSchema = z.object({ id: z.string().uuid() });
export const createTaskInputSchema = z.object({ title: z.string().min(1) });

export const tenantSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  createdAt: z.coerce.date(),
});

export const domainSchema = z.object({
  id: z.string().uuid(),
  hostname: z.string(),
  tenantId: z.string().uuid(),
  createdAt: z.coerce.date(),
});

// Slug becomes the subdomain ({slug}.kivio.ar) — DNS label rules, not just "URL-safe".
export const createTenantInputSchema = z.object({
  name: z.string().min(1),
  slug: z
    .string()
    .min(3)
    .max(63)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'slug must be lowercase alphanumeric with hyphens'),
});

// Powers the mobile app's tenant picker — there's no Host header to resolve from (see
// docs/adr/0010), so the user needs to see which schools they actually belong to.
export const myTenantsOutputSchema = z.array(
  z.object({
    tenant: tenantSchema,
    role: roleSchema,
  }),
);

// Allows an optional trailing :port — this is matched against the Host header verbatim
// (see apps/core/src/tenant.ts), and Host always includes a non-default port (e.g. local
// dev's :3001), not just bare DNS names as it would be in production.
export const addDomainInputSchema = z.object({
  tenantId: z.string().uuid(),
  hostname: z
    .string()
    .min(1)
    .max(253)
    .regex(
      /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*(:\d{1,5})?$/i,
      'invalid hostname',
    ),
});
