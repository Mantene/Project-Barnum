import {describe, expect, it} from 'vitest';
import type {VoicedScene} from '../../src/episode/voiceStage';
import {buildTimeline, cueTime} from '../../src/episode/timing';

const al = (text: string, step = 0.1) => ({
  characters: [...text],
  character_start_times_seconds: [...text].map((_, i) => i * step),
  character_end_times_seconds: [...text].map((_, i) => (i + 1) * step),
});
const scene = (id: string, durationS: number, text = 'hello there'): VoicedScene => ({
  id, audio: `x/${id}.mp3`, durationS, alignment: al(text), mouthAlignment: al(text),
});

describe('buildTimeline', () => {
  it('lays scenes end to end with gaps', () => {
    const t = buildTimeline([scene('a', 2), scene('b', 3)]);
    expect(t.scenes.map((s) => s.audioStartFrame)).toEqual([15, 15 + 60 + 11]);
    expect(t.totalFrames).toBe(86 + 90 + 45);
  });

  it('scenes tile the whole video with no gaps', () => {
    const t = buildTimeline([scene('a', 2), scene('b', 3), scene('c', 1)]);
    expect(t.scenes[0].startFrame).toBe(0);
    for (let i = 1; i < t.scenes.length; i++) {
      expect(t.scenes[i].startFrame).toBe(t.scenes[i - 1].startFrame + t.scenes[i - 1].durationFrames);
    }
    const last = t.scenes[t.scenes.length - 1];
    expect(last.startFrame + last.durationFrames).toBe(t.totalFrames);
  });
});

describe('pauses before scenes', () => {
  it('adds silence before a scene and starts its visuals at the pause', () => {
    const t = buildTimeline([scene('a', 2), scene('b', 3)], 30, 0.35, [0, 1.5]);
    expect(t.scenes[1].audioStartFrame).toBe(15 + 60 + 11 + 45);
    expect(t.scenes[1].startFrame).toBe(15 + 60 + 11);
    expect(t.scenes[0].durationFrames).toBe(t.scenes[1].startFrame);
  });
});

describe('pauses after scenes', () => {
  it('holds a scene on screen after its narration, before the next scene starts', () => {
    const t = buildTimeline([scene('a', 2), scene('b', 3)], 30, 0.35, [], 0, [1.5, 0]);
    const plain = buildTimeline([scene('a', 2), scene('b', 3)]);
    expect(t.scenes[1].audioStartFrame).toBe(plain.scenes[1].audioStartFrame + 45);
    expect(t.scenes[0].durationFrames).toBe(plain.scenes[0].durationFrames + 45);
    expect(t.totalFrames).toBe(plain.totalFrames + 45);
  });

  it('holds the last scene too', () => {
    const t = buildTimeline([scene('a', 2)], 30, 0.35, [], 0, [2]);
    expect(t.totalFrames).toBe(buildTimeline([scene('a', 2)]).totalFrames + 60);
  });
});

describe('outro', () => {
  it('appends a 20 s outro after the tail; the last scene ends where it starts', () => {
    const t = buildTimeline([scene('a', 2), scene('b', 3)], 30, 0.35, [], 20);
    const without = buildTimeline([scene('a', 2), scene('b', 3)]);
    expect(t.outro).toEqual({startFrame: without.totalFrames, durationFrames: 600});
    expect(t.totalFrames).toBe(without.totalFrames + 600);
    const last = t.scenes[1];
    expect(last.startFrame + last.durationFrames).toBe(t.outro!.startFrame);
  });
  it('no outro by default', () => {
    expect(buildTimeline([scene('a', 2)]).outro).toBeNull();
  });
});

describe('cueTime', () => {
  const s = scene('a', 3, 'Ah! OK, yes OK.');
  it('finds the nth occurrence', () => {
    expect(cueTime(s, {atWord: 'ok'})).toBeCloseTo(0.4);
    expect(cueTime(s, {atWord: 'OK', occurrence: 2})).toBeCloseTo(1.2);
  });
  it('throws on missing word', () => {
    expect(() => cueTime(s, {atWord: 'bananas'})).toThrow(/bananas/);
  });
});
