# 8. API Contract Layer: oRPC over tRPC

## Status
Accepted

## Context
The stack needs a single, typesafe source of truth for routing/validation shared by two very different frontends (SolidStart web, Expo mobile) and consumed as MCP tools for AI agents. tRPC is the more established typesafe-RPC library in the ecosystem; oRPC is newer but contract-first with native OpenAPI generation.

## Decision
Use **oRPC**.

## Consequences
* oRPC's contract-first design (Zod schemas + explicit HTTP method/path per procedure) generates a real `/openapi.json` for free — this is what makes exposing procedures as MCP tools straightforward (see [ADR 0007](0007-auth.md) for how those tool calls carry the same auth context as regular HTTP calls).
* tRPC does not have first-class OpenAPI generation without extra community packages (`trpc-openapi`), which would add a maintenance dependency instead of a built-in feature — the deciding factor given MCP is a core requirement, not tRPC being worse in general.
* oRPC is a younger project than tRPC: smaller community, less prior art for edge cases; acceptable risk for a PoC meant to validate the architecture, revisit if oRPC's Workers/Hono adapter proves unstable.
* Both Solid and React Native have working `@orpc/client` + `@tanstack/*-query` integrations, so neither frontend choice was constrained by this decision.
