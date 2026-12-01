// Turns a list of timed beats into the puppet's state at any moment.
import type {Emotion, Pose} from './poses';

export type Beat = {t: number; pose: Pose; emotion?: Emotion};
export type PuppetState = {
  pose: Pose;
  emotion: Emotion;
  /** Seconds since the pose last changed (Infinity before the first change), for the snap squash. */
  sincePoseChange: number;
};

export function puppetStateAt(timeSeconds: number, beats: Beat[]): PuppetState {
  const sorted = [...beats].sort((a, b) => a.t - b.t);
  let i = 0;
  while (i + 1 < sorted.length && sorted[i + 1].t <= timeSeconds) i++;
  const cur = sorted[i];
  let since = Infinity;
  for (let k = i; k > 0; k--) {
    if (sorted[k].pose !== sorted[k - 1].pose) {
      since = timeSeconds - sorted[k].t;
      break;
    }
  }
  return {pose: cur.pose, emotion: cur.emotion ?? 'neutral', sincePoseChange: since};
}

/** Blink for 4 frames roughly every 3.5 s, with an occasional double blink. */
export const isBlinking = (frame: number, fps: number) => {
  const period = Math.round(fps * 3.5);
  const f = (frame + 17) % period;
  return f < 4 || (Math.floor((frame + 17) / period) % 3 === 2 && f >= 9 && f < 13);
};
