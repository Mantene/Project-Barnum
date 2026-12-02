// Voices each scene separately, cached by a hash of voice + model + narration, so editing one
// scene re-voices only that scene.
import {execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync, existsSync, mkdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {promisify} from 'node:util';
import {identity} from '../brand/identity';
import type {CharAlignment} from '../pipeline/alignment';
import {DEFAULT_TTS_MODEL, synthesize} from '../pipeline/voice';
import {episodePaths} from './paths';
import type {EpisodeScript} from './schema';

export type VoicedScene = {
  id: string;
  /** Public-relative path for staticFile(). */
  audio: string;
  durationS: number;
  /** Timing of the narration as written (for on-screen cues). */
  alignment: CharAlignment;
  /** Timing used for lip-sync (normalized when available). */
  mouthAlignment: CharAlignment;
};

export type VoiceDeps = {
  fetchImpl?: typeof fetch;
  ledgerDir?: string;
  base?: string;
  baseDelayMs?: number;
  durationOf?: (path: string) => Promise<number>;
  voiceId?: string;
};

export async function probeDuration(path: string): Promise<number> {
  const {stdout} = await promisify(execFile)('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path]);
  return Number(stdout.trim());
}

export async function voiceStage(
  script: EpisodeScript,
  dir: string,
  deps: VoiceDeps = {},
): Promise<VoicedScene[]> {
  const p = episodePaths(script, dir, deps.base);
  const voiceId = deps.voiceId ?? identity.voiceId;
  if (!voiceId) throw new Error('no voiceId: set identity.voiceId');
  const out: VoicedScene[] = [];
  for (const sc of script.scenes) out.push(await voiceOne(sc.id, sc.narration, voiceId, p, deps));
  return out;
}

type Paths = ReturnType<typeof episodePaths>;

async function voiceOne(id: string, text: string, voiceId: string, p: Paths, deps: VoiceDeps): Promise<VoicedScene> {
  const mediaDir = join(p.media, 'voice');
  const publicDir = join(p.public, 'voice');
  mkdirSync(mediaDir, {recursive: true});
  mkdirSync(publicDir, {recursive: true});
  const hash = createHash('sha1').update(`${voiceId}|${DEFAULT_TTS_MODEL}|${text}`).digest('hex').slice(0, 10);
  const file = `${id}-${hash}.mp3`;
  const mediaPath = join(mediaDir, file);
  if (!existsSync(mediaPath)) {
    await synthesize(
      {voiceId, text, outPath: mediaPath, purpose: `ep${p.nnn}-voice`, episode: p.nnn},
      {fetchImpl: deps.fetchImpl, ledgerDir: deps.ledgerDir, baseDelayMs: deps.baseDelayMs},
    );
  }
  copyFileSync(mediaPath, join(publicDir, file));
  const alignment = JSON.parse(readFileSync(`${mediaPath}.alignment.json`, 'utf8')) as CharAlignment;
  const normPath = `${mediaPath}.normalized.json`;
  const mouthAlignment = existsSync(normPath) ? (JSON.parse(readFileSync(normPath, 'utf8')) as CharAlignment) : alignment;
  return {id, audio: `${p.publicRel}/voice/${file}`, durationS: await (deps.durationOf ?? probeDuration)(mediaPath), alignment, mouthAlignment};
}

/** Voices the closing card's muttered line, or returns null when the script has none. */
export async function voiceOutro(script: EpisodeScript, dir: string, deps: VoiceDeps = {}): Promise<VoicedScene | null> {
  if (!script.outro) return null;
  const voiceId = deps.voiceId ?? identity.voiceId;
  if (!voiceId) throw new Error('no voiceId: set identity.voiceId');
  return voiceOne('outro', script.outro.mutter, voiceId, episodePaths(script, dir, deps.base), deps);
}
