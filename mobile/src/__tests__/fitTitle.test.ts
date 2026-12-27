import { describe, expect, it } from 'vitest';

import { fitTitle } from '../components/today/fitTitle';

describe('fitTitle', () => {
  it('breaks a session name at its dot', () => {
    expect(fitTitle('Upper body · Volume', 350).lines).toEqual(['Upper body', 'Volume']);
  });
  it('keeps a short name on one line at full size', () => {
    expect(fitTitle('Rest day', 350)).toEqual({ lines: ['Rest day'], size: 56 });
  });
  it('splits a long name in two and shrinks it to the column', () => {
    const r = fitTitle('Push day chest and triceps', 320);
    expect(r.lines).toHaveLength(2);
    expect(r.size).toBeLessThan(56);
    expect(r.size).toBeGreaterThanOrEqual(30);
  });
  it('never goes under the floor', () => {
    expect(fitTitle('Supercalifragilisticexpialidocious', 200).size).toBe(30);
  });
});
