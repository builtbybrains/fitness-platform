/* The full-bleed field at the top of a screen: it runs under the status
   bar, spans the window at any width, and keeps its content in the 640px
   column. The status bar's ink follows the field while the screen is in
   front, so tabs that stay mounted never fight over it. */

import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from 'expo-router';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { D, PAGE, T } from '../design';
import { TONE, type Tone } from './Block';
import { IconButton } from './Button';

export const COLUMN = 640;

/** Status bar ink for the screen in front. */
export function FocusStatusBar({ style }: { style: 'light' | 'dark' }) {
  return useIsFocused() ? <StatusBar style={style} /> : null;
}

/** The padded column inside a full-bleed band. */
export function Column({ children, style, max = COLUMN }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; max?: number }) {
  return <View style={[{ width: '100%', maxWidth: max, alignSelf: 'center', paddingHorizontal: PAGE.padding }, style]}>{children}</View>;
}

/** A band of one colour across the window, its content in the column. */
export function Band({ tone, children, style }: { tone: Tone; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={{ backgroundColor: TONE[tone].bg }}>
      <Column style={[{ paddingVertical: 32, gap: 20 }, style]}>{children}</Column>
    </View>
  );
}

export function TopField({
  tone,
  children,
  onBack,
  backLabel = 'Back',
  label,
  right,
  style,
  fill,
}: {
  tone: Tone;
  children?: React.ReactNode;
  onBack?: () => void;
  backLabel?: string;
  /** The screen's name beside the back control, when the big type below says something else. */
  label?: string;
  right?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Take the height the parent leaves. */
  fill?: boolean;
}) {
  const inset = useSafeAreaInsets();
  const dark = tone === 'black';
  const t = TONE[tone];
  return (
    <View style={{ flexGrow: fill ? 1 : 0, backgroundColor: t.bg, paddingTop: inset.top }}>
      <FocusStatusBar style={dark ? 'light' : 'dark'} />
      <Column style={[{ paddingTop: 12, paddingBottom: 28 }, fill ? { flexGrow: 1 } : null, style]}>
        {onBack || label || right ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, marginLeft: onBack ? -12 : 0, gap: 4 }}>
            {onBack ? <IconButton icon="chevronLeft" variant="bare" onBlack={dark} onPress={onBack} accessibilityLabel={backLabel} /> : null}
            <View style={{ flex: 1 }}>
              {label ? (
                <Text accessibilityRole="header" style={[T.h3, { color: t.ink }]}>
                  {label}
                </Text>
              ) : null}
            </View>
            {right}
          </View>
        ) : null}
        {children}
      </Column>
    </View>
  );
}

/** A field's very large line, with an optional plain line under it. */
export function FieldTitle({ tone, children, detail, size = 46 }: { tone: Tone; children: string; detail?: string; size?: number }) {
  return (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={[T.hero, { fontSize: size, lineHeight: Math.round(size * 1.02), letterSpacing: -size * 0.038, color: TONE[tone].ink }]}>
        {/* A hyphenated word (check-in) never breaks at its hyphen. */}
        {children.replace(/-/g, '\u2060-\u2060')}
      </Text>
      {detail ? <Text style={[T.body, { color: tone === 'black' ? D.muted : TONE[tone].soft }]}>{detail}</Text> : null}
    </View>
  );
}
