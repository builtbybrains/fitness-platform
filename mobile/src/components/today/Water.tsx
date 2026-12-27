/* Water on Today: one solid block per glass, black once drunk. Tap a block
   to fill up to it (or empty back to it), or use minus and plus. A block
   fills from the bottom (200ms); Reduce Motion: it is simply full. */

import { Pressable, Text, View } from 'react-native';

import { C, FONT, R, T } from '../../design';
import { haptic } from '../../lib/haptics';
import type { useWater } from '../../useWater';
import { IconButton } from '../Button';
import { useTween } from '../motion';
import { plural } from '../training/labels';

function Glass({ filled, onPress, index }: { filled: boolean; onPress: () => void; index: number }) {
  const v = useTween(filled ? 1 : 0, 200);
  return (
    <Pressable
      onPress={onPress}
      // Minus and plus say the same thing to a screen reader, once.
      accessible={false}
      focusable={false}
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      testID={`glass-${index + 1}`}
      style={{ flex: 1, height: 52, borderRadius: R.input, overflow: 'hidden', backgroundColor: C.card, justifyContent: 'flex-end' }}
    >
      <View style={{ height: `${v * 100}%`, backgroundColor: C.text }} />
    </Pressable>
  );
}

export function Water({ water }: { water: ReturnType<typeof useWater> }) {
  const { count, target } = water;
  const slots = Math.max(target, count);
  const change = (run: () => void) => () => {
    haptic.tap();
    run();
  };
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={T.h2} accessibilityRole="header">
            Water
          </Text>
          <Text style={T.meta} accessibilityLiveRegion="polite">
            <Text style={{ fontFamily: FONT.bodyBold, color: C.text }}>{count}</Text> of {plural(target, 'glass', 'glasses')}
          </Text>
        </View>
        <IconButton icon="minus" size={48} onPress={change(water.sub)} disabled={count === 0} accessibilityLabel="Remove a glass of water" />
        <IconButton icon="plus" variant="black" size={48} onPress={change(water.add)} accessibilityLabel="Add a glass of water" />
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {Array.from({ length: slots }, (_, i) => (
          <Glass key={i} index={i} filled={i < count} onPress={change(() => water.set(i < count ? i : i + 1))} />
        ))}
      </View>
    </View>
  );
}
