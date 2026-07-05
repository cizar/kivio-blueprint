import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Button, Text, TextInput, View } from 'react-native';

import { setTenantId } from '../src/lib/tenant';

export default function TenantScreen() {
  const router = useRouter();
  const [value, setValue] = useState('');

  async function submit() {
    if (!value.trim()) return;
    await setTenantId(value.trim());
    router.replace('/tasks');
  }

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: 'bold' }}>Enter your school&apos;s tenant ID</Text>
      <Text style={{ color: '#666' }}>
        No school directory yet — paste the tenant ID your admin gave you.
      </Text>
      <TextInput
        placeholder="Tenant ID"
        value={value}
        onChangeText={setValue}
        autoCapitalize="none"
        style={{ borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 }}
      />
      <Button title="Continue" onPress={submit} />
    </View>
  );
}
