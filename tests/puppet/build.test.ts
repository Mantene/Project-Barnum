import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import sharp from 'sharp';
import {beforeAll, describe, expect, it} from 'vitest';
import {composePatch, composePose, matchTweed, torsoCenterMask, writeApiMask} from '../../src/puppet/sprites/build';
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
    // (830, 330) is inside the head region beside the beak tip, transparent in the master
    expect(await px(out, 830, 330)).toEqual([0, 0, 255, 255]);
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
    expect(await px(out, 830, 330)).toEqual([0, 0, 255, 255]); // beside the beak tip, outside the jaw zone: wing kept
  });
});

describe('jaw zone', () => {
  it("clears anything a pose edit painted under the beak (no second lower beak)", async () => {
    const out = join(dir, 'pose-jaw.png');
    await composePose(edited, master, out, {clearJaw: true}); // edit is solid blue; master is empty there
    expect((await px(out, 650, 380))[3]).toBe(0);
  });

  it('keeps wings and props behind the beak in poses that do not clear the jaw', async () => {
    const out = join(dir, 'pose-nojaw.png');
    await composePose(edited, master, out);
    expect(await px(out, 650, 380)).toEqual([0, 0, 255, 255]);
  });
});

describe('writeApiMask', () => {
  it('pose mask protects master-opaque head pixels and frees empty head background', async () => {
    const out = join(dir, 'mask.png');
    await writeApiMask('pose', out, master);
    expect((await px(out, 510, 310))[3]).toBe(255); // protected
    expect((await px(out, 830, 330))[3]).toBe(0); // editable
    expect((await px(out, 520, 700))[3]).toBe(255); // torso stays protected
  });
});

describe('feathered patch borders', () => {
  // Stack pose + crest + eyes + beak like the renderer does and read the final pixel.
  const stacked = async (files: string[], x: number, y: number) => {
    const [base, ...rest] = files;
    const out = join(dir, `stack-${x}-${y}.png`);
    await sharp(base).composite(rest.map((input) => ({input}))).png().toFile(out);
    return px(out, x, y);
  };
  let pose: string;
  const patch: Record<string, string> = {};
  beforeAll(async () => {
    const full = join(dir, 'full-master.png');
    await sharp({create: {width: CANVAS.w, height: CANVAS.h, channels: 4, background: {r: 255, g: 0, b: 0, alpha: 1}}}).png().toFile(full);
    pose = join(dir, 'pose-f.png');
    await composePose(edited, full, pose);
    for (const k of ['crest', 'eyes', 'beak'] as const) {
      patch[k] = join(dir, `patch-${k}.png`);
      await composePatch(edited, k, patch[k]);
    }
  });

  it('cross-fades at the outer border: patch partly transparent, stack fully opaque', async () => {
    // (650, 417) is 1 px inside the beak region's bottom edge, away from other patches
    const top = (await px(patch.beak, 650, 417))[3];
    expect(top).toBeGreaterThan(0);
    expect(top).toBeLessThan(255);
    expect((await stacked([pose, patch.beak], 650, 417))[3]).toBe(255);
  });

  it('leaves no see-through line where two patches meet', async () => {
    const files = [pose, patch.crest, patch.eyes, patch.beak];
    for (const [x, y] of [[461, 150], [462, 150], [463, 150], [550, 212], [550, 213]] as const) {
      expect((await stacked(files, x, y))[3]).toBe(255);
    }
  });

  it('blends where patches meet: the upper patch fades over a lower patch that is solid there', async () => {
    // eyes (upper) over crest (lower) at the shared edge x = 462
    expect((await px(patch.crest, 463, 150))[3]).toBe(255); // crest extends under the eyes
    const eyesEdge = (await px(patch.eyes, 462, 150))[3];
    expect(eyesEdge).toBeGreaterThan(0);
    expect(eyesEdge).toBeLessThan(255);
    // beak (upper) over eyes (lower) at the shared edge y = 212/213
    expect((await px(patch.eyes, 550, 214))[3]).toBe(255);
    const beakEdge = (await px(patch.beak, 550, 213))[3];
    expect(beakEdge).toBeGreaterThan(0);
    expect(beakEdge).toBeLessThan(255);
  });

  it('cuts the base fully deep inside a patch', async () => {
    expect((await px(pose, 700, 330))[3]).toBe(0);
  });

  it('face-locked pose mask also locks the beak and jaw areas', async () => {
    const out = join(dir, 'mask-face.png');
    await writeApiMask('pose-face-locked', out, master);
    expect((await px(out, 650, 380))[3]).toBe(255); // jaw
    expect((await px(out, 700, 300))[3]).toBe(255); // beak region
    expect((await px(out, 900, 200))[3]).toBe(0); // open background stays editable
  });
});

// The real master: the narrow torso lock for raised-arm poses (jacket seam fix, December 2026).
describe('torsoCenterMask', () => {
  const MASTER = 'assets/puppet/master.png';
  let alpha: Buffer;
  const at = (x: number, y: number) => alpha[y * CANVAS.w + x];
  beforeAll(async () => {
    alpha = await sharp(await torsoCenterMask(MASTER)).extractChannel(3).raw().toBuffer();
  });

  it('locks the scarf tails, the waistcoat and the feather between the legs', () => {
    expect(at(520, 620)).toBe(255); // scarf
    expect(at(560, 760)).toBe(255); // waistcoat
    expect(at(600, 850)).toBe(255); // waistcoat, right side
    expect(at(510, 990)).toBe(255); // dark feather below the belly
  });

  it('leaves the whole jacket to the pose edit, flap pocket and side panels included', () => {
    expect(at(420, 800)).toBe(0); // left front, by the flap pocket (the old lock ended at x 402)
    expect(at(430, 700)).toBe(0);
    expect(at(640, 700)).toBe(0); // right front, by the breast pocket
  });
});

describe('matchTweed', () => {
  it("pulls a darkened jacket back to the master's tweed colour", async () => {
    const MASTER = 'assets/puppet/master.png';
    const dark = join(dir, 'dark.png');
    const out = join(dir, 'matched.png');
    // About the drift seen in real whole-jacket edits: darker, redder, flatter.
    await sharp(MASTER).linear([0.92, 0.85, 0.82], [0, 0, 0]).png().toFile(dark);
    await matchTweed(dark, MASTER, out, await torsoCenterMask(MASTER));
    // Mean colour of a patch of the left jacket front (tweed only, no outlines).
    const mean = async (path: string) => {
      const {data} = await sharp(path).extract({left: 405, top: 690, width: 30, height: 60}).ensureAlpha().raw().toBuffer({resolveWithObject: true});
      const s = [0, 0, 0];
      for (let i = 0; i < data.length; i += 4) for (let k = 0; k < 3; k++) s[k] += data[i + k];
      return s.map((v) => v / (data.length / 4));
    };
    const [m0, d, m] = [await mean(MASTER), await mean(dark), await mean(out)];
    for (let k = 0; k < 3; k++) {
      expect(Math.abs(m[k] - m0[k])).toBeLessThan(Math.abs(d[k] - m0[k]) / 2);
      expect(Math.abs(m[k] - m0[k])).toBeLessThan(8);
    }
  });
});
