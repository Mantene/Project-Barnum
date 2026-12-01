// How the background music bed plays under an episode.
export type MusicPlan = {loop: boolean; fadeOutStartS: number; volume: number};

export const MUSIC_VOLUME = 0.12;
const FADE_S = 2;

export function musicPlan(trackDurationS: number | null, episodeS: number): MusicPlan | null {
  if (trackDurationS === null || !(trackDurationS > 0)) return null;
  return {loop: trackDurationS < episodeS, fadeOutStartS: Math.max(0, episodeS - FADE_S), volume: MUSIC_VOLUME};
}

/** Music volume at time t (seconds): a short fade-in, then the bed, then a fade-out. */
export function musicVolumeAt(t: number, plan: MusicPlan, episodeS: number): number {
  const fadeIn = Math.min(1, t / 1);
  const fadeOut = t <= plan.fadeOutStartS ? 1 : Math.max(0, (episodeS - t) / (episodeS - plan.fadeOutStartS || 1));
  return plan.volume * fadeIn * fadeOut;
}
