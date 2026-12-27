/* A meal's photo (see lib/mealImage.ts: bundled for library meals, made on
   demand for the rest). While it loads, a grey slot with a soft
   light band sweeping across; then the photo fades in (220ms, ease-out
   quart). Reduce Motion: no sweep, no fade. A meal with no picture, or one
   that can't load, renders nothing: no picture means no picture box.

   Sizes: 'thumb' 52px for rows, 'card' full width at 16:10
   for the one meal a screen leads with, 'sheet' 72px square for choices
   in a sheet. */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleProp, View, ViewStyle } from 'react-native';

import { C, R } from '../../design';
import { mealImageSource } from '../../lib/mealImage';
import { useReduceMotion } from '../motion';

export type MealImageSize = 'thumb' | 'card' | 'sheet';

const BOX: Record<MealImageSize, ViewStyle> = {
  thumb: { width: 52, height: 52, borderRadius: R.tile },
  // 16:10 on phones; capped so a tablet or desktop column keeps the text in view.
  card: { width: '100%', aspectRatio: 16 / 10, maxHeight: 300, borderRadius: R.card },
  sheet: { width: 72, height: 72, borderRadius: R.tile },
};

type Props = {
  label: string;
  items?: string[];
  size?: MealImageSize;
  style?: StyleProp<ViewStyle>;
};

export function MealImage({ label, items, size = 'thumb', style }: Props) {
  const reduce = useReduceMotion();
  const itemsKey = (items ?? []).join('|');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const source = useMemo(() => mealImageSource(label, items), [label, itemsKey]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>(source ? 'loading' : 'error');
  const fade = useRef(new Animated.Value(0)).current;
  const sweep = useRef(new Animated.Value(0)).current;
  const [width, setWidth] = useState(0);

  // A new meal starts over.
  useEffect(() => {
    setState(source ? 'loading' : 'error');
    fade.setValue(0);
  }, [source, fade]);

  useEffect(() => {
    if (state !== 'loading' || reduce || width === 0) return;
    sweep.setValue(0);
    const loop = Animated.loop(
      Animated.timing(sweep, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
    );
    loop.start();
    return () => loop.stop();
  }, [state, reduce, width, sweep]);

  function onLoad() {
    setState('ready');
    if (reduce) {
      fade.setValue(1);
      return;
    }
    Animated.timing(fade, { toValue: 1, duration: 220, easing: Easing.out(Easing.poly(4)), useNativeDriver: Platform.OS !== 'web' }).start();
  }

  if (state === 'error' || !source) return null;

  const box = BOX[size];
  const band = Math.max(24, width * 0.45);
  const translateX = sweep.interpolate({ inputRange: [0, 1], outputRange: [-band, width] });

  return (
    <View style={[{ position: 'relative' }, size === 'card' ? { width: '100%' } : null, style]}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Photo of ${label}`}
        accessibilityHint="AI-generated image, not a photo of a real plate"
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[box, { overflow: 'hidden', backgroundColor: C.raised, alignItems: 'center', justifyContent: 'center' }]}
      >
            {state === 'loading' && !reduce && width > 0 ? (
              <Animated.View
                pointerEvents="none"
                style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: band, backgroundColor: 'rgba(255,255,255,0.5)', transform: [{ translateX }] }}
              />
            ) : null}
            <Animated.Image
              source={source}
              onLoad={onLoad}
              onError={() => setState('error')}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%', opacity: fade }}
            />
      </View>
    </View>
  );
}
