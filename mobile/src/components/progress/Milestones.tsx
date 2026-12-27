/* Milestones on Progress. The next one leads: its name very large and a
   solid bar filling to its target. Under it every milestone in one list:
   earned is a Black block with a green tick and the day it happened, the
   rest an empty block and how far along it is.
   A milestone earned since the last visit is shown once: the newest one
   gets the celebration overlay and every new one says "New" for this
   visit. Seen ids are kept per person on this device. */

import React, { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { C, D, FONT, R, T } from '../../design';
import { useCelebration } from '../../celebration';
import { loadLocal, saveLocal } from '../../lib/localFallback';
import { newlyEarned, nextMilestone, type Milestone } from '../../lib/milestones';
import { ProgressBar } from '../Bits';
import { Icon } from '../Icon';

const SEEN = 'milestonesSeen';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function dayMonth(id: string | null): string {
  if (!id) return '';
  const [, m, d] = id.split('-').map(Number);
  return `${d} ${MONTHS[(m || 1) - 1]}`;
}

function MilestoneRow({ m, fresh, first }: { m: Milestone; fresh: boolean; first: boolean }) {
  const caption = m.earned ? dayMonth(m.earnedAt) || 'Earned' : m.progress ? `${m.progress.value} of ${m.progress.target}` : 'Not yet';
  const spoken = m.earned
    ? `${m.title}. Earned${m.earnedAt ? ` ${dayMonth(m.earnedAt)}` : ''}${fresh ? ', new' : ''}. ${m.description}`
    : `${m.title}. ${m.progress ? `${m.progress.value} of ${m.progress.target}. ` : ''}Not earned yet. ${m.description}`;
  return (
    <View
      accessible
      accessibilityLabel={spoken}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, borderTopWidth: first ? 0 : 1, borderTopColor: C.line }}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: R.tile,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: m.earned ? C.text : 'transparent',
          borderWidth: m.earned ? 0 : 2,
          borderColor: C.lineStrong,
        }}
      >
        {m.earned ? <Icon name="check" size={20} color={D.green} strokeWidth={3} /> : null}
      </View>
      <Text style={[T.bodyStrong, { flex: 1 }, m.earned ? null : { fontFamily: FONT.bodyMedium, color: C.muted }]}>{m.title}</Text>
      {fresh ? (
        <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, backgroundColor: C.green }}>
          <Text style={[T.small, { fontFamily: FONT.bodyBold, color: C.onGreen }]}>New</Text>
        </View>
      ) : null}
      <Text style={T.meta}>{caption}</Text>
    </View>
  );
}

export function Milestones({ items, userId, ready }: { items: Milestone[]; userId: string | null; ready: boolean }) {
  const celebration = useCelebration();
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const checked = useRef<string | null>(null);
  const earnedKey = items
    .filter((m) => m.earned)
    .map((m) => m.id)
    .join(',');

  // Once the data is in: anything earned but not seen yet is new.
  useEffect(() => {
    if (!ready || !userId) return;
    const key = `${userId}:${earnedKey}`;
    if (checked.current === key) return;
    checked.current = key;
    let alive = true;
    void loadLocal<string[]>(userId, SEEN).then((seen) => {
      if (!alive) return;
      const news = newlyEarned(items, seen ?? []);
      if (!news.length) return;
      void saveLocal(userId, SEEN, [...(seen ?? []), ...news.map((m) => m.id)]);
      setFresh((prev) => new Set([...prev, ...news.map((m) => m.id)]));
      celebration.show({ variant: 'milestone', title: news[0].title, detail: news[0].description });
    });
    return () => {
      alive = false;
    };
    // `items` changes identity on every history update; earnedKey is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, userId, earnedKey]);

  const earned = items.filter((m) => m.earned).length;
  const next = nextMilestone(items);

  return (
    <View style={{ gap: 24 }}>
      <View style={{ gap: 6 }}>
        <Text style={T.h2} accessibilityRole="header">
          Milestones
        </Text>
        <Text style={T.meta}>
          {earned} of {items.length} earned
        </Text>
      </View>
      {next ? (
        <View style={{ gap: 12 }}>
          <Text style={T.h1}>Next: {next.title}</Text>
          {next.progress ? <ProgressBar value={next.progress.value / next.progress.target} height={24} /> : null}
          <Text style={T.body}>{next.progress ? `${next.progress.value} of ${next.progress.target} so far.` : next.description}</Text>
        </View>
      ) : (
        <Text style={T.body}>Every milestone earned. Keep building.</Text>
      )}
      <View>
        {items.map((m, i) => (
          <MilestoneRow key={m.id} m={m} fresh={fresh.has(m.id)} first={i === 0} />
        ))}
      </View>
    </View>
  );
}
