import {existsSync, mkdtempSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {ApiError} from '../../src/pipeline/http';
import {generateImage, imageCostUsd} from '../../src/pipeline/images';
import {monthTotal, recordSpend} from '../../src/pipeline/ledger';

const PNG = Buffer.from('fake-png-bytes');
const okBody = {data: [{b64_json: PNG.toString('base64')}], usage: {input_tokens: 100, output_tokens: 1000}};
const ok = () => new Response(JSON.stringify(okBody), {status: 200});

let dir: string;
let ledgerDir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'img-'));
  ledgerDir = join(dir, 'ledger');
});
const req = () => ({
  prompt: 'a teal circle', model: 'gpt-image-2.6' as const, size: '1024x1024' as const,
  outPath: join(dir, 'out', 'a.png'), purpose: 'test',
});

describe('generateImage', () => {
  it('posts to images/generations with placeholder auth', async () => {
    const fetchImpl = vi.fn(async () => ok());
    await generateImage(req(), {fetchImpl, ledgerDir, baseDelayMs: 1});
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.openai.com/v1/images/generations');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer proxy-injected');
    const body = JSON.parse(String(init.body));
    expect(body.prompt).toBe('a teal circle');
    expect(body.model).toBe('gpt-image-2.6-sunburst');
  });

  it('writes decoded PNG', async () => {
    const r = await generateImage(req(), {fetchImpl: async () => ok(), ledgerDir, baseDelayMs: 1});
    expect(readFileSync(r.path)).toEqual(PNG);
  });

  it('records ledger cost from token usage and pricing.json', async () => {
    const r = await generateImage(req(), {fetchImpl: async () => ok(), ledgerDir, baseDelayMs: 1});
    // 100 input tokens at $8/M + 1000 output tokens at $30/M
    expect(r.costUsd).toBeCloseTo(0.0008 + 0.03, 6);
    expect(monthTotal('openai', {dir: ledgerDir})).toBeCloseTo(r.costUsd, 6);
  });

  it('retries 429 then succeeds', async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response('slow down', {status: 429}))
      .mockResolvedValueOnce(ok());
    await generateImage(req(), {fetchImpl, ledgerDir, baseDelayMs: 1});
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('does not charge ledger on failure', async () => {
    const fetchImpl = async () => new Response('{"error":{"message":"policy"}}', {status: 400});
    await expect(generateImage(req(), {fetchImpl, ledgerDir, baseDelayMs: 1})).rejects.toBeInstanceOf(ApiError);
    expect(monthTotal('openai', {dir: ledgerDir})).toBe(0);
    expect(existsSync(req().outPath)).toBe(false);
  });

  it('checks budget before calling', async () => {
    recordSpend({service: 'openai', amount: 9.99, unit: 'usd', purpose: 'x'}, {dir: ledgerDir});
    const fetchImpl = vi.fn(async () => ok());
    await expect(generateImage(req(), {fetchImpl, ledgerDir, baseDelayMs: 1})).rejects.toThrow(/budget/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('imageCostUsd prices by model', () => {
    expect(imageCostUsd('gpt-image-2', {input_tokens: 1_000_000, output_tokens: 0})).toBe(8);
  });
});
