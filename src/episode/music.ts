// How the background music bed plays under an episode.
export type MusicPlan = {loop: boolean; fadeOutStartS: number; volume: number};

export const MUSIC_VOLUME = 0.12;
const FADE_S = 2;

export function musicPlan(trackDurationS: number | null, episodeS: number): MusicPlan | null {
  if (trackDurationS === null || !(trackDurationS > 0)) return null;
  return {loop: trackDurationS < episodeS, fadeOutStartS: Math.max(0, episodeS - FADE_S), volume: MUSIC_VOLUME};
}

/**
 * Music volume at time t (seconds) for a render that lasts renderS: a 1 s fade-in, the bed,
 * then a fade-out over the last 2 s of that render (so a Short fades at its own end).
 */
export function musicVolumeAt(t: number, plan: MusicPlan, renderS: number): number {
  const fadeIn = Math.min(1, Math.max(0, t));
  const fadeStart = Math.max(0, renderS - FADE_S);
  const fadeOut = t <= fadeStart ? 1 : Math.max(0, (renderS - t) / FADE_S);
  return plan.volume * fadeIn * fadeOut;
}
