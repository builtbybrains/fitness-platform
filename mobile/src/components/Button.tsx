/* Buttons: flat blocks. Primary is Black with a White label, on every light
   or green ground. Green (`green`) is the primary on a Black block. Quiet
   (`secondary`) is a grey step, or Carbon with `onBlack`. Every target is
   at least 44x44 and gives to 0.97 on press (still with Reduce Motion). */

import React, { useRef, useState } from 'react';
import { ActivityIndicator, Animated, Platform, Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';

import { C, D, FONT, R, T } from '../design';
import { Icon, IconName } from './Icon';
import { useReduceMotion } from './motion';

type Variant = 'primary' | 'green' | 'secondary' | 'danger';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const NATIVE = Platform.OS !== 'web';
const PRESSED_SCALE = 0.97;

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  busy?: boolean;
  icon?: IconName;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
  /** The button sits on a Black block (secondary only). */
  onBlack?: boolean;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  busy,
  icon,
  accessibilityLabel,
  accessibilityHint,
  style,
  compact,
  onBlack,
}: ButtonProps) {
  const reduce = useReduceMotion();
  const look = {
    primary: { bg: C.text, down: C.carbon, fg: D.text },
    green: { bg: C.green, down: C.greenPressed, fg: C.onGreen },
    secondary: onBlack ? { bg: D.raised, down: D.pressed, fg: D.text } : { bg: C.raised, down: C.pressed, fg: C.text },
    danger: { bg: C.dangerFill, down: C.pressed, fg: C.danger },
  }[variant];
  const fg = look.fg;
  const off = disabled || busy;
  const [pressed, setPressed] = useState(false);
  const scale = useRef(new Animated.Value(1)).current;
  const press = (on: boolean) => {
    setPressed(on);
    if (reduce) return scale.setValue(1);
    Animated.spring(scale, on
      ? { toValue: PRESSED_SCALE, stiffness: 600, damping: 40, mass: 1, useNativeDriver: NATIVE }
      : // Low damping: a tiny overshoot past 1 on the way back.
        { toValue: 1, stiffness: 520, damping: 17, mass: 1, useNativeDriver: NATIVE },
    ).start();
  };
  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => press(true)}
      onPressOut={() => press(false)}
      disabled={off}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      style={[
        {
          minHeight: compact ? 44 : 56,
          paddingHorizontal: compact ? 18 : 24,
          borderRadius: R.input,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          backgroundColor: pressed ? look.down : look.bg,
          opacity: disabled && !busy ? 0.45 : 1,
          transform: [{ scale }],
        },
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={fg} />
      ) : icon ? (
        <Icon name={icon} size={20} color={fg} />
      ) : null}
      <Text style={[T.button, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </AnimatedPressable>
  );
}

/** A text link with a full 44px touch target. */
export function LinkButton({
  children,
  onPress,
  accessibilityLabel,
  align = 'center',
}: {
  children: React.ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  align?: 'center' | 'flex-start';
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => ({
        minHeight: 44,
        justifyContent: 'center',
        alignItems: align,
        alignSelf: align === 'center' ? 'stretch' : 'flex-start',
        paddingHorizontal: align === 'center' ? 4 : 0,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {typeof children === 'string' ? (
        <Text style={{ fontFamily: FONT.bodySemi, fontSize: 15, color: C.muted }}>{children}</Text>
      ) : (
        children
      )}
    </Pressable>
  );
}

/** Square icon-only button. Always pass an accessibilityLabel. */
export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'carbon',
  size = 44,
  disabled,
  busy,
  onBlack,
}: {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  variant?: 'green' | 'black' | 'carbon' | 'bare';
  size?: number;
  disabled?: boolean;
  busy?: boolean;
  onBlack?: boolean;
}) {
  const reduce = useReduceMotion();
  const quiet = onBlack ? { bg: D.raised, down: D.pressed, fg: D.text } : { bg: C.raised, down: C.pressed, fg: C.text };
  const look = {
    green: { bg: C.green, down: C.greenPressed, fg: C.onGreen },
    black: { bg: C.text, down: C.carbon, fg: D.text },
    carbon: quiet,
    bare: { ...quiet, bg: 'transparent' },
  }[variant];
  const fg = look.fg;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      hitSlop={size < 44 ? (44 - size) / 2 : 0}
      style={({ pressed }) => ({
        width: Math.max(size, 44),
        height: Math.max(size, 44),
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: pressed && !reduce ? 0.95 : 1 }],
      })}
    >
      {({ pressed }) => (
        <View
          style={{
            width: size,
            height: size,
            borderRadius: R.input,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: pressed ? look.down : look.bg,
            opacity: disabled ? 0.4 : 1,
          }}
        >
          {busy ? (
            <ActivityIndicator size="small" color={fg} />
          ) : (
            <Icon name={icon} size={Math.round(size * 0.46)} color={fg} strokeWidth={2.2} />
          )}
        </View>
      )}
    </Pressable>
  );
}
