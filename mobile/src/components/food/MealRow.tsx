/* A planned meal as one row, shared by Today and Food: tick it eaten (tap,
   or swipe right), see its slot, name and macros, and swap it where that is
   offered. `now` sets it as the one to eat next. A picture shows only when
   the meal really has one. */

import { Pressable, Text, View } from 'react-native';

import { C, FONT, T } from '../../design';
import type { DayMeal } from '../../planData';
import { CheckBox } from '../Bits';
import { IconButton } from '../Button';
import { SwipeRow } from '../SwipeRow';
import { MealImage } from './MealImage';

export function MealRow({
  meal,
  done,
  now,
  background = C.card,
  onToggle,
  onSwap,
}: {
  meal: DayMeal;
  done: boolean;
  now?: boolean;
  background?: string;
  onToggle: () => void;
  onSwap?: () => void;
}) {
  return (
    // Tap to tick or untick; swipe right to tick a meal not eaten yet.
    <SwipeRow label="Eaten" enabled={!done} onCommit={onToggle} background={background} radius={0}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: onSwap ? 4 : 16 }}>
        <Pressable
          onPress={onToggle}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done }}
          aria-checked={done}
          accessibilityLabel={`${now ? 'Next, ' : ''}${meal.slot}: ${meal.label}. ${meal.kcal} kcal, ${meal.protein} grams protein, ${meal.carbs} grams carbs, ${meal.fat} grams fat`}
          style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingLeft: 16, paddingRight: 4, paddingVertical: now ? 20 : 14, opacity: pressed ? 0.7 : 1 })}
        >
          <View style={{ paddingTop: now ? 2 : 0 }}>
            <CheckBox checked={done} size={28} />
          </View>
          <View style={{ flex: 1, gap: now ? 6 : 2 }}>
            <Text style={[T.meta, { fontFamily: FONT.bodyMedium, color: now ? C.text : C.muted }]}>
              {now ? `Next: ${meal.slot.toLowerCase()}` : meal.slot}
              {meal.swapped ? ', swapped' : ''}, <Text style={{ fontFamily: FONT.bodyBold, color: C.text }}>{meal.kcal} kcal</Text>
            </Text>
            <Text style={now ? T.h2 : [T.bodyStrong, done ? { color: C.muted } : null]}>{meal.label}</Text>
            <Text style={[T.meta, now ? { color: C.text } : null]}>{`${Math.round(meal.protein)}g\u00A0protein, ${Math.round(meal.carbs)}g\u00A0carbs, ${Math.round(meal.fat)}g\u00A0fat`}</Text>
          </View>
          <MealImage label={meal.label} items={meal.items} size="thumb" />
        </Pressable>
        {onSwap ? <IconButton icon="swap" variant="bare" onPress={onSwap} accessibilityLabel={`Swap ${meal.slot.toLowerCase()}`} /> : null}
      </View>
    </SwipeRow>
  );
}
