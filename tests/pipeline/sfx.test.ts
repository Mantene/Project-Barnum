import {execFileSync} from 'node:child_process';
import {existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {describe, expect, it, vi} from 'vitest';
import {monthTotal, recordSpend} from '../../src/pipeline/ledger';
import {measurePeakDb} from '../../src/pipeline/loudnorm';
import {ensureLibrarySfx, generateSfx} from '../../src/pipeline/sfx';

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

describe('ensureLibrarySfx', () => {
  // A real, quiet mp3 (peak about -30 dBFS), as the API would return it.
  const quietMp3 = () => {
    const dir = mkdtempSync(join(tmpdir(), 'q-'));
    const f = join(dir, 'q.mp3');
    execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=f=440:d=0.5', '-af', 'volume=-30dB', f]);
    return readFileSync(f);
  };

  it('generates a missing effect and writes it already peak-normalized, with no leftovers', async () => {
    const libDir = mkdtempSync(join(tmpdir(), 'lib-'));
    const ledgerDir = join(libDir, 'ledger');
    const fetchImpl = vi.fn(async () => new Response(quietMp3(), {status: 200}));
    const r = await ensureLibrarySfx('pop', {prompt: 'a pop', durationSeconds: 0.5}, libDir, {fetchImpl, ledgerDir, baseDelayMs: 1});
    expect(r.generated).toBe(true);
    expect(Math.abs((await measurePeakDb(join(libDir, 'pop.mp3'))) + 6)).toBeLessThan(1);
    expect(readdirSync(libDir).filter((f) => f.endsWith('.mp3'))).toEqual(['pop.mp3']);
  }, 30_000);

  it('leaves an existing effect untouched and spends nothing', async () => {
    const libDir = mkdtempSync(join(tmpdir(), 'lib-'));
    writeFileSync(join(libDir, 'pop.mp3'), 'committed');
    const fetchImpl = vi.fn(async () => new Response(quietMp3()));
    const r = await ensureLibrarySfx('pop', {prompt: 'a pop', durationSeconds: 0.5}, libDir, {fetchImpl, ledgerDir: join(libDir, 'ledger')});
    expect(r.generated).toBe(false);
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(readFileSync(join(libDir, 'pop.mp3'), 'utf8')).toBe('committed');
  });

  it('finishes a paid raw download left by a crashed run instead of paying again', async () => {
    const libDir = mkdtempSync(join(tmpdir(), 'lib-'));
    writeFileSync(join(libDir, 'pop.raw.mp3'), quietMp3());
    const fetchImpl = vi.fn(async () => new Response(quietMp3()));
    const r = await ensureLibrarySfx('pop', {prompt: 'a pop', durationSeconds: 0.5}, libDir, {fetchImpl, ledgerDir: join(libDir, 'ledger')});
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(r).toEqual({generated: true, credits: 0});
    expect(Math.abs((await measurePeakDb(join(libDir, 'pop.mp3'))) + 6)).toBeLessThan(1);
    expect(existsSync(join(libDir, 'pop.raw.mp3'))).toBe(false);
  }, 30_000);
});
