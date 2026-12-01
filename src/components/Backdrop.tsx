// Scene backgrounds. The adulting series gets a paper-collage texture over any colour.
import {AbsoluteFill} from 'remotion';
import {tokens} from '../brand/tokens';

export type BackdropKind = 'teal' | 'navy' | 'paper' | 'chalkboard';
const FILL: Record<BackdropKind, {bg: string; blob: string; floor: string}> = {
  teal: {bg: tokens.colors.teal, blob: '#22b8b2', floor: tokens.colors.tealDark},
  navy: {bg: tokens.colors.navy, blob: '#1e2547', floor: '#0e1226'},
  paper: {bg: tokens.colors.paper, blob: '#f1ede1', floor: '#e6dfcd'},
  chalkboard: {bg: '#24443a', blob: '#2b5246', floor: '#5b4128'},
};

export const Backdrop: React.FC<{kind?: BackdropKind; collage?: boolean; floor?: boolean; seed?: number}> = ({
  kind = 'teal',
  collage = false,
  floor = true,
  seed = 1,
}) => {
  const c = FILL[kind];
  // The blob moves with the seed so consecutive scenes don't look identical.
  const bx = 55 + ((seed * 37) % 35);
  const by = -25 + ((seed * 53) % 30);
  return (
    <AbsoluteFill style={{background: c.bg, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: `${bx}%`, top: `${by}%`, width: '48%', aspectRatio: '1', borderRadius: '50%', background: c.blob}} />
      {kind === 'chalkboard' && (
        <AbsoluteFill style={{boxShadow: 'inset 0 0 0 22px #6b4a2b, inset 0 0 120px rgba(0,0,0,.35)'}} />
      )}
      {floor && <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: '6%', background: c.floor}} />}
      {collage && (
        <AbsoluteFill>
          <svg width="100%" height="100%">
            <filter id={`grain-${seed}`}>
              <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={seed} />
              <feColorMatrix values="0 0 0 0 .45  0 0 0 0 .33  0 0 0 0 .2  0 0 0 .22 0" />
            </filter>
            <rect width="100%" height="100%" filter={`url(#grain-${seed})`} />
          </svg>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
