/* Loading placeholders shaped like the screen that is on its way: flat grey
   blocks that fade in once and then hold still.

   <Skeleton label="Loading your plan"> wraps a layout of <Bone>s and is
   what a screen reader hears; the blocks themselves are hidden from it.
   `tone="raised"` is one step darker, for a block on a White one, and
   `tone="black"` sits on a Black field. */

import React from 'react';
import { DimensionValue, StyleProp, View, ViewStyle } from 'react-native';

import { C, D, R } from '../design';
import { FadeIn } from './FadeIn';

export function Skeleton({ label, style, children }: { label: string; style?: StyleProp<ViewStyle>; children: React.ReactNode }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityState={{ busy: true }}>
      <FadeIn style={style}>{children}</FadeIn>
    </View>
  );
}

type BoneProps = {
  width?: DimensionValue;
  /** Leave out on a block that wraps other blocks: it grows to fit them. */
  height?: number;
  /** Corner radius; defaults to the small-tile radius. */
  radius?: number;
  /** A circle `height` across (width is ignored). */
  circle?: boolean;
  tone?: 'card' | 'raised' | 'black';
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
};

export function Bone({ width = '100%', height, radius = R.tile, circle, tone = 'card', style, children }: BoneProps) {
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width: circle ? height : width,
          height,
          borderRadius: circle && height ? height / 2 : radius,
          backgroundColor: tone === 'black' ? D.card : tone === 'raised' || !children ? C.surface : C.card,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
