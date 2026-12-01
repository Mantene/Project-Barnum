import {describe, expect, it} from 'vitest';
import fixture from '../fixtures/alignment-ok.json';
import {type CharAlignment, charsToWords} from '../../src/pipeline/alignment';

const make = (text: string, step = 0.1): CharAlignment => ({
  characters: [...text],
  character_start_times_seconds: [...text].map((_, i) => i * step),
  character_end_times_seconds: [...text].map((_, i) => (i + 1) * step),
});

describe('charsToWords', () => {
  it('groups words', () => {
    const words = charsToWords(fixture as CharAlignment);
    expect(words.map((w) => w.text)).toEqual(['Why', 'do', 'we', 'say', 'OK?']);
    const a = fixture as CharAlignment;
    expect(words[0]).toEqual({text: 'Why', start: a.character_start_times_seconds[0], end: a.character_end_times_seconds[2]});
    expect(words[4].end).toBe(a.character_end_times_seconds[16]);
  });

  it('handles punctuation and digits', () => {
    const words = charsToWords(make("O.K. in 1839, don't—café"));
    expect(words.map((w) => w.text)).toEqual(['O.K.', 'in', '1839,', "don't—café"]);
  });

  it('ignores repeated and leading whitespace', () => {
    expect(charsToWords(make('  a   b ')).map((w) => w.text)).toEqual(['a', 'b']);
  });
});
