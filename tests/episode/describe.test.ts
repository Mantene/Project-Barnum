import {describe, expect, it} from 'vitest';
import fixture from '../fixtures/script-min.json';
import {chapters, description, scriptReview, tags, uploadSheet} from '../../src/episode/describe';
import {parseScript} from '../../src/episode/schema';
import type {Timeline} from '../../src/episode/timing';

const script = () => parseScript(JSON.parse(JSON.stringify(fixture))).script;
const tl = (starts: number[], total: number): Timeline => ({
  fps: 30, totalFrames: total * 30,
  scenes: starts.map((s, i) => ({id: ['intro', 'joke', 'outro'][i], startFrame: s * 30, audioStartFrame: s * 30, durationFrames: ((starts[i + 1] ?? total) - s) * 30})),
  outro: null,
});
const CREDIT = ['Music: Thingamajig by Audionautix http://audionautix.com', 'License: Creative Commons — Attribution 3.0 Unported — CC BY 3.0'];

describe('chapters', () => {
  it('first chapter is 0:00 and later chapters come from scene starts', () => {
    const s = script();
    s.scenes[1].chapter = 'The joke';
    s.scenes[2].chapter = 'The end';
    expect(chapters(s, tl([0, 40, 95], 160))).toEqual([
      {start: '0:00', title: 'The question'},
      {start: '0:40', title: 'The joke'},
      {start: '1:35', title: 'The end'},
    ]);
  });
  it('merges short chapters', () => {
    const s = script();
    s.scenes[1].chapter = 'Too short';
    s.scenes[2].chapter = 'The end';
    const c = chapters(s, tl([0, 40, 45], 160));
    expect(c.map((x) => x.title)).not.toContain('Too short');
  });
  it('returns none when fewer than 3 chapters survive (YouTube needs 3)', () => {
    expect(chapters(script(), tl([0, 40, 95], 160))).toEqual([]);
  });
});

describe('description and tags', () => {
  it('includes every source url', () => {
    const d = description(script(), tl([0, 40, 95], 160), CREDIT);
    for (const src of script().sources) expect(d).toContain(src.url);
    expect(d.split('\n')[0]).toBe('Why do we say OK?');
  });
  it('includes the Patreon link', () => {
    expect(description(script(), tl([0, 40, 95], 160), CREDIT)).toContain('https://www.patreon.com/cw/MuddledLectures');
  });
  it('includes the music credit verbatim', () => {
    expect(description(script(), tl([0, 40, 95], 160), CREDIT)).toContain(CREDIT.join('\n'));
  });
  it('adds not-advice line for adulting', () => {
    const s = script();
    s.series = 'adulting';
    expect(description(s, tl([0, 40, 95], 160), CREDIT)).toContain('This video is history, not financial or legal advice.');
    expect(description(script(), tl([0, 40, 95], 160), CREDIT)).not.toContain('not financial');
  });
  it('at most 15 tags, no duplicates', () => {
    const t = tags(script());
    expect(t.length).toBeLessThanOrEqual(15);
    expect(new Set(t).size).toBe(t.length);
    expect(t).toContain('word origins');
  });

  it('upload sheet lists every YouTube field for the main video and the Short', () => {
    const sheet = uploadSheet(script(), tl([0, 40, 95], 160), CREDIT);
    expect(sheet).toContain('Why do we say OK?');
    expect(sheet).toContain('Category: Education');
    expect(sheet).toContain('captions.srt');
    expect(sheet).toContain('thumb-0.png');
    expect(sheet).toMatch(/Short[\s\S]*#Shorts/);
    expect(sheet).toContain('https://www.patreon.com/cw/MuddledLectures');
    expect(sheet).toContain('Altered or synthetic content: No');
    // the full description is included, ready to copy, so description.txt isn't needed
    expect(sheet).toContain(description(script(), tl([0, 40, 95], 160), CREDIT).trim());
    expect(sheet).toContain(CREDIT[0]);
  });

  it('script review shows every scene, its narration, what is on screen, and the outro', () => {
    const s = script();
    s.outro = {mutter: 'Late again!'};
    const r = scriptReview(s);
    expect(r).toContain('## 1. intro');
    expect(r).toContain(s.scenes[1].narration);
    expect(r).toContain('kinetic **oll korrect**');
    expect(r).toContain('Late again!');
    expect(r).toMatch(/\d+ words/);
  });
});
