// OpenAI image generation. The proxy injects the real key; we send a placeholder.
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {basename, dirname} from 'node:path';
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
  return finish(req, res, URL, deps.ledgerDir);
}

async function finish(req: ImageRequest, res: Response, url: string, ledgerDir?: string) {
  const json = await jsonOrThrow<{data: {b64_json: string}[]; usage: Usage}>(res, url);
  mkdirSync(dirname(req.outPath), {recursive: true});
  writeFileSync(req.outPath, Buffer.from(json.data[0].b64_json, 'base64'));
  const costUsd = imageCostUsd(req.model, json.usage);
  recordSpend({service: 'openai', amount: costUsd, unit: 'usd', purpose: req.purpose, episode: req.episode}, {dir: ledgerDir});
  return {path: req.outPath, costUsd};
}

const EDIT_URL = 'https://api.openai.com/v1/images/edits';
const png = (path: string) => new Blob([readFileSync(path)], {type: 'image/png'});

/**
 * Edits or redraws from reference images. With a mask, only the mask's transparent area is
 * repainted (the model may still nudge pixels elsewhere; composite with the mask afterwards).
 */
export async function editImage(
  req: ImageRequest & {images: string[]; mask?: string},
  deps: {fetchImpl?: typeof fetch; ledgerDir?: string; baseDelayMs?: number} = {},
): Promise<{path: string; costUsd: number}> {
  // Reference images add roughly 1,000 input tokens each.
  assertWithinBudget('openai', estimateUsd(req) + (req.images.length * 1100 * pricing.openaiImages[req.model].inputPerM) / 1e6, {
    dir: deps.ledgerDir,
  });
  const form = new FormData();
  form.set('model', pricing.openaiImages[req.model].apiModel);
  form.set('prompt', req.prompt);
  form.set('size', req.size);
  form.set('quality', req.quality ?? 'medium');
  if (req.background) form.set('background', req.background);
  for (const img of req.images) form.append('image[]', png(img), basename(img));
  if (req.mask) form.set('mask', png(req.mask), basename(req.mask));
  const res = await fetchWithRetry(
    EDIT_URL,
    {method: 'POST', headers: {Authorization: 'Bearer proxy-injected'}, body: form},
    {fetchImpl: deps.fetchImpl, baseDelayMs: deps.baseDelayMs},
  );
  return finish(req, res, EDIT_URL, deps.ledgerDir);
}
