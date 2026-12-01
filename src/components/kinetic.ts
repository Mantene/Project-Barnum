// Kinetic typography state, as a pure function of time (generalizes the "oll korrect" -> OK
// effect): letters pop in one after another; at collapse, letters not in `keep` fall away.
/** x is a horizontal shift in em: kept letters close the gaps left by fallen ones. */
export type KineticChar = {char: string; x: number; y: number; rot: number; opacity: number; scale: number; kept: boolean};

const STAGGER_S = 0.04;
const POP_S = 0.35;
const FALL_S = 0.45;
const SLIDE_S = 0.5;
/** Approximate width of one character, in em, for closing gaps. */
const CHAR_EM = 0.55;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/** widthsEm: each character's advance width in em (measured in the renderer); defaults to an estimate. */
export function kineticState(
  tSinceAppear: number,
  tSinceCollapse: number | null,
  text: string,
  keep: number[],
  widthsEm?: number[],
): KineticChar[] {
  const chars = [...text];
  const slide = tSinceCollapse === null ? 0 : easeOutBack(clamp01(tSinceCollapse / SLIDE_S));
  return chars.map((char, i) => {
    const local = tSinceAppear - i * STAGGER_S;
    const pop = local <= 0 ? 0 : local >= POP_S ? 1 : easeOutBack(clamp01(local / POP_S));
    const kept = keep.includes(i);
    const fall = kept || tSinceCollapse === null ? 0 : clamp01(tSinceCollapse / FALL_S);
    const removedBefore = chars.slice(0, i).reduce((n, _, j) => (keep.includes(j) ? n : n + (widthsEm?.[j] ?? CHAR_EM)), 0);
    return {
      char,
      kept,
      x: kept && slide && removedBefore ? -removedBefore * slide : 0,
      scale: pop,
      y: (1 - Math.min(pop, 1)) * 60 + fall * fall * 420,
      rot: fall === 0 ? 0 : fall * (i % 2 ? 50 : -40),
      opacity: 1 - fall,
    };
  });
}
