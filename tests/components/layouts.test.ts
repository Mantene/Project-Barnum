import {describe, expect, it} from 'vitest';
import {layoutFor, PUPPET_BOX} from '../../src/components/layouts';
import {LAYOUT_NAMES} from '../../src/episode/schema';

type R = {x: number; y: number; w: number; h: number};
const overlap = (a: R, b: R) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: R, f: {w: number; h: number}) => a.x >= 0 && a.y >= 0 && a.x + a.w <= f.w && a.y + a.h <= f.h;
const FRAMES = [{w: 1920, h: 1080}, {w: 1080, h: 1920}];

describe('layoutFor', () => {
  for (const f of FRAMES) {
    for (const name of LAYOUT_NAMES) {
      const l = layoutFor(name, f);
      const host = l.host && {x: l.host.x, y: l.host.y, w: PUPPET_BOX.w * l.host.scale, h: PUPPET_BOX.h * l.host.scale};
      it(`${name} ${f.w}x${f.h}: host never overlaps the text box`, () => {
        if (host) expect(overlap(host, l.textBox)).toBe(false);
      });
      it(`${name} ${f.w}x${f.h}: everything stays inside the frame`, () => {
        if (host) expect(inside(host, f)).toBe(true);
        expect(inside(l.textBox, f)).toBe(true);
        for (const s of Object.values(l.propSlots)) expect(inside({x: s.x, y: s.y, w: s.size, h: s.size}, f)).toBe(true);
      });
    }
  }
  it('prop-full and kinetic-full have no host', () => {
    expect(layoutFor('prop-full', FRAMES[0]).host).toBeNull();
    expect(layoutFor('kinetic-full', FRAMES[0]).host).toBeNull();
  });
  it('host-left and host-right mirror each other', () => {
    const a = layoutFor('host-left', FRAMES[0]).host!;
    const b = layoutFor('host-right', FRAMES[0]).host!;
    expect(a.x + b.x + PUPPET_BOX.w * a.scale).toBeCloseTo(1920);
  });
});
