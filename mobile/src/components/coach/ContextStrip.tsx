/* "Your coach sees": one plain sentence under the Coach header with today's
   context (today's session, calories left, the streak). Tapping it opens a
   sheet listing what the coach reads when it answers, with a way to the
   memory list. */

import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';

import { C, D, FONT, T } from '../../design';
import { haptic } from '../../lib/haptics';
import type { HeaderStat } from '../../lib/headerStats';
import { Icon } from '../Icon';
import { LinkButton } from '../Button';
import { Sheet } from '../training/Sheet';

export function ContextStrip({ chips, onOpen }: { chips: readonly HeaderStat[]; onOpen: () => void }) {
  if (!chips.length) return null;
  const spoken = chips.map((c) => c.label ?? c.text).join(', ');
  return (
    <Pressable
      onPress={() => {
        haptic.select();
        onOpen();
      }}
      accessibilityRole="button"
      accessibilityLabel={`Your coach sees: ${spoken}.`}
      accessibilityHint="Shows what your coach uses to answer"
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, opacity: pressed ? 0.7 : 1 })}
    >
      <Text style={[T.meta, { color: D.muted, flexShrink: 1 }]}>
        Your coach sees <Text style={{ fontFamily: FONT.bodySemi, color: D.text }}>{chips.map((c) => c.text).join(', ')}</Text>
      </Text>
      <Icon name="chevronRight" size={18} color={D.muted} />
    </Pressable>
  );
}

const SOURCES: { title: string; detail: string }[] = [
  { title: 'Your plan', detail: "This week's workouts, what you've done and any days you moved." },
  { title: 'Food', detail: 'Plan meals you tick and everything you log today.' },
  { title: 'Water', detail: 'Glasses logged today.' },
  { title: 'Activities', detail: 'Walks, sports and other activities from the last two weeks.' },
  { title: 'Check-ins', detail: 'Your latest weigh-in or monthly check-in.' },
  { title: 'Your answers', detail: 'Goal, timeline, injuries and diet from your profile.' },
  { title: 'Memory', detail: "Facts you've told it, like an old injury or a food you skip." },
];

export function ContextSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Sheet visible={visible} onClose={onClose} title="What your coach uses" subtitle="So every answer fits your day. It reads these each time you ask.">
      <View accessibilityRole="list">
        {SOURCES.map((s, i) => (
          <View key={s.title} style={{ gap: 2, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: C.line }}>
            <Text style={T.h3}>{s.title}</Text>
            <Text style={T.meta}>{s.detail}</Text>
          </View>
        ))}
      </View>
      <LinkButton
        align="flex-start"
        onPress={() => {
          onClose();
          router.push('/memory');
        }}
        accessibilityLabel="See what your coach remembers"
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ fontFamily: FONT.bodySemi, fontSize: 16, color: C.text }}>See what it remembers</Text>
          <Icon name="chevronRight" size={16} color={C.muted} />
        </View>
      </LinkButton>
    </Sheet>
  );
}
