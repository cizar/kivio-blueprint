# 3. Backend Web Framework: Hono over Fastify

## Status
Accepted

## Context
`apps/core` deploys to Cloudflare Workers (see [ADR 0006](0006-deployment-target.md)). The requirement was an expressive but lightweight HTTP framework. Fastify was considered as an alternative to Hono.

## Decision
Use **Hono**.

## Consequences
* This is not a close call: Fastify is built on Node's `http`/`net` modules and cannot run inside `workerd` at all. Hono is built entirely on Web Standard `Request`/`Response`, so it runs natively on Workers (and equally on Node/Deno/Bun, if ever needed).
* Hono's middleware/routing API reads close to Express/Fastify (chained middleware, typed `c.req`), so no expressiveness is given up versus Fastify — the decision is effectively forced by the Workers runtime choice, not a stylistic preference.
* oRPC has an official Hono adapter (`@orpc/server/hono`), keeping the contract-to-server wiring simple.
