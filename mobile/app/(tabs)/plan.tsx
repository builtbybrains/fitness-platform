/* Plan: the week as seven full-width day bands. The colour is the state:
   black with a green tick once the day is trained (the workout, or 30
   minutes of sport), green for today, white for what is ahead, Stone for
   rest and, with a barred outline, for a day not logged. Tapping a band opens the day in place under it: start it, tick
   or replace exercises, move it, mark it done, log a sport. Home or gym for
   the week sits above; "Change my plan" sits under the week. Check-offs
   save to the account, or to this device without one. Today's meals live in
   Food; the other days list theirs under the open band. */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, type ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';

import { C, D, FONT, T } from '../../src/design';
import { LOCATION_LABEL, movableDays, setsLabel, setsOf, WeekDay } from '../../src/planData';
import { usePlan } from '../../src/planStore';
import { useCelebration } from '../../src/celebration';
import { type Tone, TONE } from '../../src/components/Block';
import { Button, IconButton } from '../../src/components/Button';
import { CheckBox, Notice, ScreenHeader } from '../../src/components/Bits';
import { Column, TopField } from '../../src/components/TopField';
import { FieldScroll } from '../../src/components/today/FieldScroll';
import { Segmented } from '../../src/components/training/Controls';
import { MoveDaySheet } from '../../src/components/training/MoveDaySheet';
import { ReplaceExerciseSheet } from '../../src/components/training/ReplaceExerciseSheet';
import { ChangePlanCard } from '../../src/components/training/PlanChange';
import { FadeIn } from '../../src/components/FadeIn';
import { useReduceMotion } from '../../src/components/motion';
import { Bone, Skeleton } from '../../src/components/Skeleton';
import { usePullRefresh } from '../../src/components/usePullRefresh';
import { OfflineBlock, OfflineNotice } from '../../src/components/OfflineNotice';
import { useAuth } from '../../src/auth';
import { DAY_FULL, DAY_SHORT, dayTitle, plural, timeLabel } from '../../src/components/training/labels';
import { stripState, weekCounts, weekStrip } from '../../src/lib/weekStrip';
import { weekCountLabel } from '../../src/lib/headerStats';
import { countsAsSport, SPORT_COUNTS_MINUTES, sportCounts } from '../../src/streak';
import { Icon } from '../../src/components/Icon';
import { ActivityRows } from '../../src/components/training/ActivityRows';
import type { Activity, PlanWorkoutV2 } from '../../src/types';

/** One day of the week, edge to edge. */
function DayBand({ day, today, open, onPress }: { day: WeekDay; today: string; open: boolean; onPress: () => void }) {
  const state = stripState(day, today);
  const isToday = day.id === today;
  const rest = day.session.kind === 'rest';
  const bySport = state === 'done' && !day.done.workout;
  const tone: Tone = state === 'done' ? 'black' : isToday ? (rest ? 'white' : 'green') : rest || state === 'missed' ? 'stone' : 'white';
  const { bg, ink, soft, well } = TONE[tone];
  // "Upper body · Volume": the name is the large line, the rest joins the facts.
  const [name, ...kind] = rest ? ['Rest'] : day.session.focus.split(' · ');
  const s = setsOf(day);
  const w = day.session.kind === 'workout' ? day.session : null;
  const facts = w
    ? [
        ...kind,
        `${w.minutes} min`,
        bySport ? 'trained with sport' : state === 'missed' ? 'not logged' : state !== 'done' && s.done ? `${s.done} of ${s.total} sets` : null,
        day.moved ? 'moved here' : null,
      ]
        .filter(Boolean)
        .join(', ')
    : bySport
      ? 'Trained with sport'
      : null;
  const big = isToday && !rest;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      aria-expanded={open}
      accessibilityLabel={`${dayTitle(day.index, day.id)}${isToday ? ', today' : ''}. ${rest ? 'Rest day' : day.session.focus}${state === 'done' ? (bySport ? ', trained with sport' : ', done') : ''}${day.moved ? ', moved this week' : ''}`}
      style={({ pressed }) => ({ backgroundColor: pressed ? well : bg })}
    >
      <Column style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: big ? 104 : rest ? 60 : 76, paddingVertical: 12 }}>
        <View style={{ width: 52 }}>
          <Text style={{ fontFamily: isToday ? FONT.bodyBold : FONT.bodyMedium, fontSize: 15, lineHeight: 20, color: isToday ? ink : soft }}>{isToday ? 'Today' : DAY_SHORT[day.index]}</Text>
          <Text style={{ fontFamily: FONT.display, fontSize: 20, lineHeight: 24, letterSpacing: -0.5, color: rest && !isToday ? soft : ink }}>{Number(day.id.slice(8))}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: FONT.display, fontSize: big ? 32 : rest ? 20 : 24, lineHeight: big ? 34 : 28, letterSpacing: big ? -1.1 : -0.7, color: rest && !isToday ? soft : ink }}>{name}</Text>
          {facts ? <Text style={{ fontFamily: FONT.bodyMedium, fontSize: 15, lineHeight: 21, color: tone === 'green' ? ink : soft }}>{facts}</Text> : null}
        </View>
        {state === 'done' ? <Icon name="check" size={28} color={D.green} strokeWidth={3} /> : null}
        {state === 'missed' ? (
          <View style={{ width: 26, height: 26, borderWidth: 2, borderColor: soft, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 10, height: 2, backgroundColor: soft }} />
          </View>
        ) : null}
        <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
          <Icon name="chevronRight" size={20} color={soft} />
        </View>
      </Column>
    </Pressable>
  );
}

/** Plan while it loads: the header, then the seven bands. */
function PlanSkeleton() {
  return (
    <Skeleton label="Loading your plan" style={{ gap: 2 }}>
      {[76, 76, 76, 104, 76, 76, 60].map((h, i) => (
        <Bone key={i} height={h} radius={0} />
      ))}
    </Skeleton>
  );
}

export default function PlanTab() {
  const {
    days,
    todayIdx,
    todayId,
    aiPlan,
    syncState,
    planLoaded,
    location,
    locations,
    setLocation,
    weekChanged,
    generating,
    setWorkoutDone,
    toggleExercise,
    moveDay,
    resetWeek,
    optionsFor,
    replaceExercise,
    regenerate,
    reload,
    activities,
    removeActivity,
  } = usePlan();
  const { session, profileLoaded, profile, profileError } = useAuth();
  const celebration = useCelebration();
  const [selected, setSelected] = useState(todayIdx);
  // The picked day shows under its band; tapping the band again folds it.
  const [open, setOpen] = useState(true);
  const reduce = useReduceMotion();
  const scroller = useRef<ScrollView>(null);
  const weekTop = useRef(0);
  const bandTop = useRef<Record<string, number>>({});
  const [reveal, setReveal] = useState<string | null>(null);
  const [moveOpen, setMoveOpen] = useState(false);
  const [replaceIdx, setReplaceIdx] = useState<number | null>(null);
  const [note, setNote] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  // Midnight rollover (or a new week): jump back to the new today.
  useEffect(() => {
    setSelected(todayIdx);
    setOpen(true);
  }, [todayId, todayIdx]);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 4000);
    return () => clearTimeout(t);
  }, [note]);

  // Folding the day above moves the picked band up the page: bring it back
  // to the top once the new layout is in.
  useEffect(() => {
    if (!reveal) return;
    const t = setTimeout(() => {
      scroller.current?.scrollTo({ y: Math.max(0, weekTop.current + (bandTop.current[reveal] ?? 0) - 60), animated: !reduce });
      setReveal(null);
    }, 60);
    return () => clearTimeout(t);
  }, [reveal, reduce]);

  const day = days[selected] ?? days[todayIdx];
  const movable = useMemo(() => movableDays(days, todayId), [days, todayId]);
  const options = useMemo(() => (day && replaceIdx != null ? optionsFor(day.id, replaceIdx) : []), [day, replaceIdx, optionsFor]);
  // The same done/planned count as Today's week strip.
  const week = useMemo(() => weekCounts(weekStrip(days, todayId)), [days, todayId]);
  const refreshControl = usePullRefresh(reload);
  const dayActivities = useMemo(() => (day ? activities.filter((a) => a.day === day.id) : []), [activities, day]);

  const waiting = !planLoaded || (!!session && !profileLoaded);
  const unreachable = !!session && profileLoaded && !profile && !!profileError;
  if (!day || waiting || unreachable) {
    return (
      <FieldScroll tone="stone">
        <TopField tone="stone">
          <ScreenHeader title="Your week" />
        </TopField>
        {unreachable ? (
          <Column>
            <OfflineBlock body="Your plan shows here as soon as BUILT answers again. Nothing you saved is lost." />
          </Column>
        ) : (
          <PlanSkeleton />
        )}
      </FieldScroll>
    );
  }

  const isWorkout = day.session.kind === 'workout';
  const canMove = movable.has(day.id) && days.some((d) => d.id !== day.id && movable.has(d.id));
  const replacing = isWorkout && replaceIdx != null ? (day.session as PlanWorkoutV2).exercises[replaceIdx] ?? null : null;

  function pick(i: number, stay = false) {
    const same = i === selected;
    setOpen(stay || !same || !open);
    if (same) return;
    setSelected(i);
    if (open) setReveal(days[i].id);
  }

  function markComplete() {
    if (day.session.kind !== 'workout') return;
    const w = day.session;
    if (!day.done.workout) {
      void setWorkoutDone(day.id, true);
      const total = w.exercises.reduce((a, e) => a + e.sets, 0);
      celebration.show({ done: total, total, focus: w.focus, caption: 'Marked complete from your plan' });
    } else {
      void setWorkoutDone(day.id, false);
    }
  }

  async function onMove(toIdx: number) {
    const fromName = DAY_FULL[day.index];
    const r = await moveDay(day.index, toIdx);
    if (r.ok) {
      pick(toIdx, true);
      setNote({ tone: 'success', text: `${day.session.kind === 'rest' ? 'Rest day' : day.session.focus} moved from ${fromName} to ${DAY_FULL[toIdx]}.` });
    }
    return r;
  }

  async function onReset() {
    const r = await resetWeek();
    setNote(r.ok ? { tone: 'success', text: 'This week is back to your plan.' } : { tone: 'error', text: r.error ?? "That didn't save. Try again." });
  }

  const footer = aiPlan
    ? 'Built by your coach from your answers.'
    : syncState === 'local'
      ? 'Starter plan from your answers. With an account your coach builds and adjusts one around you.'
      : 'Starter plan from your answers. Ask for a change below and your coach builds one around you.';

  const meals = days[todayIdx]?.meals ?? [];
  const kcal = meals.reduce((a, m) => a + m.kcal, 0);
  const isToday = selected === todayIdx;

  return (
    <>
      <FieldScroll tone="stone" refreshControl={refreshControl} scrollRef={scroller}>
        <TopField tone="stone" style={{ gap: 20, paddingBottom: 20 }}>
          <ScreenHeader title="Your week" subtitle={week.planned > 0 ? `${weekCountLabel(week.done, week.planned)}.` : 'Nothing planned. Enjoy the rest.'} />
          <OfflineNotice />
          {locations.length > 1 ? <Segmented label="Where you train this week" value={location} onChange={setLocation} options={locations.map((l) => ({ value: l, label: LOCATION_LABEL[l] }))} /> : null}
          {weekChanged ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={[T.body, { flex: 1 }]}>This week has your changes.</Text>
              <Button compact variant="secondary" label="Undo them" onPress={() => void onReset()} accessibilityLabel="Undo this week's moved days and swaps" />
            </View>
          ) : null}
          {note && !open ? <Notice tone={note.tone}>{note.text}</Notice> : null}
        </TopField>

        <View onLayout={(e) => (weekTop.current = e.nativeEvent.layout.y)} style={{ gap: 2 }}>
          {days.map((d, i) => {
            const shown = open && d.id === day.id;
            return (
              <View key={d.id} onLayout={(e) => (bandTop.current[d.id] = e.nativeEvent.layout.y)}>
                <DayBand day={d} today={todayId} open={shown} onPress={() => pick(i)} />
                {shown ? (
                  <View style={{ backgroundColor: C.card }}>
                    <FadeIn>
                      <Column style={{ paddingTop: 20, paddingBottom: 28, gap: 24 }}>
                        {note ? <Notice tone={note.tone}>{note.text}</Notice> : null}
                        {isWorkout ? (
                          <DayWorkout
                            day={day}
                            onOpen={() => router.push(`/workout/${day.id}`)}
                            onToggleExercise={(x) => void toggleExercise(day.id, x)}
                            onReplace={(x) => setReplaceIdx(x)}
                            onMarkComplete={markComplete}
                            onMove={canMove ? () => setMoveOpen(true) : undefined}
                          />
                        ) : (
                          <View style={{ gap: 16 }}>
                            <Text style={T.body}>{day.session.kind === 'rest' ? day.session.note : ''}</Text>
                            {canMove ? <Button variant="secondary" icon="calendar" label="Move rest day" onPress={() => setMoveOpen(true)} /> : null}
                          </View>
                        )}
                        {/* A day still to come has nothing to log yet. */}
                        {day.id <= todayId ? <SportSection day={day} isToday={isToday} list={dayActivities} onRemove={(id) => void removeActivity(id)} /> : null}
                        {/* Today's meals are ticked and swapped in Food. */}
                        {!isToday && day.meals.length ? <DayMeals day={day} /> : null}
                      </Column>
                    </FadeIn>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <Column style={{ gap: 36, paddingTop: 8, paddingBottom: 40 }}>
          <Pressable
            onPress={() => router.push('/(tabs)/food')}
            accessibilityRole="button"
            accessibilityLabel="Open Food to tick, swap or log meals"
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, opacity: pressed ? 0.6 : 1 })}
          >
            <Text style={[T.bodyStrong, { flex: 1 }]}>
              Today&apos;s meals
              <Text style={{ fontFamily: FONT.body, color: C.muted }}>
                {'  '}
                {plural(meals.length, 'meal')}, {kcal.toLocaleString()} kcal
              </Text>
            </Text>
            <Icon name="arrowRight" size={22} color={C.text} />
          </Pressable>

          <ChangePlanCard regenerate={regenerate} generating={generating} />

          <Text style={T.small}>{footer}</Text>
        </Column>
      </FieldScroll>

      <MoveDaySheet visible={moveOpen} onClose={() => setMoveOpen(false)} days={days} from={day} movable={movable} today={todayId} onMove={onMove} />
      <ReplaceExerciseSheet
        visible={replaceIdx != null}
        onClose={() => setReplaceIdx(null)}
        exercise={replacing}
        options={options}
        onReplace={async (rep, scope) => {
          const name = replacing?.name;
          const r = await replaceExercise(day.id, replaceIdx ?? 0, rep, scope);
          if (r.ok) setNote({ tone: 'success', text: `${name} replaced with ${rep.name}${scope === 'always' ? ' for good' : ' this week'}.` });
          return r;
        }}
      />
    </>
  );
}

/** A workout day, opened: start it, tick or swap its exercises, move it or
    mark it done. */
function DayWorkout({
  day,
  onOpen,
  onToggleExercise,
  onReplace,
  onMarkComplete,
  onMove,
}: {
  day: WeekDay;
  onOpen: () => void;
  onToggleExercise: (i: number) => void;
  onReplace: (i: number) => void;
  onMarkComplete: () => void;
  onMove?: () => void;
}) {
  const w = day.session as PlanWorkoutV2;
  const sets = setsOf(day);
  const when = timeLabel(w.time);
  const done = day.done.workout;
  return (
    <View style={{ gap: 16 }}>
      <Button
        variant={done ? 'secondary' : 'primary'}
        label={done ? 'View workout' : sets.done > 0 ? 'Keep going' : 'Start workout'}
        onPress={onOpen}
        accessibilityLabel={done ? `${w.focus}, done. Review it.` : sets.done > 0 ? `Continue ${w.focus}` : `Start ${w.focus}`}
      />
      <View>
        {w.exercises.map((ex, i) => {
          const on = (day.done.exercises[i] ?? []).length >= ex.sets;
          return (
            <View key={`${ex.name}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 64, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: C.line }}>
              <Pressable
                onPress={() => onToggleExercise(i)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                aria-checked={on}
                accessibilityLabel={`${ex.name}, ${setsLabel(ex)}`}
                style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10, opacity: pressed ? 0.7 : 1 })}
              >
                <CheckBox checked={on} size={28} />
                <View style={{ flex: 1 }}>
                  <Text style={[T.bodyStrong, { fontSize: 17 }, on ? { color: C.muted } : null]}>{ex.name}</Text>
                  {ex.replaced_from ? <Text style={T.meta}>Replaces {ex.replaced_from}</Text> : null}
                </View>
                <Text style={{ fontFamily: FONT.bodySemi, fontSize: 16, lineHeight: 22, color: on ? C.muted : C.text, fontVariant: ['tabular-nums'] }}>{setsLabel(ex)}</Text>
              </Pressable>
              <IconButton icon="swap" variant="bare" onPress={() => onReplace(i)} accessibilityLabel={`Replace ${ex.name}`} />
            </View>
          );
        })}
      </View>
      {when ? <Text style={T.meta}>Planned for the {when.toLowerCase()}.</Text> : null}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {onMove ? <Button compact variant="secondary" icon="calendar" label="Move" onPress={onMove} style={{ flex: 1 }} accessibilityLabel={`Move ${w.focus} to another day`} /> : null}
        <Button compact variant="secondary" label={done ? 'Not done' : 'Mark done'} onPress={onMarkComplete} style={{ flex: 1 }} accessibilityLabel={done ? 'Mark as not done' : 'Mark workout complete'} />
      </View>
    </View>
  );
}

/** What is planned to eat on another day, to shop or prepare for. */
function DayMeals({ day }: { day: WeekDay }) {
  const kcal = day.meals.reduce((a, m) => a + m.kcal, 0);
  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 2 }}>
        <Text style={T.h3} accessibilityRole="header">
          Meals
        </Text>
        <Text style={T.meta}>
          {plural(day.meals.length, 'meal')}, {kcal.toLocaleString()} kcal
        </Text>
      </View>
      {day.meals.map((m) => (
        <View key={m.slot} style={{ flexDirection: 'row', gap: 16 }}>
          <View style={{ flex: 1 }}>
            <Text style={T.meta}>{m.slot}</Text>
            <Text style={T.body}>{m.label}</Text>
          </View>
          <Text style={[T.bodyStrong, { alignSelf: 'flex-end', fontVariant: ['tabular-nums'] }]}>{m.kcal}</Text>
        </View>
      ))}
    </View>
  );
}

/** "Log a sport" under the day's card: what was logged that day, and the
    button that opens the log sheet on that day. 30 minutes or more counts
    as the day's workout without ticking the generated one. */
function SportSection({ day, isToday, list, onRemove }: { day: WeekDay; isToday: boolean; list: Activity[]; onRemove: (id: string) => void }) {
  const total = list.reduce((a, x) => a + x.minutes, 0);
  // Walking is logged and shown, but only sport counts toward the 30 minutes.
  const sport = list.reduce((a, x) => a + (countsAsSport(x.kind) ? x.minutes : 0), 0);
  const counts = sportCounts(sport);
  const whose = isToday ? "today's" : `${DAY_FULL[day.index]}'s`;
  const workoutDay = day.session.kind === 'workout';
  const line = !list.length
      ? `Played football or went for a swim? Add it. ${SPORT_COUNTS_MINUTES} minutes or more counts as the day's workout.`
      : day.done.workout
        ? `${total} min on top of your workout.`
        : counts
          ? `${total} min logged.`
          : sport === 0
            ? `${total} min logged. Walks don't count as the day's workout; ${SPORT_COUNTS_MINUTES} minutes of sport does.`
            : `${total} min logged. ${SPORT_COUNTS_MINUTES - sport} more minutes of sport and it counts as the day's workout.`;
  const countsTitle = workoutDay ? `Counts as ${whose} workout.` : 'Counts as a training day.';
  const countsDetail = workoutDay ? "The plan's workout stays open if you want it." : 'Your streak keeps going.';
  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 2 }} accessibilityLiveRegion="polite">
        <Text style={T.h3} accessibilityRole="header">
          {counts && !day.done.workout ? countsTitle : 'Sport and activity'}
        </Text>
        <Text style={T.meta}>{counts && !day.done.workout ? `${line} ${countsDetail}` : line}</Text>
      </View>
      {list.length ? <ActivityRows list={list} onRemove={onRemove} /> : null}
      <Button
        compact
        variant="secondary"
        icon="plus"
        label="Log a sport"
        onPress={() => router.push({ pathname: '/activity/log', params: { day: day.id } })}
        accessibilityLabel={`Log a sport for ${isToday ? 'today' : DAY_FULL[day.index]}`}
      />
    </View>
  );
}
