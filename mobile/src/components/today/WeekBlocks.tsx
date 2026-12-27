/* The week as seven blocks, Monday to Sunday. Black is done (a green tick),
   white is still ahead, an outline with a
   bar is a day not logged, a quiet block is rest, and today carries a thick
   frame in the field's ink. Each block opens that day's workout; a rest day
   opens the plan. States come from lib/weekStrip. */

import { useMemo } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';

import { C, D, FONT, R } from '../../design';
import { type StripDay, type StripInput, weekCounts, weekStrip } from '../../lib/weekStrip';
import { type Tone, TONE } from '../Block';
import { Icon } from '../Icon';
import { plural } from '../training/labels';

function look(day: StripDay, tone: Tone): { bg: string; ink: string; frame: string } {
  const field = TONE[tone];
  const todayFrame = day.isToday ? field.ink : 'transparent';
  if (day.state === 'done') {
    // On the black field a done day steps up to Carbon, and today is green.
    if (tone === 'black') return day.isToday ? { bg: C.green, ink: C.onGreen, frame: C.green } : { bg: D.raised, ink: D.text, frame: 'transparent' };
    return { bg: C.text, ink: D.text, frame: 'transparent' };
  }
  if (day.state === 'rest') return { bg: tone === 'black' ? D.card : field.well, ink: field.soft, frame: todayFrame };
  if (day.isToday) return { bg: C.green, ink: C.onGreen, frame: field.ink };
  if (day.state === 'missed') return { bg: 'transparent', ink: field.soft, frame: field.soft };
  return { bg: C.card, ink: C.text, frame: tone === 'white' ? C.lineStrong : 'transparent' };
}

export function WeekBlocks({ days, today, tone }: { days: readonly StripInput[]; today: string; tone: Tone }) {
  const { width } = useWindowDimensions();
  const strip = useMemo(() => weekStrip(days, today), [days, today]);
  const { done, planned } = weekCounts(strip);
  return (
    <View accessibilityLabel={planned ? `This week: ${done} of ${plural(planned, 'workout')} done` : 'This week: rest'} style={{ flexDirection: 'row', gap: width < 390 ? 2 : 4 }}>
      {strip.map((d) => {
        const { bg, ink, frame } = look(d, tone);
        const rest = d.state === 'rest';
        return (
          <Pressable
            key={d.id}
            onPress={() => (rest ? router.push('/(tabs)/plan') : router.push(`/workout/${d.id}`))}
            accessibilityRole="button"
            accessibilityLabel={d.label}
            accessibilityHint={rest ? 'Opens your plan' : 'Opens the workout'}
            style={({ pressed }) => ({
              flex: 1,
              height: 68,
              paddingVertical: 8,
              borderRadius: R.tile,
              backgroundColor: bg,
              borderWidth: 3,
              borderColor: frame,
              alignItems: 'center',
              justifyContent: 'space-between',
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Text style={{ fontFamily: FONT.bodySemi, fontSize: 14, lineHeight: 18, color: ink }}>{d.letter}</Text>
            <View style={{ height: 24, justifyContent: 'center' }}>
              {d.state === 'done' ? (
                <Icon name="check" size={20} color={bg === C.green ? ink : D.green} strokeWidth={3} />
              ) : d.state === 'missed' ? (
                <View style={{ width: 14, height: 3, backgroundColor: ink }} />
              ) : (
                <Text style={{ fontFamily: rest ? FONT.bodyMedium : FONT.display, fontSize: 18, lineHeight: 24, letterSpacing: -0.4, color: ink }}>{Number(d.id.slice(8))}</Text>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
