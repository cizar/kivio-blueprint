# Feature Spec 0001: Tasks PoC

## Goal

Prove the full stack end-to-end — contract → auth/tenant middleware → DB → MCP tool → both frontends — using the smallest possible domain entity. `tasks` carries no product meaning; it exists purely so the architecture in [`docs/architecture.md`](../architecture.md) can be validated before the real Kivio domain is built.

## Scope

In scope: create/list/read a `task` scoped to one tenant, through web, mobile, HTTP, and an MCP tool call. Out of scope: editing/deleting tasks, assignment to a specific user, due dates, or any other field beyond what's needed to prove reads/writes work — this is not meant to become a real feature.

## Data Model

Already defined in `packages/db` per [architecture.md §1](../architecture.md):

```
tasks
  id          uuid, pk
  tenant_id   uuid, fk -> tenants.id, not null
  title       text, not null
  done        boolean, not null, default false
  created_at  timestamp, not null, default now()
```

No `created_by` / `assigned_to` for this PoC — adding a user reference would pull in ownership/permission questions that belong to the real domain, not this smoke test.

## Contract (`packages/contract`)

* `GET /tasks/{id}` — returns a single task if it belongs to the caller's active tenant, 404 otherwise (never leak existence of another tenant's task via a 403).
* `GET /tasks` — lists tasks for the caller's active tenant only. Add pagination only if the PoC needs to demonstrate it; otherwise a flat list is fine (no product-scale data expected).
* `POST /tasks` — body `{ title: string }` (`done` defaults `false`). Requires `protectedProcedure` (any authenticated role in the tenant — no `requireRole` restriction; task creation isn't a permissions test).
* All three procedures read `tenantId` from oRPC context (populated by the tenant-resolution middleware, [ADR 0010](../adr/0010-tenant-resolution.md)) — never from a client-supplied field, so a client can't spoof another tenant's id.

## Backend (`apps/core`)

* Handlers call `packages/db`'s tenant-scoped query wrapper ([ADR 0009](../adr/0009-multi-tenancy-model.md)) — no raw Drizzle queries in the handler bodies, so it's structurally impossible to forget the `tenant_id` filter here.
* Same three procedures auto-exposed as MCP tools (`list_tasks`, `get_task`, `create_task`) via the existing oRPC→MCP wiring ([ADR 0008](../adr/0008-api-contract-layer.md)). No MCP-specific code needed for this feature — if it needs special-casing to work, that's a signal the MCP layer itself has a gap worth fixing before adding more features.

## Frontends

* **Web (`apps/web`):** one route showing a list of the current tenant's tasks with a create form (title input + submit). Uses TanStack Solid Query wrapping oRPC's `queryOptions`.
* **Mobile (`apps/mobile`):** same capability (list + create), native list view, using TanStack React Query + `@orpc/client`.
* Neither needs styling polish or optimistic updates — the point is proving the typesafe contract and tenant/auth plumbing reach the client, not UX quality.

## Acceptance Criteria

1. Two tenants (schools) seeded; a user who only belongs to Tenant A can create a task and see it, and `GET /tasks` for Tenant A never returns Tenant B's tasks (verify by direct DB inspection, not just UI).
2. A logged-out request to any `/tasks` route is rejected before touching the DB.
3. An MCP tool call (`create_task`, then `list_tasks`) made "as" a Tenant A user returns only Tenant A's tasks — same isolation as the HTTP path, confirming [ADR 0006](../adr/0006-deployment-target.md)'s MCP-auth requirement from `architecture.md` step 6.
4. Web and mobile both show a task created from the other client (i.e., they're reading from the same backend/contract, not mocked data).
5. Introducing a type mismatch in the `POST /tasks` contract (e.g. renaming `title`) breaks the TypeScript build in both `apps/web` and `apps/mobile` — confirms the typesafety promise, not just that it compiles today.

## Explicitly Not Doing Here

Task ownership/assignment, editing, deletion, due dates, notifications, or any UI polish. If any of these feel necessary to "finish" this feature, that's scope creep from the real Kivio domain leaking in — push it to a future spec instead.
