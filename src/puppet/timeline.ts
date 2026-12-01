// Turns a list of timed beats into the puppet's state at any moment.
import type {Emotion, Pose} from './poses';

export type Beat = {t: number; pose: Pose; emotion?: Emotion};
export type PuppetState = {
  pose: Pose;
  emotion: Emotion;
  /** Seconds since the pose last changed (Infinity before the first change), for the snap squash. */
  sincePoseChange: number;
  /** Seconds since the emotion last changed (Infinity before the first change). */
  sinceEmotionChange: number;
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
  let sinceEmotion = Infinity;
  for (let k = i; k > 0; k--) {
    if ((sorted[k].emotion ?? 'neutral') !== (sorted[k - 1].emotion ?? 'neutral')) {
      sinceEmotion = timeSeconds - sorted[k].t;
      break;
    }
  }
  return {pose: cur.pose, emotion: cur.emotion ?? 'neutral', sincePoseChange: since, sinceEmotionChange: sinceEmotion};
}

/** Blink for 4 frames roughly every 3.5 s, with an occasional double blink. */
export const isBlinking = (frame: number, fps: number) => {
  const period = Math.round(fps * 3.5);
  const f = (frame + 17) % period;
  return f < 4 || (Math.floor((frame + 17) / period) % 3 === 2 && f >= 9 && f < 13);
};

/** How long the closed-crescent "happy" eyes stay before opening again (people don't talk eyes-shut). */
export const HAPPY_EYES_S = 1.1;

/** The eye state to show: "happy" closes the eyes, so it only lasts briefly after it starts. */
export function eyesFor(state: PuppetState): Emotion {
  return state.emotion === 'happy' && state.sinceEmotionChange > HAPPY_EYES_S ? 'neutral' : state.emotion;
}
