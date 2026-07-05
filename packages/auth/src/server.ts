import { accounts, sessions, users, verifications, type Db } from '@kivio/db';
import { expo } from '@better-auth/expo';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';

export interface CreateAuthOptions {
  db: Db;
  secret: string;
  baseUrl: string;
  // Origins allowed to make auth requests — must include every web/mobile origin that
  // proxies to this API (see apps/web's /api/auth proxy), not just apps/core's own URL.
  trustedOrigins?: string[];
}

// Takes db/secret/baseUrl as arguments (rather than reading process.env) for the same
// reason as packages/db's createDb: apps/core reads these from Workers bindings/secrets.
export function createAuth({ db, secret, baseUrl, trustedOrigins }: CreateAuthOptions) {
  return betterAuth({
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: { user: users, session: sessions, account: accounts, verification: verifications },
    }),
    secret,
    baseURL: baseUrl,
    basePath: '/auth',
    trustedOrigins,
    // Mobile has no cookie jar — this plugin lets the Expo client authenticate via a
    // bearer session token (stored in SecureStore) instead. See packages/auth's
    // consumers: apps/mobile's auth-client.ts pairs this with expoClient().
    plugins: [expo()],
    emailAndPassword: {
      enabled: true,
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
