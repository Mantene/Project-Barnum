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
export async function writeApiMask(kind: 'pose' | 'pose-face-locked' | PatchKind, out: string, master?: string): Promise<void> {
  if (kind !== 'pose' && kind !== 'pose-face-locked') {
    await sharp(await raster(holesSvg([PATCH_REGIONS[kind]]))).toFile(out);
    return;
  }
  if (!master) throw new Error('pose mask needs the master image');
  const head = await keep(master, regionSvg(REGIONS.head));
  // Face-locked poses can't repaint the beak, eyes or jaw area at all (no painted-in expressions).
  const body = await raster(regionSvg([...REGIONS.torso, ...REGIONS.legs, ...(kind === 'pose-face-locked' ? [...ALL_PATCHES, REGIONS.jaw] : [])]));
  await sharp(body).composite([{input: head}]).png().toFile(out);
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
export async function composePose(edited: string, master: string, out: string, opts: {clearJaw?: boolean} = {}): Promise<void> {
  const body = await keep(master, regionSvg(PROTECTED));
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
