import {describe, expect, it} from 'vitest';
import {kineticFontSize, linesNeeded, titleFontSize, TITLE_LINE_HEIGHT, TITLE_MAX} from '../../src/components/titleFit';

// Landscape prop-full text box (1920x1080 frame) and a host-right text box.
const propFull = {w: 1834, h: 238};
const hostRight = {w: 984, h: 238};

const fits = (content: string, box: {w: number; h: number}) => {
  const size = titleFontSize(content, box);
  const lines = linesNeeded(content, size, box.w - 0.8 * size);
  return lines * TITLE_LINE_HEIGHT * size + 0.16 * size <= box.h;
};

describe('titleFontSize', () => {
  it('keeps short titles at full size', () => {
    expect(titleFontSize('A BUG?', propFull)).toBe(TITLE_MAX);
    expect(titleFontSize('AN OMEN!', hostRight)).toBe(TITLE_MAX);
  });
  it('shrinks a long title until it fits the box (episode 005 regressions)', () => {
    for (const [title, box] of [
      ['I CAME, I SNEEZED, I CONQUERED', propFull],
      ['"a fable contrived against all the rules of probability"', hostRight],
      ['"Why is it that we salute a person when he sneezes?"', hostRight],
    ] as const) {
      expect(titleFontSize(title, box)).toBeLessThan(TITLE_MAX);
      expect(fits(title, box)).toBe(true);
    }
  });
  it('uses a supplied measurer', () => {
    const wide = (t: string, s: number) => t.length * 2 * s;
    expect(titleFontSize('HELLO THERE', propFull, wide)).toBeLessThan(titleFontSize('HELLO THERE', propFull));
  });
});

describe('linesNeeded', () => {
  it('wraps greedily by words', () => {
    const m = (t: string) => t.length; // 1 px per character
    expect(linesNeeded('aa bb cc', 1, 5, m)).toBe(2);
    expect(linesNeeded('aa bb cc', 1, 8, m)).toBe(1);
    expect(linesNeeded('toolongword', 1, 5, m)).toBe(Infinity);
  });
});

describe('kineticFontSize', () => {
  const wide = {w: 1834, h: 400};
  it('fits long kinetic lines on one line (episode 006 regressions)', () => {
    for (const line of ['AVERAGE = DAMAGE', 'not mediocre: DAMAGED']) {
      const em = [...line].map(() => 0.8);
      const size = kineticFontSize(line, wide, em);
      expect(size * em.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(wide.w);
      // Without measured widths, the estimate fits too.
      expect(kineticFontSize(line, wide) * line.length * 0.8).toBeLessThanOrEqual(wide.w);
    }
  });
  it('is limited by the box height for short words', () => {
    expect(kineticFontSize('OK', wide, [0.7, 0.7])).toBe(wide.h * 0.6);
  });
  it('uses measured widths: narrow letters get a bigger size', () => {
    const line = 'illicit little lilies';
    expect(kineticFontSize(line, wide, [...line].map(() => 0.3))).toBeGreaterThan(kineticFontSize(line, wide));
  });
});
