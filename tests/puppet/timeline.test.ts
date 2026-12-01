import {describe, expect, it} from 'vitest';
import {eyesFor, isBlinking, puppetStateAt, type Beat} from '../../src/puppet/timeline';

const beats: Beat[] = [
  {t: 0, pose: 'neutral'},
  {t: 1, pose: 'triumph', emotion: 'happy'},
];

describe('puppetStateAt', () => {
  it('holds the first pose before any change', () => {
    expect(puppetStateAt(0.5, beats)).toMatchObject({pose: 'neutral', emotion: 'neutral'});
  });
  it('switches pose and emotion at the beat', () => {
    expect(puppetStateAt(2, beats)).toMatchObject({pose: 'triumph', emotion: 'happy'});
  });
  it('reports how long the current pose has been held (for the snap squash)', () => {
    expect(puppetStateAt(1.25, beats).sincePoseChange).toBeCloseTo(0.25);
    expect(puppetStateAt(0.5, beats).sincePoseChange).toBe(Infinity);
  });
  it('tolerates unsorted beats', () => {
    expect(puppetStateAt(2, [...beats].reverse())).toMatchObject({pose: 'triumph'});
  });
  it('blinks briefly and not constantly', () => {
    const n = Array.from({length: 300}, (_, f) => isBlinking(f, 30)).filter(Boolean).length;
    expect(n).toBeGreaterThan(8);
    expect(n).toBeLessThan(40);
  });

  it('happy (closed-crescent) eyes last about a second, then open again', () => {
    expect(eyesFor(puppetStateAt(1.5, beats))).toBe('happy');
    expect(eyesFor(puppetStateAt(3, beats))).toBe('neutral');
    expect(eyesFor(puppetStateAt(0.5, beats))).toBe('neutral');
  });

  it('smug (half-lidded) eyes last about two seconds, then open', () => {
    const b: Beat[] = [{t: 0, pose: 'neutral'}, {t: 1, pose: 'point', emotion: 'smug'}];
    expect(eyesFor(puppetStateAt(2.5, b))).toBe('smug');
    expect(eyesFor(puppetStateAt(3.5, b))).toBe('neutral');
  });
});
