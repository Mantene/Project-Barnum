import {describe, expect, it} from 'vitest';
import {kineticState} from '../../src/components/kinetic';

describe('kineticState', () => {
  it('letters pop in staggered', () => {
    const s = kineticState(0.02, null, 'oll korrect', [0, 4]);
    expect(s).toHaveLength(11);
    expect(s[0].scale).toBeGreaterThan(0);
    expect(s[10].scale).toBe(0);
    expect(kineticState(2, null, 'oll korrect', [0, 4]).every((c) => Math.abs(c.scale - 1) < 1e-6)).toBe(true);
  });
  it('non-kept letters fall after collapse', () => {
    const s = kineticState(3, 0.5, 'oll korrect', [0, 4]);
    expect(s[1].opacity).toBe(0);
    expect(s[1].y).toBeGreaterThan(100);
    expect(s[1].kept).toBe(false);
  });
  it('kept letters stay', () => {
    const s = kineticState(3, 0.5, 'oll korrect', [0, 4]);
    expect(s[0]).toMatchObject({kept: true, opacity: 1, y: 0, rot: 0});
    expect(s[4]).toMatchObject({char: 'k', kept: true, opacity: 1});
  });
  it('kept letters slide together after collapse', () => {
    const s = kineticState(3, 1, 'oll korrect', [0, 4]);
    expect(s[0].x).toBe(0);
    // 'k' had 3 removed characters before it ('l', 'l', ' '), each about 0.55 em wide
    expect(s[4].x).toBeCloseTo(-3 * 0.55);
    expect(kineticState(3, null, 'oll korrect', [0, 4])[4].x).toBe(0);
  });

  it('uses measured widths when given', () => {
    const widths = [0.6, 0.3, 0.3, 0.25, 0.6, 0.6, 0.5, 0.5, 0.5, 0.5, 0.4];
    expect(kineticState(3, 1, 'oll korrect', [0, 4], widths)[4].x).toBeCloseTo(-(0.3 + 0.3 + 0.25));
  });

  it('nothing falls before collapse', () => {
    expect(kineticState(3, null, 'ab', []).every((c) => c.opacity === 1)).toBe(true);
  });
});
