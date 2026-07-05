# 1. Package Manager & Local Runtime: pnpm + Node.js (not Bun)

## Status
Accepted

## Context
The monorepo's deployed backend (`apps/core`) runs on Cloudflare Workers (`workerd`), not Bun or Node. Bun was initially proposed as a unifying package manager + runtime across the whole repo. But since `apps/core` can never actually use Bun's runtime APIs (`Bun.serve`, `Bun.file`, etc.) once deployed, using Bun locally creates a false sense that those APIs are safe to use — a developer could write code that works under `bun dev` and silently breaks in `workerd`.

## Decision
Use **pnpm** as the workspace/package manager and **Node.js** as the local dev runtime for tooling and scripts. `apps/core` itself still only relies on Web Standard APIs (`fetch`, `Request`/`Response`) so it runs the same under Node-based tooling and under `wrangler dev`/`workerd`.

## Consequences
* No Bun-specific APIs anywhere in the repo — one less runtime to reason about.
* Node's ecosystem assumption ("don't assume Node-only APIs work elsewhere") is a safer default mindset for a Workers-targeted backend than Bun's "everything just works" pitch.
* Lose Bun's faster install times; acceptable since `wrangler dev`/`deploy` dominates the dev/deploy loop anyway, not `bun install`.
