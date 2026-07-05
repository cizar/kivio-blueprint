import type { APIEvent } from '@solidjs/start/server';

// Minimal shape both APIEvent (route handlers) and solid-js/web's RequestEvent (SSR data
// loaders, via getRequestEvent()) satisfy — callCore only needs these two fields.
interface CoreCallEvent {
  request: Request;
  nativeEvent: unknown;
}

interface CloudflareBindings {
  CORE_URL?: string;
  CORE_SERVICE?: { fetch(input: URL | string, init?: RequestInit): Promise<Response> };
}

// On Cloudflare (cloudflare-module preset), vars/bindings arrive via
// event.context.cloudflare.env, not process.env — process.env only works for local
// `vinxi dev` (plain Node). See nitropack's cloudflare-module runtime for how
// `_platform.cloudflare` gets spread onto the event context.
function getCloudflareEnv(event: CoreCallEvent): CloudflareBindings | undefined {
  return (event.nativeEvent as { context?: { cloudflare?: { env?: CloudflareBindings } } }).context
    ?.cloudflare?.env;
}

export function getCoreUrl(event: CoreCallEvent): string {
  const env = getCloudflareEnv(event);
  return env?.CORE_URL ?? process.env.CORE_URL ?? 'http://localhost:8787';
}

// apps/web has no DB access — it can't set the outgoing Host header either (fetch treats
// Host as forbidden/unsettable), so it forwards its own incoming hostname as a distinct
// header instead. apps/core is the only place that resolves hostname -> tenantId (see
// docs/adr/0010 and apps/core/src/tenant.ts), keeping that lookup (and its KV cache) in
// one place rather than duplicated per client.
//
// Called directly (not via a self-referential HTTP loopback) by both the /api/* route
// handlers below AND server-side data loaders (see lib/api.ts) — verified that having
// SSR data loaders hit this Worker's own public URL as an outbound subrequest fails
// silently under `wrangler dev`'s local network sandbox, so this is a real requirement,
// not just an optimization.
export async function callCore(
  event: CoreCallEvent,
  path: string,
  init?: { method?: string; body?: BodyInit | null },
): Promise<Response> {
  const incomingUrl = new URL(event.request.url);
  const target = new URL(path, getCoreUrl(event));

  const headers = new Headers(event.request.headers);
  headers.delete('host');
  headers.delete('content-length');
  if (!headers.has('x-tenant-id')) {
    headers.set('x-forwarded-host', incomingUrl.host);
  }

  const requestInit: RequestInit = {
    method: init?.method ?? 'GET',
    headers,
    body: init?.body,
    redirect: 'manual',
  };

  const service = getCloudflareEnv(event)?.CORE_SERVICE;
  if (service) {
    // Service Binding: direct Worker-to-Worker call, skips DNS/the public edge entirely —
    // required, not just an optimization (see comment above callCore).
    return service.fetch(target, requestInit);
  }

  return fetch(target, requestInit);
}

export async function proxyToCore(event: APIEvent, mountPath: string, corePrefix: string) {
  const request = event.request;
  const incomingUrl = new URL(request.url);
  const restPath = incomingUrl.pathname.slice(mountPath.length);

  const response = await callCore(
    event,
    corePrefix.replace(/\/$/, '') + restPath + incomingUrl.search,
    {
      method: request.method,
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer(),
    },
  );

  // undici's fetch auto-decompresses gzip/br bodies but leaves the stale content-encoding
  // header on the Response — passing it through as-is breaks a client that tries to
  // re-decompress already-plain bytes.
  const responseHeaders = new Headers(response.headers);
  responseHeaders.delete('content-encoding');
  responseHeaders.delete('content-length');

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
}
