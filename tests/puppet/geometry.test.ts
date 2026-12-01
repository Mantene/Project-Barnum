import {describe, expect, it} from 'vitest';
import {CANVAS, REGIONS, inside, type Polygon} from '../../src/puppet/sprites/geometry';

// Sample a grid of points so overlap checks don't depend on polygon algebra.
const grid = (step = 4) => {
  const pts: [number, number][] = [];
  for (let x = 0; x < CANVAS.w; x += step) for (let y = 0; y < CANVAS.h; y += step) pts.push([x + 0.5, y + 0.5]);
  return pts;
};
const inAny = (p: [number, number], polys: Polygon[]) => polys.some((poly) => inside(p, poly));

describe('sprite geometry', () => {
  it('every region lies inside the canvas', () => {
    const all = [...REGIONS.head, ...REGIONS.torso, ...REGIONS.legs, REGIONS.beak, REGIONS.eyes, REGIONS.crest];
    for (const poly of all) for (const [x, y] of poly) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(CANVAS.w);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(CANVAS.h);
    }
  });

  it('patch regions (beak, eyes, crest) do not overlap', () => {
    const patches = [REGIONS.beak, REGIONS.eyes, REGIONS.crest];
    expect(grid().filter((p) => patches.filter((r) => inside(p, r)).length > 1)).toHaveLength(0);
  });

  it('protected regions do not overlap each other', () => {
    const pts = grid();
    const count = (p: [number, number]) => [REGIONS.head, REGIONS.torso, REGIONS.legs].filter((g) => inAny(p, g)).length;
    expect(pts.filter((p) => count(p) > 1)).toHaveLength(0);
  });

  it('beak and eye regions sit inside the protected head', () => {
    const pts = grid().filter((p) => inside(p, REGIONS.beak) || inside(p, REGIONS.eyes) || inside(p, REGIONS.crest));
    expect(pts.length).toBeGreaterThan(100);
    expect(pts.filter((p) => !inAny(p, REGIONS.head))).toHaveLength(0);
  });

  it('inside() is a correct point-in-polygon test', () => {
    const sq: Polygon = [[0, 0], [10, 0], [10, 10], [0, 10]];
    expect(inside([5, 5], sq)).toBe(true);
    expect(inside([15, 5], sq)).toBe(false);
  });
});
