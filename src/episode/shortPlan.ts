// Which scenes the 9:16 Short uses: the script's short.sceneIds in order, whole scenes only,
// trimmed from the end to stay under 58 s, including the end card ("See the full episode at…")
// that follows the last scene.
import type {EpisodeManifest} from './manifest';

export const SHORT_MAX_S = 58;
/** The closing card after the last scene (owner, December 2026). */
export const END_CARD_S = 3;
const PAD_S = 0.3;

export type ShortPlan = {
  scenes: {id: string; fromFrame: number; durationFrames: number}[];
  /** The end card starts here, after the last scene. */
  endCardFrom: number;
  totalFrames: number;
};

export function shortPlan(m: EpisodeManifest): ShortPlan {
  const fps = m.timeline.fps;
  const endCard = Math.round(END_CARD_S * fps);
  const max = SHORT_MAX_S * fps - endCard;
  const scenes: ShortPlan['scenes'] = [];
  let total = 0;
  for (const id of m.script.short.sceneIds) {
    const t = m.timeline.scenes.find((s) => s.id === id);
    const v = m.voiced.find((s) => s.id === id);
    if (!t || !v) throw new Error(`short: scene "${id}" is not in the episode`);
    const durationFrames = Math.ceil(v.durationS * fps) + Math.round(PAD_S * fps);
    if (total + durationFrames > max) {
      if (!scenes.length) throw new Error(`short: scene "${id}" alone is longer than ${SHORT_MAX_S - END_CARD_S} s (${SHORT_MAX_S} s minus the end card)`);
      break;
    }
    scenes.push({id, fromFrame: t.audioStartFrame, durationFrames});
    total += durationFrames;
  }
  return {scenes, endCardFrom: total, totalFrames: total + endCard};
}
