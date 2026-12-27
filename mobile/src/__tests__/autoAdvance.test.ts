import { describe, expect, it } from 'vitest';

import type { Draft } from '../components/onboarding/questions';
import { advanceAfter, BEAT, PAUSE } from '../lib/autoAdvance';

const base = { phoneCode: '+961', phoneLocal: '', dobDay: '15', dobMonth: '12', dobYear: '', height: '175', weight: '' } as Draft;
const after = (id: Parameters<typeof advanceAfter>[0], patch: Partial<Draft>, from: Partial<Draft> = {}) => advanceAfter(id, patch, { ...base, ...from, ...patch });

describe('advanceAfter', () => {
  it('moves on when a Lebanese number is complete', () => {
    for (const n of ['70 123 456', '81123456', '03123456', '3123456']) expect(after('phone', { phoneLocal: n })).toBe(BEAT);
    for (const n of ['70 123 45', '0701234', '07012345']) expect(after('phone', { phoneLocal: n })).toBeNull();
  });
  it('waits for the button on numbers of unknown length', () => {
    expect(after('phone', { phoneLocal: '70123456' }, { phoneCode: '+33' })).toBeNull();
    expect(after('phone', { phoneCode: '+961' }, { phoneLocal: '70123456' })).toBeNull();
  });
  it('moves on when the year completes the date', () => {
    expect(after('birth_date', { dobYear: '1995' })).toBe(BEAT);
    expect(after('birth_date', { dobYear: '199' })).toBeNull();
    expect(after('birth_date', { dobYear: '1995' }, { dobDay: '' })).toBeNull();
    expect(after('birth_date', { dobDay: '16' }, { dobYear: '1995' })).toBeNull();
  });
  it('waits for a pause on weight, and for a whole number', () => {
    expect(after('body', { weight: '74' })).toBe(PAUSE);
    expect(after('body', { weight: '74.5' })).toBe(PAUSE);
    for (const w of ['7', '74.', '10', '']) expect(after('body', { weight: w })).toBeNull();
    expect(after('body', { weight: '74' }, { height: '' })).toBeNull();
    expect(after('body', { height: '180' }, { weight: '74' })).toBeNull();
  });
  it('moves on from a single choice, not from a list you add to', () => {
    expect(after('gender', { gender: 'male' })).toBe(BEAT);
    expect(after('location', { train_location: 'gym' })).toBe(BEAT);
    expect(after('location', { train_location: 'home_equipment' })).toBeNull();
    expect(after('sports', { sports: ['tennis'] })).toBeNull();
    expect(after('timeline', { timeline_months: 3 })).toBeNull();
  });
});
