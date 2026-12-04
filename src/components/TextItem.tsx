// On-screen text: kinetic (letters pop and collapse), title card, label pill, rubber stamp, or a
// speech bubble whose tail points down and right, at a prop in the layout's right-hand slot.
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {tokens} from '../brand/tokens';
import {fonts} from '../puppet/fonts';
import {kineticState} from './kinetic';
import {kineticFontSize, TITLE_LINE_HEIGHT, titleFontSize} from './titleFit';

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
}> = ({kind, content, box, enterFrame, collapseFrame = null, keep = [], dark = true}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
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
    // Sized like a title, in a slightly narrower box so the bubble's padding and tail fit.
    const inner = {...box, w: box.w * 0.78, h: box.h * 0.8};
    const shake = t < 0.6 ? Math.sin(t * 60) * 2.5 * (1 - t / 0.6) : 0; // a short yell-shudder
    return (
      <div style={{...wrap, placeItems: 'start center'}}>
        <div
          style={{
            position: 'relative', fontFamily: fonts.display, fontWeight: 800, fontSize: titleFontSize(content, inner, measureDisplay),
            lineHeight: TITLE_LINE_HEIGHT, color: tokens.colors.ink, background: '#ffffff', border: `6px solid ${tokens.colors.ink}`,
            borderRadius: 48, padding: '0.2em 0.6em', textAlign: 'center', maxWidth: box.w * 0.9,
            transform: `scale(${pop}) rotate(${-2 + shake}deg)`, transformOrigin: '70% 100%',
          }}
        >
          {content}
          <svg width={90} height={80} viewBox="0 0 90 80" style={{position: 'absolute', left: '68%', top: '100%', marginTop: -6, overflow: 'visible'}}>
            <path d="M0 0 L60 0 L86 76 Z" fill="#ffffff" stroke={tokens.colors.ink} strokeWidth={6} strokeLinejoin="round" />
            <rect x={3} y={-8} width={54} height={10} fill="#ffffff" />
          </svg>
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
