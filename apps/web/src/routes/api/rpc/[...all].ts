import type { APIEvent } from '@solidjs/start/server';

import { proxyToCore } from '~/lib/proxy';

function handle(event: APIEvent) {
  return proxyToCore(event, '/api/rpc', '/rpc');
}

export const GET = handle;
export const POST = handle;
