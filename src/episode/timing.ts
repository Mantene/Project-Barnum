// Episode timeline: scenes laid end to end, and word cues converted to times.
import {charsToWords} from '../pipeline/alignment';
import {normWord, type Cue} from './schema';
import type {VoicedScene} from './voiceStage';

export type TimelineScene = {id: string; startFrame: number; durationFrames: number; audioStartFrame: number};
export type Timeline = {fps: number; totalFrames: number; scenes: TimelineScene[]};

const LEAD_S = 0.5;
const TAIL_S = 1.5;

/**
 * Narration for scene i starts at audioStartFrame (after any pauseBefore). Scenes tile the video: each scene's visuals
 * run from its audio start (the first from frame 0) until the next scene's audio starts.
 */
export function buildTimeline(scenes: VoicedScene[], fps = 30, gapS = 0.35, pausesS: number[] = []): Timeline {
  const audioStarts: number[] = [];
  const pauses = scenes.map((_, i) => Math.round((pausesS[i] ?? 0) * fps));
  let f = Math.round(LEAD_S * fps);
  for (const [i, s] of scenes.entries()) {
    f += pauses[i];
    audioStarts.push(f);
    f += Math.ceil(s.durationS * fps) + Math.round(gapS * fps);
  }
  const lastEnd = audioStarts.length ? audioStarts[audioStarts.length - 1] + Math.ceil(scenes[scenes.length - 1].durationS * fps) : 0;
  const totalFrames = lastEnd + Math.round(TAIL_S * fps);
  const timelineScenes = scenes.map((s, i) => {
    // A scene's visuals begin at its pause, so a scene-start sound plays over the new scene.
    const startFrame = i === 0 ? 0 : audioStarts[i] - pauses[i];
    const end = i + 1 < scenes.length ? audioStarts[i + 1] - pauses[i + 1] : totalFrames;
    return {id: s.id, startFrame, durationFrames: end - startFrame, audioStartFrame: audioStarts[i]};
  });
  return {fps, totalFrames, scenes: timelineScenes};
}

/** Seconds from the scene's audio start to the start of the cued word. */
export function cueTime(scene: VoicedScene, cue: Cue): number {
  const want = normWord(cue.atWord);
  const hits = charsToWords(scene.alignment).filter((w) => normWord(w.text) === want);
  const hit = hits[(cue.occurrence ?? 1) - 1];
  if (!hit) throw new Error(`scene "${scene.id}": cue word "${cue.atWord}" (occurrence ${cue.occurrence ?? 1}) not found in the voiced audio`);
  return hit.start;
}
