// YouTube captions (.srt) from the voiced word timings.
import {charsToWords, type Word} from '../pipeline/alignment';
import type {Timeline} from './timing';
import type {VoicedScene} from './voiceStage';

const MAX_CUE_S = 7;

const stamp = (s: number) => {
  const ms = Math.max(0, Math.round(s * 1000));
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

/** Greedy line fill; returns null if the words need more than 2 lines. */
function wrap(words: string[], maxChars: number): string[] | null {
  const lines: string[] = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last !== undefined && (last + ' ' + w).length <= maxChars) lines[lines.length - 1] = `${last} ${w}`;
    else lines.push(w);
    if (lines.length > 2) return null;
  }
  return lines;
}

export function toSrt(voiced: VoicedScene[], timeline: Timeline, maxChars = 42): string {
  const cues: {start: number; end: number; lines: string[]}[] = [];
  voiced.forEach((v, i) => {
    const offset = timeline.scenes[i].audioStartFrame / timeline.fps;
    let group: Word[] = [];
    const flush = () => {
      if (!group.length) return;
      cues.push({start: offset + group[0].start, end: offset + group[group.length - 1].end, lines: wrap(group.map((w) => w.text), maxChars) ?? [group.map((w) => w.text).join(' ')]});
      group = [];
    };
    for (const w of charsToWords(v.alignment)) {
      const next = [...group, w];
      if (group.length && (!wrap(next.map((x) => x.text), maxChars) || w.end - group[0].start > MAX_CUE_S)) flush();
      group.push(w);
      if (/[.?!]["')\]]?$/.test(w.text)) flush();
    }
    flush();
  });
  return cues.map((c, i) => `${i + 1}\n${stamp(c.start)} --> ${stamp(c.end)}\n${c.lines.join('\n')}\n`).join('\n');
}
