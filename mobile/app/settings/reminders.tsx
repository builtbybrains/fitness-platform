/* Reminder settings: each reminder on or off, and quiet hours (default
   22:00 to 07:00). Saved to the profile, so they follow the account; the
   phone reschedules as soon as anything changes. Vibration (on by default)
   is kept on this device only: turning it on gives a tap so you feel it. */

import { useEffect, useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';

import { C, D, R, T } from '../../src/design';
import { useAuth } from '../../src/auth';
import { useReminders } from '../../src/useReminders';
import { haptic, setVibration, useVibration } from '../../src/lib/haptics';
import { clockOf, daysText } from '../../src/components/onboarding/options';
import { Button } from '../../src/components/Button';
import { Field } from '../../src/components/Field';
import { Notice } from '../../src/components/Bits';
import { RowGroup, SubScreen } from '../../src/components/profile/SubScreen';
import { Icon } from '../../src/components/Icon';
import type { ReminderPrefs } from '../../src/types';

type Key = Exclude<keyof ReminderPrefs, 'meal_times' | 'water_every_hours'>;

function ToggleRow({ title, detail, value, onChange }: { title: string; detail: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      aria-checked={value}
      accessibilityLabel={`${title}. ${detail}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 72, paddingVertical: 14, paddingHorizontal: 18, backgroundColor: pressed ? C.pressed : 'transparent' })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={T.h3}>{title}</Text>
        <Text style={T.meta}>{detail}</Text>
      </View>
      {/* The whole row is the control; the switch only shows the state. */}
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden aria-hidden>
        <View style={{ width: 56, height: 32, borderRadius: R.input, padding: 4, alignItems: value ? 'flex-end' : 'flex-start', backgroundColor: value ? C.green : C.pressed }}>
          <View style={{ width: 24, height: 24, borderRadius: 3, backgroundColor: value ? C.text : C.card, alignItems: 'center', justifyContent: 'center' }}>
            {value ? <Icon name="check" size={16} color={D.green} strokeWidth={3} /> : null}
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const clock = (t: string) => {
  const m = /^(\d{1,2})[:.h]?(\d{2})$/.exec(t.trim());
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return `${m[1].padStart(2, '0')}:${m[2]}`;
};

export default function ReminderSettings() {
  const { profile } = useAuth();
  const r = useReminders();
  const [local, setLocal] = useState(r.prefs);
  const [flash, setFlash] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const [from, setFrom] = useState(r.quietStart);
  const [to, setTo] = useState(r.quietEnd);
  const [savingQuiet, setSavingQuiet] = useState(false);
  const [asking, setAsking] = useState(false);
  const vibration = useVibration();

  // Keep the switches in step with the saved profile.
  const savedKey = JSON.stringify(r.prefs);
  useEffect(() => {
    setLocal(r.prefs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedKey]);

  async function toggle(key: Key, v: boolean) {
    setLocal((p) => ({ ...p, [key]: v }));
    setFlash(null);
    const res = await r.update({ [key]: v });
    if (res.error) {
      setLocal((p) => ({ ...p, [key]: !v }));
      setFlash({ tone: 'error', text: res.error });
    } else setFlash({ tone: 'success', text: 'Saved.' });
  }

  async function toggleVibration(v: boolean) {
    setFlash(null);
    const res = await setVibration(v);
    if (v) haptic.tap();
    setFlash(res.error ? { tone: 'error', text: res.error } : { tone: 'success', text: v ? 'Vibration on.' : 'Vibration off.' });
  }

  async function saveQuiet() {
    const a = clock(from);
    const b = clock(to);
    if (!a || !b) return setFlash({ tone: 'error', text: 'Enter quiet hours as times like 22:00 and 07:00.' });
    setSavingQuiet(true);
    const res = await r.setQuietHours(a, b);
    setSavingQuiet(false);
    if (res.error) setFlash({ tone: 'error', text: res.error });
    else {
      setFrom(a);
      setTo(b);
      setFlash({ tone: 'success', text: `Quiet from ${a} to ${b}. No reminders in between.` });
    }
  }

  const train = profile ? `${daysText(profile.training_days)} at ${clockOf(profile.training_time)}` : 'On your training days';
  const water = `Every ${local.water_every_hours ?? 2} hours, 10:00 to 20:00`;

  return (
    <SubScreen title="Reminders" subtitle="Pick the nudges you want. Nothing arrives during your quiet hours.">
      {r.web ? (
        <Notice>Reminders arrive in the BUILT app on your phone. Your choices here are saved to your account and apply there.</Notice>
      ) : !r.supported ? (
        <Notice>Reminders need the full BUILT app. Your choices are saved and apply when you install it.</Notice>
      ) : r.permission !== 'granted' ? (
        <View style={{ gap: 14, padding: 20, borderRadius: R.card, backgroundColor: C.green }}>
          <Text style={T.h2}>Notifications are off</Text>
          <Text style={T.body}>
            {r.permission === 'denied' ? 'Allow notifications for BUILT in your phone settings to get these reminders.' : 'Turn them on so these reminders can reach you.'}
          </Text>
          {r.permission === 'denied' ? (
            <Button compact label="Open phone settings" onPress={() => void Linking.openSettings()} style={{ alignSelf: 'flex-start' }} />
          ) : (
            <Button
              compact
              label={asking ? 'Asking' : 'Turn on notifications'}
              busy={asking}
              onPress={async () => {
                setAsking(true);
                await r.allow();
                setAsking(false);
              }}
              style={{ alignSelf: 'flex-start' }}
            />
          )}
        </View>
      ) : null}

      {flash ? <Notice tone={flash.tone}>{flash.text}</Notice> : null}

      <RowGroup title="On your phone">
          <ToggleRow title="Workout" detail={train} value={local.workout} onChange={(v) => void toggle('workout', v)} />
          <ToggleRow title="Meals" detail="Breakfast 8:00, lunch 13:00, dinner 19:30" value={local.meals} onChange={(v) => void toggle('meals', v)} />
          <ToggleRow title="Water" detail={water} value={local.water} onChange={(v) => void toggle('water', v)} />
          <ToggleRow title="Weekly weigh-in" detail="Mondays at 8:00" value={local.weigh_in} onChange={(v) => void toggle('weigh_in', v)} />
          <ToggleRow title="Monthly check-in" detail="9:00 on the day it is due" value={local.checkin} onChange={(v) => void toggle('checkin', v)} />
          <ToggleRow title="Streak at risk" detail="20:00 on training days, only if the workout isn't done" value={local.streak} onChange={(v) => void toggle('streak', v)} />
      </RowGroup>

      <RowGroup title="From BUILT">
          <ToggleRow title="Plan updated" detail="When your coach changes your plan" value={local.plan_updated} onChange={(v) => void toggle('plan_updated', v)} />
          <ToggleRow title="Replies to your reports" detail="When BUILT support answers a problem you reported" value={local.report_reply} onChange={(v) => void toggle('report_reply', v)} />
      </RowGroup>

      <RowGroup title="On this device">
          <ToggleRow
            title="Vibration"
            detail="A short buzz when you tick a set or a meal, swipe one off, or switch tabs"
            value={vibration}
            onChange={(v) => void toggleVibration(v)}
          />
      </RowGroup>

      <View style={{ gap: 16 }}>
        <Text accessibilityRole="header" style={T.h2}>
          Quiet hours
        </Text>
        <Text style={T.body}>Reminders that fall in quiet hours move to when they end, or are skipped when they would be too late to help.</Text>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Field label="From" value={from} onChangeText={setFrom} placeholder="22:00" keyboardType="numbers-and-punctuation" maxLength={5} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="To" value={to} onChangeText={setTo} placeholder="07:00" keyboardType="numbers-and-punctuation" maxLength={5} />
          </View>
        </View>
        <Button label={savingQuiet ? 'Saving' : 'Save quiet hours'} onPress={saveQuiet} busy={savingQuiet} style={{ alignSelf: 'flex-start' }} />
      </View>
    </SubScreen>
  );
}
