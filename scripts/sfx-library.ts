// Generates any sound effect in assets/sfx/library.json that has no mp3 yet.
import {existsSync, readFileSync} from 'node:fs';
import {generateSfx} from '../src/pipeline/sfx';

const library = JSON.parse(readFileSync('assets/sfx/library.json', 'utf8')) as Record<string, {prompt: string; durationSeconds: number}>;
for (const [id, s] of Object.entries(library)) {
  const out = `assets/sfx/${id}.mp3`;
  if (existsSync(out)) continue;
  const r = await generateSfx({text: s.prompt, durationSeconds: s.durationSeconds, outPath: out, purpose: 'sfx-library'});
  console.log(`${id}: ${r.credits} credits (estimated)`);
}
