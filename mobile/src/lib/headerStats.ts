/* The short number lines shared by Plan, the coach and its starters:
   calories left and the week's count. Pure: no React, no native modules, so
   the wording is unit tested. Icon names are a type-only import. */

import type { IconName } from '../components/Icon';
import { plural } from '../components/training/labels';

export type HeaderStat = { icon: IconName; text: string; label?: string };

/** 1725 → "1,725", the grouping used on every screen. */
export function groupThousands(n: number): string {
  const v = Math.round(Math.abs(n));
  return `${n < 0 && v > 0 ? '-' : ''}${String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

/** "1,725 kcal left" or "120 kcal over", rounded first. */
export function kcalLeftText(eaten: number, target: number): string {
  const e = Math.round(eaten);
  const t = Math.round(target);
  return e > t ? `${groupThousands(e - t)} kcal over` : `${groupThousands(t - e)} kcal left`;
}

/** "2 of 6 this week"; "Rest week" when nothing is planned. */
export function weekCountText(done: number, planned: number): string {
  return planned > 0 ? `${done} of ${planned} this week` : 'Rest week';
}

/** Spoken form: "2 of 6 workouts done this week". */
export function weekCountLabel(done: number, planned: number): string {
  return planned > 0 ? `${done} of ${plural(planned, 'workout')} done this week` : 'No workouts planned this week';
}
