export interface Env {
  DATABASE_URL: string;
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  // Comma-separated list of web/mobile origins allowed to make auth requests.
  TRUSTED_ORIGINS: string;
  // Caches hostname -> tenantId (see tenant.ts) so the domains lookup isn't a Postgres
  // round-trip on every single request.
  TENANT_DOMAINS_KV: KVNamespace;
  // Root domain new tenants get a subdomain under, e.g. "kivio.ar" -> "{slug}.kivio.ar".
  KIVIO_ROOT_DOMAIN: string;
}
