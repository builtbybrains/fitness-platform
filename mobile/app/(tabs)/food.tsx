/* Food: a Black field with the calories left as the largest thing on the
   screen, one bar of what was eaten split by macro, and the three macros
   against target. Under it the day's meals in order (tick, swipe right to
   tick, or swap for one with similar calories and protein), the next one on
   Green. Then what was really eaten: type it, snap it, or ask for a meal
   from what's at home; food logged off the plan counts and can be removed.
   Pull down to re-read the plan and what was logged. */

import { useCallback, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';

import { C, D, FONT, R, T } from '../../src/design';
import { usePlan } from '../../src/planStore';
import { useFoodLogs } from '../../src/foodLogs';
import { daySummary, type DaySummary, type Macros } from '../../src/stats';
import { Button, IconButton } from '../../src/components/Button';
import { Icon } from '../../src/components/Icon';
import { ProgressBar } from '../../src/components/Bits';
import { Column, TopField } from '../../src/components/TopField';
import { useTween } from '../../src/components/motion';
import { FieldScroll } from '../../src/components/today/FieldScroll';
import { MacroLine, StateBlock } from '../../src/components/training/Controls';
import { dayTitle } from '../../src/components/training/labels';
import { MealSwapSheet } from '../../src/components/food/MealSwapSheet';
import { MealImage } from '../../src/components/food/MealImage';
import { MealRow } from '../../src/components/food/MealRow';
import { Bone, Skeleton } from '../../src/components/Skeleton';
import { usePullRefresh } from '../../src/components/usePullRefresh';
import { OfflineBlock, OfflineNotice } from '../../src/components/OfflineNotice';
import { useAuth } from '../../src/auth';
import { haptic } from '../../src/lib/haptics';

const SOURCE_LABEL: Record<string, string> = { photo: 'From a photo', text: 'Typed', generated: 'Made from what you had', plan: 'Plan meal' };

/* Whites and greys: green is kept for the next meal. */
const MACROS = [
  { key: 'protein', label: 'Protein', color: D.text, kcal: 4 },
  { key: 'carbs', label: 'Carbs', color: D.muted, kcal: 4 },
  { key: 'fat', label: 'Fat', color: D.quiet, kcal: 9 },
] as const;

function MacroBar({ label, value, target, color }: { label: string; value: number; target: number; color: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }} accessible accessibilityLabel={`${label}: ${Math.round(value)} of ${Math.round(target)} grams`}>
      <Text style={{ width: 60, fontFamily: FONT.bodySemi, fontSize: 16, lineHeight: 22, color: D.text }}>{label}</Text>
      <ProgressBar value={target ? value / target : 0} height={12} color={color} track={D.raised} style={{ flex: 1 }} />
      <Text style={{ width: 96, textAlign: 'right', fontFamily: FONT.bodySemi, fontSize: 16, lineHeight: 22, color: D.text, fontVariant: ['tabular-nums'] }}>
        {Math.round(value)}
        <Text style={{ fontFamily: FONT.body, color: D.muted }}> / {Math.round(target)}g</Text>
      </Text>
    </View>
  );
}

/** Calories left, and where the eaten ones came from. */
function DayField({ title, summary, targets }: { title: string; summary: DaySummary; targets: Macros }) {
  const { eaten } = summary;
  const over = eaten.kcal > targets.kcal;
  const shown = Math.round(useTween(Math.abs(targets.kcal - eaten.kcal)));
  const fill = useTween(targets.kcal ? Math.min(1, eaten.kcal / targets.kcal) : 0);
  // Each macro's share of the calories eaten.
  const parts = MACROS.map((m) => eaten[m.key] * m.kcal);
  const sum = parts.reduce((a, b) => a + b, 0);
  const notes = [
    summary.offPlan.kcal > 0 ? `Includes ${summary.offPlan.kcal.toLocaleString()} kcal off your plan.` : null,
    summary.burned > 0 ? `${summary.burned.toLocaleString()} kcal burned in activities.` : null,
  ].filter(Boolean);
  return (
    <TopField tone="black" label={title} right={<PhotoLogButton />}>
      <View style={{ gap: 24, paddingTop: 12 }}>
        <View accessible accessibilityLabel={`${Math.abs(targets.kcal - eaten.kcal).toLocaleString()} calories ${over ? 'over' : 'left'} today. ${eaten.kcal.toLocaleString()} of ${targets.kcal.toLocaleString()} eaten.`}>
          <Text style={{ fontFamily: FONT.display, fontSize: 104, lineHeight: 100, letterSpacing: -5, color: D.text, fontVariant: ['tabular-nums'] }}>{shown.toLocaleString()}</Text>
          <Text style={{ fontFamily: FONT.displaySemi, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: D.text }}>
            {over ? 'calories over' : 'calories left'}
            <Text style={{ fontFamily: FONT.body, fontSize: 16, letterSpacing: 0, color: D.muted }}>
              {'   '}
              {eaten.kcal.toLocaleString()} of {targets.kcal.toLocaleString()} eaten
            </Text>
          </Text>
        </View>
        <View style={{ height: 28, borderRadius: 4, overflow: 'hidden', backgroundColor: D.raised }} importantForAccessibility="no-hide-descendants">
          <View style={{ height: 28, width: `${fill * 100}%`, flexDirection: 'row', gap: 2 }}>
            {sum > 0 ? MACROS.map((m, i) => <View key={m.key} style={{ flex: parts[i] / sum, backgroundColor: m.color }} />) : <View style={{ flex: 1, backgroundColor: D.text }} />}
          </View>
        </View>
        <View style={{ gap: 12 }}>
          {MACROS.map((m) => (
            <MacroBar key={m.key} label={m.label} value={eaten[m.key]} target={targets[m.key]} color={m.color} />
          ))}
        </View>
        {notes.length ? <Text style={[T.meta, { color: D.muted }]}>{notes.join(' ')}</Text> : null}
      </View>
    </TopField>
  );
}

export default function FoodTab() {
  const { days, todayIdx, todayId, targets, activities, sportMinutes, profile, plan, planLoaded, swapMeal, toggleMeal, reload } = usePlan();
  const { session, profileLoaded, profileError } = useAuth();
  const unreachable = !!session && profileLoaded && !profile && !!profileError;
  const food = useFoodLogs(todayId);
  const [swapSlot, setSwapSlot] = useState<string | null>(null);
  const day = days[todayIdx];
  const refreshFood = food.refresh;
  const refreshControl = usePullRefresh(useCallback(() => Promise.all([reload(), refreshFood()]), [reload, refreshFood]));

  const activityToday = useMemo(() => activities.filter((a) => a.day === todayId), [activities, todayId]);
  const summary = useMemo(
    () =>
      day
        ? daySummary({
            day,
            logs: food.logs,
            activityKcal: activityToday.reduce((a, x) => a + x.kcal, 0),
            sportMinutes: sportMinutes[todayId] ?? 0,
            water: { count: 0, target: 0 },
            targets,
          })
        : null,
    [day, food.logs, activityToday, sportMinutes, todayId, targets],
  );

  // Never flash the starter meals: wait for the stored plan and, with an
  // account, the profile that sets the calorie target.
  if (!day || !summary || !planLoaded || (session && !profileLoaded) || unreachable) {
    return (
      <FieldScroll tone="black">
        <TopField tone="black" label={day ? dayTitle(day.index, day.id) : 'Food'} right={unreachable ? undefined : <PhotoLogButton />}>
          <Text style={[T.hero, { color: D.text, paddingTop: 12 }]}>Food</Text>
        </TopField>
        <Column style={{ paddingVertical: 24 }}>
          {unreachable ? <OfflineBlock body="Your meals and what you logged show here as soon as BUILT answers again." /> : <FoodSkeleton />}
        </Column>
      </FieldScroll>
    );
  }

  const swapping = day.meals.find((m) => m.slot === swapSlot) ?? null;
  const original = swapping ? plan.days[day.planIndex]?.meals.find((m) => m.slot === swapping.slot) ?? null : null;
  const mealsDone = day.meals.filter((m) => day.done.meals.includes(m.slot)).length;
  // The next meal to eat is the green row, in its place in the day.
  const next = day.meals.find((m) => !day.done.meals.includes(m.slot)) ?? null;

  function tick(slot: string, eaten: boolean) {
    if (!eaten) haptic.tap();
    void toggleMeal(day.id, slot);
  }

  return (
    <>
      <FieldScroll tone="black" refreshControl={refreshControl}>
        <DayField title={dayTitle(day.index, day.id)} summary={summary} targets={targets} />

        <Column style={{ gap: 36, paddingTop: 24, paddingBottom: 40 }}>
          <OfflineNotice />

          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
              <Text style={T.h2} accessibilityRole="header">
                Today&apos;s meals
              </Text>
              {day.meals.length ? (
                <Text style={T.meta}>
                  {mealsDone} of {day.meals.length} eaten
                </Text>
              ) : null}
            </View>
            {day.meals.length === 0 ? (
              <StateBlock kind="empty" title="No meals planned today" body="Log what you eat below and it counts toward your day." style={{ paddingVertical: 0 }} />
            ) : (
              <View style={{ borderRadius: R.card, overflow: 'hidden', backgroundColor: C.card }}>
                {day.meals.map((m, i) => {
                  const now = m === next;
                  const line = i > 0 && !now && day.meals[i - 1] !== next;
                  return (
                    <View key={m.slot} style={{ borderTopWidth: line ? 1 : 0, borderTopColor: C.line }}>
                      <MealRow
                        meal={m}
                        done={day.done.meals.includes(m.slot)}
                        now={now}
                        background={now ? C.green : C.card}
                        onToggle={() => tick(m.slot, day.done.meals.includes(m.slot))}
                        onSwap={() => setSwapSlot(m.slot)}
                      />
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          <View style={{ gap: 16 }}>
            <View style={{ gap: 2 }}>
              <Text style={T.h2} accessibilityRole="header">
                Ate something else?
              </Text>
              <Text style={T.meta}>
                {food.logs.length ? `${summary.offPlan.kcal.toLocaleString()} kcal logged off your plan today.` : 'A coffee, a snack, a meal out: log it and it counts.'}
              </Text>
            </View>
            {!food.loaded && food.logs.length === 0 ? <StateBlock kind="loading" title="Loading what you logged" style={{ paddingVertical: 0 }} /> : null}
            {food.logs.length ? (
              <View>
                {food.logs.map((log, i) => (
                  <View key={log.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 10, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: C.lineStrong }}>
                    {/* Only meals the coach made can have a picture; food the person typed or snapped never gets an invented one. */}
                    {log.source === 'generated' ? <MealImage label={log.label} items={(log.items ?? []).map((it) => it.name)} size="thumb" /> : null}
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={T.bodyStrong}>{log.label}</Text>
                      <MacroLine m={log} />
                      <Text style={T.meta}>
                        {SOURCE_LABEL[log.source ?? 'photo'] ?? 'Logged'}
                        {log.slot ? `, ${log.slot.toLowerCase()}` : ''}
                        {log.pending ? ', waiting to upload' : ''}
                      </Text>
                    </View>
                    <IconButton icon="trash" variant="bare" onPress={() => void food.remove(log.id)} accessibilityLabel={`Delete ${log.label}`} />
                  </View>
                ))}
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button icon="edit" label="Type it" onPress={() => router.push('/food/log?mode=text')} style={{ flex: 1 }} accessibilityLabel="Log food by typing it" />
              <Button icon="camera" label="Photo" onPress={() => router.push('/food/log?mode=photo')} style={{ flex: 1 }} accessibilityLabel="Log food from a photo" />
            </View>
          </View>

          <Pressable
            onPress={() => router.push('/meals/from-home')}
            accessibilityRole="button"
            accessibilityLabel="Make me a meal from what I have"
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20, borderRadius: R.card, backgroundColor: pressed ? C.raised : C.card })}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={T.h2}>Make me a meal</Text>
              <Text style={T.meta}>Say what&apos;s in the kitchen and get a recipe that fits your day.</Text>
            </View>
            <Icon name="arrowRight" size={24} color={C.text} />
          </Pressable>
        </Column>
      </FieldScroll>

      <MealSwapSheet
        visible={swapSlot != null}
        onClose={() => setSwapSlot(null)}
        meal={swapping}
        original={original}
        profile={profile}
        onPick={(meal) => (swapping ? swapMeal(day.id, swapping.slot, meal) : Promise.resolve())}
      />
    </>
  );
}

/** Food while it loads: the day's meals as rows. */
function FoodSkeleton() {
  return (
    <Skeleton label="Loading today's meals" style={{ gap: 12 }}>
      <Bone width="50%" height={28} />
      {[88, 88, 120, 88].map((h, i) => (
        <Bone key={i} height={h} radius={R.card} />
      ))}
    </Skeleton>
  );
}

/** Snap a meal straight from the field. */
function PhotoLogButton() {
  return <IconButton icon="camera" size={48} onBlack onPress={() => router.push('/food/log?mode=photo')} accessibilityLabel="Log food from a photo" />;
}
