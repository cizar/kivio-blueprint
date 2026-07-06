import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Button, Text, TextInput, View } from 'react-native';

import { authClient } from '../src/lib/auth-client';

export default function Login() {
  const router = useRouter();
  const passwordRef = useRef<TextInput>(null);
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit() {
    setError(null);
    setPending(true);
    try {
      const result =
        mode === 'sign-in'
          ? await authClient.signIn.email({ email, password })
          : await authClient.signUp.email({ email, password, name });

      if (result.error) {
        setError(result.error.message ?? `${mode} failed`);
        return;
      }
      // Go straight to the tenant picker rather than back through "/" — index.tsx
      // re-derives auth state from authClient.useSession(), whose reactive store hasn't
      // always caught up by this exact render, which bounced back to /login for one
      // frame before catching up on a second render (verified: this was the "asks twice"
      // report). We already know sign-in just succeeded, so skip re-deriving it.
      router.replace('/tenant');
    } finally {
      setPending(false);
    }
  }

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12 }}>
      <Text style={{ fontSize: 24, fontWeight: 'bold' }}>
        {mode === 'sign-in' ? 'Sign in' : 'Sign up'}
      </Text>
      {mode === 'sign-up' && (
        <TextInput placeholder="Name" value={name} onChangeText={setName} style={inputStyle} />
      )}
      <TextInput
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        submitBehavior="submit"
        style={inputStyle}
      />
      <TextInput
        ref={passwordRef}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        returnKeyType="done"
        onSubmitEditing={submit}
        style={inputStyle}
      />
      {error ? <Text style={{ color: 'red' }}>{error}</Text> : null}
      <Button
        title={pending ? 'Please wait...' : mode === 'sign-in' ? 'Sign in' : 'Sign up'}
        onPress={submit}
        disabled={pending}
      />
      <Button
        title={mode === 'sign-in' ? 'Need an account? Sign up' : 'Have an account? Sign in'}
        onPress={() => setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')}
      />
    </View>
  );
}

const inputStyle = {
  borderWidth: 1,
  borderColor: '#ccc',
  borderRadius: 8,
  padding: 12,
};
