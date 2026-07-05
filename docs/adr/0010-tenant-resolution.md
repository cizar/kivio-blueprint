# 10. Tenant Resolution: Host Header (Web) vs. Explicit Header (Mobile)

## Status
Accepted

## Context
Given the shared-DB multi-tenancy model ([ADR 0009](0009-multi-tenancy-model.md)), every request needs to resolve which tenant (school) it belongs to before any procedure runs. Web and mobile clients have fundamentally different addressing models: a browser hits a specific hostname per school, while a mobile app talks to one fixed API host regardless of which school the user picked in-app.

## Decision
* **Web:** resolve the tenant from the request `Host` header, via a `domains` table mapping `hostname -> tenant_id`. This covers both generated subdomains (`{slug}.kivio.app`) and schools' own custom domains once DNS is pointed at Cloudflare and the hostname is verified.
* **Mobile:** resolve the tenant from an explicit `x-tenant-id` header, set by the client after the user selects/logs into a school in-app.
* Both paths validate the resolved tenant against the authenticated user's `memberships` on every request — there is no implicit "last used tenant" fallback.

## Consequences
* Matches how each client type naturally addresses a backend: hostname-based for web (schools can put their own domain in a browser bar), explicit-header for mobile (no equivalent concept of "hostname" from the user's perspective).
* Custom domains require Cloudflare for SaaS / Workers custom hostnames (SSL provisioning + hostname verification) — more setup than a bare Worker route, deliberately deferred: the PoC ships subdomain-only, custom domains added once that path is validated (see [ADR 0006](0006-deployment-target.md)).
* Centralizing both resolution paths behind one Hono middleware (rather than duplicating the lookup per route) keeps this the single place tenant-resolution logic can change later, e.g. if a future requirement adds a third client type.
