import {mkdtempSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {describe, expect, it, vi} from 'vitest';
import {monthTotal, recordSpend} from '../../src/pipeline/ledger';
import {generateSfx} from '../../src/pipeline/sfx';

const MP3 = Buffer.from('sfx-bytes');
describe('generateSfx', () => {
  it('posts text and duration, writes the mp3 and records credits', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sfx-'));
    const ledgerDir = join(dir, 'ledger');
    const fetchImpl = vi.fn(async () => new Response(MP3, {status: 200}));
    const out = join(dir, 'pop.mp3');
    await generateSfx({text: 'a pop', durationSeconds: 0.6, outPath: out, purpose: 'sfx-library'}, {fetchImpl, ledgerDir, baseDelayMs: 1});
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.elevenlabs.io/v1/sound-generation');
    expect((init.headers as Record<string, string>)['xi-api-key']).toBe('proxy-injected');
    expect(JSON.parse(String(init.body))).toEqual({text: 'a pop', duration_seconds: 0.6});
    expect(readFileSync(out)).toEqual(MP3);
    expect(monthTotal('elevenlabs', {dir: ledgerDir})).toBe(7);
  });

  it('checks budget first', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sfx-'));
    const ledgerDir = join(dir, 'ledger');
    recordSpend({service: 'elevenlabs', amount: 120990, unit: 'credits', purpose: 'x'}, {dir: ledgerDir});
    const fetchImpl = vi.fn(async () => new Response(MP3));
    await expect(generateSfx({text: 'a', durationSeconds: 1, outPath: join(dir, 'a.mp3'), purpose: 'x'}, {fetchImpl, ledgerDir})).rejects.toThrow(/budget/);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
