// Where an episode's files live. `base` is the repo root (overridable for tests).
import {join} from 'node:path';
import type {EpisodeScript} from './schema';

export const episodeNo = (script: Pick<EpisodeScript, 'number'>) => String(script.number).padStart(3, '0');

export function episodePaths(script: Pick<EpisodeScript, 'number'>, dir: string, base = '.') {
  const nnn = episodeNo(script);
  const publicRel = `media/episodes/${nnn}`; // path as the renderer sees it (staticFile)
  return {
    nnn,
    root: join(base, dir), // episodes/NNN-slug: brief.md, script.json
    media: join(base, 'media/episodes', nnn), // generated, git-ignored
    public: join(base, 'public', publicRel), // copies the renderer reads
    publicRel,
    out: join(base, 'out/episodes', nnn), // deliverables
  };
}
