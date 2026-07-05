# 9. Multi-Tenancy Model: Shared DB + `tenant_id` over DB-per-tenant

## Status

Accepted

## Context

This is a multi-tenant SaaS (one deployment serves many schools). Two isolation strategies were considered: a single shared database with a `tenant_id` column on every tenant-owned table, or a database-per-tenant model (e.g. one D1/Durable Object SQLite instance per school).

## Decision

Use a **shared Postgres database with a `tenant_id` column** on every tenant-owned table, enforced through a query-builder wrapper in `packages/db` that requires a tenant id argument on every call.

## Consequences

- Simplest option to build and reason about for a PoC: one schema, one migration path, one connection target.
- Weaker blast-radius isolation than DB-per-tenant — a bug in the `tenant_id` filtering logic could leak cross-tenant data, whereas DB-per-tenant makes that class of bug structurally impossible. This is why the query-wrapper requiring an explicit tenant id (rather than trusting each call site to remember a `WHERE` clause) is a hard requirement, not a nice-to-have.
- DB-per-tenant (D1/Durable Objects) was rejected for now specifically because [ADR 0005](0005-database.md) already chose Neon Postgres over D1 for relational feature parity with the eventual full Kivio domain — mixing "Postgres for shared data" with "D1 per tenant" would add real complexity for a PoC that isn't testing tenant-scale yet.
- Revisit if/when a specific school needs stronger isolation guarantees (e.g. contractual data residency) — the query-wrapper abstraction is the seam where that could later be swapped for per-tenant routing without rewriting every call site.
- **Tenant creation is currently open to any authenticated user** (`POST /platform/tenants` — see `apps/core/src/platform-router.ts`): whoever calls it becomes that tenant's first admin, with no approval or invite gate. Deliberate PoC simplification, not an oversight — a real approval/invite process (e.g. admin-reviewed signup, or invite-only registration) needs to be designed before this is production-facing.
