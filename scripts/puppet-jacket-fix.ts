// Repaints the right side of the tweed jacket under a raised arm on a finished pose sprite.
//
// Why: pose edits lock the master's torso only up to x≈655, and in the master the right arm
// hangs over the jacket's side. With the arm raised, the edit had to invent the jacket side,
// which came out as a thin strip with a second outline next to the master's (episode 005).
//
// Usage: npm run script scripts/puppet-jacket-fix.ts <pose> [<pose> ...]
// Writes public/puppet/pose-<pose>.png in place (it is in git, so review the diff).
// Cost: one gpt-image-2.6 high-quality edit per pose (about $0.055).
//
// A new raised-arm pose needs its own polygon: the editable area under the sleeve, starting
// just right of the jacket's front edge (x≈642) so the front edge and breast pocket are kept.
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';
import {editImage} from '../src/pipeline/images';

const P = 'public/puppet';
const WORK = 'media/puppet-jacket-fix';
const W = 1024;
const H = 1536;

/** Editable polygon per pose (x,y in sprite pixels), below the sleeve down past the hem. */
const POLYGONS: Record<string, [number, number][]> = {
  explain: [[642, 690], [652, 690], [700, 714], [740, 725], [740, 990], [642, 990]],
  point: [[642, 645], [660, 645], [740, 630], [740, 990], [642, 990]],
  triumph: [[642, 675], [665, 675], [740, 620], [740, 990], [642, 990]],
  oops: [[642, 660], [660, 660], [730, 650], [730, 990], [642, 990]],
  // shrug was done first with a wider area (from x 622); its result kept a clean front edge.
  shrug: [[622, 690], [648, 700], [700, 750], [738, 765], [738, 990], [622, 990]],
  think: [[642, 720], [650, 725], [700, 768], [740, 760], [740, 990], [642, 990]],
};

const STYLE =
  'Same character, same art style, same outlines and colors as the reference: Professor Ambrose Muddle the heron in his tweed jacket, mustard waistcoat and teal tartan scarf. Keep everything outside the editable area exactly as it is. Transparent background, no text.';
const PROMPT = `${STYLE}\n\nOnly a narrow strip on the right side of his body, below his raised wing, is editable. Repaint the right-hand edge of his tweed jacket there so it continues the jacket front naturally: the same brown herringbone tweed, and one single clean black outline running down from under the sleeve to the jacket hem. The hem's bottom corner sits at the same height as the hem on the left side of his jacket. Keep the jacket's front edge, its stitching line and the breast pocket exactly as they are, just left of the strip; paint only the side panel of the jacket beyond them. No seam, gap or second line, and no sleeve or wing in this strip.`;

const svg = (body: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${body}</svg>`);

/** White image whose alpha is the polygon, softened by `blur` px. */
async function polygonAlpha(pts: string, blur: number): Promise<Buffer> {
  const a = await sharp(svg(`<rect width="${W}" height="${H}" fill="black"/><polygon points="${pts}" fill="white"/>`)).blur(blur).extractChannel(0).raw().toBuffer();
  return sharp(Buffer.alloc(W * H * 3, 255), {raw: {width: W, height: H, channels: 3}}).joinChannel(a, {raw: {width: W, height: H, channels: 1}}).png().toBuffer();
}

mkdirSync(WORK, {recursive: true});
for (const pose of process.argv.slice(2)) {
  const poly = POLYGONS[pose];
  if (!poly) throw new Error(`no polygon for pose "${pose}" (known: ${Object.keys(POLYGONS).join(', ')})`);
  const pts = poly.map(([x, y]) => `${x},${y}`).join(' ');
  const sprite = join(P, `pose-${pose}.png`);

  // The model sees the whole professor (pose plus neutral face layers), not a sprite with holes.
  const full = join(WORK, `${pose}-full.png`);
  await sharp(sprite)
    .composite(['crest-plain', 'eyes-neutral', 'beak-rest', 'glasses'].map((k) => ({input: join(P, `${k}.png`)})))
    .png()
    .toFile(full);
  // API mask: transparent where the model may paint.
  const mask = join(WORK, `${pose}-mask.png`);
  await sharp(svg(`<defs><mask id="m"><rect width="${W}" height="${H}" fill="white"/><polygon points="${pts}" fill="black"/></mask></defs><rect width="${W}" height="${H}" fill="black" mask="url(#m)"/>`))
    .png()
    .toFile(mask);

  const raw = join(WORK, `${pose}-raw.png`);
  const r = await editImage({
    prompt: PROMPT, images: [full], mask, model: 'gpt-image-2.6', size: '1024x1536', quality: 'high', background: 'transparent',
    outPath: raw, purpose: 'puppet-jacket-fix',
  });
  // Lay the edit over the original inside the polygon (2 px soft edge). The original is not cut
  // first: cutting left a faint see-through line where the edit's alpha dips at the mask edge.
  const band = await sharp(raw).ensureAlpha().composite([{input: await polygonAlpha(pts, 2), blend: 'dest-in'}]).png().toBuffer();
  const out = await sharp(sprite).composite([{input: band}]).png().toBuffer();
  await sharp(out).toFile(sprite);
  console.log(`${pose}: $${r.costUsd.toFixed(3)} -> ${sprite}`);
}
