import {existsSync, mkdtempSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {monthTotal, recordSpend} from '../../src/pipeline/ledger';
import {listVoices, synthesize} from '../../src/pipeline/voice';

const MP3 = Buffer.from('fake-mp3');
const alignment = {characters: ['H', 'i'], character_start_times_seconds: [0, 0.1], character_end_times_seconds: [0.1, 0.2]};
const ok = () => new Response(JSON.stringify({audio_base64: MP3.toString('base64'), alignment}), {status: 200});

let dir: string;
let ledgerDir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'voice-')); ledgerDir = join(dir, 'ledger'); });
const req = () => ({voiceId: 'v123', text: 'Hi', outPath: join(dir, 'a', 'line.mp3'), purpose: 'test'});

describe('voice', () => {
  it('sends xi-api-key placeholder to with-timestamps', async () => {
    const fetchImpl = vi.fn(async () => ok());
    await synthesize(req(), {fetchImpl, ledgerDir, baseDelayMs: 1});
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.elevenlabs.io/v1/text-to-speech/v123/with-timestamps');
    expect((init.headers as Record<string, string>)['xi-api-key']).toBe('proxy-injected');
    expect(JSON.parse(String(init.body))).toMatchObject({text: 'Hi', model_id: 'eleven_v4'});
  });

  it('writes audio and alignment files', async () => {
    const r = await synthesize(req(), {fetchImpl: async () => ok(), ledgerDir, baseDelayMs: 1});
    expect(readFileSync(r.audioPath)).toEqual(MP3);
    expect(JSON.parse(readFileSync(`${r.audioPath}.alignment.json`, 'utf8'))).toEqual(alignment);
    expect(r.alignment).toEqual(alignment);
  });

  it('records credits = text length', async () => {
    const r = await synthesize(req(), {fetchImpl: async () => ok(), ledgerDir, baseDelayMs: 1});
    expect(r.credits).toBe(2);
    expect(monthTotal('elevenlabs', {dir: ledgerDir})).toBe(2);
  });

  it('checks budget before calling', async () => {
    recordSpend({service: 'elevenlabs', amount: 120999, unit: 'credits', purpose: 'x'}, {dir: ledgerDir});
    const fetchImpl = vi.fn(async () => ok());
    await expect(synthesize(req(), {fetchImpl, ledgerDir, baseDelayMs: 1})).rejects.toThrow(/budget/);
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(existsSync(req().outPath)).toBe(false);
  });

  it('stores normalized alignment when the API sends it', async () => {
    const normalized = {characters: ['h', 'i'], character_start_times_seconds: [0, 0.1], character_end_times_seconds: [0.1, 0.2]};
    const fetchImpl = async () =>
      new Response(JSON.stringify({audio_base64: MP3.toString('base64'), alignment, normalized_alignment: normalized}), {status: 200});
    const r = await synthesize(req(), {fetchImpl, ledgerDir, baseDelayMs: 1});
    expect(r.normalizedAlignment).toEqual(normalized);
    expect(JSON.parse(readFileSync(`${r.audioPath}.normalized.json`, 'utf8'))).toEqual(normalized);
  });

  it('normalizedAlignment is null when absent', async () => {
    const r = await synthesize(req(), {fetchImpl: async () => ok(), ledgerDir, baseDelayMs: 1});
    expect(r.normalizedAlignment).toBeNull();
    expect(existsSync(`${r.audioPath}.normalized.json`)).toBe(false);
  });

  it('listVoices maps id, name and labels', async () => {
    const fetchImpl = async () => new Response(JSON.stringify({voices: [{voice_id: 'a', name: 'Arthur', labels: {accent: 'british'}}]}));
    expect(await listVoices({fetchImpl})).toEqual([{voiceId: 'a', name: 'Arthur', labels: {accent: 'british'}}]);
  });
});
