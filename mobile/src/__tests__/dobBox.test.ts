import { describe, expect, it } from 'vitest';

import { dobBoxFull } from '../lib/dobBox';

describe('dobBoxFull', () => {
  it('moves on from a day that is complete', () => {
    expect(dobBoxFull('1', '15', 3)).toBe(true);
    expect(dobBoxFull('0', '07', 3)).toBe(true);
    expect(dobBoxFull('', '7', 3)).toBe(true);
  });
  it('waits while a second digit is possible', () => {
    for (const d of ['0', '1', '2', '3']) expect(dobBoxFull('', d, 3)).toBe(false);
    for (const m of ['0', '1']) expect(dobBoxFull('', m, 1)).toBe(false);
  });
  it('moves on from a month that is complete', () => {
    expect(dobBoxFull('', '2', 1)).toBe(true);
    expect(dobBoxFull('1', '12', 1)).toBe(true);
  });
  it('stays put while deleting', () => {
    expect(dobBoxFull('15', '5', 3)).toBe(false);
    expect(dobBoxFull('7', '', 3)).toBe(false);
  });
});
