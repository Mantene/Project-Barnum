import {describe, expect, it} from 'vitest';
import {musicPlan} from '../../src/episode/music';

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
});
