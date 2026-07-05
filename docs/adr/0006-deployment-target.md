# 6. Backend Deployment Target: Cloudflare Workers over a Bun/Node server

## Status
Accepted

## Context
`apps/core` was originally planned as a plain `Bun.serve` process (deployed to a VM/container). The team wanted to evaluate Cloudflare's edge platform instead, given other tooling already in use (Wrangler, Durable Objects) and the appeal of global low-latency edge deployment without managing servers.

## Decision
Deploy `apps/core` as a **Cloudflare Worker**, using Hono as the framework (see [ADR 0003](0003-backend-web-framework.md)).

## Consequences
* No servers/containers to provision or patch; deploys are `wrangler deploy`, scaling is automatic and global.
* Forces every downstream choice to be edge-compatible: Postgres access needs an HTTP-based driver (see [ADR 0005](0005-database.md)), Fastify is ruled out (see [ADR 0003](0003-backend-web-framework.md)), Prisma needs Accelerate to work at all (see [ADR 0004](0004-orm.md)).
* Cold-start behavior and Workers' CPU-time limits per request are a different performance model than a long-running Bun/Node process — need to keep handlers lean, especially around MCP tool calls that may do multiple DB round-trips.
* Custom domains per tenant require Cloudflare for SaaS / Workers custom hostnames rather than a plain CNAME (see [ADR 0010](0010-tenant-resolution.md)) — extra setup accepted as a known cost of this platform choice.
