import { authClient } from './auth-client';
import { CORE_URL } from './config';
import { getTenantId } from './tenant';

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const tenantId = await getTenantId();
  const headers = new Headers(init?.headers);

  // @better-auth/expo has no cookie jar to rely on implicitly — the session cookie is
  // stored in SecureStore and must be attached manually on every request (this is the
  // documented pattern, see @better-auth/expo/client's getCookie()).
  const cookie = authClient.getCookie();
  if (cookie) headers.set('cookie', cookie);
  if (tenantId) headers.set('x-tenant-id', tenantId);

  return fetch(`${CORE_URL}${path}`, { ...init, headers });
}
