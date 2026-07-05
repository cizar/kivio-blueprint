# Docs

## Purpose & Scope

This PoC exists to get comfortable with a **new architecture** before touching the real Kivio domain. It intentionally stays small: a couple of generic entities, minimal but real multi-tenant auth, and a working AI-agent (MCP) surface. The full Kivio school-management domain (classes, enrollment, gradebook, billing, etc.) is **explicitly out of scope** — it will be migrated into a follow-up project once this architecture is validated.

## Where to look

* [architecture.md](architecture.md) — the technical blueprint: stack, component specs, and the execution guide for building it.
* [adr/](adr/) — Architecture Decision Records, the *why* behind each technology choice.
* [specs/](specs/) — feature specs (product/business scope), kept separate from the architecture itself.
