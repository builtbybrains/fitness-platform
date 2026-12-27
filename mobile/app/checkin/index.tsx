/* Check-ins: the weekly weigh-in and the monthly check-in as two blocks
   whose colour is their state (Green when due, Black when done, White when
   still ahead), then the history of both. Before the first one, a grey
   sample trend shows what the history turns into. */

import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { D, R, T } from '../../src/design';
import { useAuth } from '../../src/auth';
import { asApiError } from '../../src/api/errors';
import { listCheckins } from '../../src/api/checkins';
import { useCheckinsDue } from '../../src/components/profile/CheckinDue';
import { monthlyDueDay } from '../../src/useReminders';
import { dateText } from '../../src/components/onboarding/options';
import { ErrorState, Loading, Row, RowGroup, SubScreen } from '../../src/components/profile/SubScreen';
import { Sample, sampleWeightTrend } from '../../src/components/progress/Charts';
import { TONE, type Tone } from '../../src/components/Block';
import { Icon } from '../../src/components/Icon';
import type { Checkin } from '../../src/types';

function StateBlock({ tone, title, detail, onPress }: { tone: Tone; title: string; detail: string; onPress: () => void }) {
  const t = TONE[tone];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 104, padding: 18, borderRadius: R.card, backgroundColor: pressed ? t.well : t.bg })}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[T.h2, { color: t.ink }]}>{title}</Text>
        <Text style={[T.body, { color: t.soft }]}>{detail}</Text>
      </View>
      <Icon name={tone === 'black' ? 'check' : 'arrowRight'} size={26} color={tone === 'black' ? D.green : t.ink} strokeWidth={2.6} />
    </Pressable>
  );
}

export default function Checkins() {
  const { userId, profile } = useAuth();
  const { due, known, loading: checking } = useCheckinsDue();
  const [items, setItems] = useState<Checkin[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      setItems(await listCheckins(userId, undefined, 50));
    } catch (e) {
      setError(asApiError(e).message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const lastMonthly = items?.find((c) => c.kind === 'monthly')?.day ?? null;
  const nextMonthly = monthlyDueDay(lastMonthly, profile?.onboarding_done_at);

  return (
    <SubScreen title="Check-ins" subtitle="A weigh-in every week and a full check-in every month keep your plan matched to you.">
      <View style={{ gap: 6 }}>
        <StateBlock tone={due.weekly ? 'green' : known ? 'black' : 'white'} title="Weekly weigh-in" detail={due.weekly ? 'Due now' : known ? 'Done this week' : checking ? 'Checking your last weigh-in' : "Log this week's weight."} onPress={() => router.push('/checkin/weekly')} />
        <StateBlock
          tone={due.monthly ? 'green' : 'white'}
          title="Monthly check-in"
          detail={due.monthly ? 'Due now. Weight, photos and how the month felt.' : nextMonthly ? `Next on ${dateText(nextMonthly)}` : 'Weight, photos and how the month felt.'}
          onPress={() => router.push('/checkin/monthly')}
        />
      </View>

      <View style={{ gap: 14 }}>
        <Text accessibilityRole="header" style={T.h2}>History</Text>
        {loading && !items ? (
          <Loading label="Loading your check-ins" />
        ) : error && !items ? (
          <ErrorState message={error} onRetry={load} retrying={loading} />
        ) : !items?.length ? (
          <Sample
            onStone
            kind="line"
            trend={sampleWeightTrend(profile)}
            caption="Your check-ins appear here once you save one."
            action={{ label: 'Log your weight', onPress: () => router.push('/checkin/weekly'), variant: 'secondary' }}
          />
        ) : (
          <RowGroup>
            {items.map((c) => (
              <Row
                key={c.id}
                title={`${c.kind === 'monthly' ? 'Monthly check-in' : 'Weigh-in'}, ${dateText(c.day)}`}
                detail={c.ai_summary || undefined}
                value={c.weight_kg != null ? `${c.weight_kg} kg` : undefined}
                onPress={() => router.push({ pathname: '/checkin/[id]', params: { id: c.id } })}
              />
            ))}
          </RowGroup>
        )}
      </View>
    </SubScreen>
  );
}
