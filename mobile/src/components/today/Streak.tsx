/* The streak on Today's top row: "10 in a row", opens Progress. When the
   count goes up it rolls like an odometer (300ms, ease-out quart), waiting
   until Today is in view; down or Reduce Motion, it simply changes. */

import { useLayoutEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View } from 'react-native';
import { useIsFocused } from 'expo-router';

import { FONT } from '../../design';
import { Icon } from '../Icon';
import { useReduceMotion } from '../motion';
import { plural } from '../training/labels';

const LINE = 22;

function RollingCount({ value, color, live }: { value: number; color: string; live: boolean }) {
  const reduce = useReduceMotion();
  const [shown, setShown] = useState(value);
  const [from, setFrom] = useState<number | null>(null);
  const t = useRef(new Animated.Value(1)).current;
  const waited = useRef(false);

  // Before paint, so the new number never flashes in place first.
  useLayoutEffect(() => {
    if (value === shown) return;
    if (!live && !reduce && value > shown) {
      waited.current = true;
      return;
    }
    if (value < shown || reduce) {
      setFrom(null);
      setShown(value);
      t.setValue(1);
      return;
    }
    setFrom(shown);
    setShown(value);
    t.setValue(0);
    // After a wait, let the screen settle into view first.
    const delay = waited.current ? 250 : 0;
    waited.current = false;
    Animated.timing(t, { toValue: 1, duration: 300, delay, easing: Easing.out(Easing.poly(4)), useNativeDriver: Platform.OS !== 'web' }).start(({ finished }) => finished && setFrom(null));
  }, [value, shown, live, reduce, t]);

  const text = { fontFamily: FONT.display, fontSize: 18, lineHeight: LINE, letterSpacing: -0.4, color };
  return (
    <View style={{ height: LINE, overflow: 'hidden' }}>
      <Animated.Text style={[text, { transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [LINE, 0] }) }] }]}>{shown}</Animated.Text>
      {from != null ? (
        <Animated.Text
          style={[
            text,
            {
              position: 'absolute',
              left: 0,
              top: 0,
              opacity: t.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
              transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -LINE] }) }],
            },
          ]}
        >
          {from}
        </Animated.Text>
      ) : null}
    </View>
  );
}

export function Streak({ count, color, onPress }: { count: number; color: string; onPress: () => void }) {
  const live = useIsFocused();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Workout streak: ${plural(count, 'workout')}. Open Progress.`}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44, paddingLeft: 12, opacity: pressed ? 0.6 : 1 })}
    >
      {count > 0 ? <RollingCount value={count} color={color} live={live} /> : null}
      <Text style={{ fontFamily: FONT.bodySemi, fontSize: 16, lineHeight: LINE, color }}>{count > 0 ? 'in a row' : 'Progress'}</Text>
      <Icon name="chevronRight" size={18} color={color} strokeWidth={2.4} />
    </Pressable>
  );
}
