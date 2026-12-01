import {describe, expect, it} from 'vitest';
import {poses} from '../../src/puppet/poses';
import {isBlinking, puppetStateAt, type Beat} from '../../src/puppet/timeline';

const beats: Beat[] = [
  {t: 0, pose: 'neutral'},
  {t: 1, pose: 'triumph', emotion: 'happy'},
];

describe('puppetStateAt', () => {
  it('holds the first pose before any change', () => {
    expect(puppetStateAt(0.5, beats)).toMatchObject({pose: 'neutral', armLeft: poses.neutral.armLeft});
  });
  it('settles on the new pose after the transition', () => {
    expect(puppetStateAt(2, beats)).toMatchObject({pose: 'triumph', emotion: 'happy', armLeft: poses.triumph.armLeft});
  });
  it('is between poses mid-transition', () => {
    const s = puppetStateAt(1.07, beats);
    expect(s.armLeft).toBeGreaterThan(poses.neutral.armLeft);
    expect(s.armLeft).toBeLessThan(poses.triumph.armLeft);
  });
  it('blinks briefly and not constantly', () => {
    const frames = Array.from({length: 300}, (_, f) => isBlinking(f, 30));
    const n = frames.filter(Boolean).length;
    expect(n).toBeGreaterThan(8);
    expect(n).toBeLessThan(40);
  });
});
