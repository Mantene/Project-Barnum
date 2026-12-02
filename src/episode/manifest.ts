// Everything a composition needs to render an episode, resolved by the pipeline stages.
import type {Assets} from './assetStage';
import type {MusicPlan} from './music';
import type {EpisodeScript} from './schema';
import type {Timeline} from './timing';
import type {VoicedScene} from './voiceStage';

export type EpisodeManifest = {
  script: EpisodeScript;
  timeline: Timeline;
  voiced: VoicedScene[];
  props: Assets['props'];
  sfx: Assets['sfx'];
  music: {src: string; plan: MusicPlan} | null;
  /** The closing card's muttered line, voiced (null when the script has no outro mutter). */
  outro: VoicedScene | null;
};
