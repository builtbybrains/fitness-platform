import { describe, expect, it } from 'vitest';

import { indicatorX } from '../lib/tabIndicator';

describe('indicatorX', () => {
  it('centres the bar under each of five tabs', () => {
    expect(indicatorX(390, 5, 0)).toBe(27);
    expect(indicatorX(390, 5, 2)).toBe(183);
    expect(indicatorX(390, 5, 4)).toBe(339);
  });

  it('has no position for a hidden or missing tab', () => {
    expect(indicatorX(390, 5, -1)).toBeNull();
    expect(indicatorX(390, 5, 5)).toBeNull();
    expect(indicatorX(0, 5, 1)).toBeNull();
  });
});
