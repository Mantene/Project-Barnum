// ElevenLabs text-to-speech with character timestamps. The proxy injects the real key.
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import type {CharAlignment} from './alignment';
import {fetchWithRetry, jsonOrThrow} from './http';
import {assertWithinBudget, recordSpend} from './ledger';

const API = 'https://api.elevenlabs.io/v1';
const HEADERS = {'xi-api-key': 'proxy-injected', 'Content-Type': 'application/json'};
export const DEFAULT_TTS_MODEL = 'eleven_v4';

type Deps = {fetchImpl?: typeof fetch; ledgerDir?: string; baseDelayMs?: number};
export type Voice = {voiceId: string; name: string; labels: Record<string, string>};

export async function listVoices(deps: Deps = {}): Promise<Voice[]> {
  const url = `${API}/voices`;
  const res = await fetchWithRetry(url, {headers: HEADERS}, {fetchImpl: deps.fetchImpl, baseDelayMs: deps.baseDelayMs});
  const json = await jsonOrThrow<{voices: {voice_id: string; name: string; labels?: Record<string, string>}[]}>(res, url);
  return json.voices.map((v) => ({voiceId: v.voice_id, name: v.name, labels: v.labels ?? {}}));
}

export async function synthesize(
  req: {voiceId: string; text: string; modelId?: string; outPath: string; purpose: string; episode?: string},
  deps: Deps = {},
): Promise<{audioPath: string; alignment: CharAlignment; normalizedAlignment: CharAlignment | null; credits: number}> {
  const credits = req.text.length;
  assertWithinBudget('elevenlabs', credits, {dir: deps.ledgerDir});
  const url = `${API}/text-to-speech/${req.voiceId}/with-timestamps`;
  const res = await fetchWithRetry(
    url,
    {method: 'POST', headers: HEADERS, body: JSON.stringify({text: req.text, model_id: req.modelId ?? DEFAULT_TTS_MODEL})},
    {fetchImpl: deps.fetchImpl, baseDelayMs: deps.baseDelayMs},
  );
  const json = await jsonOrThrow<{audio_base64: string; alignment: CharAlignment; normalized_alignment?: CharAlignment | null}>(res, url);
  mkdirSync(dirname(req.outPath), {recursive: true});
  writeFileSync(req.outPath, Buffer.from(json.audio_base64, 'base64'));
  writeFileSync(`${req.outPath}.alignment.json`, JSON.stringify(json.alignment));
  const normalizedAlignment = json.normalized_alignment ?? null;
  // Normalized text spells out digits ("1839" -> "eighteen thirty-nine"), so it suits lip-sync.
  if (normalizedAlignment) writeFileSync(`${req.outPath}.normalized.json`, JSON.stringify(normalizedAlignment));
  recordSpend(
    {service: 'elevenlabs', amount: credits, unit: 'credits', purpose: req.purpose, episode: req.episode},
    {dir: deps.ledgerDir},
  );
  return {audioPath: req.outPath, alignment: json.alignment, normalizedAlignment, credits};
}
