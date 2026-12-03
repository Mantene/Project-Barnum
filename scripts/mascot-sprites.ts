// Generates and assembles the painted cut-out puppet into public/puppet/.
// Re-runnable: raw edits that already exist are skipped (delete one to regenerate it).
// A failed item is reported and skipped; the script exits non-zero at the end if any failed.
import {copyFileSync, existsSync, mkdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {ApiError} from '../src/pipeline/http';
import {editImage, imageCostUsd} from '../src/pipeline/images';
import {totalByPurposePrefix} from '../src/pipeline/ledger';
import {composeGlasses, composePatch, composePose, writeApiMask, type PatchKind} from '../src/puppet/sprites/build';

const PHASE0_CAP_USD = 5;
const MASTER = 'assets/puppet/master.png';
const RAW = 'media/phase0/sprites/raw';
const MASKS = 'media/phase0/sprites/masks';
const OUT = 'public/puppet';
const spec = JSON.parse(readFileSync('prompts/mascot/sprites.json', 'utf8')) as {
  style: string;
  poses: Record<string, string>;
  beaks: Record<string, string>;
  eyes: Record<string, string>;
  crest: Record<string, string>;
  clearJaw?: string[];
};
// Measured in the spike: about 1,600 input and 1,400 output tokens per high-quality edit.
const perEdit = imageCostUsd('gpt-image-2.6', {input_tokens: 1700, output_tokens: 1500});

for (const d of [RAW, MASKS, OUT]) mkdirSync(d, {recursive: true});
if (!existsSync(MASTER)) {
  mkdirSync('assets/puppet', {recursive: true});
  copyFileSync('media/phase0/spike/master.png', MASTER);
}
for (const k of ['pose', 'pose-face-locked', 'beak', 'eyes', 'crest'] as const) await writeApiMask(k, join(MASKS, `${k}.png`), MASTER);

const failures: string[] = [];
async function raw(group: 'pose' | PatchKind, name: string, prompt: string): Promise<string | null> {
  const path = join(RAW, `${group}-${name}.png`);
  if (existsSync(path)) return path;
  if (prompt.startsWith('REUSE ')) {
    copyFileSync(prompt.slice(6), path);
    return path;
  }
  const spent = totalByPurposePrefix('openai', 'phase0-');
  if (spent + perEdit > PHASE0_CAP_USD) {
    failures.push(`${group}-${name}: phase 0 cap ($${spent.toFixed(2)} spent)`);
    return null;
  }
  try {
    const r = await editImage({
      prompt: `${spec.style}\n\n${prompt}`, images: [MASTER], mask: join(MASKS, `${group === 'pose' && spec.clearJaw?.includes(name) ? 'pose-face-locked' : group}.png`),
      model: 'gpt-image-2.6', size: '1024x1536', quality: 'high', background: 'transparent',
      outPath: path, purpose: 'phase0-sprites',
    });
    console.log(`${group}-${name}: $${r.costUsd.toFixed(3)}`);
    return path;
  } catch (e) {
    if (e instanceof ApiError && e.status < 500) {
      failures.push(`${group}-${name}: ${e.message.slice(0, 160)}`);
      return null;
    }
    throw e;
  }
}

await composePose(MASTER, MASTER, join(OUT, 'pose-neutral.png'));
await composeGlasses(MASTER, join(OUT, 'glasses.png'));
// The raised-arm poses were regenerated with a narrower torso lock (December 2026, jacket seam
// fix) by scripts/puppet-regen-poses.ts. This script's wide lock would bring the seam back, so it
// leaves them alone.
const REGENERATED = new Set(['explain', 'point', 'triumph', 'oops', 'shrug', 'think']);
for (const [name, prompt] of Object.entries(spec.poses)) {
  if (REGENERATED.has(name)) continue;
  const p = await raw('pose', name, prompt);
  if (p) await composePose(p, MASTER, join(OUT, `pose-${name}.png`), {clearJaw: spec.clearJaw?.includes(name)});
}
const patchSets: [PatchKind, string, Record<string, string>][] = [
  ['beak', 'rest', spec.beaks],
  ['eyes', 'neutral', spec.eyes],
  ['crest', 'plain', spec.crest],
];
for (const [kind, base, items] of patchSets) {
  await composePatch(MASTER, kind, join(OUT, `${kind}-${base}.png`));
  for (const [name, prompt] of Object.entries(items)) {
    const p = await raw(kind, name, prompt);
    if (p) await composePatch(p, kind, join(OUT, `${kind}-${name}.png`));
  }
}
console.log(`phase 0 image spend: $${totalByPurposePrefix('openai', 'phase0-').toFixed(3)}`);
if (failures.length) {
  console.error(`Failed items:\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
