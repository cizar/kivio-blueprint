import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { authClient } from '../src/lib/auth-client';
import { getTenantId } from '../src/lib/tenant';

export default function Index() {
  const { data: session, isPending } = authClient.useSession();
  const [tenantId, setTenantIdState] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    getTenantId().then(setTenantIdState);
  }, []);

  if (isPending || tenantId === undefined) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!session) return <Redirect href="/login" />;
  if (!tenantId) return <Redirect href="/tenant" />;
  return <Redirect href="/tasks" />;
}
