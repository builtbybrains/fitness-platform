/* Entry gate: holds while the session restores, then routes. Login when
   signed out; the questionnaire for anyone who hasn't finished it (every v1
   account included, onboarding_done_at is null for them); otherwise the
   tabs. With no account ("Continue without an account") the same rule
   applies to the device profile. */

import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useState } from 'react';

import { D } from '../src/design';
import { useAuth } from '../src/auth';
import { BuiltMark } from '../src/components/BuiltLogo';
import { Button } from '../src/components/Button';
import { ActionBar } from '../src/components/profile/SubScreen';
import { Column, FieldTitle, FocusStatusBar, TopField } from '../src/components/TopField';

export default function Gate() {
  const { ready, profileLoaded, profileError, session, profile, localMode, refreshProfile, signOut } = useAuth();
  const [retrying, setRetrying] = useState(false);

  if (!ready || (session && !profileLoaded) || (localMode && !profile)) {
    return (
      <View
        style={{ flex: 1, backgroundColor: D.bg, alignItems: 'center', justifyContent: 'center', gap: 32 }}
        accessibilityLabel="Loading BUILT"
      >
        <FocusStatusBar style="light" />
        <BuiltMark size={72} />
        <ActivityIndicator color={D.text} />
      </View>
    );
  }

  // Signed out and not in no-account mode: the login screen. This is what
  // makes Profile's sign-out work: the gate remounts and reacts.
  if (!session && !localMode) {
    return <Redirect href="/(auth)/login" />;
  }

  // Signed in, but the profile couldn't be loaded and there is no copy on
  // this device: say so, and retry.
  if (session && !profile && profileError) {
    return (
      <View style={{ flex: 1, backgroundColor: D.bg }}>
        <TopField tone="black" style={{ paddingTop: 24 }}>
          <BuiltMark size={28} />
        </TopField>
        <Column style={{ flex: 1, justifyContent: 'flex-end', paddingBottom: 32 }}>
          <FieldTitle tone="black" size={56} detail={profileError}>
            {"Can't reach BUILT"}
          </FieldTitle>
        </Column>
        <ActionBar>
          <Button
            label={retrying ? 'Trying again' : 'Try again'}
            busy={retrying}
            onPress={async () => {
              setRetrying(true);
              await refreshProfile();
              setRetrying(false);
            }}
          />
          <Button label="Sign out" variant="secondary" onPress={() => void signOut()} />
        </ActionBar>
      </View>
    );
  }

  if (profile && !profile.onboarding_done_at) return <Redirect href="/(onboarding)/questionnaire" />;

  return <Redirect href="/(tabs)" />;
}
