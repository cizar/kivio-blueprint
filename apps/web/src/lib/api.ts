import { getRequestEvent, isServer } from 'solid-js/web';

import { callCore } from './proxy';

// Browser fetch resolves relative URLs against the page origin and attaches cookies
// automatically, so client-side calls go through the real /api/rpc/* proxy routes.
// SSR calls used to loop back over HTTP to those same routes, but that self-referential
// subrequest fails silently under `wrangler dev`'s local network sandbox (verified) — so
// on the server this calls apps/core directly instead, via the same callCore() the proxy
// routes use, skipping the loopback entirely.
export function apiFetch(
  clientPath: string,
  corePath: string,
  init?: RequestInit,
): Promise<Response> {
  if (!isServer) {
    return fetch(clientPath, init);
  }

  const event = getRequestEvent();
  if (!event) {
    throw new Error('apiFetch called server-side with no request event in scope');
  }

  return callCore(event, corePath, {
    method: init?.method,
    body: init?.body as BodyInit | null | undefined,
  });
}
