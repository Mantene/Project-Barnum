import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {beforeEach, describe, expect, it} from 'vitest';
import {
  BUDGET, BudgetExceededError, assertWithinBudget, monthTotal, recordSpend, totalByPurposePrefix,
} from '../../src/pipeline/ledger';

let dir: string;
const dec = new Date('2026-12-15T12:00:00Z');
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'ledger-')); });

describe('ledger', () => {
  it('records and totals spend', () => {
    recordSpend({service: 'openai', amount: 1.25, unit: 'usd', purpose: 'a'}, {dir, now: dec});
    recordSpend({service: 'openai', amount: 0.5, unit: 'usd', purpose: 'b'}, {dir, now: dec});
    recordSpend({service: 'elevenlabs', amount: 300, unit: 'credits', purpose: 'c'}, {dir, now: dec});
    expect(monthTotal('openai', {dir, now: dec})).toBeCloseTo(1.75);
  });

  it('missing file is zero', () => {
    expect(monthTotal('openai', {dir: join(dir, 'nope'), now: dec})).toBe(0);
  });

  it('months are separate', () => {
    recordSpend({service: 'openai', amount: 3, unit: 'usd', purpose: 'a'}, {dir, now: new Date('2026-12-31T23:00:00Z')});
    expect(monthTotal('openai', {dir, now: new Date('2027-01-01T01:00:00Z')})).toBe(0);
  });

  it('assertWithinBudget throws BudgetExceededError', () => {
    recordSpend({service: 'openai', amount: 9.5, unit: 'usd', purpose: 'a'}, {dir, now: dec});
    let err: unknown;
    try { assertWithinBudget('openai', 0.6, {dir, now: dec}); } catch (e) { err = e; }
    expect(err).toBeInstanceOf(BudgetExceededError);
    expect(err).toMatchObject({service: 'openai', spent: 9.5, requested: 0.6, cap: 10});
    expect(() => assertWithinBudget('openai', 0.6, {dir, now: dec, override: true})).not.toThrow();
    expect(() => assertWithinBudget('openai', 0.4, {dir, now: dec})).not.toThrow();
  });

  it('elevenlabs uses credits cap 121000', () => {
    expect(BUDGET.elevenlabs).toBe(121000);
    recordSpend({service: 'elevenlabs', amount: 120900, unit: 'credits', purpose: 'a'}, {dir, now: dec});
    expect(() => assertWithinBudget('elevenlabs', 200, {dir, now: dec})).toThrow(BudgetExceededError);
  });

  it('totalByPurposePrefix sums across months', () => {
    recordSpend({service: 'openai', amount: 1, unit: 'usd', purpose: 'phase0-concepts'}, {dir, now: dec});
    recordSpend({service: 'openai', amount: 2, unit: 'usd', purpose: 'phase0-round2'}, {dir, now: new Date('2027-01-05T00:00:00Z')});
    recordSpend({service: 'openai', amount: 4, unit: 'usd', purpose: 'episode-001'}, {dir, now: dec});
    expect(totalByPurposePrefix('openai', 'phase0-', {dir})).toBe(3);
  });
});
