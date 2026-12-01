// Generates any sound effect in assets/sfx/library.json that has no mp3 yet.
import {existsSync, readFileSync} from 'node:fs';
import {renameSync} from 'node:fs';
import {measurePeakDb, peakNormalize} from '../src/pipeline/loudnorm';
import {generateSfx} from '../src/pipeline/sfx';

const library = JSON.parse(readFileSync('assets/sfx/library.json', 'utf8')) as Record<string, {prompt: string; durationSeconds: number}>;
for (const [id, s] of Object.entries(library)) {
  const out = `assets/sfx/${id}.mp3`;
  if (existsSync(out)) continue;
  const r = await generateSfx({text: s.prompt, durationSeconds: s.durationSeconds, outPath: out, purpose: 'sfx-library'});
  console.log(`${id}: ${r.credits} credits (estimated)`);
}

// Even out levels: every effect peaks at -6 dBFS (playback volume is set in the renderer).
for (const id of Object.keys(library)) {
  const f = `assets/sfx/${id}.mp3`;
  if (!existsSync(f) || Math.abs((await measurePeakDb(f)) + 6) < 0.5) continue;
  const tmp = `assets/sfx/${id}.tmp.mp3`;
  await peakNormalize(f, tmp, -6);
  renameSync(tmp, f);
  console.log(`${id}: normalized`);
}
