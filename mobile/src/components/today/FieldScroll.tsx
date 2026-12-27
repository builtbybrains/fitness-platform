/* The scroller for a screen that opens with a TopField: the field's colour
   shows above it when the list is pulled down, and a strip of it stays
   behind the status bar while the page scrolls, so the clock never sits on
   content. FitTitle sets a session name as large as the column allows. */

import React from 'react';
import { type RefreshControlProps, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, FONT, PAGE, screen } from '../../design';
import { type Tone, TONE } from '../Block';
import { fitTitle } from './fitTitle';

export function FieldScroll({
  tone,
  refreshControl,
  scrollRef,
  paddingBottom = 0,
  children,
}: {
  tone: Tone;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  scrollRef?: React.Ref<ScrollView>;
  paddingBottom?: number;
  children: React.ReactNode;
}) {
  const inset = useSafeAreaInsets();
  const { bg, ink } = TONE[tone];
  return (
    <View style={screen}>
      {/* What shows above the field when the list is pulled down. */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '50%', backgroundColor: bg }} />
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        refreshControl={refreshControl ? React.cloneElement(refreshControl, { tintColor: ink, progressViewOffset: inset.top }) : undefined}
        contentContainerStyle={{ flexGrow: 1, backgroundColor: C.bg, paddingBottom }}
      >
        {children}
      </ScrollView>
      <View style={{ pointerEvents: 'none', position: 'absolute', top: 0, left: 0, right: 0, height: inset.top, backgroundColor: bg }} />
    </View>
  );
}

/** A session name, as large as the column allows. */
export function FitTitle({ text, color, max }: { text: string; color: string; max?: number }) {
  const { width } = useWindowDimensions();
  const { lines, size } = fitTitle(text, Math.min(width, 640) - 2 * PAGE.padding, max);
  return (
    <Text
      accessibilityRole="header"
      accessibilityLabel={text}
      style={{ fontFamily: FONT.display, fontSize: size, lineHeight: Math.round(size * 1.02), letterSpacing: size * -0.035, color }}
    >
      {lines.join('\n')}
    </Text>
  );
}
