import {execFileSync} from 'node:child_process';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {describe, expect, it} from 'vitest';
import {loudnorm, measureLufs} from '../../src/pipeline/loudnorm';

describe('loudnorm', () => {
  it('brings a quiet signal to -14 LUFS within 1 LU', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'ln-'));
    const quiet = join(dir, 'quiet.wav');
    const out = join(dir, 'out.wav');
    // 4 s of pink-ish noise, attenuated to roughly -30 LUFS
    execFileSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'anoisesrc=d=4:c=pink:a=0.05', '-af', 'volume=-14dB', quiet]);
    expect(await measureLufs(quiet)).toBeLessThan(-25);
    await loudnorm(quiet, out);
    expect(Math.abs((await measureLufs(out)) + 14)).toBeLessThan(1);
  }, 60_000);
});
