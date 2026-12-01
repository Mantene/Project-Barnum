import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import sharp from 'sharp';
import {beforeAll, describe, expect, it} from 'vitest';
import {composePose, writeApiMask} from '../../src/puppet/sprites/build';
import {CANVAS} from '../../src/puppet/sprites/geometry';

// Synthetic master: transparent except an opaque red block on the face (inside the head
// region and the eyes patch). Synthetic edit: opaque blue everywhere (a "wing" covering all).
let dir: string;
let master: string;
let edited: string;
const px = async (path: string, x: number, y: number) => {
  const {data, info} = await sharp(path).ensureAlpha().raw().toBuffer({resolveWithObject: true});
  const i = (y * info.width + x) * 4;
  return [data[i], data[i + 1], data[i + 2], data[i + 3]];
};

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'build-'));
  master = join(dir, 'master.png');
  edited = join(dir, 'edited.png');
  const red = await sharp({create: {width: 40, height: 40, channels: 4, background: {r: 255, g: 0, b: 0, alpha: 1}}}).png().toBuffer();
  await sharp({create: {width: CANVAS.w, height: CANVAS.h, channels: 4, background: {r: 0, g: 0, b: 0, alpha: 0}}})
    .composite([{input: red, left: 500, top: 300}])
    .png()
    .toFile(master);
  await sharp({create: {width: CANVAS.w, height: CANVAS.h, channels: 4, background: {r: 0, g: 0, b: 255, alpha: 1}}}).png().toFile(edited);
});

describe('composePose', () => {
  it("keeps the master's opaque head pixels", async () => {
    const out = join(dir, 'pose.png');
    await composePose(edited, master, out);
    expect(await px(out, 510, 310)).toEqual([255, 0, 0, 255]);
  });

  it('lets a wing show through empty background inside the head region', async () => {
    const out = join(dir, 'pose2.png');
    await composePose(edited, master, out);
    // (800, 380) is inside the head region next to the beak, transparent in the master
    expect(await px(out, 800, 380)).toEqual([0, 0, 255, 255]);
  });

  it("cuts the master's own beak and eye pixels so patches don't ghost", async () => {
    const m2 = join(dir, 'master2.png');
    const red = await sharp({create: {width: 20, height: 20, channels: 4, background: {r: 255, g: 0, b: 0, alpha: 1}}}).png().toBuffer();
    await sharp(master).composite([{input: red, left: 540, top: 140}]).toFile(m2); // inside the eyes patch
    const out = join(dir, 'pose3.png');
    await composePose(edited, m2, out);
    expect((await px(out, 550, 150))[3]).toBe(0);
  });
});

describe('composePose ghost removal', () => {
  it("removes an edit's sliver lines right next to the master's beak", async () => {
    const m3 = join(dir, 'master3.png');
    const red = await sharp({create: {width: 40, height: 40, channels: 4, background: {r: 255, g: 0, b: 0, alpha: 1}}}).png().toBuffer();
    // block inside the beak patch region: x 600..640, y 280..320
    await sharp({create: {width: CANVAS.w, height: CANVAS.h, channels: 4, background: {r: 0, g: 0, b: 0, alpha: 0}}})
      .composite([{input: red, left: 600, top: 280}])
      .png()
      .toFile(m3);
    const out = join(dir, 'pose4.png');
    await composePose(edited, m3, out);
    expect((await px(out, 642, 300))[3]).toBe(0); // 2 px outside the master beak: cut
    expect(await px(out, 800, 395)).toEqual([0, 0, 255, 255]); // far from it: wing kept
  });
});

describe('writeApiMask', () => {
  it('pose mask protects master-opaque head pixels and frees empty head background', async () => {
    const out = join(dir, 'mask.png');
    await writeApiMask('pose', out, master);
    expect((await px(out, 510, 310))[3]).toBe(255); // protected
    expect((await px(out, 800, 380))[3]).toBe(0); // editable
    expect((await px(out, 520, 700))[3]).toBe(255); // torso stays protected
  });
});
