import * as SecureStore from 'expo-secure-store';

const TENANT_KEY = 'kivio_tenantId';

// No "list my schools" endpoint exists yet (see docs/specs) — for this PoC the user pastes
// in a tenant id they already have (e.g. from an admin), stored locally and sent as
// x-tenant-id on every request per docs/adr/0010 (mobile has no Host-header concept).
//
// Uses SecureStore (already a dependency for the auth session) rather than AsyncStorage —
// verified AsyncStorage's native module isn't available in Expo Go for this SDK
// ("Native module is null, cannot access legacy storage"), so this avoids that dependency
// entirely rather than debugging a third-party native-module version mismatch.
export async function getTenantId(): Promise<string | null> {
  return SecureStore.getItemAsync(TENANT_KEY);
}

export async function setTenantId(tenantId: string): Promise<void> {
  await SecureStore.setItemAsync(TENANT_KEY, tenantId);
}

export async function clearTenantId(): Promise<void> {
  await SecureStore.deleteItemAsync(TENANT_KEY);
}
