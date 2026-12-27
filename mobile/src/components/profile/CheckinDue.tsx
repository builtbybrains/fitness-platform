/* "Check-in due" for Today and Profile.

     const { due, next, loading, refresh } = useCheckinsDue();
     <CheckinDueCard />            // renders nothing when nothing is due

   Weekly: no weight logged for 7 days. Monthly: 30 days since the last
   monthly check-in (or since finishing the questionnaire). Every mounted
   hook refreshes after a check-in is saved (markCheckinsChanged). */

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';

import { C, D, R, T } from '../../design';
import { Icon } from '../Icon';
import { Column } from '../TopField';
import { useAuth } from '../../auth';
import { fetchWeights } from '../../data';
import { checkinsDue, lastMonthlyCheckinDay } from '../../api/checkins';
import type { CheckinsDue } from '../../types';

let version = 0;
const listeners = new Set<() => void>();

/** Call after a check-in or weigh-in is saved. */
export function markCheckinsChanged(): void {
  version++;
  listeners.forEach((l) => l());
}

export type CheckinDueState = {
  loading: boolean;
  /** False until the dates were read; "not due" means nothing before that. */
  known: boolean;
  due: CheckinsDue;
  /** The one to show first: the monthly check-in includes a weigh-in. */
  next: 'weekly' | 'monthly' | null;
  refresh: () => Promise<void>;
};

export function useCheckinsDue(): CheckinDueState {
  const { userId, profile } = useAuth();
  const v = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => version,
    () => version,
  );
  const [due, setDue] = useState<CheckinsDue>({ weekly: false, monthly: false });
  const [loading, setLoading] = useState(true);
  const [known, setKnown] = useState(false);
  const started = profile?.onboarding_done_at?.slice(0, 10) ?? null;

  const refresh = useCallback(async () => {
    if (!userId || !started) {
      setDue({ weekly: false, monthly: false });
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [w, lastMonthly] = await Promise.all([fetchWeights(userId), lastMonthlyCheckinDay(userId).catch(() => null)]);
      const entries = w.entries ?? [];
      setDue(checkinsDue({ lastWeightDay: entries.length ? entries[entries.length - 1].date : null, lastMonthlyDay: lastMonthly, startedDay: started }));
      setKnown(true);
    } catch {
      setDue({ weekly: false, monthly: false });
      setKnown(false);
    } finally {
      setLoading(false);
    }
  }, [userId, started]);

  useEffect(() => {
    void refresh();
  }, [refresh, v]);

  return { loading, known, due, next: due.monthly ? 'monthly' : due.weekly ? 'weekly' : null, refresh };
}

/** The due check-in, in Green because it is the thing to do now. Nothing
    when none is due. `bleed` spans the window as a band; without it the
    block fills the column it is in. */
export function CheckinDueCard({ bleed }: { bleed?: boolean } = {}) {
  const { next, loading } = useCheckinsDue();
  if (loading || !next) return null;
  const monthly = next === 'monthly';
  const inner = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 20 }}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={T.h2}>{monthly ? 'Monthly check-in due' : 'Weekly weigh-in due'}</Text>
        <Text style={[T.body, { lineHeight: 22 }]}>{monthly ? 'Ten minutes. Your coach reviews the month and updates your plan.' : "Log this week's weight. It takes a few seconds."}</Text>
      </View>
      <View style={{ width: 48, height: 48, borderRadius: R.input, backgroundColor: C.text, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="arrowRight" size={22} color={D.text} strokeWidth={2.4} />
      </View>
    </View>
  );
  return (
    <Pressable
      onPress={() => router.push(monthly ? '/checkin/monthly' : '/checkin/weekly')}
      accessibilityRole="button"
      accessibilityLabel={monthly ? 'Monthly check-in due. Start it.' : 'Weekly weigh-in due. Log your weight.'}
      style={({ pressed }) => ({ backgroundColor: pressed ? C.greenPressed : C.green, borderRadius: bleed ? 0 : R.card, paddingHorizontal: bleed ? 0 : 18 })}
    >
      {bleed ? <Column>{inner}</Column> : inner}
    </Pressable>
  );
}
