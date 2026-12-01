// Scene layouts for landscape (16:9 episode) and portrait (9:16 Short) frames. Pure geometry,
// so it can be tested; components read the boxes it returns.
import type {Layout} from '../episode/schema';

export const PUPPET_BOX = {w: 1024, h: 1536};
type Frame = {w: number; h: number};
type Rect = {x: number; y: number; w: number; h: number};
export type Slot = {x: number; y: number; size: number};
export type SceneLayout = {
  host: {x: number; y: number; scale: number} | null;
  propSlots: Record<'left' | 'right' | 'center', Slot>;
  textBox: Rect;
};

function slotsIn(r: Rect): Record<'left' | 'right' | 'center', Slot> {
  const center = Math.floor(Math.min(r.w * 0.6, r.h));
  const side = Math.floor(Math.min(r.w * 0.42, r.h));
  const cy = (s: number) => Math.round(r.y + (r.h - s) / 2);
  return {
    center: {x: Math.round(r.x + (r.w - center) / 2), y: cy(center), size: center},
    left: {x: Math.round(r.x), y: cy(side), size: side},
    right: {x: Math.round(r.x + r.w - side), y: cy(side), size: side},
  };
}

export function layoutFor(layout: Layout, f: Frame): SceneLayout {
  const portrait = f.h > f.w;
  const m = Math.round(Math.min(f.w, f.h) * 0.04);
  const textH = Math.round(f.h * (portrait ? 0.14 : 0.22));

  let host: SceneLayout['host'] = null;
  let free: Rect = {x: m, y: m, w: f.w - 2 * m, h: f.h - 2 * m};
  if (layout === 'host-left' || layout === 'host-right' || layout === 'host-small') {
    const small = layout === 'host-small';
    const scale = (portrait ? (small ? 0.3 : 0.5) : small ? 0.36 : 0.94) * (f.h / PUPPET_BOX.h);
    const bw = PUPPET_BOX.w * scale;
    const bh = PUPPET_BOX.h * scale;
    const y = f.h - bh; // feet near the bottom edge
    const inset = portrait ? m : layout === 'host-small' ? m : Math.round(f.w * 0.09);
    const x = layout === 'host-left' ? inset : f.w - inset - bw;
    host = {x, y, scale};
    if (portrait) free = {x: m, y: m, w: f.w - 2 * m, h: y - 2 * m};
    else if (layout === 'host-left') free = {x: x + bw + m, y: m, w: f.w - (x + bw + m) - m, h: f.h - 2 * m};
    else free = {x: m, y: m, w: x - 2 * m, h: f.h - 2 * m};
  }

  if (layout === 'kinetic-full') {
    const textBox = {x: m, y: Math.round(f.h * 0.25), w: f.w - 2 * m, h: Math.round(f.h * 0.5)};
    return {host, textBox, propSlots: slotsIn({x: m, y: m, w: f.w - 2 * m, h: textBox.y - 2 * m})};
  }
  if (layout === 'prop-full') {
    const textBox = {x: m, y: f.h - m - textH, w: f.w - 2 * m, h: textH};
    return {host, textBox, propSlots: slotsIn({x: m, y: m, w: f.w - 2 * m, h: textBox.y - 2 * m})};
  }
  const textBox = {x: free.x, y: free.y, w: free.w, h: textH};
  return {host, textBox, propSlots: slotsIn({x: free.x, y: free.y + textH + m, w: free.w, h: free.h - textH - m})};
}
