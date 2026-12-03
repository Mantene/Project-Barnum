import {describe, expect, it} from 'vitest';
import fixture from '../fixtures/script-min.json';
import type {EpisodeManifest} from '../../src/episode/manifest';
import {parseScript} from '../../src/episode/schema';
import {shortPlan} from '../../src/episode/shortPlan';
import {buildTimeline} from '../../src/episode/timing';

const al = {characters: ['a'], character_start_times_seconds: [0], character_end_times_seconds: [0.1]};
function manifest(durations: number[], sceneIds: string[]): EpisodeManifest {
  const {script} = parseScript(JSON.parse(JSON.stringify(fixture)));
  script.short.sceneIds = sceneIds;
  const ids = ['intro', 'joke', 'outro'];
  const voiced = durations.map((d, i) => ({id: ids[i], audio: 'x.mp3', durationS: d, alignment: al, mouthAlignment: al}));
  return {script, timeline: buildTimeline(voiced), voiced, props: {}, sfx: {}, music: null, outro: null};
}

describe('shortPlan', () => {
  it('keeps order and stays under 58 s', () => {
    const p = shortPlan(manifest([20, 15, 10], ['outro', 'intro']));
    expect(p.scenes.map((s) => s.id)).toEqual(['outro', 'intro']);
    expect(p.totalFrames).toBeLessThanOrEqual(58 * 30);
    expect(p.scenes[0].durationFrames).toBe(10 * 30 + 9);
  });

  it('drops trailing scenes, not partial ones', () => {
    const p = shortPlan(manifest([30, 30, 10], ['intro', 'joke', 'outro']));
    expect(p.scenes.map((s) => s.id)).toEqual(['intro']);
    expect(p.totalFrames).toBe(30 * 30 + 9 + 3 * 30);
  });

  it('throws when the first scene alone exceeds 58 s', () => {
    expect(() => shortPlan(manifest([70, 5, 5], ['intro']))).toThrow(/58/);
  });

  it('sources each segment from the scene audio start in the main timeline', () => {
    const m = manifest([2, 3, 4], ['joke']);
    expect(shortPlan(m).scenes[0].fromFrame).toBe(m.timeline.scenes[1].audioStartFrame);
  });

  it('ends with a 3 s card after the last scene, and keeps the whole Short under 58 s', () => {
    const p = shortPlan(manifest([20, 15, 10], ['outro', 'intro']));
    expect(p.endCardFrom).toBe(p.scenes.reduce((n, s) => n + s.durationFrames, 0));
    expect(p.totalFrames - p.endCardFrom).toBe(3 * 30);
    // 56 s of scenes no longer fits with the card: the second scene is dropped.
    expect(shortPlan(manifest([30, 26, 10], ['intro', 'joke'])).scenes.map((s) => s.id)).toEqual(['intro']);
  });
});
