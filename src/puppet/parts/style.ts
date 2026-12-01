import {tokens} from '../../brand/tokens';

export const C = {
  ink: tokens.colors.ink,
  white: tokens.colors.paper,
  beak: tokens.colors.orange,
  waistcoat: tokens.colors.yellow,
  scarf: tokens.colors.teal,
  scarfDark: tokens.colors.tealDark,
  ...tokens.puppet,
};
export const OUTLINE = {stroke: C.ink, strokeWidth: 5, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};

// Rig landmarks in the 600x800 viewBox (feet at y≈770).
export const RIG = {
  feet: {x: 300, y: 770},
  shoulderL: {x: 238, y: 352},
  shoulderR: {x: 362, y: 352},
  head: {x: 300, y: 128},
};
