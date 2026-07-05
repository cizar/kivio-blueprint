# 5. Database: Neon Serverless Postgres over Cloudflare D1

## Status
Accepted

## Context
`apps/core` runs on Cloudflare Workers, which cannot hold long-lived TCP connections, ruling out a plain `pg`/TCP connection to Postgres. Two edge-compatible options were considered: Cloudflare D1 (native serverless SQLite) or Neon (serverless Postgres with an HTTP/websocket driver), the latter optionally behind Cloudflare Hyperdrive.

## Decision
Use **Neon serverless Postgres**, accessed via `@neondatabase/serverless`, without Hyperdrive.

## Consequences
* Keeps full Postgres semantics (real relational features, JSON, extensions) instead of D1's SQLite dialect — matters once the domain grows past this PoC into the full Kivio feature set.
* `@neondatabase/serverless` speaks HTTP/websocket instead of raw TCP, so it works directly from `workerd` with no connection-pooling layer required — Hyperdrive is unnecessary for Neon specifically (it exists mainly to front traditional TCP Postgres).
* D1 would have made per-tenant database-per-tenant trivial (one D1 database per school); since [ADR 0009](0009-multi-tenancy-model.md) chose shared-DB-with-`tenant_id`, that advantage doesn't apply here.
* Trade-off: Neon's free/hobby tier has cold-start latency on the first query after idle; acceptable for a PoC, worth re-evaluating before production scale.
