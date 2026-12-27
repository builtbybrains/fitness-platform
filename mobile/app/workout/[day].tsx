/* Workout: set-by-set logging with a rest timer. The route param `day` is
   the calendar day id (yyyy-mm-dd) in the current week, so a workout moved
   to another day opens on that day; state lives in the shared plan store.
   The field on top is green while there are sets to do and black when they
   are done, with one block per set. Under it the open exercise is a White
   panel, edge to edge: its tutorial, its coaching note and its sets, the
   next one in green. The others are plain rows. The muscles the session
   works come last. The rest timer sits on the pinned bar, always in sight.
   Any exercise can be replaced from here; swapped ones say what they
   replace. Ticking the last set completes the workout and celebrates. */

import { useEffect, useMemo, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, D, FONT, R, screen, T } from '../../src/design';
import { exerciseLabel, restFor } from '../../src/planData';
import { usePlan } from '../../src/planStore';
import { useRestTimer } from '../../src/useRestTimer';
import { useCelebration } from '../../src/celebration';
import { type Tone, TONE } from '../../src/components/Block';
import { Button } from '../../src/components/Button';
import { Column, TopField } from '../../src/components/TopField';
import { FieldScroll, FitTitle } from '../../src/components/today/FieldScroll';
import { Icon } from '../../src/components/Icon';
import { ReplaceExerciseSheet } from '../../src/components/training/ReplaceExerciseSheet';
import { SetTile } from '../../src/components/training/Controls';
import { BottomBar } from '../../src/components/training/BottomBar';
import { MuscleLegend, MuscleMap } from '../../src/components/training/MuscleMap';
import { muscleNames, musclesForExercises } from '../../src/lib/muscles';
import { goBack } from '../../src/components/training/BackHeader';
import { useExerciseVideo } from '../../src/components/training/ExerciseVideo';
import { ExerciseTutorial } from '../../src/components/training/ExerciseTutorial';
import { plural } from '../../src/components/training/labels';
import type { PlanWorkoutV2 } from '../../src/types';

function mmss(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <FieldScroll tone="white">
      <TopField tone="white" onBack={() => goBack('/(tabs)/plan')} style={{ gap: 12 }}>
        <FitTitle text={title} color={C.text} />
        <Text style={T.body}>{body}</Text>
        <Button label="Back to your plan" onPress={() => router.replace('/(tabs)/plan')} style={{ marginTop: 12 }} />
      </TopField>
    </FieldScroll>
  );
}

/** One block per set, grouped by exercise: black (or green on Black) once
    done, white still to do, the next one framed. */
function SetBlocks({ sets, done, next, tone }: { sets: number[]; done: number[][]; next: number; tone: Tone }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }} importantForAccessibility="no-hide-descendants" aria-hidden>
      {sets.map((n, i) => (
        <View key={i} style={{ flex: n, flexDirection: 'row', gap: 2 }}>
          {Array.from({ length: n }, (_, s) => {
            const on = (done[i] ?? []).includes(s);
            const isNext = !on && i === next && s === firstOpen(n, done[i]);
            return (
              <View
                key={s}
                style={{
                  flex: 1,
                  height: 28,
                  borderRadius: 3,
                  backgroundColor: on ? (tone === 'black' ? C.green : C.text) : tone === 'black' ? D.raised : isNext ? C.green : C.card,
                  borderWidth: isNext ? 3 : 0,
                  borderColor: TONE[tone].ink,
                }}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** The first set not ticked yet, or -1. */
function firstOpen(sets: number, done: readonly number[] | undefined): number {
  for (let s = 0; s < sets; s++) if (!(done ?? []).includes(s)) return s;
  return -1;
}

export default function WorkoutScreen() {
  const params = useLocalSearchParams<{ day: string }>();
  const dayId = String(params.day ?? '');
  const { days, toggleSet, setWorkoutDone, optionsFor, replaceExercise } = usePlan();
  const [replaceIdx, setReplaceIdx] = useState<number | null>(null);
  const [swapNote, setSwapNote] = useState<string | null>(null);
  // Finishing early ticks the sets that are left, so it asks first.
  const [asking, setAsking] = useState(false);
  const day = days.find((d) => d.id === dayId);
  const inset = useSafeAreaInsets();
  const celebration = useCelebration();
  const video = useExerciseVideo();

  const timer = useRestTimer();
  // Opens on the first exercise with sets left.
  const current = () => {
    if (day?.session.kind !== 'workout') return 0;
    const i = day.session.exercises.findIndex((e, k) => firstOpen(e.sets, day.done.exercises[k]) >= 0);
    return Math.max(0, i);
  };
  const [expanded, setExpanded] = useState<number | null>(current);
  const celebratedRef = useRef(false);
  const userTouchedRef = useRef(false);

  useEffect(() => {
    setExpanded(current());
    setAsking(false);
    timer.stop();
    celebratedRef.current = false;
    userTouchedRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayId]);

  const muscles = useMemo(
    () => (day?.session.kind === 'workout' ? musclesForExercises(day.session.exercises.map((e) => e.id ?? e.name)) : { primary: [], secondary: [] }),
    [day],
  );

  const progress = useMemo(() => {
    if (!day || day.session.kind !== 'workout') return { total: 0, done: 0 };
    const total = day.session.exercises.reduce((a, e) => a + e.sets, 0);
    const done = day.session.exercises.reduce((a, e, i) => a + Math.min(e.sets, day.done.exercises[i]?.length ?? 0), 0);
    return { total, done };
  }, [day]);

  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/plan');
  };

  // Complete on the last set: celebrate once when every set is ticked by hand.
  useEffect(() => {
    if (!day || day.session.kind !== 'workout') return;
    const complete = progress.total > 0 && progress.done === progress.total;
    if (complete && userTouchedRef.current && !celebratedRef.current) {
      celebratedRef.current = true;
      timer.stop();
      void setWorkoutDone(dayId, true);
      celebration.show({ done: progress.done, total: progress.total, focus: (day.session as PlanWorkoutV2).focus, onDone: leave });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress.done, progress.total, day?.id]);

  if (!day) {
    return <EmptyState title="Workout not found" body="That day isn't in this week's plan. Pick a day from your plan to start training." />;
  }
  if (day.session.kind !== 'workout') {
    return <EmptyState title="Rest day" body={day.session.note} />;
  }

  const w = day.session as PlanWorkoutV2;
  const replacing = replaceIdx != null ? w.exercises[replaceIdx] ?? null : null;
  const allSetsDone = progress.total > 0 && progress.done === progress.total;

  function completeWorkout() {
    timer.stop();
    setAsking(false);
    if (day?.done.workout) return;
    celebratedRef.current = true;
    void setWorkoutDone(dayId, true);
    celebration.show({ done: progress.total, total: progress.total, focus: w.focus, onDone: leave });
  }

  function clearAll() {
    timer.stop();
    void setWorkoutDone(dayId, false);
    celebratedRef.current = false;
    userTouchedRef.current = false;
  }

  const finished = allSetsDone || !!day.done.workout;
  const tone: Tone = finished ? 'black' : 'green';
  const { ink } = TONE[tone];
  const next = w.exercises.findIndex((e, i) => firstOpen(e.sets, day.done.exercises[i]) >= 0);

  return (
    <View style={screen}>
      <FieldScroll tone={tone} paddingBottom={(timer.running ? 172 : 88) + inset.bottom}>
        <TopField
          tone={tone}
          onBack={() => goBack('/(tabs)/plan')}
          right={
            <Text style={{ fontFamily: FONT.bodySemi, fontSize: 16, lineHeight: 22, color: ink }}>
              {w.minutes} min, {plural(w.exercises.length, 'exercise')}
            </Text>
          }
        >
          <View style={{ gap: 20, paddingTop: 8 }}>
            <FitTitle text={w.focus} color={ink} />
            <View style={{ gap: 10 }}>
              <SetBlocks sets={w.exercises.map((e) => e.sets)} done={day.done.exercises} next={next} tone={tone} />
              <Text style={{ fontFamily: FONT.bodySemi, fontSize: 16, lineHeight: 22, color: ink }} accessibilityLiveRegion="polite">
                {progress.done} of {progress.total} sets done
              </Text>
            </View>
          </View>
        </TopField>

        {w.exercises.map((ex, i) => {
          const open = expanded === i;
          const setDone = day.done.exercises[i] ?? [];
          const all = setDone.length >= ex.sets;
          const nextSet = firstOpen(ex.sets, setDone);
          return (
            <View key={`${ex.name}-${i}`} style={{ backgroundColor: open ? C.card : C.bg }}>
              <Column style={open ? { paddingTop: 8, paddingBottom: 24, gap: 16 } : { borderTopWidth: 0 }}>
                {/* The name opens and folds the exercise; the tutorial chip
                    is its sibling, never a button inside a button. */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 76, borderTopWidth: !open && i > 0 && expanded !== i - 1 ? 1 : 0, borderTopColor: C.lineStrong }}>
                  <Pressable
                    onPress={() => setExpanded(open ? null : i)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: open }}
                    aria-expanded={open}
                    accessibilityLabel={`${ex.name}, ${exerciseLabel(ex)}, ${setDone.length} of ${ex.sets} sets done`}
                    style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 10, opacity: pressed ? 0.7 : 1 })}
                  >
                    {all ? (
                      <View style={{ width: 28, height: 28, borderRadius: R.input, backgroundColor: C.text, alignItems: 'center', justifyContent: 'center' }}>
                        <Icon name="check" size={18} color={D.green} strokeWidth={2.8} />
                      </View>
                    ) : (
                      <Text style={{ width: 28, fontFamily: FONT.display, fontSize: 24, lineHeight: 28, letterSpacing: -0.6, color: C.text }}>{i + 1}</Text>
                    )}
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={open ? T.h2 : [T.h3, all ? { color: C.muted } : null]}>{ex.name}</Text>
                      <Text style={T.meta}>
                        {exerciseLabel(ex)}, rest {restFor(ex)}s
                      </Text>
                    </View>
                    <Text style={{ fontFamily: FONT.bodySemi, fontSize: 16, lineHeight: 22, color: all ? C.muted : C.text, fontVariant: ['tabular-nums'] }}>
                      {setDone.length}/{ex.sets}
                    </Text>
                  </Pressable>
                  {open ? null : <ExerciseTutorial variant="compact" exercise={ex} onWatch={video.watch} />}
                </View>

                {open ? (
                  <>
                    <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                      {Array.from({ length: ex.sets }, (_, s) => {
                        const on = setDone.includes(s);
                        const load = ex.kg != null ? `${ex.kg} kg` : ex.unit === 's' ? `${ex.reps}s` : ex.unit === 'm' ? `${ex.reps}m` : `${ex.reps} reps`;
                        return (
                          <SetTile
                            key={s}
                            index={s}
                            load={load}
                            on={on}
                            next={i === next && s === nextSet}
                            onToggle={() => {
                              userTouchedRef.current = true;
                              void toggleSet(dayId, i, s);
                              if (!on) timer.start(restFor(ex));
                            }}
                          />
                        );
                      })}
                    </View>
                    {ex.replaced_from ? <Text style={T.meta}>Replaces {ex.replaced_from}</Text> : null}
                    {ex.note ? <Text style={T.body}>{ex.note}</Text> : null}
                    <ExerciseTutorial exercise={ex} onWatch={video.watch} />
                    {setDone.length === 0 ? (
                      <Button compact variant="secondary" icon="swap" label="Replace this exercise" onPress={() => setReplaceIdx(i)} accessibilityLabel={`Replace ${ex.name}`} />
                    ) : null}
                  </>
                ) : null}
              </Column>
            </View>
          );
        })}

        <Column style={{ gap: 20, paddingVertical: 28 }}>
          {swapNote ? (
            <Text style={T.bodyStrong} accessibilityLiveRegion="polite">
              {swapNote}
            </Text>
          ) : null}
          {muscles.primary.length || muscles.secondary.length ? (
            <View style={{ gap: 20 }}>
              <Text style={T.h2} accessibilityRole="header">
                What it works
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 28 }}>
                <MuscleMap primary={muscles.primary} secondary={muscles.secondary} size="large" />
                <View style={{ flex: 1 }}>
                  <MuscleLegend primary={muscleNames(muscles.primary)} secondary={muscleNames(muscles.secondary)} />
                </View>
              </View>
            </View>
          ) : null}
        </Column>
      </FieldScroll>

      <BottomBar
        above={
          asking && !allSetsDone ? (
            <Column style={{ paddingTop: 16 }}>
              <Text accessibilityLiveRegion="polite" style={T.bodyStrong}>
                {progress.done} of {progress.total} sets ticked. Finishing now ticks the rest too.
              </Text>
            </Column>
          ) : timer.running ? (
            <View style={{ backgroundColor: D.bg }}>
              <Column style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12 }}>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
                  <Text
                    style={{ fontFamily: FONT.display, fontSize: 44, lineHeight: 48, letterSpacing: -1.6, color: D.green, fontVariant: ['tabular-nums'] }}
                    accessibilityLabel={`Rest, ${timer.remaining ?? 0} seconds left`}
                  >
                    {mmss(timer.remaining ?? 0)}
                  </Text>
                  <Text style={{ fontFamily: FONT.bodySemi, fontSize: 16, color: D.text }}>Rest</Text>
                </View>
                <Button compact onBlack variant="secondary" label="+30s" onPress={() => timer.add(30)} accessibilityLabel="Add 30 seconds of rest" />
                <Button compact onBlack variant="secondary" label="Skip" onPress={timer.stop} accessibilityLabel="Skip rest" />
              </Column>
            </View>
          ) : null
        }
      >
        {allSetsDone ? (
          <>
            <Button variant="secondary" label="Clear sets" onPress={clearAll} style={{ flex: 1, paddingHorizontal: 12 }} accessibilityLabel="Clear all sets" />
            <Button label="Done" icon="check" onPress={leave} style={{ flex: 1 }} accessibilityLabel="Done, back to your plan" />
          </>
        ) : asking ? (
          <>
            <Button variant="secondary" label="Keep going" onPress={() => setAsking(false)} style={{ flex: 1, paddingHorizontal: 12 }} />
            <Button label="Finish" icon="check" onPress={completeWorkout} style={{ flex: 1 }} accessibilityLabel="Finish and tick every set" />
          </>
        ) : (
          <Button variant="secondary" label="Complete workout" onPress={() => setAsking(true)} style={{ flex: 1 }} />
        )}
      </BottomBar>

      <ReplaceExerciseSheet
        visible={replaceIdx != null}
        onClose={() => setReplaceIdx(null)}
        exercise={replacing}
        options={replaceIdx != null ? optionsFor(dayId, replaceIdx) : []}
        onReplace={async (rep, scope) => {
          const name = replacing?.name;
          const r = await replaceExercise(dayId, replaceIdx ?? 0, rep, scope);
          if (r.ok) setSwapNote(`${name} replaced with ${rep.name}${scope === 'always' ? ' for good' : ' this week'}.`);
          return r;
        }}
      />
      {video.sheet}
    </View>
  );
}
