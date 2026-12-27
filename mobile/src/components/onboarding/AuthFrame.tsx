/* The first screen and the sign-up screen: the logo on a Black strip, a
   Green field with one very large line, and the form on Stone. The field
   takes whatever height the form leaves. From 900px wide the two stand
   side by side, each running the full height of the window. */

import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, D, screen, T } from '../../design';
import { BuiltLogo } from '../BuiltLogo';
import { IconButton } from '../Button';
import { FocusStatusBar } from '../TopField';

export function AuthFrame({ line, lead, onBack, children }: { line: string; lead?: string; onBack?: () => void; children: React.ReactNode }) {
  const inset = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  // "Build your" is the longest run: about 4.6 times the type size.
  const size = wide ? Math.min(132, Math.round((width / 2 - 112) / 4.7)) : Math.min(104, Math.round((width - 40) / 4.7));

  const strip = (
    <View style={{ backgroundColor: D.bg, paddingTop: inset.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 72, paddingHorizontal: wide ? 56 : 20 }}>
        {onBack ? (
          <View style={{ marginLeft: -12 }}>
            <IconButton icon="chevronLeft" variant="bare" onBlack onPress={onBack} accessibilityLabel="Back to sign in" />
          </View>
        ) : null}
        <BuiltLogo height={28} />
      </View>
    </View>
  );
  const field = (
    <View style={{ flexGrow: 1, backgroundColor: C.green, justifyContent: 'flex-end', gap: 14, paddingHorizontal: wide ? 56 : 20, paddingTop: 36, paddingBottom: wide ? 56 : 24 }}>
      <Text style={[T.hero, { fontSize: size, lineHeight: Math.round(size * 0.94), letterSpacing: -size * 0.045 }]}>{line}</Text>
      {lead ? <Text style={[T.body, { maxWidth: 420 }]}>{lead}</Text> : null}
    </View>
  );
  const form = <View style={{ width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 24, paddingBottom: 20 + inset.bottom, gap: 20 }}>{children}</View>;

  return (
    <View style={screen}>
      <FocusStatusBar style="light" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {wide ? (
          <View style={{ flex: 1, flexDirection: 'row' }}>
            <View style={{ flex: 1 }}>
              {strip}
              {field}
            </View>
            <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
              {form}
            </ScrollView>
          </View>
        ) : (
          <>
            {strip}
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
              {field}
              {form}
            </ScrollView>
          </>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}
