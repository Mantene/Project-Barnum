// Voice audition. Renders the audition line with every British male voice already in the
// ElevenLabs account, and downloads the free preview clips of shortlisted Voice Library voices
// (library voices must be added to the account before they can speak our line).
// Re-runnable: skips files that already exist.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fetchWithRetry, jsonOrThrow} from '../src/pipeline/http';
import {totalByPurposePrefix} from '../src/pipeline/ledger';
import {listVoices, synthesize} from '../src/pipeline/voice';

const PHASE0_CREDIT_CAP = 3000;
const OUT = 'media/phase0/voices';
const line = readFileSync('prompts/voice/audition-line.txt', 'utf8').trim();

// Voice Library shortlist (searched 2026-12-01: British, male, older or character voices).
const LIBRARY: {id: string; name: string}[] = [
  {id: 'L1aJrPa7pLJEyYlh3Ilq', name: 'Oliver - Clean, British and Steady'},
  {id: 'wyWA56cQNU2KqUW4eCsI', name: 'Clyde - Full, Diplomatic and Inviting'},
  {id: '6sFKzaJr574YWVu4UuJF', name: 'Cornelius'},
  {id: '0lp4RIz96WD1RUtvEu3Q', name: 'Grandfather Joe - Gentle, warm & wise'},
  {id: 'NNl6r8mD7vthiJatiJt1', name: 'Bradford - Expressive and Articulate'},
  {id: 'UEKYgullGqaF0keqT8Bu', name: 'Chris Brift'},
];

mkdirSync(OUT, {recursive: true});
const own = (await listVoices())
  .filter((v) => (v.labels.accent ?? '').toLowerCase().includes('british') && v.labels.gender === 'male')
  .sort((a, b) => a.name.localeCompare(b.name))
  .slice(0, 8);

const needed = own.filter((v) => !existsSync(join(OUT, `${v.voiceId}.mp3`))).length * line.length;
const spent = totalByPurposePrefix('elevenlabs', 'phase0-');
if (spent + needed > PHASE0_CREDIT_CAP) {
  console.error(`Stopping: phase 0 credits ${spent} + ${needed} would exceed ${PHASE0_CREDIT_CAP}.`);
  process.exit(1);
}

const manifest: {file: string; name: string; source: 'account-our-line' | 'library-preview'; voiceId: string}[] = [];
for (const v of own) {
  const outPath = join(OUT, `${v.voiceId}.mp3`);
  if (!existsSync(outPath)) {
    await synthesize({voiceId: v.voiceId, text: line, outPath, purpose: 'phase0-voices'});
    console.log(`rendered ${v.name}`);
  }
  manifest.push({file: `${v.voiceId}.mp3`, name: v.name, source: 'account-our-line', voiceId: v.voiceId});
}

// Library previews are free public sample clips (their own sample text).
const LIB_URL = 'https://api.elevenlabs.io/v1/shared-voices?page_size=100&gender=male&accent=british&language=en&sort=usage_character_count_1y';
const res = await fetchWithRetry(LIB_URL, {headers: {'xi-api-key': 'proxy-injected'}});
const shared = (await jsonOrThrow<{voices: {voice_id: string; preview_url?: string}[]}>(res, LIB_URL)).voices;
for (const l of LIBRARY) {
  const file = `library-${l.id}.mp3`;
  const outPath = join(OUT, file);
  if (!existsSync(outPath)) {
    // Some previews are served from api.us.elevenlabs.io, which this environment does not allow;
    // the same path works on api.elevenlabs.io.
    const url = shared
      .find((s) => s.voice_id === l.id)
      ?.preview_url?.replace('https://api.us.elevenlabs.io/', 'https://api.elevenlabs.io/');
    if (!url) {
      console.warn(`no preview for ${l.name}`);
      continue;
    }
    // Only save real audio: an error page saved as .mp3 would be skipped forever on re-runs.
    const clip = await fetchWithRetry(url, {});
    const type = clip.headers.get('content-type') ?? '';
    if (!clip.ok || !type.startsWith('audio/')) {
      console.warn(`preview for ${l.name} failed (${clip.status} ${type}); not saved`);
      continue;
    }
    writeFileSync(outPath, Buffer.from(await clip.arrayBuffer()));
    console.log(`downloaded preview ${l.name}`);
  }
  manifest.push({file, name: l.name, source: 'library-preview', voiceId: l.id});
}
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`phase 0 credits used: ${totalByPurposePrefix('elevenlabs', 'phase0-')}`);
