// Character-level timing from ElevenLabs, grouped into words.
export type CharAlignment = {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
};
export type Word = {text: string; start: number; end: number};

/** Splits on whitespace only, so punctuation stays attached to its word. */
export function charsToWords(a: CharAlignment): Word[] {
  const words: Word[] = [];
  let cur: Word | null = null;
  a.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) {
      cur = null;
      return;
    }
    if (!cur) {
      cur = {text: '', start: a.character_start_times_seconds[i], end: 0};
      words.push(cur);
    }
    cur.text += ch;
    cur.end = a.character_end_times_seconds[i];
  });
  return words;
}
