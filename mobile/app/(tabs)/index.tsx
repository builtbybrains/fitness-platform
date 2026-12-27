/* Today: what is left of the day, in the order it gets done. A full-bleed
   field leads: green while the session is still to do, black once it is
   done (the workout, or 30 minutes of sport), white on a rest day. It holds
   the session's name, its facts, the week as seven blocks and the one
   button. Under it on Stone: the calories left and the next meal to tick,
   a check-in when one is due, water, the coach's line on Black, then the
   day's activities. Every control saves at once (to the account, or to
   this device). */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { C, FONT, R, T } from '../../src/design';
import { type Tone, TONE } from '../../src/components/Block';
import { BuiltMark } from '../../src/components/BuiltLogo';
import { useTween } from '../../src/components/motion';
import { Bone, Skeleton } from '../../src/components/Skeleton';
import { usePullRefresh } from '../../src/components/usePullRefresh';
import { CoachNote } from '../../src/components/today/CoachNote';
import { Streak } from '../../src/components/today/Streak';
import { FieldScroll, FitTitle } from '../../src/components/today/FieldScroll';
import { Column, TopField } from '../../src/components/TopField';
import { Water } from '../../src/components/today/Water';
import { WeekBlocks } from '../../src/components/today/WeekBlocks';
import { Icon } from '../../src/components/Icon';
import { Button } from '../../src/components/Button';
import { ProgressBar } from '../../src/components/Bits';
import { MealRow } from '../../src/components/food/MealRow';
import { useCheckinsDue } from '../../src/components/profile/CheckinDue';
import { dayTitle, plural } from '../../src/components/training/labels';
import { usePlan } from '../../src/planStore';
import { DoneMap, kindOn, setsOf, type StreakSchedule, WeekDay } from '../../src/planData';
import { useWater } from '../../src/useWater';
import { useFoodLogs } from '../../src/foodLogs';
import { useAuth } from '../../src/auth';
import { daySummary, type DaySummary, type Macros } from '../../src/stats';
import { countsAsSport, isTrainedDay, type MinutesByDay, sportCounts } from '../../src/streak';
import { ActivityRows, activityName } from '../../src/components/training/ActivityRows';
import { getHealthDays } from '../../src/api/health';
import { healthPlatform } from '../../src/api/device/health';
import type { DailyNoteSummary } from '../../src/api/coach';
import { haptic } from '../../src/lib/haptics';
import { addDays } from '../../src/lib/dates';
import type { Activity, HealthDaily } from '../../src/types';

/** The field: today's session, the week and the one button. */
function SessionField({ day, days, today, streak, sportToday }: { day: WeekDay; days: WeekDay[]; today: string; streak: number; sportToday: string }) {
  const router = useRouter();
  const w = day.session.kind === 'workout' ? day.session : null;
  const bySport = !day.done.workout && sportCounts(day.sportMinutes);
  const tone: Tone = isTrainedDay(day.done, day.sportMinutes) ? 'black' : w ? 'green' : 'white';
  const { ink, soft } = TONE[tone];
  const s = setsOf(day);

  let facts: string;
  if (!w) facts = bySport ? `Counted today: ${sportToday}.` : day.session.kind === 'rest' ? day.session.note : '';
  else if (day.done.workout) facts = `Done today. ${w.minutes} min, ${plural(w.exercises.length, 'exercise')}.`;
  else if (bySport) facts = `Counted today: ${sportToday}. This workout stays open if you want it.`;
  else facts = `${w.minutes} min, ${plural(w.exercises.length, 'exercise')}, ${s.done ? `${s.done} of ${s.total} sets done` : `${s.total} sets`}${day.moved ? '. Moved here this week' : ''}`;

  const label = !w ? 'See the plan' : day.done.workout ? 'View workout' : s.done > 0 ? 'Keep going' : 'Start workout';
  const a11y = !w ? 'See the plan' : day.done.workout ? `${w.focus}, done. Review it.` : s.done > 0 ? `Continue ${w.focus}` : `Start ${w.focus}`;

  return (
    <TopField tone={tone} style={{ gap: 24 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: R.tile, backgroundColor: tone === 'black' ? TONE.black.well : C.text, alignItems: 'center', justifyContent: 'center' }}>
          <BuiltMark size={18} />
        </View>
        <Text style={{ flex: 1, fontFamily: FONT.bodySemi, fontSize: 16, lineHeight: 22, color: ink }}>{dayTitle(day.index, day.id)}</Text>
        <Streak count={streak} color={ink} onPress={() => router.push('/(tabs)/progress')} />
      </View>

      <View style={{ gap: 12 }}>
        <FitTitle text={w ? w.focus : 'Rest day'} color={ink} />
        {facts ? <Text style={{ fontFamily: FONT.bodyMedium, fontSize: 16, lineHeight: 23, color: tone === 'green' ? ink : soft }}>{facts}</Text> : null}
      </View>

      <WeekBlocks days={days} today={today} tone={tone} />

      <Button
        variant={tone === 'black' ? 'green' : 'primary'}
        label={label}
        accessibilityLabel={a11y}
        onPress={() => (w ? router.push(`/workout/${day.id}`) : router.push('/(tabs)/plan'))}
      />
    </TopField>
  );
}

function Figure({ label, value, target }: { label: string; value: number; target: number }) {
  return (
    <View style={{ flex: 1 }} accessible accessibilityLabel={`${label}: ${Math.round(value)} of ${Math.round(target)} grams`}>
      <Text style={{ fontFamily: FONT.displaySemi, fontSize: 18, lineHeight: 24, letterSpacing: -0.3, color: C.text }}>
        {Math.round(value)}
        <Text style={[T.meta, { letterSpacing: 0 }]}> / {Math.round(target)}g</Text>
      </Text>
      <Text style={T.meta}>{label}</Text>
    </View>
  );
}

/** Food left today; the whole block opens Food. The next meal sits under
    it as a row to tick. */
function FoodToday({ day, summary, targets, loggedCount }: { day: WeekDay; summary: DaySummary; targets: Macros; loggedCount: number }) {
  const router = useRouter();
  const { toggleMeal } = usePlan();
  const eaten = summary.eaten.kcal;
  const over = eaten > targets.kcal;
  const shown = Math.round(useTween(over ? eaten - targets.kcal : summary.kcalLeft));
  const next = day.meals.find((m) => !day.done.meals.includes(m.slot));
  const eat = () => {
    if (!next) return;
    haptic.tap();
    void toggleMeal(day.id, next.slot);
  };
  return (
    <View style={{ gap: 20 }}>
      <Pressable
        onPress={() => router.push('/(tabs)/food')}
        accessibilityRole="button"
        accessibilityLabel={`${Math.abs(targets.kcal - eaten).toLocaleString()} calories ${over ? 'over' : 'left'} today, ${eaten.toLocaleString()} of ${targets.kcal.toLocaleString()} eaten. Open Food.`}
        style={({ pressed }) => ({ gap: 14, opacity: pressed ? 0.7 : 1 })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
          <Text style={T.number}>{shown.toLocaleString()}</Text>
          <View style={{ flex: 1, paddingBottom: 6 }}>
            <Text style={T.bodyStrong}>{over ? 'calories over' : 'calories left'}</Text>
            <Text style={T.meta}>
              {eaten.toLocaleString()} of {targets.kcal.toLocaleString()} eaten
            </Text>
          </View>
          <View style={{ paddingBottom: 12 }}>
            <Icon name="chevronRight" size={22} color={C.text} />
          </View>
        </View>
        <ProgressBar value={targets.kcal ? eaten / targets.kcal : 0} height={16} color={C.text} track={C.card} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Figure label="Protein" value={summary.eaten.protein} target={targets.protein} />
          <Figure label="Carbs" value={summary.eaten.carbs} target={targets.carbs} />
          <Figure label="Fat" value={summary.eaten.fat} target={targets.fat} />
        </View>
        {summary.offPlan.kcal > 0 ? (
          <Text style={T.meta}>
            Includes {summary.offPlan.kcal.toLocaleString()} kcal from {plural(loggedCount, 'thing')} you logged.
          </Text>
        ) : null}
      </Pressable>

      {next ? (
        <View style={{ borderRadius: R.card, overflow: 'hidden' }}>
          <MealRow key={next.slot} meal={next} done={false} now onToggle={eat} />
        </View>
      ) : day.meals.length ? (
        <Text style={T.body}>Every planned meal is eaten.</Text>
      ) : null}
    </View>
  );
}

/** The check-in that is due, as one row. Nothing when none is. */
function CheckinRow() {
  const router = useRouter();
  const { next, loading } = useCheckinsDue();
  if (loading || !next) return null;
  const monthly = next === 'monthly';
  return (
    <Pressable
      onPress={() => router.push(monthly ? '/checkin/monthly' : '/checkin/weekly')}
      accessibilityRole="button"
      accessibilityLabel={monthly ? 'Monthly check-in due. Start it.' : 'Weekly weigh-in due. Log your weight.'}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: R.card, paddingHorizontal: 20, paddingVertical: 18, backgroundColor: pressed ? C.pressed : C.surface })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={T.h3}>{monthly ? 'Monthly check-in due' : 'Weekly weigh-in due'}</Text>
        <Text style={T.meta}>{monthly ? 'Ten minutes. Your coach updates your plan from it.' : "Log this week's weight. It takes a few seconds."}</Text>
      </View>
      <Icon name="arrowRight" size={22} color={C.text} />
    </Pressable>
  );
}

function ActivityToday({ list, health, onRemove }: { list: Activity[]; health: HealthDaily | null; onRemove: (id: string) => void }) {
  const router = useRouter();
  const kcal = list.reduce((a, x) => a + x.kcal, 0);
  const fromHealth = health && (health.steps != null || health.active_kcal != null) ? `${(health.steps ?? 0).toLocaleString()} steps and ${(health.active_kcal ?? 0).toLocaleString()} active kcal from your health app.` : null;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 2 }}>
        <Text style={T.h2} accessibilityRole="header">
          Activity
        </Text>
        <Text style={T.meta}>{list.length ? `${kcal.toLocaleString()} kcal burned today.` : "A walk, a match, a swim: log it. 30 minutes of sport counts as the day's workout."}</Text>
        {fromHealth ? <Text style={T.meta}>{fromHealth}</Text> : null}
      </View>
      {list.length ? <ActivityRows list={list} onRemove={onRemove} /> : null}
      <Button variant="secondary" icon="plus" label="Log an activity" onPress={() => router.push('/activity/log')} />
    </View>
  );
}

/** Today while the day loads: the same blocks in the same places. */
function TodaySkeleton() {
  return (
    <FieldScroll tone="stone">
      <TopField tone="stone">
        <Skeleton label="Loading your day" style={{ gap: 24 }}>
          <Bone width={44} height={44} />
          <View style={{ gap: 8 }}>
            <Bone width="80%" height={50} />
            <Bone width="55%" height={50} />
          </View>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <Bone key={i} height={68} style={{ flex: 1 }} />
            ))}
          </View>
          <Bone height={56} />
          <Bone width="45%" height={64} style={{ marginTop: 24 }} />
          <Bone height={16} radius={2} />
          <Bone height={120} radius={R.card} />
        </Skeleton>
      </TopField>
    </FieldScroll>
  );
}

function syncLine(state: 'local' | 'offline' | 'synced'): string {
  if (state === 'local') return 'Saved on this device';
  if (state === 'offline') return "Offline. Changes are saved here and upload when you're back online.";
  return 'Synced to your account';
}

/** What the coach's daily note is written from (see api/coach dailyNote). */
function noteSummary(p: {
  day: WeekDay;
  yesterday: WeekDay | undefined;
  history: DoneMap;
  sport: MinutesByDay;
  sportToday: string;
  schedule: StreakSchedule;
  streak: number;
  today: string;
}): DailyNoteSummary {
  let done7 = 0;
  let planned7 = 0;
  for (let i = 0; i < 7; i++) {
    const id = addDays(p.today, -i);
    const done = isTrainedDay(p.history[id], p.sport[id]);
    if (done) done7++;
    if (done || kindOn(p.schedule, id) === 'workout') planned7++;
  }
  const w = p.day.session.kind === 'workout' ? p.day.session : null;
  const y = p.yesterday;
  return {
    day: w ? 'workout' : 'rest',
    focus: w?.focus,
    minutes: w?.minutes,
    workoutDone: p.day.done.workout,
    sportToday: sportCounts(p.day.sportMinutes) ? p.sportToday : undefined,
    done7,
    planned7,
    streak: p.streak,
    mealsYesterday: y ? { eaten: y.meals.filter((m) => y.done.meals.includes(m.slot)).length, planned: y.meals.length } : null,
  };
}

export default function TodayTab() {
  const { days, todayIdx, todayId, syncState, streak, targets, activities, sportMinutes, removeActivity, profile, history, historyLoaded, planLoaded, schedule, reload } = usePlan();
  const { userId } = useAuth();
  const water = useWater();
  const food = useFoodLogs(todayId);
  const [health, setHealth] = useState<HealthDaily | null>(null);
  const day = days[todayIdx];

  const healthOn = Platform.OS !== 'web' && !!healthPlatform() && !!profile?.health_sync?.enabled;
  useEffect(() => {
    if (!healthOn || !userId) {
      setHealth(null);
      return;
    }
    let alive = true;
    getHealthDays(userId, todayId, todayId)
      .then((rows) => alive && setHealth(rows[0] ?? null))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [healthOn, userId, todayId]);

  const todaysActivities = useMemo(() => activities.filter((a) => a.day === todayId), [activities, todayId]);
  const summary = useMemo(
    () =>
      day
        ? daySummary({
            day,
            logs: food.logs,
            activityKcal: todaysActivities.reduce((a, x) => a + x.kcal, 0),
            sportMinutes: sportMinutes[todayId] ?? 0,
            water: { count: water.count, target: water.target },
            targets,
          })
        : null,
    [day, food.logs, todaysActivities, sportMinutes, todayId, water.count, water.target, targets],
  );
  const sportToday = todaysActivities.filter((a) => countsAsSport(a.kind)).map((a) => `${activityName(a).toLowerCase()} ${a.minutes} min`).join(', ');
  const note = useMemo(
    () => (day ? noteSummary({ day, yesterday: days[todayIdx - 1], history, sport: sportMinutes, sportToday, schedule, streak, today: todayId }) : null),
    [day, days, todayIdx, history, sportMinutes, sportToday, schedule, streak, todayId],
  );

  // Pull to refresh: the plan, history and activities, today's food and water.
  const refreshFood = food.refresh;
  const refreshWater = water.refresh;
  const refreshControl = usePullRefresh(useCallback(() => Promise.all([reload(), refreshFood(), refreshWater()]), [reload, refreshFood, refreshWater]));

  // Never flash the starter plan: the day's shape holds until the stored plan is in.
  if (!day || !summary || !note || !planLoaded) return <TodaySkeleton />;

  const tone: Tone = isTrainedDay(day.done, day.sportMinutes) ? 'black' : day.session.kind === 'workout' ? 'green' : 'white';

  return (
    <FieldScroll tone={tone} refreshControl={refreshControl}>
      <SessionField day={day} days={days} today={todayId} streak={streak} sportToday={sportToday} />

      <Column style={{ gap: 32, paddingTop: 24, paddingBottom: 32 }}>
        <FoodToday day={day} summary={summary} targets={targets} loggedCount={food.logs.length} />
        <CheckinRow />
        <Water water={water} />
      </Column>

      <CoachNote today={todayId} summary={note} ready={planLoaded && historyLoaded} />

      <Column style={{ gap: 24, paddingVertical: 32 }}>
        <ActivityToday list={todaysActivities} health={health} onRemove={(id) => void removeActivity(id)} />
        <Text style={T.small}>{syncLine(syncState)}</Text>
      </Column>
    </FieldScroll>
  );
}
