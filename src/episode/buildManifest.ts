// Node side: runs validate -> voice -> assets -> timeline -> music and writes the manifest
// the compositions render from.
import {copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {assetStage} from './assetStage';
import type {EpisodeManifest} from './manifest';
import {musicPlan} from './music';
import {episodePaths} from './paths';
import {parseScript, type EpisodeScript} from './schema';
import {buildTimeline} from './timing';
import {probeDuration, voiceOutro, voiceStage} from './voiceStage';

/** Length of the closing card that holds YouTube's end-screen elements. */
export const OUTRO_S = 20;

export function loadScript(dir: string): {script: EpisodeScript; warnings: string[]} {
  return parseScript(JSON.parse(readFileSync(join(dir, 'script.json'), 'utf8')), {fileExists: existsSync});
}

export async function buildManifest(dir: string): Promise<{manifest: EpisodeManifest; path: string; warnings: string[]}> {
  const {script, warnings} = loadScript(dir);
  const p = episodePaths(script, dir);
  const voiced = await voiceStage(script, dir);
  const outro = await voiceOutro(script, dir);
  const assets = await assetStage(script, dir);
  const timeline = buildTimeline(voiced, 30, 0.35, script.scenes.map((s) => s.pauseBefore ?? 0), OUTRO_S, script.scenes.map((s) => s.pauseAfter ?? 0));

  let music: EpisodeManifest['music'] = null;
  const track = `assets/music/${script.music}.mp3`;
  if (existsSync(track)) {
    mkdirSync('public/media/music', {recursive: true});
    copyFileSync(track, `public/media/music/${script.music}.mp3`);
    const plan = musicPlan(await probeDuration(track), timeline.totalFrames / timeline.fps);
    if (plan) music = {src: `media/music/${script.music}.mp3`, plan};
  } else {
    warnings.push(`music track ${track} not found; rendering without music`);
  }

  const manifest: EpisodeManifest = {script, timeline, voiced, props: assets.props, sfx: assets.sfx, music, outro};
  mkdirSync(p.media, {recursive: true});
  const path = join(p.media, 'manifest.json');
  writeFileSync(path, JSON.stringify({manifest}));
  return {manifest, path, warnings};
}
