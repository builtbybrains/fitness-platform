/* Profile: the person's name as the largest thing on the screen, with the
   facts their plan is built on as plain lines under it. A check-in that is
   due is a Green band right below. Then full-width bands of rows: every
   questionnaire answer (grouped, each group editable), what the coach remembers, check-ins,
   health apps (phones only), reminders, reports, the privacy note, sign
   out and, last, deleting the account (or, without one, the data on this
   phone) behind a typed confirmation. */

import { useCallback, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { C, screen, T } from '../../src/design';
import { useAuth } from '../../src/auth';
import { isCloudUser } from '../../src/lib/cloud';
import { showConfirm } from '../../src/lib/dialog';
import { haptic } from '../../src/lib/haptics';
import { cancelBuiltReminders } from '../../src/lib/notify';
import { supabaseConfigured } from '../../supabase.config';
import { asApiError } from '../../src/api/errors';
import { clearPersonOnDevice, deleteAccount, deleteConfirmed, DELETE_WORD, forgetDeviceIdentity } from '../../src/api/account';
import { ageOf } from '../../src/api/profile';
import { listMyReports, unreadCount } from '../../src/api/reports';
import { disableHealthSync, enableHealthSync, syncHealth } from '../../src/api/health';
import { healthPlatform } from '../../src/api/device/health';
import { Button } from '../../src/components/Button';
import { Notice } from '../../src/components/Bits';
import { Field } from '../../src/components/Field';
import {
  ACTIVITY_LEVELS,
  ALLERGIES,
  DIETS,
  GOALS,
  INJURY_AREAS,
  JOB_ACTIVITIES,
  LOCATIONS,
  daysText,
  labelOf,
  labelsOf,
  phoneText,
  timeText,
} from '../../src/components/onboarding/options';
import { SPORTS } from '../../src/data/activities';
import { CheckinDueCard } from '../../src/components/profile/CheckinDue';
import { OfflineBlock, OfflineNotice } from '../../src/components/OfflineNotice';
import { Loading, Row, RowGroup } from '../../src/components/profile/SubScreen';
import { Band, Column, FieldTitle, TopField } from '../../src/components/TopField';
import { Sheet } from '../../src/components/training/Sheet';
import type { ProfileV2 } from '../../src/types';

const join = (parts: (string | number | null | undefined | false)[]) => parts.filter(Boolean).join(', ');

const lower = (t: string | null | undefined) => (t ? t.charAt(0).toLowerCase() + t.slice(1) : t);

function summaries(p: ProfileV2) {
  const age = ageOf(p);
  const allergies = labelsOf(ALLERGIES, p.allergies.filter((a) => a !== 'other'));
  if (p.allergies.includes('other') && p.allergies_other) allergies.push(p.allergies_other);
  const injuries = labelsOf(INJURY_AREAS, p.injury_areas);
  const sports = labelsOf(SPORTS, (p.sports ?? []).filter((x) => x !== 'other'));
  if (p.sports?.includes('other') && p.sports_other) sports.push(p.sports_other);
  return {
    about: join([p.name, age != null && `${age} years`, p.height_cm && `${p.height_cm} cm`, p.weight_kg && `${p.weight_kg} kg`]),
    lifestyle: join([labelOf(ACTIVITY_LEVELS, p.activity_level), sports.length ? sports.join(', ').toLowerCase() : null, lower(labelOf(JOB_ACTIVITIES, p.job_activity)), p.sleep_hours != null && `${p.sleep_hours} h sleep`]),
    goal: join([labelOf(GOALS, p.goal), p.timeline_months && `${p.timeline_months} month${p.timeline_months === 1 ? '' : 's'}`, p.target_weight_kg && `target ${p.target_weight_kg} kg`]),
    training: `${join([labelOf(LOCATIONS, p.train_location), lower(timeText(p.training_time))])}. ${daysText(p.training_days)}.`,
    food: join([labelOf(DIETS, p.diet_type), allergies.length ? `no ${allergies.join(', ').toLowerCase()}` : 'no allergies']),
    health: join([injuries.length ? injuries.join(', ') : 'No injuries noted', p.conditions.length ? `${p.conditions.length} condition${p.conditions.length === 1 ? '' : 's'}` : null]),
  };
}

/** The White field: who you are, what you are doing, how to reach you. */
function NameField() {
  const { profile, email, localMode } = useAuth();
  const name = profile?.name?.trim() || 'Your profile';
  // The longest word has to fit a 360px phone on one line.
  const longest = Math.max(...name.split(/\s+/).map((w) => w.length));
  const size = longest > 12 ? 40 : longest > 8 ? 52 : 68;
  const goal = profile ? join([labelOf(GOALS, profile.goal), profile.timeline_months && `${profile.timeline_months} month${profile.timeline_months === 1 ? '' : 's'}`, profile.target_weight_kg && `target ${profile.target_weight_kg} kg`]) : '';
  return (
    <TopField tone="white" style={{ paddingTop: 28, paddingBottom: 32, gap: 24 }}>
      <FieldTitle tone="white" size={size}>
        {name}
      </FieldTitle>
      <View style={{ gap: 4 }}>
        {goal ? <Text style={T.h3}>{goal}</Text> : null}
        {profile ? (
          <Text style={T.h3} accessibilityLabel={`Daily targets: ${profile.kcal_target} kcal and ${profile.water_target} glasses of water`}>
            {profile.kcal_target.toLocaleString()} kcal and {profile.water_target} glasses of water a day
          </Text>
        ) : null}
        <Text style={[T.body, { color: C.muted, paddingTop: 8 }]}>{localMode ? 'No account. Your data stays on this phone.' : email ?? ''}</Text>
        <Text style={[T.body, { color: C.muted }]} accessibilityLabel={profile?.phone ? `Phone on file ${profile.phone}` : 'No phone on file'}>
          {profile?.phone ? phoneText(profile.phone) : 'No phone on file'}
        </Text>
      </View>
    </TopField>
  );
}

function HealthCard() {
  const { userId, profile, refreshProfile } = useAuth();
  const platform = healthPlatform();
  const [busy, setBusy] = useState<'toggle' | 'sync' | null>(null);
  const [msg, setMsg] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  if (Platform.OS === 'web' || !platform || !profile || !userId) return null;
  const name = platform === 'apple_health' ? 'Apple Health' : 'Health Connect';
  const on = !!profile.health_sync?.enabled;
  const last = profile.health_sync?.last_sync_at ? new Date(profile.health_sync.last_sync_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : null;

  async function toggle() {
    if (!userId || !profile) return;
    setBusy('toggle');
    setMsg(null);
    try {
      if (on) {
        await disableHealthSync(userId, profile);
        setMsg({ tone: 'success', text: `${name} disconnected. Nothing more is read from it.` });
      } else {
        const ok = await enableHealthSync(userId, profile);
        if (!ok) setMsg({ tone: 'error', text: `${name} didn't give access. Check BUILT in ${name}'s settings.` });
        else {
          await syncHealth(userId, { weightKg: profile.weight_kg }).catch(() => null);
          setMsg({ tone: 'success', text: `${name} connected.` });
        }
      }
      await refreshProfile();
    } finally {
      setBusy(null);
    }
  }

  async function syncNow() {
    if (!userId) return;
    setBusy('sync');
    setMsg(null);
    const r = await syncHealth(userId, { weightKg: profile?.weight_kg }).catch(() => null);
    setBusy(null);
    await refreshProfile();
    setMsg(r?.ok ? { tone: 'success', text: `Synced ${r.days} days and ${r.workouts} workouts.` } : { tone: 'error', text: `${name} couldn't be read right now. Try again later.` });
  }

  return (
    <Band tone="stone" style={{ gap: 14 }}>
      <View style={{ gap: 4 }}>
        <Text accessibilityRole="header" style={T.h2}>
          {name}
        </Text>
        <Text style={T.meta}>{on ? (last ? `Connected. Last synced ${last}.` : 'Connected.') : 'Steps, active calories, workouts, weight and sleep.'}</Text>
      </View>
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        <Button compact variant={on ? 'secondary' : 'primary'} label={on ? 'Disconnect' : `Connect ${name}`} onPress={toggle} busy={busy === 'toggle'} />
        {on ? <Button compact variant="secondary" icon="refresh" label="Sync now" onPress={syncNow} busy={busy === 'sync'} /> : null}
      </View>
    </Band>
  );
}

/** The last row on Profile: deletes the account, or for a device-only
    person the data on this phone, once they type DELETE in the sheet. */
function DeleteData() {
  const { userId, signOut, continueOffline } = useAuth();
  const cloud = isCloudUser(userId);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const ready = deleteConfirmed(typed);
  const label = cloud ? 'Delete account' : 'Delete my data';

  function show() {
    setTyped('');
    setErr(null);
    setOpen(true);
  }

  function close() {
    if (!busy) setOpen(false);
  }

  async function confirm() {
    if (!userId || !ready || busy) return;
    haptic.heavy();
    setBusy(true);
    setErr(null);
    if (cloud) {
      try {
        await deleteAccount(userId);
      } catch (e) {
        // Nothing on the phone changes and the person stays signed in.
        setErr(asApiError(e).message);
        setBusy(false);
        return;
      }
    }
    await clearPersonOnDevice(userId);
    if (!cloud) await forgetDeviceIdentity();
    await signOut();
    // A reschedule already in flight could land after the first cancel.
    await cancelBuiltReminders();
    setBusy(false);
    setOpen(false);
    if (!supabaseConfigured) {
      // No accounts in this build: start again as a new device-only person.
      await continueOffline();
      router.replace('/');
      return;
    }
    router.replace('/(auth)/login');
  }

  return (
    <>
      <Pressable
        onPress={show}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={cloud ? 'Opens a confirmation. Deleting your account cannot be undone.' : 'Opens a confirmation. Deleting the data on this phone cannot be undone.'}
        style={({ pressed }) => ({ gap: 2, minHeight: 56, paddingVertical: 8, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
      >
        <Text style={[T.h3, { color: C.danger }]}>{label}</Text>
        <Text style={T.meta}>{cloud ? 'Removes your account and everything in it.' : 'Removes everything BUILT keeps on this phone.'}</Text>
      </Pressable>

      <Sheet
        visible={open}
        onClose={close}
        title={cloud ? 'Delete your account?' : 'Delete the data on this phone?'}
        footer={
          <View style={{ gap: 10 }}>
            <Button
              label={busy ? 'Deleting' : label}
              variant="danger"
              icon="trash"
              disabled={!ready}
              busy={busy}
              onPress={confirm}
              accessibilityHint={ready ? undefined : `Type ${DELETE_WORD} above first.`}
            />
            <Button label="Cancel" variant="secondary" onPress={close} disabled={busy} />
          </View>
        }
      >
        <Text style={[T.body, { color: C.carbon }]}>
          {cloud
            ? 'This permanently deletes your plan, logs, chats, what your coach remembers and your body photos. It cannot be undone.'
            : 'This permanently deletes your plan, logs, chats, what your coach remembers and your answers from this phone. It cannot be undone.'}
        </Text>
        <Field
          label={`Type ${DELETE_WORD} to confirm`}
          value={typed}
          onChangeText={(t) => {
            setTyped(t);
            if (err) setErr(null);
          }}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          editable={!busy}
          returnKeyType="done"
          onSubmitEditing={() => void confirm()}
          accessibilityLabel={`Type ${DELETE_WORD} to confirm`}
        />
        {err ? <Notice tone="error">{err}</Notice> : null}
      </Sheet>
    </>
  );
}

export default function ProfileTab() {
  const { signOut, session, profile, userId, profileLoaded, profileError, offline, refreshProfile } = useAuth();
  const unreachable = !!session && profileLoaded && !profile && !!profileError;
  const [unread, setUnread] = useState(0);
  const cloud = isCloudUser(userId);

  useFocusEffect(
    useCallback(() => {
      if (!cloud || !userId) return;
      let alive = true;
      listMyReports(userId)
        .then((r) => alive && setUnread(unreadCount(r)))
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, [cloud, userId]),
  );

  async function confirmSignOut() {
    const ok = await showConfirm({
      title: 'Sign out?',
      message: session ? "You'll return to the sign-in screen. Your data stays in your account." : "You'll return to the sign-in screen. Your data stays on this device.",
      confirmLabel: 'Sign out',
      destructive: true,
    });
    if (!ok) return;
    await signOut();
    // The tabs stay mounted, so go to the sign-in screen explicitly.
    router.replace('/(auth)/login');
  }

  const s = profile ? summaries(profile) : null;
  const edit = (group: string) => () => router.push({ pathname: '/settings/[group]', params: { group } });

  return (
    <View style={screen}>
      <ScrollView>
        <NameField />
        {profile ? <CheckinDueCard bleed /> : null}
        {session && profile && offline ? (
          <Column style={{ paddingTop: 20 }}>
            <OfflineNotice text="Can't reach BUILT. Showing your last saved answers." show onRetry={refreshProfile} />
          </Column>
        ) : null}

        {session && !profileLoaded ? (
          <Band tone="stone">
            <Loading label="Loading your answers" />
          </Band>
        ) : unreachable ? (
          <Band tone="stone">
            <OfflineBlock body="Your answers and daily targets show here as soon as BUILT answers again." onRetry={refreshProfile} />
          </Band>
        ) : null}

        {s ? (
          <Band tone="stone">
            <RowGroup flat title="Your answers">
              <Row flat title="About you" detail={s.about} onPress={edit('about')} />
              <Row flat title="Activity and sleep" detail={s.lifestyle || 'Not answered yet'} onPress={edit('lifestyle')} />
              <Row flat title="Goal and timeline" detail={s.goal || 'Not answered yet'} onPress={edit('goal')} />
              <Row flat title="Training" detail={s.training} onPress={edit('training')} />
              <Row flat title="Food" detail={s.food} onPress={edit('food')} />
              <Row flat title="Health" detail={s.health} onPress={edit('health')} />
            </RowGroup>
          </Band>
        ) : null}

        <Band tone="white">
          <RowGroup flat title="Coach and progress">
            <Row flat title="Progress" detail="Workouts, activities, food and weight" onPress={() => router.push('/(tabs)/progress')} />
            <Row flat title="What your coach remembers" detail="See it all, delete anything" onPress={() => router.push('/memory')} />
            <Row flat title="Check-ins" detail="Weigh-ins, monthly reviews and plan changes" onPress={() => router.push('/checkin')} />
          </RowGroup>
        </Band>

        <HealthCard />

        <Band tone="stone">
          <RowGroup flat title="Settings and help">
            <Row flat title="Reminders" detail="Each reminder on or off, quiet hours, vibration" onPress={() => router.push('/settings/reminders')} />
            <Row flat title="Report a problem" onPress={() => router.push('/report/new')} />
            <Row flat title="My reports" badge={unread ? `${unread} new` : undefined} onPress={() => router.push('/report')} />
          </RowGroup>
        </Band>

        <Band tone="white" style={{ gap: 28, paddingBottom: 40 }}>
          <View style={{ gap: 8 }}>
            <Text accessibilityRole="header" style={T.h2}>
              Your privacy
            </Text>
            <Text style={T.body}>
              Your body photos and your messages to the coach are processed by our AI provider to build your plan and reply to you. Faces are blurred on your phone before any photo is
              uploaded, and photos are stored privately: only you can see them.
            </Text>
          </View>
          <Button label="Sign out" variant="secondary" onPress={confirmSignOut} />
          <DeleteData />
        </Band>
      </ScrollView>
    </View>
  );
}
