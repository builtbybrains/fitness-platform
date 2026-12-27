/* A flat block of brand colour, edge to edge. The colour is the state:
   green is now, black is done, white is ahead. Everything drawn inside a
   black block uses `D` tokens; the rest use `C`. */

import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { C, D, PAGE } from '../design';

export type Tone = 'green' | 'black' | 'white' | 'stone';

export const TONE: Record<Tone, { bg: string; ink: string; soft: string; well: string }> = {
  green: { bg: C.green, ink: C.onGreen, soft: C.carbon, well: C.greenPressed },
  black: { bg: D.bg, ink: D.text, soft: D.muted, well: D.card },
  white: { bg: C.card, ink: C.text, soft: C.muted, well: C.bg },
  stone: { bg: C.bg, ink: C.text, soft: C.muted, well: C.surface },
};

export function Block({ tone, children, style }: { tone: Tone; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ backgroundColor: TONE[tone].bg, paddingHorizontal: PAGE.padding, paddingVertical: 24 }, style]}>{children}</View>;
}
