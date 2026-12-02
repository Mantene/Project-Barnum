// Generates any sound effect in assets/sfx/library.json that has no mp3 yet. New effects are
// peak-normalized once, as they are created; existing files are never re-encoded (see ensureLibrarySfx).
import {readFileSync} from 'node:fs';
import {ensureLibrarySfx} from '../src/pipeline/sfx';

const library = JSON.parse(readFileSync('assets/sfx/library.json', 'utf8')) as Record<string, {prompt: string; durationSeconds: number}>;
let made = 0;
for (const [id, entry] of Object.entries(library)) {
  const r = await ensureLibrarySfx(id, entry, 'assets/sfx');
  if (!r.generated) continue;
  made++;
  console.log(`${id}: generated and normalized, ${r.credits} credits (estimated)`);
}
console.log(made ? `${made} new effect(s).` : 'All effects present; nothing to do.');
