/* Progress: the last eight weeks from real history. A Black field holds the
   workout streak as the largest thing on the screen, with the best streak
   and this week beside it. Under it each question gets its own full-width
   band, alternating Stone and White: which days, how many workouts a week,
   food, weight, activities, milestones. No cards.
   Each band has its own loading and empty state; a trend with no data yet
   shows a grey sample of what is coming. The calendar eases in on the
   first open of the day only. Opened from Today and Profile. */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { C, D, FONT, screen, T } from '../../src/design';
import { LineChart } from '../../src/components/LineChart';
import { BarChart } from '../../src/components/BarChart';
import { Button } from '../../src/components/Button';
import { goBack } from '../../src/components/training/BackHeader';
import { Meter, StateBlock } from '../../src/components/training/Controls';
import { Bars, DayColumns, Sample, sampleWeightTrend, WeeksCalendar } from '../../src/components/progress/Charts';
import { Milestones } from '../../src/components/progress/Milestones';
import { Band, Column, TopField } from '../../src/components/TopField';
import { FadeIn } from '../../src/components/FadeIn';
import { Bone, Skeleton } from '../../src/components/Skeleton';
import { DAY_SHORT, plural } from '../../src/components/training/labels';
import { usePlan } from '../../src/planStore';
import { OfflineBlock, OfflineNotice } from '../../src/components/OfflineNotice';
import { useAuth } from '../../src/auth';
import { fetchWeights, WeightEntry } from '../../src/data';
import { fetchFoodRange, FoodLog } from '../../src/foodLogs';
import { activityByKind, activityTotals, addMacros, averageMacros, bestStreak as bestStreakIn, Macros, streakHistory, trainingCalendar, weeklyActivity, weeklyHistory, ZERO_MACROS } from '../../src/stats';
import { weekCounts, weekStrip } from '../../src/lib/weekStrip';
import { activityDef } from '../../src/data/activities';
import { addDays, parseDay } from '../../src/lib/dates';
import { milestones } from '../../src/lib/milestones';
import { listCheckins } from '../../src/api/checkins';

/** The day the sections last eased in: they play once a day, not on every visit. */
let enteredOn: string | null = null;

function shortLabel(label: string): string {
  if (label === 'This wk') return 'Now';
  if (label === 'Last wk') return '1w';
  return label.replace(' ago', '');
}

function shortDate(id: string): string {
  return parseDay(id).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function Title({ title, detail }: { title: string; detail?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={T.h2} accessibilityRole="header">
        {title}
      </Text>
      {detail ? <Text style={T.meta}>{detail}</Text> : null}
    </View>
  );
}

const STREAK = { fontFamily: FONT.display, fontSize: 168, lineHeight: 150, letterSpacing: -10, color: D.text, fontVariant: ['tabular-nums' as const] };

/** Two facts beside the streak, as plain text. */
function Fact({ value, label, spoken }: { value: string; label: string; spoken: string }) {
  return (
    <View accessible accessibilityLabel={spoken}>
      <Text style={[T.h2, { color: D.text }]}>{value}</Text>
      <Text style={[T.meta, { color: D.muted }]}>{label}</Text>
    </View>
  );
}

const back = () => goBack('/(tabs)');

/** While the history loads: the number, then the calendar and a chart. */
function ProgressSkeleton() {
  return (
    <Skeleton label="Loading your training history">
      <Column style={{ paddingVertical: 32, gap: 48 }}>
        <View style={{ gap: 4 }}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((r) => (
            <Bone key={r} height={34} radius={0} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 150 }}>
          {[40, 70, 55, 90, 60, 100, 75, 85].map((h, i) => (
            <Bone key={i} height={h} radius={0} style={{ flex: 1 }} />
          ))}
        </View>
      </Column>
    </Skeleton>
  );
}

export default function ProgressTab() {
  const { history, schedule, historyLoaded, historyOffline, reload, todayId, todayIdx, days, weekStart, activities, activitiesLoaded, sportMinutes, targets, syncState } = usePlan();
  const { userId, profile, session, profileLoaded, profileError } = useAuth();
  const [reloadKey, setReloadKey] = useState(0);
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [weightsLoaded, setWeightsLoaded] = useState(false);
  const [foodLogs, setFoodLogs] = useState<FoodLog[]>([]);
  const [foodLoaded, setFoodLoaded] = useState(false);
  const [checkinDays, setCheckinDays] = useState<string[]>([]);
  const [checkinsLoaded, setCheckinsLoaded] = useState(false);
  const [play] = useState(() => enteredOn !== todayId);
  useEffect(() => {
    enteredOn = todayId;
  }, [todayId]);

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      let alive = true;
      fetchWeights(userId).then(({ entries }) => {
        if (!alive) return;
        if (entries) setWeights(entries);
        setWeightsLoaded(true);
      });
      fetchFoodRange(userId, weekStart, todayId)
        .then(({ logs }) => alive && setFoodLogs(logs))
        .finally(() => alive && setFoodLoaded(true));
      listCheckins(userId, undefined, 120)
        .then((list) => alive && setCheckinDays(list.map((c) => c.day)))
        .catch(() => undefined)
        .finally(() => alive && setCheckinsLoaded(true));
      return () => {
        alive = false;
      };
    }, [userId, weekStart, todayId, reloadKey]),
  );
  const retry = useCallback(async () => {
    setReloadKey((k) => k + 1);
    await reload();
  }, [reload]);
  useEffect(() => setFoodLoaded(false), [weekStart]);

  const now = useMemo(() => parseDay(todayId), [todayId]);
  // Sport of 30 minutes or more counts as a trained day (streak.isTrainedDay).
  const weeks = useMemo(() => weeklyHistory(history, 8, now, schedule, sportMinutes), [history, schedule, now, sportMinutes]);
  const streaks = useMemo(() => streakHistory(history, 8, now, schedule, sportMinutes), [history, schedule, now, sportMinutes]);
  const since = profile?.onboarding_done_at?.slice(0, 10) ?? null;
  const calendar = useMemo(
    () => trainingCalendar(history, schedule, 8, now, since && Object.keys(history).every((d) => d >= since) ? since : null, sportMinutes),
    [history, schedule, now, since, sportMinutes],
  );
  const anyWorkout = weeks.some((w) => w.workoutsDone > 0);
  const currentStreak = streaks.length ? streaks[streaks.length - 1] : 0;
  // Every day of the window, not just each week's Sunday, so a streak that
  // peaked midweek still counts.
  const bestStreak = useMemo(() => bestStreakIn(history, 8, now, schedule, sportMinutes), [history, now, schedule, sportMinutes]);
  // The plan's whole week, counted the way Today's week strip counts it.
  const week = useMemo(() => weekCounts(weekStrip(days, todayId)), [days, todayId]);
  const today = days[todayIdx];

  const fourWeeksFrom = addDays(weekStart, -21);
  const byKind = useMemo(() => activityByKind(activities, fourWeeksFrom, todayId), [activities, fourWeeksFrom, todayId]);
  const actWeeks = useMemo(() => weeklyActivity(activities, 8, now), [activities, now]);
  const actThisWeek = useMemo(() => activityTotals(activities, weekStart, todayId), [activities, weekStart, todayId]);

  const foodDays = useMemo(
    () =>
      days.map((d) => {
        if (d.id > todayId) return { id: d.id, totals: { ...ZERO_MACROS } };
        let t: Macros = { ...ZERO_MACROS };
        for (const m of d.meals) if (d.done.meals.includes(m.slot)) t = addMacros(t, m);
        for (const l of foodLogs) if (l.day === d.id) t = addMacros(t, l);
        return { id: d.id, totals: t };
      }),
    [days, foodLogs, todayId],
  );
  const macroAvg = useMemo(() => averageMacros(foodDays.filter((d) => d.id <= todayId).map((d) => d.totals)), [foodDays, todayId]);

  const badges = useMemo(() => milestones({ history, schedule, todayId, checkinDays, sport: sportMinutes }), [history, schedule, todayId, checkinDays, sportMinutes]);

  const latest = weights.length ? weights[weights.length - 1] : null;
  const first = weights.length ? weights[0] : null;
  const delta = latest && first ? Math.round((latest.kg - first.kg) * 10) / 10 : 0;

  // Never show zeros for history we couldn't read: wait for it, or say the
  // server can't be reached when this device has no saved copy either.
  const waiting = !historyLoaded || (!!session && !profileLoaded);
  const unreachable = (!!session && profileLoaded && !profile && !!profileError) || (historyLoaded && historyOffline && Object.keys(history).length === 0);
  if (waiting || unreachable) {
    return (
      <View style={screen}>
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
          <TopField tone="black" label="Progress" onBack={back} style={{ gap: 20 }}>
            {unreachable ? null : <Bone tone="black" width={150} height={118} />}
          </TopField>
          {unreachable ? (
            <Column style={{ paddingTop: 32 }}>
              <OfflineBlock body="Your streak, workouts and weight trend show here as soon as BUILT answers again. Nothing you logged is lost." onRetry={retry} />
            </Column>
          ) : (
            <ProgressSkeleton />
          )}
        </ScrollView>
      </View>
    );
  }

  const toStart = today?.session.kind === 'workout' && !today.done.workout;

  return (
    <View style={screen}>
      <ScrollView>
        <TopField tone="black" label="Progress" onBack={back} style={{ gap: 12, paddingBottom: 32 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', columnGap: 28, rowGap: 20 }}>
            <View accessible accessibilityLabel={`Workout streak ${currentStreak}`} style={{ gap: 6 }}>
              <Text style={[STREAK, currentStreak > 99 ? { fontSize: 128, lineHeight: 118 } : null]}>{currentStreak}</Text>
              <Text style={[T.h3, { color: D.text }]}>{currentStreak === 1 ? 'workout in your streak' : 'workouts in a row'}</Text>
            </View>
            <View style={{ gap: 14 }}>
              <Fact value={`${bestStreak}`} label="best streak in 8 weeks" spoken={`Best streak in 8 weeks: ${bestStreak}`} />
              {/* Counted like Today's week strip: done of every workout in the plan's week. */}
              <Fact value={`${week.done} of ${week.planned}`} label="done this week" spoken={`${week.done} of ${plural(week.planned, 'workout')} done this week`} />
            </View>
          </View>
        </TopField>

        {syncState === 'offline' ? (
          <Column style={{ paddingTop: 20 }}>
            <OfflineNotice text="Can't reach BUILT. Showing your last saved progress." onRetry={retry} />
          </Column>
        ) : null}

        <Band tone="stone">
          <Title title="Your last 8 weeks" />
          <FadeIn play={play}>
            <WeeksCalendar rows={calendar} />
          </FadeIn>
          {!anyWorkout ? (
            <View style={{ gap: 16 }}>
              <Text style={T.body}>No workouts yet. Finish one and the calendar starts to fill.</Text>
              <Button label={toStart ? "Start today's workout" : 'Open your plan'} onPress={() => (toStart ? router.push(`/workout/${today.id}`) : router.push('/(tabs)/plan'))} />
            </View>
          ) : null}
        </Band>

        <Band tone="white">
          <Title title="Workouts per week" detail={anyWorkout ? '1w is last week. This week is green.' : undefined} />
          {anyWorkout ? (
            <BarChart
              values={weeks.map((w) => w.workoutsDone)}
              labels={weeks.map((w) => shortLabel(w.label))}
              height={200}
              accessibilityLabel={`Workouts per week, oldest first: ${weeks.map((w) => w.workoutsDone).join(', ')}`}
            />
          ) : (
            <Sample kind="bars" height={150} caption="Your weeks fill in here after your first workout." />
          )}
        </Band>

        <Band tone="stone">
          {!foodLoaded || !historyLoaded ? (
            <>
              <Title title="Food this week" />
              <StateBlock kind="loading" title="Loading this week's food" />
            </>
          ) : macroAvg.days === 0 ? (
            <>
              <Title title="Food this week" detail="Nothing logged yet. Tick meals in Food or log what you eat, and your week shows up here." />
              <Button variant="secondary" label="Open Food" onPress={() => router.push('/(tabs)/food')} style={{ alignSelf: 'flex-start', backgroundColor: C.card }} />
            </>
          ) : (
            <>
              <Title title="Food this week" />
              <View>
                <Text style={T.hero}>{macroAvg.avg.kcal.toLocaleString()}</Text>
                <Text style={[T.body, { marginTop: 4 }]}>
                  kcal a day on average, over {plural(macroAvg.days, 'logged day')}. The line is your {targets.kcal.toLocaleString()} target.
                </Text>
              </View>
              <DayColumns days={foodDays.map((d, i) => ({ id: d.id, label: DAY_SHORT[i], value: d.totals.kcal }))} target={targets.kcal} todayId={todayId} />
              <View style={{ flexDirection: 'row', gap: 16, paddingTop: 4 }}>
                <Meter label="Protein" value={macroAvg.avg.protein} target={targets.protein} unit="g" />
                <Meter label="Carbs" value={macroAvg.avg.carbs} target={targets.carbs} unit="g" />
                <Meter label="Fat" value={macroAvg.avg.fat} target={targets.fat} unit="g" />
              </View>
            </>
          )}
        </Band>

        <Band tone="white">
          <Title title="Weight" />
          {!weightsLoaded ? (
            <StateBlock kind="loading" title="Loading your weight" />
          ) : weights.length >= 2 && latest && first ? (
            <>
              <View>
                <Text style={T.hero}>{latest.kg.toFixed(1)} kg</Text>
                <Text style={[T.body, { marginTop: 4 }]}>
                  {delta === 0 ? `The same as on ${shortDate(first.date)}.` : `${Math.abs(delta).toFixed(1)} kg ${delta > 0 ? 'up' : 'down'} since ${shortDate(first.date)}.`} Last weighed {shortDate(latest.date)}.
                </Text>
              </View>
              <LineChart values={weights.map((w) => w.kg)} height={150} accessibilityLabel={`Weight trend from ${first.kg} to ${latest.kg} kilograms`} />
              <Button variant="secondary" label="Log your weight" onPress={() => router.push('/checkin/weekly')} style={{ alignSelf: 'flex-start' }} />
            </>
          ) : (
            <Sample
              kind="line"
              trend={sampleWeightTrend(profile)}
              caption={latest ? `Latest: ${latest.kg.toFixed(1)} kg on ${shortDate(latest.date)}. One more weigh-in and your trend appears here.` : 'Your trend appears here once you weigh in.'}
              action={{
                label: latest ? 'Log your weight' : 'Log your first weigh-in',
                onPress: () => router.push('/checkin/weekly'),
                // The calendar already holds the leading button until the first workout.
                variant: anyWorkout ? 'primary' : 'secondary',
              }}
            />
          )}
        </Band>

        <Band tone="stone">
          <Title
            title="Activities"
            detail={actThisWeek.count ? `This week: ${actThisWeek.minutes} minutes, about ${actThisWeek.kcal.toLocaleString()} kcal burned.` : 'Walking, football, padel and more.'}
          />
          {!activitiesLoaded ? (
            <StateBlock kind="loading" title="Loading your activities" />
          ) : byKind.length === 0 ? (
            <Text style={T.body}>None in the last 4 weeks. Log a walk or a game and the minutes and calories show up here.</Text>
          ) : (
            <>
              <Text style={T.bodyStrong}>Last 4 weeks</Text>
              <Bars unit="min" rows={byKind.map((k) => ({ label: activityDef(k.kind).label, value: k.minutes, detail: `${k.kcal.toLocaleString()} kcal` }))} />
              <Text style={[T.bodyStrong, { paddingTop: 8 }]}>Minutes per week</Text>
              <BarChart
                values={actWeeks.map((w) => w.minutes)}
                labels={actWeeks.map((_w, i) => (i === actWeeks.length - 1 ? 'Now' : `${actWeeks.length - 1 - i}w`))}
                height={140}
                accessibilityLabel={`Activity minutes per week, oldest first: ${actWeeks.map((w) => w.minutes).join(', ')}`}
              />
            </>
          )}
          <Button variant="secondary" label="Log an activity" onPress={() => router.push('/activity/log')} style={{ alignSelf: 'flex-start', backgroundColor: C.card }} />
        </Band>

        <Band tone="white" style={{ paddingBottom: 48 }}>
          <Milestones items={badges} userId={userId} ready={historyLoaded && checkinsLoaded} />
        </Band>
      </ScrollView>
    </View>
  );
}
