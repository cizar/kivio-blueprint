# 11. TLS/HTTPS Policy

## Status

Accepted

## Context

Prior to this ADR, HTTPS/TLS was never stated as an explicit architectural requirement — the only existing mentions ([ADR 0010](0010-tenant-resolution.md), `docs/architecture.md`) were narrowly about _custom domain_ certificate provisioning via Cloudflare for SaaS, not a general policy. In practice we already built as if HTTPS-everywhere were required (production secrets use `https://` origins, local dev uses `http://`), but that convention was never written down, and zone-level settings that enforce it (Always Use HTTPS, minimum TLS version) have not been explicitly verified or set.

## Decision

- **TLS termination happens entirely at the Cloudflare edge.** Every proxied (orange-cloud) DNS record under the `kivio.ar` zone — the wildcard `*` record and any future custom-domain records — gets a certificate automatically via Cloudflare's Universal SSL. Neither `apps/core` nor `apps/web` handle certificates themselves; this is not optional to configure per-Worker, it's a property of the zone.
- **All non-local traffic is HTTPS-only.** `BETTER_AUTH_URL`, `TRUSTED_ORIGINS`, and any other origin-shaped config value must use `https://` in every environment except local dev (`http://localhost:*`, `http://*.localhost:*`), which is exempt only because there's no real TLS boundary to terminate locally.
- **Custom domains** (a school pointing its own domain at Cloudflare) require Cloudflare for SaaS / Workers custom hostnames for certificate provisioning + hostname verification, not a bare CNAME — this was already called out in [ADR 0010](0010-tenant-resolution.md) and stays deferred (subdomain-only) until that path is validated.
- **Recommended zone settings** (not yet confirmed live — see Consequences): `Always Use HTTPS` enabled (redirects any stray `http://` request rather than serving it), minimum TLS version 1.2 or higher, TLS 1.3 enabled. These should be checked/set in the Cloudflare dashboard's SSL/TLS tab for the `kivio.ar` zone.

## Consequences

- No cert management burden on the application layer — this is a direct benefit of choosing Cloudflare Workers ([ADR 0006](0006-deployment-target.md)) over a self-hosted target that would need its own TLS setup (e.g. Let's Encrypt + a reverse proxy).
- The current live zone settings for `kivio.ar` (Always Use HTTPS, minimum TLS version) have **not been verified** — the Cloudflare API token used in this session doesn't have `zone_settings:read`/`zone_settings:edit` access, unlike DNS (which was granted after an explicit permission update). Confirm and set these manually in the dashboard, or grant that scope to verify/automate it.
- Better Auth's session cookies should be `Secure` in production (default behavior when served over HTTPS) — worth an explicit check once cookie behavior is revisited, rather than assuming the default is correct forever.
- This policy applies uniformly to both `kivio-core` (`api.kivio.ar`) and `kivio-web` (`*.kivio.ar`) — neither Worker is exempt, since both sit behind the same zone.
