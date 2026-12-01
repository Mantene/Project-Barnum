// ElevenLabs sound-effect generation. The proxy injects the real key.
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {ApiError, fetchWithRetry} from './http';
import {assertWithinBudget, recordSpend} from './ledger';

const URL = 'https://api.elevenlabs.io/v1/sound-generation';
/** Credits per second of generated sound (measured 2026-12-01: 101 credits for 9.8 s; rounded up). */
export const SFX_CREDITS_PER_SECOND = 11;

export async function generateSfx(
  req: {text: string; durationSeconds: number; outPath: string; purpose: string; episode?: string},
  deps: {fetchImpl?: typeof fetch; ledgerDir?: string; baseDelayMs?: number} = {},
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
