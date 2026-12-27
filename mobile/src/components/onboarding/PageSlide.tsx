/* Moves between sign-up pages the way pushed screens move in the app
   (ScreenFade): the next page slides in from the right over the one before,
   which drifts left; going back is the reverse. On a wide window the page
   only shifts a little and fades. Both pages are on screen for the length of
   the slide and take no taps, so a double tap can't answer the next question.
   Reduce Motion: the page changes at once. */

import React, { useLayoutEffect, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Keyboard, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useReduceMotion } from '../motion';

const MS = 280;
const WIDE = 700;

type Leaving = { id: string; node: React.ReactNode; back: boolean; p: Animated.Value };

export function PageSlide({ id, order, children }: { id: string; order: number; children: React.ReactNode }) {
  const reduce = useReduceMotion();
  const { width } = useWindowDimensions();
  const [shown, setShown] = useState({ id, order });
  const [leaving, setLeaving] = useState<Leaving | null>(null);
  const drawn = useRef<React.ReactNode>(null);

  // A new page: keep the old one, as last drawn, until the slide ends.
  if (shown.id !== id) {
    setShown({ id, order });
    setLeaving(reduce ? null : { id: shown.id, node: drawn.current, back: order < shown.order, p: new Animated.Value(0) });
  }
  useLayoutEffect(() => {
    drawn.current = children;
  });

  useEffect(() => {
    if (!leaving) return;
    Keyboard.dismiss();
    const run = Animated.timing(leaving.p, { toValue: 1, duration: MS, easing: Easing.out(Easing.poly(4)), useNativeDriver: Platform.OS !== 'web' });
    run.start(({ finished }) => {
      if (finished) setLeaving((l) => (l === leaving ? null : l));
    });
    return () => run.stop();
  }, [leaving]);

  const wide = width >= WIDE;
  const side = wide ? 48 : width;
  /** The page on top travels the full way; the one underneath only drifts. */
  const move = (p: Animated.Value, top: boolean, entering: boolean) => {
    const away = top ? side : -0.3 * side;
    return {
      zIndex: top ? 1 : 0,
      opacity: wide && top ? p.interpolate({ inputRange: [0, 1], outputRange: entering ? [0, 1] : [1, 0] }) : 1,
      transform: [{ translateX: p.interpolate({ inputRange: [0, 1], outputRange: entering ? [away, 0] : [0, away] }) }],
    };
  };

  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      {leaving ? (
        <Animated.View key={leaving.id} aria-hidden style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }, move(leaving.p, leaving.back, false)]}>
          {leaving.node}
        </Animated.View>
      ) : null}
      <Animated.View key={id} style={[StyleSheet.absoluteFill, { pointerEvents: leaving ? 'none' : 'auto' }, leaving ? move(leaving.p, !leaving.back, true) : null]}>
        {children}
      </Animated.View>
    </View>
  );
}
