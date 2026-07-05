# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

A proof-of-concept monorepo validating a new architecture for Kivio's school management system before migrating the real domain into it: Cloudflare Workers + Hono + oRPC backend, SolidStart (web) and Expo (mobile) frontends, Drizzle + Neon Postgres, Better Auth for multi-tenant auth, and an MCP layer exposing the API to AI agents. The scope is deliberately minimal — a generic `tasks` entity, not real school domain features (classes, enrollment, gradebook, billing) — see `docs/README.md` for why.

**Current state: docs-only.** No `apps/`, `packages/`, source code, or workspace config exists yet. `package.json` only pins the toolchain (Node/pnpm versions); there is no build, lint, or test tooling to run yet. Before writing code, read `docs/architecture.md`'s "Execution Guide for the Implementing Agent" section — it's the ordered build-out plan for the first implementation pass.

## Toolchain

* Node version is pinned in `.nvmrc` (`nvm use`); pnpm version is pinned via `package.json`'s `packageManager` field and managed through Corepack (`corepack enable && corepack use pnpm`).
* Package manager is pnpm, not npm/yarn/bun — see `docs/adr/0001-package-manager-and-runtime.md` for why Bun was explicitly rejected as both runtime and package manager.
* `apps/core` (the backend) deploys to Cloudflare Workers (`workerd` runtime), not Node — code there must stick to Web Standard APIs (`fetch`, `Request`/`Response`) and cannot rely on Node-only or Bun-only APIs even though Node is used for local tooling.
* All code, whether written by a human or an AI, is formatted with Prettier, configured at the repo root (`prettier.config.js`). Run `pnpm run format` to write formatting, `pnpm run format:check` to verify without writing. VS Code is configured (`.vscode/settings.json`) to format on save via the Prettier extension (`.vscode/extensions.json` recommends it) — don't hand-format or second-guess Prettier's output.

## Docs structure — read before making architectural changes

* `docs/README.md` — why this PoC exists and what's out of scope; start here.
* `docs/architecture.md` — the technical blueprint: stack, per-component specs (`packages/db`, `packages/contract`, `apps/core`, `apps/web`, `apps/mobile`), the multi-tenancy/auth model, and the execution guide.
* `docs/adr/` — Architecture Decision Records; one file per major technology choice (package manager, frontend framework, backend framework, ORM, database, deployment target, auth, API contract layer, multi-tenancy model, tenant resolution). Each records the alternatives considered and why they were rejected. Check the relevant ADR before proposing to change any of these choices, and add a new ADR when making a new one.
* `docs/specs/` — feature specs (product/business scope), kept separate from the architecture docs. `docs/specs/0001-tasks-poc.md` defines the first (and currently only) feature: the end-to-end `tasks` smoke test.

## Architecture essentials (see `docs/architecture.md` for full detail)

* **Monorepo layout (planned):** `apps/core` (Hono + oRPC + MCP on Cloudflare Workers), `apps/web` (SolidStart), `apps/mobile` (Expo), `packages/contract` (shared oRPC contract + Zod schemas — single source of truth for routing/validation/types, no execution logic), `packages/db` (Drizzle schema + Neon Postgres client), `packages/auth` (shared Better Auth config consumed by server and both clients).
* **Multi-tenancy:** shared Postgres database, every tenant-owned table carries a `tenant_id` column. All queries must go through a tenant-scoped query wrapper in `packages/db` that requires a tenant id argument — never write raw queries that could omit the `tenant_id` filter (see `docs/adr/0009-multi-tenancy-model.md`).
* **Tenant resolution:** web resolves tenant from the request `Host` header (subdomain or verified custom domain, via a `domains` table); mobile sends an explicit `x-tenant-id` header. Both are validated against the authenticated user's `memberships` on every request — no implicit "last used tenant" fallback (see `docs/adr/0010-tenant-resolution.md`).
* **Auth & roles:** Better Auth, roles (`admin`, `teacher`, `student`, `parent`) stored per-membership (a user's role can differ across tenants), not on the global user row. Authorization checks live in oRPC procedure middleware (e.g. `requireRole(...)`), not scattered through handler bodies.
* **MCP layer:** every oRPC procedure is auto-exposed as an MCP tool at `/mcp`, routed through the *same* auth/tenant-context middleware as HTTP requests — an AI agent acting "as" a user must never get broader access than that user's HTTP calls would. Any MCP-related change must preserve this parity.
* **Contract-first workflow:** always define/modify the oRPC contract in `packages/contract` first (Zod schemas + procedure definitions with tenant/role requirements attached), then implement handlers in `apps/core` against it, then wire frontends — not the reverse.
