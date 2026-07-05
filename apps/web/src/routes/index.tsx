import { createTaskInputSchema, meSchema, taskSchema } from '@kivio/contract';
import { A } from '@solidjs/router';
import { createResource, createSignal, For, Show } from 'solid-js';
import { z } from 'zod';

import { apiFetch } from '~/lib/api';

const tasksListSchema = z.array(taskSchema);

type MeResult =
  | { status: 'unauthenticated' }
  | { status: 'no-access' }
  | { status: 'ok'; me: z.infer<typeof meSchema> };

// 401 (no session) and 403 (authenticated but no membership in this tenant — e.g. someone
// signed up fresh without an invite, see docs/adr/0009's open-registration note) are both
// real, expected states, not failures — they must not throw, or the whole page crashes
// with an uncaught client exception instead of showing a message.
async function fetchMe(): Promise<MeResult> {
  const res = await apiFetch('/api/rpc/me', '/rpc/me');
  if (res.status === 401) return { status: 'unauthenticated' };
  if (res.status === 403) return { status: 'no-access' };
  if (!res.ok) throw new Error(`GET /me failed: ${res.status}`);
  return { status: 'ok', me: meSchema.parse(await res.json()) };
}

async function fetchTasks(meResult: MeResult | undefined) {
  if (!meResult || meResult.status !== 'ok') return [];
  const res = await apiFetch('/api/rpc/tasks', '/rpc/tasks');
  if (!res.ok) throw new Error(`GET /tasks failed: ${res.status}`);
  return tasksListSchema.parse(await res.json());
}

// Solid's <Show when> can't narrow a union from a separate comparison expression
// (`me()?.status === 'ok' ? me() : undefined` calls the accessor twice with no type link
// between them) — this narrows properly since the return type itself carries the check.
function okMe(result: MeResult | undefined): Extract<MeResult, { status: 'ok' }> | undefined {
  return result?.status === 'ok' ? result : undefined;
}

export default function Home() {
  const [me, { refetch: refetchMe }] = createResource(fetchMe);
  const [tasks, { refetch }] = createResource(me, fetchTasks);
  const [title, setTitle] = createSignal('');
  const [error, setError] = createSignal<string | null>(null);

  async function logout() {
    await fetch('/api/auth/sign-out', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    await refetchMe();
  }

  async function createTask(e: SubmitEvent) {
    e.preventDefault();
    setError(null);

    const parsed = createTaskInputSchema.safeParse({ title: title() });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid title');
      return;
    }

    const res = await fetch('/api/rpc/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed.data),
    });

    if (!res.ok) {
      setError(`Create failed: ${res.status}`);
      return;
    }

    setTitle('');
    await refetch();
  }

  return (
    <main>
      <h1>Kivio Next Arch PoC — Tasks</h1>

      <Show when={!me.loading} fallback={<p>Loading...</p>}>
        <Show
          when={okMe(me())}
          fallback={
            <Show
              when={me()?.status === 'no-access'}
              fallback={
                <p>
                  Not signed in. <A href="/login">Sign in</A>
                </p>
              }
            >
              <p>
                Signed in, but you don&apos;t have access to this school yet. Ask an admin to add
                you.
              </p>
            </Show>
          }
        >
          {(result) => (
            <>
              <p>
                Signed in as {result().me.user.email} ({result().me.role}) — tenant{' '}
                {result().me.tenantId}{' '}
                <button type="button" onClick={logout}>
                  Log out
                </button>
              </p>

              <form onSubmit={createTask}>
                <input
                  value={title()}
                  onInput={(e) => setTitle(e.currentTarget.value)}
                  placeholder="New task title"
                />
                <button type="submit">Add task</button>
              </form>
              <Show when={error()}>
                <p role="alert">{error()}</p>
              </Show>

              <Show when={!tasks.loading} fallback={<p>Loading tasks...</p>}>
                <ul>
                  <For each={tasks()}>{(task) => <li>{task.title}</li>}</For>
                </ul>
              </Show>
            </>
          )}
        </Show>
      </Show>
    </main>
  );
}
