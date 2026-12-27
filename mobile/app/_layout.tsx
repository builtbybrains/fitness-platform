/* Root layout: fonts, splash, providers and the root stack.

   The splash screen stays up until Albert Sans has loaded (or failed,
   in which case the system font takes over) and the saved session has been
   restored, so nobody sees a flash of the wrong font or a white frame.
   Every navigator paints Stone behind its screens. The status bar is dark
   by default; a screen with a Black top field turns it light while it is in
   front (components/TopField). */

import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { router, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useFonts } from 'expo-font';
import { AlbertSans_400Regular } from '@expo-google-fonts/albert-sans/400Regular';
import { AlbertSans_500Medium } from '@expo-google-fonts/albert-sans/500Medium';
import { AlbertSans_600SemiBold } from '@expo-google-fonts/albert-sans/600SemiBold';
import { AlbertSans_700Bold } from '@expo-google-fonts/albert-sans/700Bold';
import { AlbertSans_800ExtraBold } from '@expo-google-fonts/albert-sans/800ExtraBold';

import { C, D } from '../src/design';
import { getNotifications } from '../src/lib/notify';
import { AuthProvider, useAuth } from '../src/auth';
import { PlanProvider } from '../src/planStore';
import { CelebrationProvider } from '../src/celebration';
import { PUSH, SHEET, stackLayout } from '../src/components/ScreenFade';
import { useReminderScheduler } from '../src/useReminders';

SplashScreen.preventAutoHideAsync().catch(() => {});
SystemUI.setBackgroundColorAsync(C.bg).catch(() => {});

const Notifications = getNotifications();
if (Notifications) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Hides the splash once fonts are settled and the session is restored. */
function SplashGate({ fontsSettled }: { fontsSettled: boolean }) {
  const { ready } = useAuth();
  useEffect(() => {
    if (fontsSettled && ready) SplashScreen.hideAsync().catch(() => {});
  }, [fontsSettled, ready]);
  return null;
}

/** Where a tapped notification goes: a local reminder carries `url`; a
    server push carries `type` (report_reply with report_id, plan_updated). */
function routeFor(data: Record<string, unknown> | undefined): string | null {
  if (!data) return null;
  if (data.type === 'report_reply' && typeof data.report_id === 'string') return `/report/${data.report_id}`;
  if (data.type === 'plan_updated') return '/(tabs)/plan';
  return typeof data.url === 'string' && data.url.startsWith('/') ? data.url : null;
}

/** Keeps local reminders scheduled and opens the right screen when a
    notification is tapped. Renders nothing. */
function Reminders() {
  const { userId, onboarded } = useAuth();
  useReminderScheduler();
  useEffect(() => {
    if (!Notifications || !userId || !onboarded) return;
    const open = (r: { notification: { request: { content: { data?: Record<string, unknown> } } }; actionIdentifier?: string } | null) => {
      if (!r || (r.actionIdentifier && r.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER)) return;
      const to = routeFor(r.notification.request.content.data);
      if (to) router.push(to as never);
    };
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [userId, onboarded]);
  return null;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    AlbertSans_400Regular,
    AlbertSans_500Medium,
    AlbertSans_600SemiBold,
    AlbertSans_700Bold,
    AlbertSans_800ExtraBold,
  });
  // Never hold the app hostage to a slow font: after 6s, go with the system font.
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setGaveUp(true), 6000);
    return () => clearTimeout(t);
  }, []);
  const fontsSettled = fontsLoaded || !!fontError || gaveUp;

  return (
    <SafeAreaProvider style={{ backgroundColor: C.bg }}>
      <StatusBar style="dark" />
      <AuthProvider>
        <SplashGate fontsSettled={fontsSettled} />
        {fontsSettled ? (
          <PlanProvider>
            <CelebrationProvider>
              <Reminders />
              {/* Pushes slide in from the right, task screens rise like a sheet; on the web, ScreenFade draws both and the edge swipe back. */}
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, ...PUSH }} screenLayout={stackLayout}>
                <Stack.Screen name="index" />
                <Stack.Screen name="(auth)" />
                <Stack.Screen name="(onboarding)" options={{ gestureEnabled: false }} />
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="workout/[day]" options={{ gestureEnabled: true }} />
                <Stack.Screen name="photos" />
                <Stack.Screen name="checkin" />
                <Stack.Screen name="report" />
                <Stack.Screen name="memory" />
                <Stack.Screen name="settings" />
                <Stack.Screen name="food/log" options={SHEET} />
                <Stack.Screen name="meals/from-home" options={SHEET} />
                <Stack.Screen name="activity/log" options={SHEET} />
              </Stack>
            </CelebrationProvider>
          </PlanProvider>
        ) : (
          <View style={{ flex: 1, backgroundColor: D.bg }} />
        )}
      </AuthProvider>
    </SafeAreaProvider>
  );
}
