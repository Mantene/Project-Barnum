// Two-pass EBU R128 loudness normalization with FFmpeg (YouTube plays back at about -14 LUFS).
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

const run = promisify(execFile);

async function ffmpegStderr(args: string[]): Promise<string> {
  const {stderr} = await run('ffmpeg', ['-hide_banner', '-nostats', ...args], {maxBuffer: 64 * 1024 * 1024});
  return stderr;
}

/** Integrated loudness of a file, in LUFS. */
export async function measureLufs(path: string): Promise<number> {
  const err = await ffmpegStderr(['-i', path, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-']);
  const m = err.match(/Integrated loudness:\s*I:\s*(-?[\d.]+) LUFS/);
  if (!m) throw new Error(`could not measure loudness of ${path}`);
  return Number(m[1]);
}

/**
 * Normalizes audio to targetLufs. Works on audio files and on videos: for a video the
 * picture stream is copied untouched and only the audio is re-encoded (AAC).
 */
export async function loudnorm(inPath: string, outPath: string, targetLufs = -14): Promise<void> {
  const base = `I=${targetLufs}:TP=-1.5:LRA=11`;
  const first = await ffmpegStderr(['-i', inPath, '-af', `loudnorm=${base}:print_format=json`, '-f', 'null', '-']);
  const json = first.slice(first.lastIndexOf('{'), first.lastIndexOf('}') + 1);
  const s = JSON.parse(json) as Record<string, string>;
  const filter =
    `loudnorm=${base}:measured_I=${s.input_i}:measured_TP=${s.input_tp}:measured_LRA=${s.input_lra}` +
    `:measured_thresh=${s.input_thresh}:offset=${s.target_offset}:linear=true`;
  const isVideo = /\.(mp4|mov|mkv|webm)$/i.test(outPath);
  await ffmpegStderr([
    '-y', '-i', inPath, '-af', filter, '-ar', '48000',
    ...(isVideo ? ['-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k'] : []),
    outPath,
  ]);
}

/** Highest sample level of a file, in dBFS. */
export async function measurePeakDb(path: string): Promise<number> {
  const err = await ffmpegStderr(['-i', path, '-af', 'volumedetect', '-f', 'null', '-']);
  const m = err.match(/max_volume:\s*(-?[\d.]+) dB/);
  if (!m) throw new Error(`could not measure peak of ${path}`);
  return Number(m[1]);
}

/** Scales a short clip (a sound effect) so its loudest sample sits at targetDb. */
export async function peakNormalize(inPath: string, outPath: string, targetDb = -6): Promise<void> {
  const gain = targetDb - (await measurePeakDb(inPath));
  await ffmpegStderr(['-y', '-i', inPath, '-af', `volume=${gain.toFixed(2)}dB`, outPath]);
}
