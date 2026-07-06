import { myTenantsOutputSchema } from '@kivio/contract';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Text, TouchableOpacity, View } from 'react-native';
import type { z } from 'zod';

import { apiFetch } from '../src/lib/api';
import { setTenantId } from '../src/lib/tenant';

type MyTenants = z.infer<typeof myTenantsOutputSchema>;

export default function TenantScreen() {
  const router = useRouter();
  const [tenants, setTenants] = useState<MyTenants | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const res = await apiFetch('/platform/me/tenants');
      if (res.status === 401) {
        if (!cancelled) router.replace('/login');
        return;
      }
      if (!res.ok) {
        if (!cancelled) setError(`Failed to load schools: ${res.status}`);
        return;
      }
      const parsed = myTenantsOutputSchema.parse(await res.json());
      if (cancelled) return;

      // Skip the picker entirely when there's only one option.
      if (parsed.length === 1) {
        await selectTenant(parsed[0]!.tenant.id);
        return;
      }
      setTenants(parsed);
    }

    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function selectTenant(tenantId: string) {
    await setTenantId(tenantId);
    router.replace('/tasks');
  }

  if (error) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <Text style={{ color: 'red' }}>{error}</Text>
      </View>
    );
  }

  if (!tenants) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (tenants.length === 0) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12 }}>
        <Text style={{ fontSize: 20, fontWeight: 'bold' }}>No schools yet</Text>
        <Text style={{ color: '#666' }}>
          You&apos;re not a member of any school yet. Ask an admin to add you.
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, padding: 24, gap: 12, marginTop: 48 }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold' }}>Choose your school</Text>
      <FlatList
        data={tenants}
        keyExtractor={(item) => item.tenant.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => selectTenant(item.tenant.id)}
            style={{ paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#eee' }}
          >
            <Text style={{ fontSize: 16 }}>{item.tenant.name}</Text>
            <Text style={{ color: '#666' }}>{item.role}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
