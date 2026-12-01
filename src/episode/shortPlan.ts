// Which scenes the 9:16 Short uses: the script's short.sceneIds in order, whole scenes only,
// trimmed from the end to stay under 58 s.
import type {EpisodeManifest} from './manifest';

export const SHORT_MAX_S = 58;
const PAD_S = 0.3;

export type ShortPlan = {scenes: {id: string; fromFrame: number; durationFrames: number}[]; totalFrames: number};

export function shortPlan(m: EpisodeManifest): ShortPlan {
  const fps = m.timeline.fps;
  const max = SHORT_MAX_S * fps;
  const scenes: ShortPlan['scenes'] = [];
  let total = 0;
  for (const id of m.script.short.sceneIds) {
    const t = m.timeline.scenes.find((s) => s.id === id);
    const v = m.voiced.find((s) => s.id === id);
    if (!t || !v) throw new Error(`short: scene "${id}" is not in the episode`);
    const durationFrames = Math.ceil(v.durationS * fps) + Math.round(PAD_S * fps);
    if (total + durationFrames > max) {
      if (!scenes.length) throw new Error(`short: scene "${id}" alone is longer than ${SHORT_MAX_S} s`);
      break;
    }
    scenes.push({id, fromFrame: t.audioStartFrame, durationFrames});
    total += durationFrames;
  }
  return {scenes, totalFrames: total};
}
