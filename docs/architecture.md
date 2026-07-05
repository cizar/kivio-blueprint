# PoC Architecture Blueprint: Cloudflare Workers + Hono + oRPC Monorepo (pnpm/Node)

## Architecture Decision Records

Rationale for the major technology choices below lives in [`adr/`](adr/) as individual ADRs, not inline in this document:

- [0001 — Package Manager & Runtime: pnpm + Node over Bun](adr/0001-package-manager-and-runtime.md)
- [0002 — Frontend Framework: SolidJS over React](adr/0002-frontend-framework.md)
- [0003 — Backend Web Framework: Hono over Fastify](adr/0003-backend-web-framework.md)
- [0004 — ORM: Drizzle over Prisma](adr/0004-orm.md)
- [0005 — Database: Neon Postgres over Cloudflare D1](adr/0005-database.md)
- [0006 — Deployment Target: Cloudflare Workers](adr/0006-deployment-target.md)
- [0007 — Auth: Better Auth](adr/0007-auth.md)
- [0008 — API Contract Layer: oRPC over tRPC](adr/0008-api-contract-layer.md)
- [0009 — Multi-Tenancy Model: Shared DB + tenant_id](adr/0009-multi-tenancy-model.md)
- [0010 — Tenant Resolution: Host header (web) vs. header (mobile)](adr/0010-tenant-resolution.md)
- [0011 — TLS/HTTPS Policy: Cloudflare edge termination](adr/0011-tls-https-policy.md)

## Feature Specs

- [0001 — Tasks PoC](specs/0001-tasks-poc.md): the end-to-end smoke-test feature used to validate this architecture before any real domain work begins.

> For why this PoC exists and what's deliberately out of scope, see [docs/README.md](README.md).

## Architecture Overview

A typesafe TypeScript monorepo using **Node.js + pnpm** as the package manager/workspace tool, deployed on **Cloudflare Workers**. It delivers strict end-to-end typesafety for frontends (SolidStart & Expo), multi-tenant auth via **Better Auth**, and native AI-agent interoperability (MCP) via **oRPC**, using **Hono** as the web framework.

```
                        [ pnpm Workspaces (Monorepo) ]
                                       |
         +-----------------------------+-----------------------------+
         |                             |                             |
         v                             v                             v
  [ apps/web ]                   [ apps/mobile ]               [ apps/core ]
 (SolidStart + oRPC Client)     (Expo + oRPC Client)      (Cloudflare Worker: Hono + oRPC)
                                                                     |
                                                  +--------------+---+---+--------------+
                                                  |              |       |              |
                                                  v              v       v              v
                                         (Drizzle ORM +   (Better Auth  (MCP Server  (Tenant
                                          Neon Postgres)   multi-tenant  Layer)       context
                                                            sessions)                 middleware)
```

The diagram above is the intended monorepo shape; the diagram below is how the deployed pieces actually talk to each other in production today (see [ADR 0006](adr/0006-deployment-target.md), [ADR 0010](adr/0010-tenant-resolution.md), [ADR 0011](adr/0011-tls-https-policy.md)):

```mermaid
flowchart TB
    browser["Browser / MCP client"]

    subgraph cf["Cloudflare Edge (kivio.ar zone, TLS-terminated)"]
        direction TB
        dns["DNS: wildcard * record\n(proxied)"]
        route_api["Route: api.kivio.ar/*\n(more specific, wins)"]
        route_web["Route: *.kivio.ar/*\n(catch-all)"]
    end

    subgraph web_worker["kivio-web (Cloudflare Worker)"]
        direction TB
        solidstart["apps/web\nSolidStart SSR"]
        proxy["proxy.ts: callCore()\nresolves x-forwarded-host"]
    end

    subgraph core_worker["kivio-core (Cloudflare Worker)"]
        direction TB
        hono["apps/core\nHono + oRPC"]
        auth_mw["Auth + tenant\nmiddleware"]
        rpc["/rpc/*\ntasks, me"]
        platform["/platform/*\ntenant/domain\nregistration"]
        mcp["/mcp\nMCP tools"]
    end

    kv[("TENANT_DOMAINS_KV\nhostname -> tenantId cache")]
    neon[("Neon Postgres\ntenants, users, memberships,\ndomains, tasks")]
    contract["packages/contract\noRPC contract + Zod"]
    dbpkg["packages/db\nDrizzle schema + tenant-scoped\nquery wrapper"]
    authpkg["packages/auth\nBetter Auth config"]

    browser --> dns
    dns --> route_api
    dns --> route_web
    route_api --> core_worker
    route_web --> web_worker

    solidstart --> proxy
    proxy -- "Service Binding\n(CORE_SERVICE, no public hop)" --> hono

    hono --> auth_mw
    auth_mw --> rpc
    auth_mw --> platform
    auth_mw -. "same middleware,\nno bypass" .-> mcp

    auth_mw --> kv
    rpc --> neon
    platform --> neon

    contract -.-> hono
    contract -.-> solidstart
    dbpkg -.-> hono
    authpkg -.-> hono
    authpkg -.-> proxy
```

**Runtime note:** `apps/core` runs on Cloudflare's `workerd` runtime, not Node. Node + pnpm are only the local dev/tooling layer (installs, scripts, running `wrangler`); no Node-only APIs can be relied on inside `apps/core`'s handler code either — same discipline as before, just with a runtime (Node) that developers already know not to over-trust in a Workers context, rather than one (Bun) that invites assuming everything is available.

---

## Workspace Structure & Tooling

- **Package Manager:** `pnpm` (workspaces, scripts, installs) on Node.js. Not used as the production runtime for `apps/core`.
- **Deployment Runtime:** Cloudflare Workers (via `wrangler`), for `apps/core`.
- **Code Formatting:** `Prettier` configured at the root level to enforce code style across all applications and packages.
- **Workspaces:**
- `apps/core`: The backend Worker (Hono + oRPC + MCP).
- `apps/web`: SolidStart web application (SSR).
- `apps/mobile`: Expo (React Native) mobile application.
- `packages/contract`: Shared oRPC contract definitions and Zod schemas.
- `packages/db`: Shared Drizzle ORM schemas and Neon Postgres client.
- `packages/auth`: Shared Better Auth configuration (server instance + client hooks), so `apps/web`/`apps/mobile` and `apps/core` agree on session/role shapes.

---

## Component Specifications

### 1. Database Layer (`packages/db`)

- **Tech Stack:** Neon serverless Postgres + Drizzle ORM (`@neondatabase/serverless` HTTP/websocket driver — no TCP pooling needed, works natively on Workers).
- **Role:** Defines the database schema and exports a configured Drizzle `db` instance.
- **Multi-tenancy:** Shared database, every tenant-owned table carries a `tenant_id` column (FK to `tenants`). No schema-per-tenant or DB-per-tenant for this PoC.
- **PoC Schema:**
  - `tenants` — one row per school (`id`, `name`, `slug`, `created_at`).
  - `users` — global identity row managed by Better Auth (`id`, `email`, ...).
  - `memberships` — join table binding a `user_id` to a `tenant_id` with a `role` enum (`admin`, `teacher`, `student`, `parent`). A user can belong to more than one tenant.
  - `tasks` — the generic PoC entity (`id`, `tenant_id`, `title`, `done`, `created_at`) used to prove end-to-end writes/reads through the full stack.
- **Tenant-scoping discipline:** every query against a tenant-owned table must filter by `tenant_id`. Enforce this via a query-builder wrapper in `packages/db` that requires a tenant id argument, rather than trusting each call site to remember the `WHERE` clause.

### 2. API Contract Layer (`packages/contract`)

- **Tech Stack:** `orpc` (Contract-First approach) + `zod`.
- **Role:** The single source of truth for routing, parameter validation, and output types. No execution logic lives here.
- **PoC Requirement:** Define an oRPC router with:
  - `GET /tasks/{id}` and `POST /tasks`, strictly validated via Zod, scoped implicitly to the caller's active tenant.
  - `GET /me` returning the current session's user + tenant memberships + role — the minimum needed for the frontends and MCP layer to make authorization decisions.

### 3. Backend Worker (`apps/core`)

- **Tech Stack:** Cloudflare Workers (Runtime) + `Hono` (HTTP Framework) + `@orpc/server/hono` + `better-auth` + `@modelcontextprotocol/sdk`.
- **Role:** The main HTTP engine. Hono listens to network traffic, while oRPC handles typesafe routing.
- **Implementation:**
  - **Hono Infrastructure:** Mounts the oRPC router onto a specific subpath (e.g., `app.use('/rpc/*', createHonoMiddleware({ router }))`).
  - **Auth Middleware:** Better Auth's Hono handler is mounted at `/auth/*`. A Hono middleware resolves the session on every request and attaches `{ user, tenantId, role }` to context; oRPC procedures read this context instead of re-deriving it. Requests without a resolvable tenant membership are rejected before reaching a procedure.
  - **OpenAPI Generator:** Leverages oRPC to automatically expose a native, public `/openapi.json` documentation file.
  - **MCP Layer:** Incorporates the Model Context Protocol SDK, mounted at `/mcp`. Each oRPC procedure is exposed as an MCP **Tool**; tool calls run through the _same_ auth/tenant-context middleware as HTTP requests — an AI agent acting "as" a given user/tenant gets exactly that user's permissions, never broader access. This is the PoC's proof that MCP tool calls are not a side channel around auth.

### 4. Web Frontend (`apps/web`)

- **Tech Stack:** SolidJS + SolidStart (SSR mode) + `@orpc/client` + `@tanstack/solid-query` + Better Auth's Solid client.
- **Role:** Consumes the Worker's oRPC backend, handles login/session UI, and lets a user switch between tenants they belong to.
- **Data Fetching:** SolidStart uses native server functions for initial SSR data fetching (forwarding the session cookie). For client-side interactivity, it wraps oRPC's `queryOptions` into TanStack Query hooks.

### 5. Mobile App (`apps/mobile`)

- **Tech Stack:** Expo (React Native) + `@orpc/client` + `@tanstack/react-query` + Better Auth's Expo/React Native client (session token stored via `expo-secure-store`).
- **Role:** Direct consumer of the `apps/core` Worker for this initial PoC phase.
- **Typesafety:** Seamlessly imports types from `packages/contract` via pnpm workspaces, granting instant IDE autocompletion and compile-time type validation.

---

## Auth & Multi-Tenancy Model

- **Provider:** Better Auth, configured once in `packages/auth` and consumed by both `apps/core` (server instance + Drizzle adapter) and the frontends (client hooks).
- **Roles:** `admin`, `teacher`, `student`, `parent` — stored per-membership (a user's role can differ across tenants), not on the global user row.
- **Session → tenant resolution:** a session is tied to a user, not a tenant. The active tenant is resolved differently per client, then validated against that user's `memberships` on every request; there is no implicit "last used tenant" fallback in the PoC.
  - **Web:** resolved from the request `Host` header — either `{tenant-slug}.kivio.app` (subdomain) or a school-registered custom domain (e.g. `school.edu`) pointed at the Worker. A `domains` table maps `hostname -> tenant_id` (a subdomain is just a row with the generated hostname; a custom domain is a row added once the school points DNS at Cloudflare and the hostname is verified). Hono middleware looks up the incoming `Host` in this table before any procedure runs.
  - **Mobile:** no meaningful `Host` header, so the client sends an explicit `x-tenant-id` header on every request, set after the user picks/logs into a school in-app. Same validation against `memberships` applies.
- **Custom domains on Cloudflare Workers:** a school's custom domain requires Cloudflare for SaaS / Workers custom hostnames (SSL cert provisioning + hostname verification) rather than a plain CNAME — flagged here since it's extra setup beyond a basic Worker route, and can be stubbed out for the PoC (subdomain-only) with custom domains added once that's validated.
- **Authorization:** role checks live in oRPC procedure middleware (e.g. `protectedProcedure.use(requireRole('admin'))`), not scattered through handler bodies, so the contract layer stays the single place authorization rules are declared.

---

## Execution Guide for the Implementing Agent

1. **Monorepo Setup:** Initialize a pnpm workspace (`pnpm init` + `pnpm-workspace.yaml`). Set up a root `prettier.config.js` and ensure all packages share the formatting standard via a `pnpm run format` script.
2. **Provision the Database:** Create a Neon Postgres project. Define `tenants`, `users` (Better Auth-owned), `memberships`, and `tasks` in `packages/db` via Drizzle, and run the initial migration.
3. **Configure Auth:** Set up `packages/auth` with Better Auth's Drizzle adapter pointed at the Neon DB. Confirm you can create a user, sign in, and read back a session outside of Hono first (e.g. a small script) before wiring it into the Worker.
4. **Define the Contract:** Author the schema inside `packages/contract` using Zod and oRPC syntax: `GET /me`, `GET /tasks/{id}`, `POST /tasks`. Model tenant/role requirements as part of the procedure definitions (e.g. `protectedProcedure`, `requireRole(...)`), not as ad-hoc checks in handlers.
5. **Boot the Core Worker:** In `apps/core`, wire Hono's Cloudflare Workers adapter, mount Better Auth at `/auth/*`, add the tenant-resolution middleware, and mount the oRPC router at `/rpc/*`. Inject Drizzle DB operations into the handlers, always going through the tenant-scoped query wrapper.
6. **Verify OpenAPI & MCP:** Run the Worker locally via `wrangler dev`. Verify `/openapi.json` returns a valid schema. Mount the MCP layer at `/mcp` and confirm a tool call made "as" a given user is rejected/allowed identically to the equivalent HTTP call — this is the concrete test that MCP doesn't bypass auth.
7. **Connect Frontends:** Scaffold the SolidStart and Expo clients with Better Auth's client SDKs and `@orpc/client`. Implement login, tenant selection (if a user has multiple memberships), and the `tasks` CRUD screen end-to-end. Intentionally introduce a type mismatch in the backend contract to verify that the TypeScript build fails in both frontends.
8. **Deploy:** `wrangler deploy` for `apps/core`; confirm the deployed Worker can reach Neon and that auth/session cookies work across the Worker's public URL (domain/cookie settings often trip up auth on first deploy — check this explicitly rather than assuming local behavior carries over).
