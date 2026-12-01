// Maps the character being spoken at a given time to a mouth shape.
import type {CharAlignment} from '../pipeline/alignment';

export type MouthShape = 'rest' | 'A' | 'E' | 'I' | 'O' | 'U' | 'MBP' | 'FV' | 'L';

const VOWELS: Record<string, MouthShape> = {a: 'A', e: 'E', i: 'I', o: 'O', u: 'U'};
const LIPS: Record<string, MouthShape> = {m: 'MBP', b: 'MBP', p: 'MBP', f: 'FV', v: 'FV', l: 'L'};

/** Lowercase base letter ("é" -> "e"), or '' when the character is not a Latin letter. */
const base = (ch: string) => {
  const b = ch.normalize('NFD')[0]?.toLowerCase() ?? '';
  return /^[a-z]$/.test(b) ? b : '';
};

export function mouthAt(timeSeconds: number, a: CharAlignment): MouthShape {
  const i = a.characters.findIndex(
    (_, k) => timeSeconds >= a.character_start_times_seconds[k] && timeSeconds < a.character_end_times_seconds[k],
  );
  if (i < 0) return 'rest';
  const c = base(a.characters[i]);
  if (!c) return 'rest';
  if (VOWELS[c]) return VOWELS[c];
  if (LIPS[c]) return LIPS[c];
  // Other consonants borrow the nearest vowel in the same word.
  for (let d = 1; d < a.characters.length; d++) {
    for (const k of [i - d, i + d]) {
      const ch = a.characters[k];
      if (ch === undefined) continue;
      if (/\s/.test(ch)) continue;
      const v = VOWELS[base(ch)];
      if (v && !wordBreakBetween(a, i, k)) return v;
    }
  }
  return 'E';
}

function wordBreakBetween(a: CharAlignment, i: number, k: number): boolean {
  const [lo, hi] = i < k ? [i, k] : [k, i];
  for (let j = lo + 1; j < hi; j++) if (/\s/.test(a.characters[j])) return true;
  return false;
}
