// On-screen text: kinetic (letters pop and collapse), title card, label pill, rubber stamp, or a
// speech bubble whose tail points at the speaker.
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {tokens} from '../brand/tokens';
import {fonts} from '../puppet/fonts';
import {kineticState} from './kinetic';
import {kineticFontSize, linesNeeded, TITLE_LINE_HEIGHT, titleFontSize} from './titleFit';

type Box = {x: number; y: number; w: number; h: number};

/** Each character's advance width in em, measured with the loaded kinetic font. */
function measureEm(text: string, size: number): number[] | undefined {
  if (typeof document === 'undefined') return undefined;
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return undefined;
  ctx.font = `${size}px ${fonts.kinetic}`;
  return [...text].map((c) => ctx.measureText(c).width / size);
}
/** Width in px of a title's text in the display font, or undefined outside the browser (titleFit then estimates). */
function measureDisplay(text: string, size: number): number {
  const ctx = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  if (!ctx) return text.length * 0.6 * size;
  ctx.font = `800 ${size}px ${fonts.display}`;
  return ctx.measureText(text).width;
}
export type TextKind = 'kinetic' | 'title' | 'label' | 'stamp' | 'speech';

export const TextItem: React.FC<{
  kind: TextKind;
  content: string;
  box: Box;
  enterFrame: number;
  collapseFrame?: number | null;
  keep?: number[];
  dark?: boolean;
  /** Speech bubbles: the point (in frame pixels) the tail aims at. */
  pointAt?: {x: number; y: number};
}> = ({kind, content, box, enterFrame, collapseFrame = null, keep = [], dark = true, pointAt}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  if (frame < enterFrame) return null;
  const t = (frame - enterFrame) / fps;
  const pop = spring({frame: frame - enterFrame, fps, config: {damping: 10}});
  const ink = dark ? tokens.colors.paper : tokens.colors.ink;
  const wrap: React.CSSProperties = {position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, display: 'grid', placeItems: 'center'};

  if (kind === 'kinetic') {
    const tc = collapseFrame === null || frame < collapseFrame ? null : (frame - collapseFrame) / fps;
    // Measured at a reference size (widths in em don't depend on size), then fitted to the box.
    const size = kineticFontSize(content, box, measureEm(content, 100));
    return (
      <div style={wrap}>
        <div style={{display: 'flex', fontFamily: fonts.kinetic, fontSize: size, lineHeight: 1}}>
          {kineticState(t, tc, content, keep, measureEm(content, size)).map((c, i) => (
            <span
              key={i}
              style={{
                display: 'inline-block',
                whiteSpace: 'pre',
                color: c.kept ? tokens.colors.yellow : ink,
                opacity: c.opacity,
                transform: `translateX(${c.x}em) translateY(${c.y}px) rotate(${c.rot}deg) scale(${c.scale})`,
              }}
            >
              {c.char}
            </span>
          ))}
        </div>
      </div>
    );
  }
  if (kind === 'title') {
    return (
      <div style={wrap}>
        <div
          style={{
            fontFamily: fonts.display, fontWeight: 800, fontSize: titleFontSize(content, box, measureDisplay), lineHeight: TITLE_LINE_HEIGHT, color: tokens.colors.ink,
            background: tokens.colors.yellow, padding: '0.08em 0.4em', borderRadius: 28, textAlign: 'center',
            boxShadow: `0 12px 0 ${tokens.colors.tealDark}`, transform: `scale(${pop}) rotate(-3deg)`, maxWidth: box.w,
          }}
        >
          {content}
        </div>
      </div>
    );
  }
  if (kind === 'stamp') {
    return (
      <div style={wrap}>
        <div
          style={{
            fontFamily: fonts.kinetic, fontSize: Math.min(box.h * 0.4, 88), color: tokens.colors.ink, background: tokens.colors.paper,
            border: `6px solid ${tokens.colors.ink}`, borderRadius: 12, padding: '0.15em 0.5em',
            transform: `scale(${1 + (1 - pop) * 1.5}) rotate(5deg)`, opacity: Math.min(1, pop * 1.5),
          }}
        >
          {content}
        </div>
      </div>
    );
  }
  if (kind === 'speech') {
    // A fixed-width bubble at the top of the text box, so its size is known here and the tail
    // can be drawn from its bottom edge to `pointAt` (the speaker, usually a prop).
    const bw = Math.round(box.w * 0.8);
    const bx = box.x + (box.w - bw) / 2;
    const border = 6;
    const size = titleFontSize(content, {w: bw - 2 * border, h: box.h * 0.8}, measureDisplay);
    const lines = linesNeeded(content, size, bw - 2 * border - 0.8 * size, measureDisplay);
    const bh = Math.round(lines * TITLE_LINE_HEIGHT * size + 0.4 * size + 2 * border);
    const base = {x: bx + bw * 0.62, y: box.y + bh - 24}; // inside the bubble, hidden under it
    const aim = pointAt ?? {x: base.x + 60, y: base.y + 120};
    const tip = {x: base.x + (aim.x - base.x) * 0.85, y: base.y + (aim.y - base.y) * 0.85}; // stop short of the face
    const shake = t < 0.6 ? Math.sin(t * 60) * 2.5 * (1 - t / 0.6) : 0; // a short yell-shudder
    return (
      <div style={{position: 'absolute', inset: 0, transform: `scale(${pop}) rotate(${shake}deg)`, transformOrigin: `${base.x}px ${box.y + bh}px`}}>
        <svg width={width} height={height} style={{position: 'absolute', left: 0, top: 0}}>
          <path
            d={`M${base.x - 34} ${base.y} L${base.x + 34} ${base.y} L${tip.x} ${tip.y} Z`}
            fill="#ffffff" stroke={tokens.colors.ink} strokeWidth={border} strokeLinejoin="round"
          />
        </svg>
        <div
          style={{
            position: 'absolute', left: bx, top: box.y, width: bw, height: bh, boxSizing: 'border-box', display: 'grid', placeItems: 'center',
            fontFamily: fonts.display, fontWeight: 800, fontSize: size, lineHeight: TITLE_LINE_HEIGHT, color: tokens.colors.ink,
            background: '#ffffff', border: `${border}px solid ${tokens.colors.ink}`, borderRadius: 48, padding: '0.2em 0.4em', textAlign: 'center',
          }}
        >
          {content}
        </div>
      </div>
    );
  }
  // label
  return (
    <div style={{...wrap, placeItems: 'start center'}}>
      <div
        style={{
          fontFamily: fonts.body, fontWeight: 600, fontSize: Math.min(box.h * 0.28, 48), color: tokens.colors.paper,
          background: 'rgba(15, 61, 59, .88)', padding: '0.3em 0.8em', borderRadius: 999, transform: `translateY(${(1 - pop) * 30}px)`,
          opacity: pop,
        }}
      >
        {content}
      </div>
    </div>
  );
};
