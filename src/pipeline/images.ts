// OpenAI image generation. The proxy injects the real key; we send a placeholder.
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import pricing from '../../config/pricing.json';
import {fetchWithRetry, jsonOrThrow} from './http';
import {assertWithinBudget, recordSpend} from './ledger';

export type ImageModel = 'gpt-image-2' | 'gpt-image-2.6';
export type ImageSize = '1024x1024' | '1536x1024' | '1024x1536';
export type ImageRequest = {
  prompt: string;
  model: ImageModel;
  size: ImageSize;
  quality?: 'low' | 'medium' | 'high';
  background?: 'transparent' | 'opaque';
  outPath: string;
  purpose: string;
  episode?: string;
};
type Usage = {input_tokens: number; output_tokens: number};

const URL = 'https://api.openai.com/v1/images/generations';

export function imageCostUsd(model: ImageModel, usage: Usage): number {
  const p = pricing.openaiImages[model];
  return (usage.input_tokens * p.inputPerM + usage.output_tokens * p.outputPerM) / 1_000_000;
}

function estimateUsd(req: ImageRequest): number {
  const q = req.quality ?? 'medium';
  const [w, h] = req.size.split('x').map(Number);
  const tokens = pricing.estimateOutputTokens[req.model][q] * ((w * h) / (1024 * 1024));
  return imageCostUsd(req.model, {input_tokens: Math.ceil(req.prompt.length / 3), output_tokens: tokens});
}

export async function generateImage(
  req: ImageRequest,
  deps: {fetchImpl?: typeof fetch; ledgerDir?: string; baseDelayMs?: number} = {},
): Promise<{path: string; costUsd: number}> {
  assertWithinBudget('openai', estimateUsd(req), {dir: deps.ledgerDir});
  const body = {
    model: pricing.openaiImages[req.model].apiModel,
    prompt: req.prompt,
    size: req.size,
    quality: req.quality ?? 'medium',
    ...(req.background ? {background: req.background} : {}),
  };
  const res = await fetchWithRetry(
    URL,
    {
      method: 'POST',
      headers: {Authorization: 'Bearer proxy-injected', 'Content-Type': 'application/json'},
      body: JSON.stringify(body),
    },
    {fetchImpl: deps.fetchImpl, baseDelayMs: deps.baseDelayMs},
  );
  const json = await jsonOrThrow<{data: {b64_json: string}[]; usage: Usage}>(res, URL);
  mkdirSync(dirname(req.outPath), {recursive: true});
  writeFileSync(req.outPath, Buffer.from(json.data[0].b64_json, 'base64'));
  const costUsd = imageCostUsd(req.model, json.usage);
  recordSpend(
    {service: 'openai', amount: costUsd, unit: 'usd', purpose: req.purpose, episode: req.episode},
    {dir: deps.ledgerDir},
  );
  return {path: req.outPath, costUsd};
}
