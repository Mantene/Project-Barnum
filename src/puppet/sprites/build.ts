// Mask generation and compositing for the painted cut-out puppet.
import sharp from 'sharp';
import {glassesSvg, holesSvg, regionSvg, REGIONS, type Polygon} from './geometry';

const PROTECTED: Polygon[] = [...REGIONS.head, ...REGIONS.torso, ...REGIONS.legs];
export const PATCH_REGIONS = {beak: REGIONS.beak, eyes: REGIONS.eyes, crest: REGIONS.crest};
export type PatchKind = keyof typeof PATCH_REGIONS;
const ALL_PATCHES: Polygon[] = Object.values(PATCH_REGIONS);

const GHOST_PX = 5;
const raster = (svg: string) => sharp(Buffer.from(svg)).png().toBuffer();

/**
 * OpenAI edit mask: transparent where the model may paint. For poses, only the master's
 * painted head pixels are locked (so wings can pass behind the beak), plus the whole torso
 * and legs regions. For patches, the model paints only inside the patch region.
 */
export async function writeApiMask(kind: 'pose' | PatchKind, out: string, master?: string): Promise<void> {
  if (kind !== 'pose') {
    await sharp(await raster(holesSvg([PATCH_REGIONS[kind]]))).toFile(out);
    return;
  }
  if (!master) throw new Error('pose mask needs the master image');
  const head = await keep(master, regionSvg(REGIONS.head));
  const body = await raster(regionSvg([...REGIONS.torso, ...REGIONS.legs]));
  await sharp(body).composite([{input: head}]).png().toFile(out);
}

async function keep(img: string | Buffer, svg: string): Promise<Buffer> {
  return sharp(img).ensureAlpha().composite([{input: await raster(svg), blend: 'dest-in'}]).png().toBuffer();
}

/**
 * A pose sprite: the edit, with the master's painted body pixels laid over the protected
 * regions, and the master's own beak, eye and crest pixels cut out so patches layer cleanly.
 */
export async function composePose(edited: string, master: string, out: string): Promise<void> {
  const body = await keep(master, regionSvg(PROTECTED));
  const merged = await sharp(edited).ensureAlpha().composite([{input: body}]).png().toBuffer();
  // Cut the master's patch-region pixels, grown by a few pixels so the edit's slightly
  // offset outlines (thin ghost lines) go too; then limit the cut to the patch regions.
  const own = await keep(master, regionSvg(ALL_PATCHES));
  // Dilation by blur + binarize (sharp's dilate() does not grow an extracted alpha channel).
  const {data: soft, info} = await sharp(own).extractChannel(3).blur(GHOST_PX).raw().toBuffer({resolveWithObject: true});
  const grown = Buffer.from(soft.map((v) => (v > 6 ? 255 : 0)));
  const grownRgba = await sharp(Buffer.alloc(info.width * info.height * 3), {raw: {width: info.width, height: info.height, channels: 3}})
    .joinChannel(grown, {raw: {width: info.width, height: info.height, channels: 1}})
    .png()
    .toBuffer();
  const cut = await keep(grownRgba, regionSvg(ALL_PATCHES));
  await sharp(merged).composite([{input: cut, blend: 'dest-out'}]).png().toFile(out);
}

/** A patch: the edited image, kept only inside its region. */
export async function composePatch(edited: string, kind: PatchKind, out: string): Promise<void> {
  await sharp(await keep(edited, regionSvg([PATCH_REGIONS[kind]]))).toFile(out);
}

/** The master's spectacle rims, drawn above every patch. */
export async function composeGlasses(master: string, out: string): Promise<void> {
  await sharp(await keep(master, glassesSvg())).toFile(out);
}
