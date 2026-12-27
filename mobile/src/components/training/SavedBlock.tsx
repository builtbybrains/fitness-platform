/* "It's saved", for the log screens: a Black block (black is done) with a
   green tick that draws itself on, what was saved in large type and one
   line about it. */

import { Text, View } from 'react-native';

import { D, R, T } from '../../design';
import { DrawCheck } from '../DrawCheck';

export function SavedBlock({ title, detail }: { title: string; detail?: string }) {
  return (
    <View style={{ backgroundColor: D.bg, borderRadius: R.card, padding: 24, gap: 16 }}>
      <View style={{ marginLeft: -8 }}>
        <DrawCheck size={44} color={D.green} />
      </View>
      <View style={{ gap: 6 }}>
        <Text style={[T.h1, { color: D.text }]}>{title}</Text>
        {detail ? <Text style={[T.body, { color: D.muted }]}>{detail}</Text> : null}
      </View>
    </View>
  );
}
