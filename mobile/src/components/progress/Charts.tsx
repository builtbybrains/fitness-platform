/* The Progress screen's pictures, all flat blocks:
   - WeeksCalendar: eight weeks, one row each, one block a day. Done is a
     Black block, done this week a Green one with a tick, missed an outline
     with a bar through it, rest a small dot, a day to come a White block.
     Shape tells them apart as well as colour.
   - DayColumns: calories each day as full-width columns against the target.
   - Bars: labelled horizontal bars (activities by kind).
   - Sample: an unearned chart, drawn in grey and tagged, with one line on
     what will appear and one action. */

import React, { useRef } from 'react';
import { Text, View, type ViewStyle } from 'react-native';

import { C, D, FONT, T } from '../../design';
import { BarChart } from '../BarChart';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { LineChart } from '../LineChart';
import { useElapsed, useInView } from '../motion';
import { parseDay } from '../../lib/dates';
import { staggered, staggerTotal } from '../../lib/motionMath';
import type { DayCell } from '../../stats';
import type { ProfileV2 } from '../../types';
import { DAY_SHORT } from '../training/labels';

const GAP = 4;
const LABEL_W = 58;

type Look = DayCell['state'] | 'now';

function Cell({ look, height }: { look: Look; height: number }) {
  const box: ViewStyle = { height, alignItems: 'center', justifyContent: 'center' };
  if (look === 'now')
    return (
      <View style={[box, { backgroundColor: C.green }]}>
        <Icon name="check" size={Math.min(20, height * 0.6)} color={C.onGreen} strokeWidth={3} />
      </View>
    );
  if (look === 'done') return <View style={[box, { backgroundColor: C.text }]} />;
  if (look === 'missed')
    return (
      <View style={[box, { borderWidth: 2, borderColor: C.inputBorder }]}>
        <View style={{ width: '40%', height: 2, backgroundColor: C.inputBorder }} />
      </View>
    );
  if (look === 'rest')
    return (
      <View style={box}>
        <View style={{ width: 6, height: 6, backgroundColor: C.inputBorder }} />
      </View>
    );
  if (look === 'open') return <View style={[box, { backgroundColor: C.card, borderWidth: 3, borderColor: C.text }]} />;
  if (look === 'future') return <View style={[box, { backgroundColor: C.card }]} />;
  return <View style={[box, { backgroundColor: C.surface }]} />;
}

function Legend({ look, label }: { look: Look; label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ width: 20 }}>
        <Cell look={look} height={20} />
      </View>
      <Text style={[T.small, { color: C.text }]}>{label}</Text>
    </View>
  );
}

export function WeeksCalendar({ rows }: { rows: DayCell[][] }) {
  const all = rows.flat();
  const done = all.filter((c) => c.state === 'done').length;
  const missed = all.filter((c) => c.state === 'missed').length;
  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: GAP }} accessible accessibilityRole="image" accessibilityLabel={`Last ${rows.length} weeks: ${done} workouts done, ${missed} training days missed.`}>
        <View style={{ flexDirection: 'row', gap: GAP, paddingLeft: LABEL_W + GAP, paddingBottom: 2 }}>
          {DAY_SHORT.map((d) => (
            <Text key={d} style={[T.small, { flex: 1, textAlign: 'center' }]}>
              {d.slice(0, 1)}
            </Text>
          ))}
        </View>
        {rows.map((row, r) => {
          const current = r === rows.length - 1;
          return (
            <View key={r} style={{ flexDirection: 'row', gap: GAP, alignItems: 'center' }}>
              <Text numberOfLines={1} style={[T.small, { width: LABEL_W }, current ? { fontFamily: FONT.bodyBold, color: C.text } : null]}>
                {current ? 'Now' : parseDay(row[0].id).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
              </Text>
              {row.map((c) => (
                <View key={c.id} style={{ flex: 1 }}>
                  <Cell look={c.state === 'done' && current ? 'now' : c.state} height={34} />
                </View>
              ))}
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', columnGap: 20, rowGap: 10, flexWrap: 'wrap' }}>
        <Legend look="done" label="Done" />
        <Legend look="now" label="Done this week" />
        <Legend look="missed" label="Missed" />
        <Legend look="rest" label="Rest" />
        <Legend look="future" label="To come" />
      </View>
    </View>
  );
}

export function Bars({ rows, unit }: { rows: { label: string; value: number; detail?: string }[]; unit: string }) {
  const box = useRef<View>(null);
  const elapsed = useElapsed(staggerTotal(rows.length, 60), useInView(box));
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <View ref={box} style={{ gap: 18 }}>
      {rows.map((r, i) => (
        <View key={r.label} style={{ gap: 8 }} accessible accessibilityLabel={`${r.label}: ${r.value} ${unit}${r.detail ? `, ${r.detail}` : ''}`}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
            <Text style={[T.bodyStrong, { flexShrink: 1 }]}>{r.label}</Text>
            <Text style={T.meta}>
              <Text style={{ fontFamily: FONT.bodyBold, color: C.text }}>
                {r.value} {unit}
              </Text>
              {r.detail ? `, ${r.detail}` : ''}
            </Text>
          </View>
          <View style={{ height: 24, width: `${(r.value / max) * 100 * staggered(elapsed, i, 60)}%`, backgroundColor: C.text }} />
        </View>
      ))}
    </View>
  );
}

export function DayColumns({ days, target, height = 168, todayId }: { days: { id: string; label: string; value: number }[]; target: number; height?: number; todayId: string }) {
  const box = useRef<View>(null);
  const elapsed = useElapsed(staggerTotal(days.length), useInView(box));
  const top = Math.max(target * 1.15, ...days.map((d) => d.value), 1);
  const lineY = height - (target / top) * height;
  return (
    <View
      ref={box}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Calories each day against your target of ${target}: ${days.map((d) => `${d.label} ${d.value}`).join(', ')}`}
      style={{ gap: 8 }}
    >
      <View style={{ height, flexDirection: 'row', alignItems: 'flex-end', gap: GAP }}>
        {days.map((d, i) => {
          const future = d.id > todayId;
          return (
            <View
              key={d.id}
              style={{
                flex: 1,
                height: future ? 3 : Math.max(3, (d.value / top) * height * staggered(elapsed, i)),
                backgroundColor: future ? C.pressed : d.id === todayId ? C.green : C.text,
              }}
            />
          );
        })}
        {/* The target: a line that stays visible over a Black column and beside it. */}
        <View style={{ position: 'absolute', left: 0, right: 0, top: lineY - 2, height: 4, backgroundColor: C.text, borderTopWidth: 1, borderBottomWidth: 1, borderColor: D.text }} />
      </View>
      <View style={{ flexDirection: 'row', gap: GAP }}>
        {days.map((d) => (
          <Text key={d.id} style={[T.small, { flex: 1, textAlign: 'center' }, d.id === todayId ? { fontFamily: FONT.bodyBold, color: C.text } : null]}>
            {d.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

// Illustrative only: a gentle weight trend (down by default, mirrored to
// rise for someone building muscle) and a rising week count.
const SAMPLE_LINE = [78.4, 78.1, 78.3, 77.8, 77.6, 77.7, 77.2, 76.9];
const SAMPLE_LINE_UP = SAMPLE_LINE.map((v) => 155.3 - v);
const SAMPLE_BARS = [1, 2, 2, 3, 2, 3, 4, 3];
const SAMPLE_WEEKS = ['7w', '6w', '5w', '4w', '3w', '2w', '1w', 'Now'];

/** Which way a sample weight line should lean for this person: up when
    they are building muscle or aiming above their current weight. */
export function sampleWeightTrend(profile: Pick<ProfileV2, 'goal' | 'weight_kg' | 'target_weight_kg'> | null | undefined): 'up' | 'down' {
  if (!profile) return 'down';
  if (profile.goal === 'build_muscle') return 'up';
  return profile.target_weight_kg != null && profile.weight_kg != null && profile.target_weight_kg > profile.weight_kg ? 'up' : 'down';
}

export function Sample({
  kind,
  caption,
  action,
  height = 120,
  trend = 'down',
  onStone,
}: {
  kind: 'line' | 'bars';
  trend?: 'up' | 'down';
  caption: string;
  action?: { label: string; onPress: () => void; variant?: 'primary' | 'secondary' };
  height?: number;
  /** On the Stone ground a quiet button is White. */
  onStone?: boolean;
}) {
  return (
    <View style={{ gap: 16 }}>
      <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ gap: 8 }}>
        {kind === 'line' ? (
          <LineChart values={trend === 'up' ? SAMPLE_LINE_UP : SAMPLE_LINE} height={height} color={C.lineStrong} latest={false} />
        ) : (
          <BarChart values={SAMPLE_BARS} labels={SAMPLE_WEEKS} height={height} tone="sample" />
        )}
        <Text style={T.small}>Sample</Text>
      </View>
      <Text style={T.body}>{caption}</Text>
      {action ? <Button label={action.label} variant={action.variant ?? 'primary'} onPress={action.onPress} style={{ alignSelf: 'flex-start', ...(onStone && action.variant === 'secondary' ? { backgroundColor: C.card } : null) }} /> : null}
    </View>
  );
}
