import {describe, expect, it} from 'vitest';
import type {CharAlignment} from '../../src/pipeline/alignment';
import {mouthAt} from '../../src/puppet/visemes';

// one character per 0.1 s
const make = (text: string): CharAlignment => ({
  characters: [...text],
  character_start_times_seconds: [...text].map((_, i) => i * 0.1),
  character_end_times_seconds: [...text].map((_, i) => (i + 1) * 0.1),
});
const at = (text: string, i: number) => mouthAt(i * 0.1 + 0.05, make(text));

describe('mouthAt', () => {
  it('vowel maps to vowel shape', () => {
    expect(['a', 'e', 'i', 'o', 'u'].map((c) => at(c, 0))).toEqual(['A', 'E', 'I', 'O', 'U']);
  });
  it('lip consonants map to their shapes', () => {
    expect(['m', 'b', 'p', 'f', 'v', 'l', 'M'].map((c) => at(c, 0))).toEqual(['MBP', 'MBP', 'MBP', 'FV', 'FV', 'L', 'MBP']);
  });
  it('silence between words maps to rest', () => {
    expect(at('ah oh', 2)).toBe('rest');
    expect(mouthAt(99, make('ah'))).toBe('rest');
    expect(mouthAt(-1, make('ah'))).toBe('rest');
  });
  it('other consonants take the nearest vowel in the word, else E', () => {
    expect(at('say', 0)).toBe('A');
    expect(at('try', 1)).toBe('E');
  });
  it('unknown characters map to rest', () => {
    expect(at('1', 0)).toBe('rest');
    expect(at('—', 0)).toBe('rest');
    expect(at('€', 0)).toBe('rest');
    expect(at('é', 0)).toBe('E');
  });
});
