// Kinetic typography state, as a pure function of time (generalizes the "oll korrect" -> OK
// effect): letters pop in one after another; at collapse, letters not in `keep` fall away.
export type KineticChar = {char: string; y: number; rot: number; opacity: number; scale: number; kept: boolean};

const STAGGER_S = 0.04;
const POP_S = 0.35;
const FALL_S = 0.45;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

export function kineticState(tSinceAppear: number, tSinceCollapse: number | null, text: string, keep: number[]): KineticChar[] {
  return [...text].map((char, i) => {
    const local = tSinceAppear - i * STAGGER_S;
    const pop = local <= 0 ? 0 : local >= POP_S ? 1 : easeOutBack(clamp01(local / POP_S));
    const kept = keep.includes(i);
    const fall = kept || tSinceCollapse === null ? 0 : clamp01(tSinceCollapse / FALL_S);
    return {
      char,
      kept,
      scale: pop,
      y: (1 - Math.min(pop, 1)) * 60 + fall * fall * 420,
      rot: fall === 0 ? 0 : fall * (i % 2 ? 50 : -40),
      opacity: 1 - fall,
    };
  });
}
