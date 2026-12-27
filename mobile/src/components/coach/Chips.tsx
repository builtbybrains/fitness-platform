/* What to ask. Starters fill the bottom of an empty chat: full-width blocks
   on the Black field, the first (today's) in Green, the rest in Carbon.
   AskChips are the follow-ups under the latest reply: White blocks with a
   Black outline. Tapping one sends it. They sit in a NoTabSwipe area so a
   sideways drag across them never changes tab. */

import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { C, D, R, T } from '../../design';
import { haptic } from '../../lib/haptics';
import { Icon } from '../Icon';
import { useReduceMotion } from '../motion';
import { NoTabSwipe } from '../ScreenFade';

function Ask({ text, onPress, disabled, look }: { text: string; onPress: (text: string) => void; disabled?: boolean; look: 'now' | 'carbon' | 'light' }) {
  const reduce = useReduceMotion();
  const big = look !== 'light';
  const ink = look === 'carbon' ? D.text : C.text;
  const bg = { now: C.green, carbon: D.card, light: C.bg }[look];
  const down = { now: C.greenPressed, carbon: D.raised, light: C.pressed }[look];
  return (
    <Pressable
      onPress={() => {
        haptic.tap();
        onPress(text);
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`Ask: ${text}`}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        alignSelf: big ? 'stretch' : 'flex-start',
        maxWidth: '100%',
        minHeight: big ? 60 : 44,
        paddingHorizontal: big ? 18 : 14,
        paddingVertical: 10,
        borderRadius: R.input,
        borderWidth: big ? 0 : 2,
        borderColor: C.text,
        backgroundColor: pressed ? down : bg,
        opacity: disabled ? 0.45 : 1,
        transform: [{ scale: pressed && !reduce ? 0.98 : 1 }],
      })}
    >
      <Text style={[big ? T.h3 : T.bodyStrong, { color: ink, flexShrink: 1, flexGrow: big ? 1 : 0 }]}>{text}</Text>
      {big ? <Icon name="arrowRight" size={20} color={ink} strokeWidth={2.4} /> : null}
    </Pressable>
  );
}

/** The follow-ups, lined up with the coach's bubbles. */
export function AskChips({ items, onPick, label, disabled }: { items: readonly string[]; onPick: (text: string) => void; label: string; disabled?: boolean }) {
  if (!items.length) return null;
  return (
    <NoTabSwipe>
      <View accessibilityRole="list" accessibilityLabel={label} style={{ gap: 8, paddingLeft: 46 }}>
        {items.map((s) => (
          <Ask key={s} text={s} onPress={onPick} disabled={disabled} look="light" />
        ))}
      </View>
    </NoTabSwipe>
  );
}

/** The bottom of an empty chat, and the way to a meal photo in Food. */
export function Starters({ items, onPick, onPhoto, disabled }: { items: readonly string[]; onPick: (text: string) => void; onPhoto: () => void; disabled?: boolean }) {
  return (
    <NoTabSwipe>
      <View accessibilityRole="list" accessibilityLabel="Questions to start with" style={{ gap: 6 }}>
        {items.map((s, i) => (
          <Ask key={s} text={s} onPress={onPick} disabled={disabled} look={i === 0 ? 'now' : 'carbon'} />
        ))}
      </View>
      <Pressable
        onPress={onPhoto}
        accessibilityRole="button"
        accessibilityLabel="Log a meal from a photo in Food"
        style={({ pressed }) => ({ minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start', opacity: pressed ? 0.7 : 1 })}
      >
        <Text style={[T.meta, { color: D.muted }]}>
          Logging a meal? <Text style={[T.bodyStrong, { fontSize: 15, color: D.text }]}>Snap it in Food</Text>
        </Text>
      </Pressable>
    </NoTabSwipe>
  );
}
