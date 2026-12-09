// Regenerates raised-arm pose sprites with the narrow torso lock (December 2026).
//
// Why: the original poses locked the master's torso up to the inside edge of its hanging
// sleeves (REGIONS.torso). With an arm raised, the edit had to invent the jacket's side panels
// and met the master mid-cloth: a vertical line through the flap pocket on one side and a doubled
// edge on the other (owner, episodes 005 and 006; host-right layouts mirror the puppet, so both
// sides show). With torsoCenterMask only the scarf, waistcoat and belly are locked, so the edit
// paints the whole jacket and the join with the master lies on the waistcoat's own outline.
//
// Usage:
//   npm run script scripts/puppet-regen-poses.ts <pose> [...]       candidates only
//   npm run script scripts/puppet-regen-poses.ts install <pose> [...]
// A new pose has no sprite yet: name a similar one to borrow the gesture from, as <pose>@<base>
// (e.g. toast@explain). The base sprite goes in as the second image instead.
// Raw edits are cached in media/puppet-poses-v2 (ignored); delete one to pay for a new one.
// Candidates go to media/puppet-poses-v2/pose-<pose>.png plus a before/after sheet.
// Cost: one gpt-image-2.6 high-quality edit per pose (about $0.055).
import {copyFileSync, existsSync, mkdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';
import {editImage} from '../src/pipeline/images';
import {composePose, matchTweed, torsoCenterMask, writeApiMask} from '../src/puppet/sprites/build';

const MASTER = 'assets/puppet/master.png';
const WORK = 'media/puppet-poses-v2';
const OUT = 'public/puppet';
const spec = JSON.parse(readFileSync('prompts/mascot/sprites.json', 'utf8')) as {
  style: string;
  poses: Record<string, string>;
  clearJaw?: string[];
};
const JACKET =
  'Repaint his whole tweed jacket so it fits the new arm positions: the same brown herringbone tweed, a single clean black outline on every edge, and both side panels complete down to the hem. ' +
  'On the left side of the image: the jacket button, and one complete flap pocket (a single horizontal flap with no line through it). ' +
  'On the right side of the image: the breast pocket with the orange handkerchief, and the lower flap pocket. ' +
  'The wing tips are feathered, as in the second image (not hands or gloves). ' +
  'Match the reference\'s colours exactly: the same light, warm, golden-brown tweed. ' +
  'The waistcoat, scarf and belly in the middle stay exactly as they are. No seams, gaps, doubled outlines or stray lines on the jacket.';

const FROM_POSE =
  'The second image shows a similar pose: copy its arm position, sleeves and wing feathers, but the wing now does exactly what is described above. Use it only for the pose; the first image is the one being edited.';

const KEEP_POSE =
  'The second image shows this exact pose: copy its wing positions, wing feathers, sleeves and any prop exactly. Use it only for the pose; the first image is the one being edited.';

const args = process.argv.slice(2);
// `install` is a plain word: npm run swallows a --install flag as one of its own.
const install = args.includes('install');
const jobs = args.filter((a) => a !== 'install').map((a) => {
  const [pose, base] = a.split('@');
  return {pose, base};
});
for (const {pose: p, base} of jobs) {
  if (base && !existsSync(join(OUT, `pose-${base}.png`))) throw new Error(`no sprite for base pose "${base}"`);
  if (!base && !existsSync(join(OUT, `pose-${p}.png`))) throw new Error(`pose "${p}" has no sprite yet; borrow a gesture with ${p}@<base>`);
}
for (const {pose: p} of jobs) if (!spec.poses[p]) throw new Error(`unknown pose "${p}" (poses: ${Object.keys(spec.poses).join(', ')})`);

mkdirSync(WORK, {recursive: true});
const lock = await torsoCenterMask(MASTER);
for (const kind of ['pose', 'pose-face-locked'] as const) await writeApiMask(kind, join(WORK, `mask-${kind}.png`), MASTER, {torsoMask: lock});

const faces = ['crest-plain', 'eyes-neutral', 'beak-rest', 'glasses'].map((k) => ({input: join(OUT, `${k}.png`)}));
const dressed = async (sprite: string) => sharp(sprite).composite(faces).png().toBuffer();

for (const {pose, base} of jobs) {
  const ref = join(OUT, `pose-${base ?? pose}.png`);
  const clearJaw = spec.clearJaw?.includes(pose) ?? false;
  const raw = join(WORK, `raw-${pose}.png`);
  if (!existsSync(raw)) {
    // The model edits the master, and sees the current sprite (with a neutral face) as a second
    // image so it keeps the approved gesture. Editing the sprite itself lost the raised wing.
    const current = join(WORK, `current-${pose}.png`);
    await sharp(await dressed(ref)).toFile(current);
    const r = await editImage({
      prompt: `${spec.style}\n\n${spec.poses[pose]}\n\n${base ? FROM_POSE : KEEP_POSE}\n\n${JACKET}`, images: [MASTER, current],
      mask: join(WORK, `mask-${clearJaw ? 'pose-face-locked' : 'pose'}.png`),
      model: 'gpt-image-2.6', size: '1024x1536', quality: 'high', background: 'transparent',
      outPath: raw, purpose: 'puppet-poses-v2',
    });
    console.log(`${pose}: $${r.costUsd.toFixed(3)}`);
  }
  // The whole-jacket repaint drifts in colour; pull its tweed back to the master's.
  const matched = join(WORK, `matched-${pose}.png`);
  await matchTweed(raw, MASTER, matched, lock);
  const cand = join(WORK, `pose-${pose}.png`);
  await composePose(matched, MASTER, cand, {clearJaw, torsoMask: lock});

  // Before/after sheet: current sprite, candidate, candidate mirrored (host-right layouts).
  const crop = {left: 180, top: 380, width: 660, height: 700};
  const tiles = await Promise.all([
    sharp(await dressed(ref)).extract(crop).flatten({background: '#f4ecd8'}).png().toBuffer(),
    sharp(await dressed(cand)).extract(crop).flatten({background: '#f4ecd8'}).png().toBuffer(),
    sharp(await sharp(await dressed(cand)).flop().png().toBuffer()).extract({...crop, left: 1024 - crop.left - crop.width}).flatten({background: '#f4ecd8'}).png().toBuffer(),
  ]);
  await sharp({create: {width: crop.width * 3, height: crop.height, channels: 3, background: '#f4ecd8'}})
    .composite(tiles.map((input, i) => ({input, left: i * crop.width, top: 0})))
    .png()
    .toFile(join(WORK, `compare-${pose}.png`));

  if (install) {
    copyFileSync(cand, join(OUT, `pose-${pose}.png`));
    console.log(`${pose}: installed`);
  } else console.log(`${pose}: candidate ${cand}, sheet ${join(WORK, `compare-${pose}.png`)}`);
}
