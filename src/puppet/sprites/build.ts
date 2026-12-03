// Mask generation and compositing for the painted cut-out puppet.
import sharp from 'sharp';
import {glassesSvg, holesSvg, regionSvg, REGIONS, type Polygon} from './geometry';

const PROTECTED: Polygon[] = [...REGIONS.head, ...REGIONS.torso, ...REGIONS.legs];
export const PATCH_REGIONS = {beak: REGIONS.beak, eyes: REGIONS.eyes, crest: REGIONS.crest};
export type PatchKind = keyof typeof PATCH_REGIONS;
const ALL_PATCHES: Polygon[] = Object.values(PATCH_REGIONS);

const GHOST_PX = 5;
/** Patch borders cross-fade over about this many pixels so no seam shows. */
export const FEATHER_PX = 3;
const raster = (svg: string) => sharp(Buffer.from(svg)).png().toBuffer();

/**
 * OpenAI edit mask: transparent where the model may paint. For poses, only the master's
 * painted head pixels are locked (so wings can pass behind the beak), plus the whole torso
 * and legs regions. For patches, the model paints only inside the patch region.
 */
export async function writeApiMask(
  kind: 'pose' | 'pose-face-locked' | PatchKind,
  out: string,
  master?: string,
  opts: {torsoMask?: Buffer} = {},
): Promise<void> {
  if (kind !== 'pose' && kind !== 'pose-face-locked') {
    await sharp(await raster(holesSvg([PATCH_REGIONS[kind]]))).toFile(out);
    return;
  }
  if (!master) throw new Error('pose mask needs the master image');
  const head = await keep(master, regionSvg(REGIONS.head));
  // Face-locked poses can't repaint the beak, eyes or jaw area at all (no painted-in expressions).
  const body = await raster(regionSvg([...(opts.torsoMask ? [] : REGIONS.torso), ...REGIONS.legs, ...(kind === 'pose-face-locked' ? [...ALL_PATCHES, REGIONS.jaw] : [])]));
  const layers = [{input: head}, ...(opts.torsoMask ? [{input: opts.torsoMask}] : [])];
  await sharp(body).composite(layers).png().toFile(out);
}

/** Region mask with soft edges; base cut and patch both use it, so their alphas sum to opaque. */
const feathered = async (polys: Polygon[]) => sharp(await raster(regionSvg(polys))).blur(FEATHER_PX).png().toBuffer();

async function keepMask(img: string | Buffer, mask: Buffer): Promise<Buffer> {
  return sharp(img).ensureAlpha().composite([{input: mask, blend: 'dest-in'}]).png().toBuffer();
}

async function keep(img: string | Buffer, svg: string): Promise<Buffer> {
  return sharp(img).ensureAlpha().composite([{input: await raster(svg), blend: 'dest-in'}]).png().toBuffer();
}

/**
 * A pose sprite: the edit, with the master's painted body pixels laid over the protected
 * regions, and the master's own beak, eye and crest pixels cut out so patches layer cleanly.
 */
export async function composePose(
  edited: string,
  master: string,
  out: string,
  opts: {clearJaw?: boolean; torsoMask?: Buffer} = {},
): Promise<void> {
  const body = opts.torsoMask
    ? await sharp(await keep(master, regionSvg([...REGIONS.head, ...REGIONS.legs])))
        .composite([{input: await keepMask(master, opts.torsoMask)}])
        .png()
        .toBuffer()
    : await keep(master, regionSvg(PROTECTED));
  const merged = await sharp(edited).ensureAlpha().composite([{input: body}]).png().toBuffer();
  // Cut the master's patch-region pixels (grown a few pixels so the edit's slightly offset
  // outlines go too), but only in the patch core: in the feather band the base stays solid and
  // the semi-transparent patch cross-fades over it.
  const own = await keep(master, regionSvg(ALL_PATCHES));
  // Dilation by blur + binarize (sharp's dilate() does not grow an extracted alpha channel).
  const grown = await alphaMap(await sharp(own).blur(GHOST_PX).png().toBuffer(), (v) => (v > 6 ? 255 : 0));
  const core = await alphaMap(await feathered(ALL_PATCHES), (v) => (v >= 250 ? 255 : 0));
  // Poses whose art has its own open beak also clear the jaw area (it would show as a second lower beak).
  const cutSource = opts.clearJaw ? await sharp(grown).composite([{input: await raster(regionSvg([REGIONS.jaw]))}]).png().toBuffer() : grown;
  const cut = await keepMask(cutSource, core);
  await sharp(merged).composite([{input: cut, blend: 'dest-out'}]).png().toFile(out);
}

/** A mask whose alpha is f(alpha of img). */
async function alphaMap(img: Buffer, f: (a: number) => number): Promise<Buffer> {
  const {data, info} = await sharp(img).ensureAlpha().extractChannel(3).raw().toBuffer({resolveWithObject: true});
  const {width, height} = info;
  return sharp(Buffer.alloc(width * height * 3), {raw: {width, height, channels: 3}})
    .joinChannel(Buffer.from(data.map(f)), {raw: {width, height, channels: 1}})
    .png()
    .toBuffer();
}

/** Patches stack in this order (bottom to top), matching the Professor component. */
export const PATCH_ORDER: PatchKind[] = ['crest', 'eyes', 'beak'];

/** Single-channel alpha of the polygons, optionally blurred. */
async function grayOf(polys: Polygon[], blur = 0): Promise<Uint8Array> {
  let img = sharp(await raster(regionSvg(polys))).ensureAlpha().extractChannel(3);
  if (blur) img = img.blur(blur);
  return new Uint8Array(await img.raw().toBuffer());
}

/**
 * A patch: the edited image, kept inside its region. Its edges fade out, except where a
 * patch above it in PATCH_ORDER sits: there it stays solid a few pixels past its edge, so the
 * upper patch's fading edge always blends over solid paint (no see-through seams).
 */
export async function composePatch(edited: string, kind: PatchKind, out: string): Promise<void> {
  const above = PATCH_ORDER.slice(PATCH_ORDER.indexOf(kind) + 1).map((k) => PATCH_REGIONS[k]);
  const soft = await grayOf([PATCH_REGIONS[kind]], FEATHER_PX);
  const reach = FEATHER_PX + 2;
  const grownSelf = await grayOf([PATCH_REGIONS[kind]], reach);
  const grownAbove = above.length ? await grayOf(above, reach) : null;
  const alpha = soft.map((v, i) => (grownAbove && grownSelf[i] > 6 && grownAbove[i] > 6 ? 255 : v));
  const {width, height} = (await sharp(edited).metadata()) as {width: number; height: number};
  const mask = await sharp(Buffer.alloc(width * height * 3), {raw: {width, height, channels: 3}})
    .joinChannel(Buffer.from(alpha), {raw: {width, height, channels: 1}})
    .png()
    .toBuffer();
  await sharp(await keepMask(edited, mask)).toFile(out);
}

/** The master's spectacle rims, drawn above every patch. */
export async function composeGlasses(master: string, out: string): Promise<void> {
  await sharp(await keep(master, glassesSvg())).toFile(out);
}

/**
 * A narrower torso lock for raised-arm poses (December 2026): the middle of the torso that is
 * not tweed (scarf, waistcoat, belly), grown by `growPx` so it takes in the black outline
 * around it. REGIONS.torso ends at the inside edge of the master's hanging sleeves, so a pose
 * with a raised arm had to invent the jacket underneath and met the master mid-cloth (a vertical
 * line through the flap pocket, a doubled edge on the other side). With this lock the pose edit
 * repaints the whole jacket (lapels, pockets, buttons), and the join with the master lies on the
 * outline around the waistcoat and scarf. Returns a white PNG whose alpha is the lock.
 */
export async function torsoCenterMask(master: string, growPx = 5): Promise<Buffer> {
  const {data, info} = await sharp(master).ensureAlpha().raw().toBuffer({resolveWithObject: true});
  const {width: w, height: h} = info;
  const bounds = new Uint8Array(w * h);
  const boundsAlpha = await sharp(await raster(regionSvg(REGIONS.torso))).ensureAlpha().extractChannel(3).raw().toBuffer();
  for (let i = 0; i < w * h; i++) bounds[i] = boundsAlpha[i] > 127 ? 1 : 0;
  const fillable = (i: number) => {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2], a = data[i * 4 + 3];
    if (a < 200 || !bounds[i]) return false;
    const lum = 0.3 * r + 0.59 * g + 0.11 * b;
    if (lum < 30) return false; // black outline
    // Dark-blue feathers (about 48): only the one between the legs. The ones right of the belly
    // run into the bounds' edge, and a locked patch there ends in a cut with no outline.
    if (lum < 55 && i % w >= 560) return false;
    const tweed = r > 70 && r < 205 && g / r > 0.6 && g / r < 0.82 && b / r > 0.3 && b / r < 0.62;
    return !tweed;
  };
  const lock = new Uint8Array(w * h);
  const flood = (seeds: number[], ok: (i: number) => boolean, mark: Uint8Array) => {
    const stack = seeds.filter(ok);
    for (const s of stack) mark[s] = 1;
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w;
      for (const j of [i - 1, i + 1, i - w, i + w]) {
        if (j < 0 || j >= w * h || mark[j] || (j === i - 1 && x === 0) || (j === i + 1 && x === w - 1)) continue;
        if (ok(j)) {
          mark[j] = 1;
          stack.push(j);
        }
      }
    }
  };
  // Seeds: scarf tails, waistcoat, belly, and the dark feather between the legs below the belly
  // (without it, an edit that paints background there leaves a notch above the legs region).
  // Not the scarf ring: it runs past the torso bounds, so a part-locked ring shows a hard notch
  // where the master's ring meets the edit's.
  flood([[520, 620], [500, 700], [560, 760], [580, 850], [530, 930], [560, 960], [510, 990]].map(([x, y]) => y * w + x), fillable, lock);
  // Fill enclosed holes (waistcoat buttons): whatever the image border can't reach is inside.
  const outside = new Uint8Array(w * h);
  const border: number[] = [];
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) border.push(y * w, y * w + w - 1);
  flood(border, (i) => !lock[i], outside);
  for (let i = 0; i < w * h; i++) if (!outside[i]) lock[i] = 1;
  // Grow by growPx (3x3 max, repeated) so the lock takes in the surrounding outline, but only
  // through near-black pixels: growing into the master's hanging-wing feathers beside the belly
  // left a straight-cut sliver of them in raised-arm poses. The last step is unconditional, for
  // the outline's anti-aliased edge.
  const dark = (i: number) => Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) < 70 && data[i * 4 + 3] > 200;
  let cur = lock;
  for (let k = 0; k < growPx; k++) {
    const last = k === growPx - 1;
    const next = new Uint8Array(cur);
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (cur[i]) continue;
        if (!last && !dark(i)) continue;
        if (cur[i - 1] || cur[i + 1] || cur[i - w] || cur[i + w] || cur[i - w - 1] || cur[i - w + 1] || cur[i + w - 1] || cur[i + w + 1]) next[i] = 1;
      }
    cur = next;
  }
  const alpha = Buffer.from(cur.map((v) => (v ? 255 : 0)));
  return sharp(Buffer.alloc(w * h * 3, 255), {raw: {width: w, height: h, channels: 3}}).joinChannel(alpha, {raw: {width: w, height: h, channels: 1}}).png().toBuffer();
}

/** Brown, mid-saturated pixels: tweed (and the mustard waistcoat, which callers exclude by position). */
function isTweed(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  // The orange beak and handkerchief (about 0.9) share tweed's hue but not its saturation (0.6-0.7).
  if (max < 35 || max > 215 || max - min < 0.25 * max || max - min > 0.85 * max) return false;
  if (r !== max || b !== min) return false;
  const hue = (60 * (g - b)) / (max - min); // red is max, blue is min: hue in [0, 60]
  return hue > 12 && hue < 50;
}

/**
 * Pulls the tweed of a pose edit back to the master's colours (per-channel mean and spread).
 * Edits that repaint the whole jacket drift darker, redder and flatter than the master, which
 * would flash on every pose change. Only tweed pixels are moved, with a soft 1.5 px edge, so
 * outlines, feathers, the scarf and the handkerchief keep their colours.
 */
export async function matchTweed(edited: string, master: string, out: string, lock: Buffer): Promise<void> {
  // Only pixels that can be jacket count: not the head region, and not the torso lock (whose
  // mustard waistcoat shares tweed's hue). The locked pixels come from the master anyway.
  const head = await sharp(await raster(regionSvg(REGIONS.head))).ensureAlpha().extractChannel(3).raw().toBuffer();
  const locked = await sharp(lock).ensureAlpha().extractChannel(3).raw().toBuffer();
  const jacket = (p: number) => !head[p] && !locked[p];
  const stats = (data: Buffer) => {
    const s = [0, 0, 0], q = [0, 0, 0];
    let n = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 250 || !jacket(i / 4) || !isTweed(data[i], data[i + 1], data[i + 2])) continue;
      n++;
      for (let k = 0; k < 3; k++) (s[k] += data[i + k]), (q[k] += data[i + k] ** 2);
    }
    return s.map((v, k) => ({mean: v / n, sd: Math.sqrt(q[k] / n - (v / n) ** 2)}));
  };
  const e = await sharp(edited).ensureAlpha().raw().toBuffer({resolveWithObject: true});
  const m = await sharp(master).ensureAlpha().raw().toBuffer();
  const se = stats(e.data), sm = stats(m);
  const {width: w, height: h} = e.info;
  const weight = Buffer.alloc(w * h);
  for (let p = 0; p < w * h; p++) if (jacket(p) && isTweed(e.data[p * 4], e.data[p * 4 + 1], e.data[p * 4 + 2])) weight[p] = 255;
  const soft = await sharp(weight, {raw: {width: w, height: h, channels: 1}}).blur(1.5).extractChannel(0).raw().toBuffer();
  const outBuf = Buffer.from(e.data);
  for (let p = 0; p < w * h; p++) {
    const a = soft[p] / 255;
    if (!a) continue;
    for (let k = 0; k < 3; k++) {
      const v = e.data[p * 4 + k];
      const t = ((v - se[k].mean) / se[k].sd) * sm[k].sd + sm[k].mean;
      outBuf[p * 4 + k] = Math.max(0, Math.min(255, Math.round(v + a * (t - v))));
    }
  }
  await sharp(outBuf, {raw: {width: w, height: h, channels: 4}}).png().toFile(out);
}
