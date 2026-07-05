import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';

import { CORE_URL } from './config';

export const authClient = createAuthClient({
  baseURL: `${CORE_URL}/auth`,
  plugins: [
    expoClient({
      scheme: 'kivio',
      storagePrefix: 'kivio',
      storage: SecureStore,
    }),
  ],
});
