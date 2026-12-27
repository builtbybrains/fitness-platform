/* Sign in, create an account, or continue without one. The first thing
   anyone sees: the logo on Black, "Build your best." across a Green field,
   then the form (components/onboarding/AuthFrame). */

import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';

import { C, T } from '../../src/design';
import { useAuth } from '../../src/auth';
import { AuthFrame } from '../../src/components/onboarding/AuthFrame';
import { Button } from '../../src/components/Button';
import { Field } from '../../src/components/Field';
import { Notice } from '../../src/components/Bits';
import { readableAuthError } from '../../src/components/copy';

export default function LoginScreen() {
  const { signIn, continueOffline, session, localMode, ready } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);

  // The root gate unmounts when it routes here, so a successful sign-in gets
  // no redirect from it. Watch auth state instead: as soon as a session or a
  // device-only identity exists, hand control back to the gate.
  useEffect(() => {
    if (ready && (session || localMode)) router.replace('/');
  }, [ready, session, localMode]);

  async function submit() {
    if (!email.trim() || !password) {
      setErr('Enter your email and password.');
      return;
    }
    setBusy(true);
    setErr(null);
    const { error } = await signIn(email.trim(), password);
    setBusy(false);
    if (error) setErr(readableAuthError(error));
  }

  async function noAccount() {
    setLeaving(true);
    await continueOffline();
  }

  return (
    <AuthFrame line="Build your best.">
      <View style={{ gap: 14 }}>
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          placeholder="you@example.com"
          textContentType="emailAddress"
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="password"
          textContentType="password"
          onSubmitEditing={submit}
        />
        {err ? <Notice tone="error">{err}</Notice> : null}
      </View>

      <View style={{ gap: 8 }}>
        <Button label={busy ? 'Signing in' : 'Sign in'} onPress={submit} busy={busy} />
        <Button label="Create an account" variant="secondary" onPress={() => router.push('/(auth)/register')} style={{ backgroundColor: C.card }} />
        <Pressable
          onPress={noAccount}
          accessibilityRole="button"
          accessibilityLabel="Continue without an account. Data stays on this device."
          style={({ pressed }) => ({ minHeight: 56, justifyContent: 'center', paddingTop: 8, opacity: pressed ? 0.7 : 1 })}
        >
          <Text style={[T.bodyStrong, { textDecorationLine: leaving ? 'none' : 'underline' }]}>{leaving ? 'Opening your plan' : 'Continue without an account'}</Text>
          {leaving ? null : <Text style={T.meta}>Your data stays on this device.</Text>}
        </Pressable>
      </View>
    </AuthFrame>
  );
}
