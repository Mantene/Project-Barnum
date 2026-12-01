// Generates (or reuses) an episode's prop images and sound effects, and copies them where the
// renderer can read them.
import {createHash} from 'node:crypto';
import {copyFileSync, existsSync, mkdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import houseStyle from '../../prompts/house-style.json';
import {generateImage} from '../pipeline/images';
import {generateSfx} from '../pipeline/sfx';
import {episodePaths} from './paths';
import type {EpisodeScript} from './schema';

type Deps = {fetchImpl?: typeof fetch; ledgerDir?: string; base?: string; baseDelayMs?: number};
export type Assets = {props: Record<string, string>; sfx: Record<string, string>};

export const propPrompt = (script: EpisodeScript, prompt: string) =>
  `${houseStyle[script.series === 'adulting' ? 'collage' : 'flat']}\n\nThe prop: ${prompt}`;

export async function assetStage(script: EpisodeScript, dir: string, deps: Deps = {}): Promise<Assets> {
  const base = deps.base ?? '.';
  const p = episodePaths(script, dir, base);
  const api = {fetchImpl: deps.fetchImpl, ledgerDir: deps.ledgerDir, baseDelayMs: deps.baseDelayMs};

  // Sound effects: shared library in assets/sfx, generated once per id.
  const libDir = join(base, 'assets/sfx');
  const library = JSON.parse(readFileSync(join(libDir, 'library.json'), 'utf8')) as Record<string, {prompt: string; durationSeconds: number}>;
  const used = [...new Set(script.scenes.flatMap((s) => s.sfx.map((x) => x.id)))];
  const unknown = used.filter((id) => !library[id]);
  if (unknown.length) {
    throw new Error(`unknown sound effect(s) ${unknown.map((u) => `"${u}"`).join(', ')}; known: ${Object.keys(library).join(', ')}`);
  }
  const sfx: Record<string, string> = {};
  mkdirSync(join(base, 'public/media/sfx'), {recursive: true});
  for (const id of used) {
    const src = join(libDir, `${id}.mp3`);
    if (!existsSync(src)) {
      await generateSfx({text: library[id].prompt, durationSeconds: library[id].durationSeconds, outPath: src, purpose: 'sfx-library'}, api);
    }
    copyFileSync(src, join(base, 'public/media/sfx', `${id}.mp3`));
    sfx[id] = `media/sfx/${id}.mp3`;
  }

  // Props: one image per prop id, cached by a hash of the full prompt.
  const props: Record<string, string> = {};
  mkdirSync(join(p.media, 'props'), {recursive: true});
  mkdirSync(join(p.public, 'props'), {recursive: true});
  for (const prop of script.scenes.flatMap((s) => s.props)) {
    if (props[prop.id]) continue;
    const prompt = propPrompt(script, prop.prompt);
    const file = `${prop.id}-${createHash('sha1').update(prompt).digest('hex').slice(0, 10)}.png`;
    const mediaPath = join(p.media, 'props', file);
    if (!existsSync(mediaPath)) {
      await generateImage(
        {prompt, model: 'gpt-image-2.6', size: '1024x1024', quality: 'medium', background: 'transparent', outPath: mediaPath, purpose: `ep${p.nnn}-props`, episode: p.nnn},
        api,
      );
    }
    copyFileSync(mediaPath, join(p.public, 'props', file));
    props[prop.id] = `${p.publicRel}/props/${file}`;
  }
  return {props, sfx};
}
