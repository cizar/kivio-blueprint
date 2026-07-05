# 2. Web Frontend Framework: SolidJS (SolidStart) over React

## Status

Accepted

## Context

`apps/web` needs SSR, client-side interactivity, and good typesafe integration with an oRPC backend. React is the default choice with the largest ecosystem, but the priority stated for this project is a fast, lightweight interface rather than ecosystem breadth or hiring-pool familiarity.

## Decision

Use **SolidJS + SolidStart** for `apps/web`.

## Consequences

- Solid's fine-grained reactivity (no virtual DOM diffing) gives smaller bundles and faster updates than React for the same UI, matching the "fast and lightweight" goal.
- Smaller ecosystem than React: fewer ready-made component libraries, smaller hiring pool familiar with Solid, less Stack Overflow/AI-training-data coverage for edge cases.
- `@tanstack/solid-query` and `@orpc/client` both have first-class Solid support, so the typesafe-contract story from `packages/contract` is not weakened by this choice.
- Mobile (`apps/mobile`) stays on React Native/Expo regardless — Solid has no equivalent native mobile story, so the repo intentionally uses two different UI paradigms for web vs. mobile.
- **Pinned to SolidStart v1, not v2, specifically because of Cloudflare deployment.** v2 (currently alpha) drops vinxi/nitro in favor of a plain Vite plugin (`solidStart()`), which would need to compose with `@cloudflare/vite-plugin` for Workers-native SSR — but that plugin's README explicitly limits full-stack SSR support to TanStack Start and React Router v7 ("more frameworks coming soon"), not SolidStart. Combining them today would mean debugging an unsupported integration between two projects, with no official guidance to fall back on if it breaks. v1's nitro-based `cloudflare-module` preset, by contrast, is a mature, first-party deployment path (verified working — see `apps/web`'s actual Cloudflare deploy). Revisit v2 once either SolidStart's own docs or Cloudflare's plugin explicitly claim support for the combination.
