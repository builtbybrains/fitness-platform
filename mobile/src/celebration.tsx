/* Global celebration: a finished workout, a sport that counts as the
   day's workout (variant 'sport', 30 minutes or more), or (variant
   'milestone') a milestone earned. Any screen can trigger it; the overlay
   renders above everything and optionally calls onDone when it closes
   (used to navigate back to the Plan tab). Tap to dismiss early.
   One flat field and one very large line. A workout or a sport is done, so
   the field is Black; a milestone is news, so it is Green. The field rises
   from the bottom edge in 350ms and the words follow, and it closes itself
   at 2.2s; with Reduce Motion it is simply there. Native gets a success
   haptic; no confetti, no sound. */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, D, T } from './design';
import { Icon, type IconName } from './components/Icon';
import { useReduceMotion } from './components/motion';
import { haptic } from './lib/haptics';

export type CelebrationOpts =
  | {
      variant?: 'workout';
      done: number;
      total: number;
      focus: string;
      caption?: string;
      onDone?: () => void;
    }
  | {
      variant: 'sport';
      /** "Counts as today's workout". */
      title: string;
      /** "Football · 60 min". */
      line: string;
      caption?: string;
      onDone?: () => void;
    }
  | {
      variant: 'milestone';
      /** The milestone's title ("Streak of 7"). */
      title: string;
      /** One line under it. */
      detail: string;
      /** Not drawn any more; kept so callers can still pass it. */
      icon?: IconName;
      caption?: string;
      onDone?: () => void;
    };

const Ctx = createContext<{ show: (o: CelebrationOpts) => void } | null>(null);

function Overlay({ opts, onPress }: { opts: CelebrationOpts; onPress: () => void }) {
  const reduce = useReduceMotion();
  const inset = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const t = useRef(new Animated.Value(reduce ? 1 : 0)).current;

  useEffect(() => {
    if (reduce) {
      t.setValue(1);
      return;
    }
    Animated.timing(t, {
      toValue: 1,
      duration: 350,
      easing: Easing.out(Easing.poly(4)),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [reduce, t]);

  const milestone = opts.variant === 'milestone';
  const ink = milestone ? C.onGreen : D.text;
  const soft = milestone ? C.carbon : D.muted;
  const heading = opts.variant === 'milestone' || opts.variant === 'sport' ? opts.title : 'Workout complete';
  const line = opts.variant === 'milestone' ? 'New milestone' : opts.variant === 'sport' ? opts.line : `${opts.done}/${opts.total} sets, ${opts.focus}`;
  const spoken =
    opts.variant === 'milestone'
      ? `New milestone: ${opts.title}. ${opts.detail}`
      : opts.variant === 'sport'
        ? `${opts.title}. ${opts.line}.`
        : `Workout complete. ${opts.done} of ${opts.total} sets. ${opts.focus}.`;

  // The longest word sets the size, so nothing breaks mid-word at 360px.
  const longest = Math.max(...heading.split(/\s+/).map((w) => w.length));
  const column = Math.min(width, 640) - 40;
  const size = Math.min(128, Math.floor(column / (longest * 0.58)), Math.floor(height * 0.16));
  const field = t.interpolate({ inputRange: [0, 1], outputRange: [height, 0] });
  const words = t.interpolate({ inputRange: [0, 1], outputRange: [64, 0] });

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${spoken} Tap to continue.`}
      style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' }}
    >
      <StatusBar style={milestone ? 'dark' : 'light'} />
      <Animated.View style={{ flex: 1, backgroundColor: milestone ? C.green : D.bg, transform: [{ translateY: field }] }}>
        <Animated.View
          style={{
            flex: 1,
            width: '100%',
            maxWidth: 640,
            alignSelf: 'center',
            paddingHorizontal: 20,
            paddingTop: inset.top + 24,
            paddingBottom: inset.bottom + 40,
            justifyContent: 'space-between',
            transform: [{ translateY: words }],
          }}
        >
          {/* The done block: Black with a green tick, or the same on Black in Green. */}
          <View style={{ width: 72, height: 72, borderRadius: 6, backgroundColor: milestone ? D.bg : D.green, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={44} color={milestone ? D.green : C.onGreen} strokeWidth={3} />
          </View>
          <View style={{ gap: 16 }}>
            {milestone ? <Text style={[T.h2, { color: ink }]}>{line}</Text> : null}
            <Text style={[T.hero, { fontSize: size, lineHeight: Math.round(size * 0.96), letterSpacing: -size * 0.04, color: ink }]}>{heading}</Text>
            <Text style={[T.h3, { color: ink }]}>{opts.variant === 'milestone' ? opts.detail : line}</Text>
            <Text style={[T.body, { color: soft }]}>{opts.caption ?? 'Tap to continue'}</Text>
          </View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

export function CelebrationProvider({ children }: { children: React.ReactNode }) {
  const [opts, setOpts] = useState<CelebrationOpts | null>(null);
  const optsRef = useRef<CelebrationOpts | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const o = optsRef.current;
    optsRef.current = null;
    setOpts(null);
    o?.onDone?.();
  }, []);

  const show = useCallback(
    (o: CelebrationOpts) => {
      if (timer.current) clearTimeout(timer.current);
      haptic.success();
      optsRef.current = o;
      setOpts(o);
      timer.current = setTimeout(dismiss, 2200);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ show }), [show]);

  return (
    <Ctx.Provider value={value}>
      {children}
      {opts ? <Overlay opts={opts} onPress={dismiss} /> : null}
    </Ctx.Provider>
  );
}

export function useCelebration() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCelebration must be used inside <CelebrationProvider>');
  return ctx;
}
