# Kivio - Next Kiwi Architecture PoC

A proof-of-concept monorepo validating a new stack for Kiwi's school management system: **Cloudflare Workers + Hono + oRPC**, with **SolidStart** (web) and **Expo** (mobile) frontends, **Drizzle + Neon Postgres**, **Better Auth** for multi-tenant auth, and an **MCP** layer exposing the API to AI agents.

Kivio is the development blueprint validated here; Kiwi is the main implementation this blueprint feeds into, with other projects expected to follow the same guidelines.

This repo intentionally stays small — a generic `tasks` entity, not the real Kivio domain — to validate the architecture before migrating actual features into it. See [docs/architecture.md](docs/architecture.md) for why.

## Structure

```
apps/
  core     – backend Cloudflare Worker (Hono + oRPC + MCP)
  web      – SolidStart web app
  mobile   – Expo (React Native) app
packages/
  contract – shared oRPC contract + Zod schemas
  db       – shared Drizzle schema + Neon client
  auth     – shared Better Auth config
docs/
  architecture.md – full architecture overview + execution guide
  adr/            – Architecture Decision Records (why each tech choice was made)
  specs/          – feature specs
```

## Getting Started

> Workspace scaffolding (apps/packages) not yet built out — see [docs/architecture.md](docs/architecture.md#execution-guide-for-the-implementing-agent) for the planned build-out steps. Node version and pnpm version are already pinned so everyone (and CI) resolves to the same toolchain:

```
nvm use              # reads .nvmrc
corepack enable       # lets corepack manage pnpm
corepack use pnpm     # activates the pnpm version pinned in package.json's "packageManager"
pnpm install
pnpm run dev
```

## Docs

- [Docs index](docs/README.md) — why this PoC exists and where to find things
- [Architecture overview](docs/architecture.md)
- [Architecture Decision Records](docs/adr/)
- [Feature specs](docs/specs/)
