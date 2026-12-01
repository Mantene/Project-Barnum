import {describe, expect, it} from 'vitest';
import {toSrt} from '../../src/episode/srt';
import {buildTimeline} from '../../src/episode/timing';
import type {VoicedScene} from '../../src/episode/voiceStage';

// One character per 0.1 s; words separated by single spaces.
const al = (text: string) => ({
  characters: [...text],
  character_start_times_seconds: [...text].map((_, i) => i * 0.1),
  character_end_times_seconds: [...text].map((_, i) => (i + 1) * 0.1),
});
const scene = (id: string, text: string, d = 10): VoicedScene => ({id, audio: '', durationS: d, alignment: al(text), mouthAlignment: al(text)});

describe('toSrt', () => {
  it('formats timestamps as 00:00:01,500', () => {
    const v = [scene('a', 'Hello there.')];
    const srt = toSrt(v, buildTimeline(v));
    expect(srt.startsWith('1\n00:00:00,500 --> 00:00:01,700\nHello there.\n')).toBe(true);
  });

  it('wraps at 42 chars, two lines per cue at most', () => {
    const text = 'The quick brown fox jumps over the lazy dog and then keeps on running far away from everyone';
    const v = [scene('a', text, 20)];
    const cues = toSrt(v, buildTimeline(v)).trim().split('\n\n');
    for (const c of cues) {
      const lines = c.split('\n').slice(2);
      expect(lines.length).toBeLessThanOrEqual(2);
      for (const l of lines) expect(l.length).toBeLessThanOrEqual(42);
    }
    expect(cues.join(' ')).toContain('everyone');
  });

  it('offsets by scene start', () => {
    const v = [scene('a', 'One.', 2), scene('b', 'Two.', 2)];
    const t = buildTimeline(v);
    const srt = toSrt(v, t);
    const second = srt.trim().split('\n\n')[1];
    const start = t.scenes[1].audioStartFrame / 30;
    const ms = Math.round(start * 1000);
    expect(second.split('\n')[1].startsWith(`00:00:0${Math.floor(ms / 1000)},${String(ms % 1000).padStart(3, '0')}`)).toBe(true);
  });
});
