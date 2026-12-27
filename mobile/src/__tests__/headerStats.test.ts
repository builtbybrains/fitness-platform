import { describe, expect, it } from 'vitest';

import { groupThousands, kcalLeftText, weekCountLabel, weekCountText } from '../lib/headerStats';

describe('kcalLeftText', () => {
  it('says what is left', () => {
    expect(kcalLeftText(675, 2400)).toBe('1,725 kcal left');
    expect(kcalLeftText(0, 2400)).toBe('2,400 kcal left');
    expect(kcalLeftText(2400, 2400)).toBe('0 kcal left');
  });
  it('says what is over', () => {
    expect(kcalLeftText(2520, 2400)).toBe('120 kcal over');
    expect(kcalLeftText(3650.4, 2400)).toBe('1,250 kcal over');
  });
  it('rounds before comparing', () => {
    expect(kcalLeftText(2400.4, 2400)).toBe('0 kcal left');
  });
});

describe('groupThousands', () => {
  it('groups by three', () => {
    expect(groupThousands(7)).toBe('7');
    expect(groupThousands(1725)).toBe('1,725');
    expect(groupThousands(1234567)).toBe('1,234,567');
    expect(groupThousands(-1200)).toBe('-1,200');
  });
});

describe('week count', () => {
  it('matches the strip numbers', () => {
    expect(weekCountText(2, 6)).toBe('2 of 6 this week');
    expect(weekCountLabel(2, 6)).toBe('2 of 6 workouts done this week');
    expect(weekCountLabel(1, 1)).toBe('1 of 1 workout done this week');
  });
  it('handles a week with nothing planned', () => {
    expect(weekCountText(0, 0)).toBe('Rest week');
  });
});
