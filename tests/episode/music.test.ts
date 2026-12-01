import {describe, expect, it} from 'vitest';
import {musicPlan, musicVolumeAt} from '../../src/episode/music';

describe('musicPlan', () => {
  it('loops and fades', () => {
    expect(musicPlan(60, 200)).toEqual({loop: true, fadeOutStartS: 198, volume: 0.12});
  });
  it('no loop when the track is long enough', () => {
    expect(musicPlan(240, 200)).toMatchObject({loop: false, fadeOutStartS: 198});
  });
  it('null without track', () => {
    expect(musicPlan(null, 200)).toBeNull();
  });

  it('fades out at the end of whatever is being rendered (a Short reuses the episode plan)', () => {
    const plan = musicPlan(240, 194)!;
    expect(musicVolumeAt(10, plan, 50)).toBeCloseTo(0.12);
    expect(musicVolumeAt(49.5, plan, 50)).toBeLessThan(0.05);
    expect(musicVolumeAt(50, plan, 50)).toBe(0);
  });
});
