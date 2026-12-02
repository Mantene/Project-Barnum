import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {describe, expect, it, vi} from 'vitest';
import fixture from '../fixtures/script-min.json';
import {parseScript} from '../../src/episode/schema';
import {voiceOutro, voiceStage} from '../../src/episode/voiceStage';
import {monthTotal} from '../../src/pipeline/ledger';

const alignment = {characters: ['H', 'i'], character_start_times_seconds: [0, 0.1], character_end_times_seconds: [0.1, 0.2]};
const ok = () => new Response(JSON.stringify({audio_base64: Buffer.from('mp3').toString('base64'), alignment}), {status: 200});

describe('voiceStage', () => {
  it('re-voices only changed scenes', async () => {
    const base = mkdtempSync(join(tmpdir(), 'vs-'));
    const ledgerDir = join(base, 'ledger');
    const {script} = parseScript(JSON.parse(JSON.stringify(fixture)));
    script.scenes = script.scenes.slice(0, 2);
    const deps = (fetchImpl: typeof fetch) => ({fetchImpl, ledgerDir, base, durationOf: async () => 2.5, baseDelayMs: 1});

    const f1 = vi.fn(async () => ok());
    const v1 = await voiceStage(script, 'episodes/900-test-ok', deps(f1));
    expect(f1).toHaveBeenCalledTimes(2);
    expect(v1[0]).toMatchObject({id: 'intro', durationS: 2.5});
    expect(v1[0].audio).toMatch(/^media\/episodes\/900\/voice\/intro-[0-9a-f]{10}\.mp3$/);

    const f2 = vi.fn(async () => ok());
    await voiceStage(script, 'episodes/900-test-ok', deps(f2));
    expect(f2).not.toHaveBeenCalled();

    const before = monthTotal('elevenlabs', {dir: ledgerDir});
    script.scenes[1].narration = 'A brand new line.';
    const f3 = vi.fn(async () => ok());
    await voiceStage(script, 'episodes/900-test-ok', deps(f3));
    expect(f3).toHaveBeenCalledTimes(1);
    expect(monthTotal('elevenlabs', {dir: ledgerDir}) - before).toBe('A brand new line.'.length);
  });

  it('uses normalized alignment for the mouth when present', async () => {
    const base = mkdtempSync(join(tmpdir(), 'vs-'));
    const normalized = {...alignment, characters: ['h', 'i']};
    const fetchImpl = async () =>
      new Response(JSON.stringify({audio_base64: 'bXAz', alignment, normalized_alignment: normalized}), {status: 200});
    const {script} = parseScript(JSON.parse(JSON.stringify(fixture)));
    const v = await voiceStage(script, 'episodes/900-test-ok', {fetchImpl, ledgerDir: join(base, 'l'), base, durationOf: async () => 1, baseDelayMs: 1});
    expect(v[0].mouthAlignment).toEqual(normalized);
    expect(v[0].alignment).toEqual(alignment);
  });

  it('voices the outro mutter once and caches it', async () => {
    const base = mkdtempSync(join(tmpdir(), 'vs-'));
    const {script} = parseScript(JSON.parse(JSON.stringify(fixture)));
    const deps = (fetchImpl: typeof fetch) => ({fetchImpl, ledgerDir: join(base, 'l'), base, durationOf: async () => 3, baseDelayMs: 1});
    expect(await voiceOutro(script, 'episodes/900-test-ok', deps(vi.fn()))).toBeNull();
    script.outro = {mutter: 'Late again.'};
    const f1 = vi.fn(async () => ok());
    const v = await voiceOutro(script, 'episodes/900-test-ok', deps(f1));
    expect(v).toMatchObject({id: 'outro', durationS: 3});
    expect(v!.audio).toMatch(/^media\/episodes\/900\/voice\/outro-[0-9a-f]{10}\.mp3$/);
    const f2 = vi.fn(async () => ok());
    await voiceOutro(script, 'episodes/900-test-ok', deps(f2));
    expect(f2).not.toHaveBeenCalled();
  });
});
