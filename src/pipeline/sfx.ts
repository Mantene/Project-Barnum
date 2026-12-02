// ElevenLabs sound-effect generation. The proxy injects the real key.
import {existsSync, mkdirSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {ApiError, fetchWithRetry} from './http';
import {assertWithinBudget, recordSpend} from './ledger';
import {peakNormalize} from './loudnorm';

const URL = 'https://api.elevenlabs.io/v1/sound-generation';
/** Credits per second of generated sound (measured 2026-12-01: 101 credits for 9.8 s; rounded up). */
export const SFX_CREDITS_PER_SECOND = 11;

type SfxDeps = {fetchImpl?: typeof fetch; ledgerDir?: string; baseDelayMs?: number};

export async function generateSfx(
  req: {text: string; durationSeconds: number; outPath: string; purpose: string; episode?: string},
  deps: SfxDeps = {},
): Promise<{path: string; credits: number}> {
  const credits = Math.ceil(req.durationSeconds * SFX_CREDITS_PER_SECOND);
  assertWithinBudget('elevenlabs', credits, {dir: deps.ledgerDir});
  const res = await fetchWithRetry(
    URL,
    {
      method: 'POST',
      headers: {'xi-api-key': 'proxy-injected', 'Content-Type': 'application/json'},
      body: JSON.stringify({text: req.text, duration_seconds: req.durationSeconds}),
    },
    {fetchImpl: deps.fetchImpl, baseDelayMs: deps.baseDelayMs},
  );
  if (!res.ok) throw new ApiError(res.status, await res.text(), URL);
  mkdirSync(dirname(req.outPath), {recursive: true});
  writeFileSync(req.outPath, Buffer.from(await res.arrayBuffer()));
  recordSpend({service: 'elevenlabs', amount: credits, unit: 'credits', purpose: req.purpose, episode: req.episode}, {dir: deps.ledgerDir});
  return {path: req.outPath, credits};
}

/** Every library effect peaks here; playback volume is set in the renderer. */
export const SFX_PEAK_DB = -6;

/**
 * Makes sure the library effect `<libDir>/<id>.mp3` exists. A missing one is generated and
 * peak-normalized to SFX_PEAK_DB exactly once, as part of creating it: the paid download goes to
 * `<id>.raw.mp3`, is normalized into `<id>.mp3`, and is then deleted.
 *
 * An existing `<id>.mp3` is never touched. Re-normalizing an mp3 re-encodes it, and the encoder
 * moves the peak again, so a "fix it if it is off" pass never settles and degrades the file on
 * every run (generation loss). A raw file left by a crashed run is finished without paying again.
 */
export async function ensureLibrarySfx(
  id: string,
  entry: {prompt: string; durationSeconds: number},
  libDir: string,
  deps: SfxDeps = {},
): Promise<{generated: boolean; credits: number}> {
  const out = join(libDir, `${id}.mp3`);
  if (existsSync(out)) return {generated: false, credits: 0};
  const raw = join(libDir, `${id}.raw.mp3`);
  let credits = 0;
  if (!existsSync(raw)) {
    credits = (await generateSfx({text: entry.prompt, durationSeconds: entry.durationSeconds, outPath: raw, purpose: 'sfx-library'}, deps)).credits;
  }
  const tmp = join(libDir, `${id}.tmp.mp3`);
  await peakNormalize(raw, tmp, SFX_PEAK_DB);
  renameSync(tmp, out);
  rmSync(raw);
  return {generated: true, credits};
}
