/* My reports: every problem report with its status and whether support
   replied, newest activity first. */

import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { C, T } from '../../src/design';
import { useAuth } from '../../src/auth';
import { asApiError } from '../../src/api/errors';
import { listMyReports } from '../../src/api/reports';
import { Button } from '../../src/components/Button';
import { Icon } from '../../src/components/Icon';
import { EmptyState, ErrorState, Loading, RowGroup, SubScreen } from '../../src/components/profile/SubScreen';
import { categoryLabel, shortDate, StatusPill } from '../../src/components/profile/reportBits';
import type { ProblemReportWithThread } from '../../src/types';

/** A list preview: long text ends on a whole word, never mid-word. */
function preview(text: string, max: number): string {
  const t = text.trim().replace(/\s+/g, ' ');
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max * 0.6)).replace(/[\s,.;:]+$/, '')}…`;
}

export default function Reports() {
  const { userId } = useAuth();
  const [items, setItems] = useState<ProblemReportWithThread[] | null>(null);
  const [error, setError] = useState<{ message: string; account: boolean } | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      setItems(await listMyReports(userId));
    } catch (e) {
      const err = asApiError(e);
      setError({ message: err.message, account: err.code === 'needs_account' });
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Reload when coming back from a thread or a new report.
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const footer = error?.account ? null : <Button label="Report a problem" onPress={() => router.push('/report/new')} />;

  return (
    <SubScreen title="My reports" subtitle="Tell us when something isn't right. We read every report and reply here." footer={footer}>
      {loading && !items ? (
        <Loading label="Loading your reports" />
      ) : error?.account ? (
        <EmptyState title="Reports need an account" body={error.message} />
      ) : error && !items ? (
        <ErrorState message={error.message} onRetry={load} retrying={loading} />
      ) : !items?.length ? (
        <EmptyState title="No reports yet" body="If something breaks, your plan looks wrong or a food estimate is off, report it and we'll reply here." />
      ) : (
        <RowGroup>
          {items.map((r) => {
            const last = r.messages[r.messages.length - 1];
            return (
              <Pressable
                key={r.id}
                onPress={() => router.push(`/report/${r.id}`)}
                accessibilityRole="button"
                accessibilityLabel={`${categoryLabel(r.category)}. ${r.message}. ${r.status === 'fixed' ? 'Fixed' : r.status === 'in_progress' ? 'In progress' : 'Sent'}.${r.unread ? ' New reply.' : ''}`}
                style={({ pressed }) => ({ backgroundColor: pressed ? C.pressed : 'transparent', padding: 18, gap: 8 })}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Text style={[T.h3, { flex: 1 }]}>{categoryLabel(r.category)}</Text>
                  <StatusPill status={r.status} />
                  <Icon name="chevronRight" size={20} color={C.text} />
                </View>
                <Text style={T.body}>{preview(r.message, 160)}</Text>
                {last ? (
                  <Text style={r.unread ? T.bodyStrong : T.meta}>
                    {r.unread ? 'New reply. ' : ''}
                    {last.author === 'admin' ? 'BUILT support: ' : 'You: '}
                    {preview(last.body, 120)}
                  </Text>
                ) : null}
                <Text style={T.small}>{shortDate(r.created_at)}</Text>
              </Pressable>
            );
          })}
        </RowGroup>
      )}
    </SubScreen>
  );
}
