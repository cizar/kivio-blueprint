import AsyncStorage from '@react-native-async-storage/async-storage';

const TENANT_KEY = 'kivio.tenantId';

// No "list my schools" endpoint exists yet (see docs/specs) — for this PoC the user pastes
// in a tenant id they already have (e.g. from an admin), stored locally and sent as
// x-tenant-id on every request per docs/adr/0010 (mobile has no Host-header concept).
export async function getTenantId(): Promise<string | null> {
  return AsyncStorage.getItem(TENANT_KEY);
}

export async function setTenantId(tenantId: string): Promise<void> {
  await AsyncStorage.setItem(TENANT_KEY, tenantId);
}

export async function clearTenantId(): Promise<void> {
  await AsyncStorage.removeItem(TENANT_KEY);
}
