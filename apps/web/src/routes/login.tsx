import { useNavigate } from '@solidjs/router';
import { createSignal, Show } from 'solid-js';

export default function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = createSignal<'sign-in' | 'sign-up'>('sign-in');
  const [email, setEmail] = createSignal('');
  const [password, setPassword] = createSignal('');
  const [name, setName] = createSignal('');
  const [error, setError] = createSignal<string | null>(null);
  const [pending, setPending] = createSignal(false);

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const path = mode() === 'sign-in' ? '/api/auth/sign-in/email' : '/api/auth/sign-up/email';
      const body =
        mode() === 'sign-in'
          ? { email: email(), password: password() }
          : { email: email(), password: password(), name: name() };

      const res = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message ?? `${mode()} failed`);
        return;
      }

      navigate('/');
    } finally {
      setPending(false);
    }
  }

  return (
    <main>
      <h1>{mode() === 'sign-in' ? 'Sign in' : 'Sign up'}</h1>
      <form onSubmit={submit}>
        <Show when={mode() === 'sign-up'}>
          <div>
            <label>
              Name
              <input value={name()} onInput={(e) => setName(e.currentTarget.value)} required />
            </label>
          </div>
        </Show>
        <div>
          <label>
            Email
            <input
              type="email"
              value={email()}
              onInput={(e) => setEmail(e.currentTarget.value)}
              required
            />
          </label>
        </div>
        <div>
          <label>
            Password
            <input
              type="password"
              value={password()}
              onInput={(e) => setPassword(e.currentTarget.value)}
              required
            />
          </label>
        </div>
        <Show when={error()}>
          <p role="alert">{error()}</p>
        </Show>
        <button type="submit" disabled={pending()}>
          {mode() === 'sign-in' ? 'Sign in' : 'Sign up'}
        </button>
      </form>
      <button type="button" onClick={() => setMode(mode() === 'sign-in' ? 'sign-up' : 'sign-in')}>
        {mode() === 'sign-in' ? 'Need an account? Sign up' : 'Have an account? Sign in'}
      </button>
    </main>
  );
}
