import { createTaskInputSchema, meSchema, taskSchema } from '@kivio/contract';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Button, FlatList, Text, TextInput, View } from 'react-native';
import { z } from 'zod';

import { apiFetch } from '../src/lib/api';
import { authClient } from '../src/lib/auth-client';
import { clearTenantId } from '../src/lib/tenant';

const tasksListSchema = z.array(taskSchema);

type Task = z.infer<typeof taskSchema>;

export default function TasksScreen() {
  const router = useRouter();
  const [me, setMe] = useState<z.infer<typeof meSchema> | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const meRes = await apiFetch('/rpc/me');
    if (meRes.status === 401 || meRes.status === 403) {
      router.replace('/login');
      return;
    }
    if (!meRes.ok) {
      setError(`GET /me failed: ${meRes.status}`);
      return;
    }
    setMe(meSchema.parse(await meRes.json()));

    const tasksRes = await apiFetch('/rpc/tasks');
    if (!tasksRes.ok) {
      setError(`GET /tasks failed: ${tasksRes.status}`);
      return;
    }
    setTasks(tasksListSchema.parse(await tasksRes.json()));
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function createTask() {
    const parsed = createTaskInputSchema.safeParse({ title });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid title');
      return;
    }
    const res = await apiFetch('/rpc/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed.data),
    });
    if (!res.ok) {
      setError(`Create failed: ${res.status}`);
      return;
    }
    setTitle('');
    await load();
  }

  async function signOut() {
    await authClient.signOut();
    router.replace('/login');
  }

  async function changeTenant() {
    await clearTenantId();
    router.replace('/tenant');
  }

  return (
    <View style={{ flex: 1, padding: 24, gap: 12, marginTop: 48 }}>
      <Text style={{ fontSize: 22, fontWeight: 'bold' }}>Kivio — Tasks</Text>
      {me ? (
        <Text>
          {me.user.email} ({me.role}) — tenant {me.tenantId}
        </Text>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput
          placeholder="New task title"
          value={title}
          onChangeText={setTitle}
          style={{ flex: 1, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 }}
        />
        <Button title="Add" onPress={createTask} />
      </View>
      {error ? <Text style={{ color: 'red' }}>{error}</Text> : null}
      <FlatList
        data={tasks}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <Text style={{ paddingVertical: 8 }}>{item.title}</Text>}
      />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button title="Change tenant" onPress={changeTenant} />
        <Button title="Sign out" onPress={signOut} />
      </View>
    </View>
  );
}
