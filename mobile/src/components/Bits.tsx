/* Small shared pieces: screen header, check box, progress bar, notice. */

import React from 'react';
import { Text, View, ViewStyle } from 'react-native';

import { C, D, FONT, R, T } from '../design';
import { DrawCheck } from './DrawCheck';
import { Icon } from './Icon';
import { useTween } from './motion';

/** A screen's title: one large line, an optional plain line under it, and a
    control on the right. `onBlack` when it sits on a Black block. */
export function ScreenHeader({ title, subtitle, right, onBlack }: { title: string; subtitle?: string; right?: React.ReactNode; onBlack?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={[T.h1, onBlack ? { color: D.text } : null]} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? <Text style={[T.meta, onBlack ? { color: D.muted } : null]}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

/** Visual check box. Put accessibilityRole="checkbox" and
    accessibilityState={{ checked }} on the row that toggles it. Done is
    Black with a green tick, everywhere in the app. */
export function CheckBox({ checked, size = 26 }: { checked: boolean; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: R.input,
        borderWidth: 2,
        borderColor: checked ? C.text : C.inputBorder,
        backgroundColor: checked ? C.text : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {checked ? <Icon name="check" size={size * 0.62} color={D.green} strokeWidth={2.8} /> : null}
    </View>
  );
}

/** A solid progress bar: Black on a light ground (what is done is black).
    Pass `color` and `track` on a Black or Green block. */
export function ProgressBar({ value, height = 10, style, color = C.text, track = C.surface }: { value: number; height?: number; style?: ViewStyle; color?: string; track?: string }) {
  const v = useTween(Math.max(0, Math.min(1, value)));
  return (
    <View style={[{ height, borderRadius: 2, backgroundColor: track, overflow: 'hidden' }, style]}>
      <View style={{ height, width: `${v * 100}%`, backgroundColor: color }} />
    </View>
  );
}

/** An inline message: error (danger), warn (amber, for "can't reach
    BUILT"), success (led by a check that draws itself on), or a quiet note. An optional action sits under the
    text (e.g. Try again). */
export function Notice({
  tone = 'note',
  children,
  action,
}: {
  tone?: 'error' | 'warn' | 'note' | 'success';
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  const color = tone === 'error' ? C.danger : tone === 'warn' ? C.warn : C.text;
  const bg = tone === 'error' ? C.dangerFill : tone === 'warn' ? C.warnFill : tone === 'success' ? C.green : C.card;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        gap: 10,
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderRadius: R.input,
        backgroundColor: bg,
      }}
    >
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
        {tone === 'success' ? (
          // A success draws its check on as it appears.
          <View style={{ marginTop: 1 }}>
            <DrawCheck size={18} color={color} />
          </View>
        ) : (
          <View style={{ width: 8, height: 8, borderRadius: 1, backgroundColor: color, marginTop: 7 }} />
        )}
        <Text style={{ flex: 1, fontFamily: FONT.bodyMedium, fontSize: 15, lineHeight: 21, color }}>{children}</Text>
      </View>
      {action ? <View style={{ paddingLeft: 16 }}>{action}</View> : null}
    </View>
  );
}
