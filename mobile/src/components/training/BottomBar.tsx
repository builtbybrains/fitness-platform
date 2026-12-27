/* The action pinned to the bottom of a task screen, on the page's own Stone
   so it needs no line above it. `above` holds something live that must stay
   in sight (the rest timer). */

import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C } from '../../design';
import { Column } from '../TopField';

export function BottomBar({ above, children }: { above?: React.ReactNode; children: React.ReactNode }) {
  const inset = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.bg }}>
      {above}
      <Column style={{ paddingTop: 12, paddingBottom: 12 + inset.bottom, flexDirection: 'row', gap: 12 }}>{children}</Column>
    </View>
  );
}
