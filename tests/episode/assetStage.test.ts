import {copyFileSync, existsSync, mkdirSync, mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import fixture from '../fixtures/script-min.json';
import {assetStage} from '../../src/episode/assetStage';
import {measurePeakDb} from '../../src/pipeline/loudnorm';
import {parseScript, type EpisodeScript} from '../../src/episode/schema';

const PNG = Buffer.from('png');
const ok = () => new Response(JSON.stringify({data: [{b64_json: PNG.toString('base64')}], usage: {input_tokens: 10, output_tokens: 100}}), {status: 200});
let base: string;
let script: EpisodeScript;
beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'as-'));
  mkdirSync(join(base, 'assets/sfx'), {recursive: true});
  writeFileSync(join(base, 'assets/sfx/library.json'), JSON.stringify({pop: {prompt: 'pop', durationSeconds: 0.5}}));
  writeFileSync(join(base, 'assets/sfx/pop.mp3'), 'mp3');
  script = parseScript(JSON.parse(JSON.stringify(fixture))).script;
});
const run = (fetchImpl: typeof fetch) => assetStage(script, 'episodes/900-test-ok', {fetchImpl, base, ledgerDir: join(base, 'ledger'), baseDelayMs: 1});
const promptOf = (f: ReturnType<typeof vi.fn>) => JSON.parse(String((f.mock.calls[0] as unknown as [string, RequestInit])[1].body)).prompt as string;

describe('assetStage', () => {
  it('uses flat style for words and maps props and sfx to public paths', async () => {
    const f = vi.fn(async () => ok());
    const r = await run(f);
    expect(promptOf(f)).toContain('Flat vector');
    expect(promptOf(f)).toContain('an 1839 newspaper');
    expect(r.props.newspaper).toMatch(/^media\/episodes\/900\/props\/newspaper-[0-9a-f]{10}\.png$/);
    expect(existsSync(join(base, 'public', r.props.newspaper))).toBe(true);
    expect(r.sfx.pop).toBe('media/sfx/pop.mp3');
    expect(existsSync(join(base, 'public/media/sfx/pop.mp3'))).toBe(true);
  });

  it('uses collage style for adulting', async () => {
    script.series = 'adulting';
    const f = vi.fn(async () => ok());
    await run(f);
    expect(promptOf(f)).toContain('Cut-paper collage');
  });

  it('caches props by prompt hash', async () => {
    await run(vi.fn(async () => ok()));
    const f2 = vi.fn(async () => ok());
    await run(f2);
    expect(f2).not.toHaveBeenCalled();
  });

  it('rejects unknown sfx id', async () => {
    script.scenes[0].sfx[0].id = 'kazoo';
    await expect(run(vi.fn(async () => ok()))).rejects.toThrow(/"kazoo".*pop/s);
  });

  it('generates a library sound that is listed but missing', async () => {
    writeFileSync(join(base, 'assets/sfx/library.json'), JSON.stringify({pop: {prompt: 'pop', durationSeconds: 0.5}}));
    copyFileSync(join(base, 'assets/sfx/library.json'), join(base, 'x.json'));
    const {rmSync} = await import('node:fs');
    rmSync(join(base, 'assets/sfx/pop.mp3'));
    const {execFileSync} = await import('node:child_process');
    const raw = join(base, 'q.mp3');
    execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=f=440:d=0.5', '-af', 'volume=-30dB', raw]);
    const mp3 = (await import('node:fs')).readFileSync(raw);
    const f = vi.fn(async (url: string) => (String(url).includes('sound-generation') ? new Response(mp3) : ok()));
    await run(f as unknown as typeof fetch);
    expect(existsSync(join(base, 'assets/sfx/pop.mp3'))).toBe(true);
    expect(Math.abs((await measurePeakDb(join(base, 'assets/sfx/pop.mp3'))) + 6)).toBeLessThan(1);
  }, 30_000);
});
