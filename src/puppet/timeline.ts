// Turns a list of timed beats into the puppet's state at any frame, easing between poses.
import type {Emotion} from './parts/Eyes';
import {poses, type Pose} from './poses';

export type Beat = {t: number; pose: Pose; emotion?: Emotion; lookX?: number};
export type PuppetState = {
  pose: Pose;
  emotion: Emotion;
  lookX: number;
  armLeft: number;
  armRight: number;
  bodyTilt: number;
};

const TRANSITION_S = 0.28;
// Ease-out-back: a small overshoot gives poses a bit of snap.
const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** Beats must be sorted by t. Before the first beat the first beat's pose holds. */
export function puppetStateAt(timeSeconds: number, beats: Beat[]): PuppetState {
  let i = 0;
  while (i + 1 < beats.length && beats[i + 1].t <= timeSeconds) i++;
  const cur = beats[i];
  const prev = beats[Math.max(0, i - 1)];
  const p = i === 0 ? 1 : Math.min(1, Math.max(0, (timeSeconds - cur.t) / TRANSITION_S));
  const e = easeOutBack(p);
  const a = poses[prev.pose];
  const b = poses[cur.pose];
  return {
    pose: cur.pose,
    emotion: cur.emotion ?? 'neutral',
    lookX: cur.lookX ?? 0,
    armLeft: lerp(a.armLeft, b.armLeft, e),
    armRight: lerp(a.armRight, b.armRight, e),
    bodyTilt: lerp(a.bodyTilt, b.bodyTilt, e),
  };
}

/** Blink for 4 frames roughly every 3.5 s, offset so it doesn't look mechanical. */
export const isBlinking = (frame: number, fps: number) => {
  const period = Math.round(fps * 3.5);
  const f = (frame + 17) % period;
  return f < 4 || (Math.floor((frame + 17) / period) % 3 === 2 && f >= 9 && f < 13);
};
