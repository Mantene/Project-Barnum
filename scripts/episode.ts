// Episode pipeline CLI.
//   npm run script scripts/episode.ts <episodeDir> <stage>
// stage: validate | voice | assets | render | short | thumbnail | package | all
import {execFileSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {assetStage} from '../src/episode/assetStage';
import {buildManifest, loadScript} from '../src/episode/buildManifest';
import {description, scriptReview, tags, uploadSheet} from '../src/episode/describe';
import type {EpisodeManifest} from '../src/episode/manifest';
import {episodePaths} from '../src/episode/paths';
import {toSrt} from '../src/episode/srt';
import {voiceStage} from '../src/episode/voiceStage';
import {monthTotal, type LedgerEntry} from '../src/pipeline/ledger';
import {loudnorm, measureLufs} from '../src/pipeline/loudnorm';

const [dir, stage] = process.argv.slice(2);
const STAGES = ['review', 'validate', 'voice', 'assets', 'render', 'short', 'thumbnail', 'package', 'all'];
if (!dir || !STAGES.includes(stage)) {
  console.error(`usage: episode.ts <episodeDir> <${STAGES.join('|')}>`);
  process.exit(1);
}

const {script, warnings} = loadScript(dir);
warnings.forEach((w) => console.warn(`warning: ${w}`));
const p = episodePaths(script, dir);
mkdirSync(p.out, {recursive: true});

const remotion = (args: string[]) => execFileSync('npx', ['remotion', ...args, '--log=error'], {stdio: 'inherit'});
let manifestPath: string | null = null;
const manifest = async (): Promise<{m: EpisodeManifest; path: string}> => {
  const r = await buildManifest(dir);
  manifestPath = r.path;
  return {m: r.manifest, path: r.path};
};

async function renderVideo(id: 'Episode' | 'Short', name: string) {
  const {path} = manifestPath ? {path: manifestPath} : await manifest();
  const raw = join(p.out, `${name}-raw.mp4`);
  remotion(['render', 'src/index.ts', id, raw, `--props=${path}`]);
  const out = join(p.out, `${name}.mp4`);
  await loudnorm(raw, out);
  console.log(`${out}: ${(await measureLufs(out)).toFixed(1)} LUFS`);
}

async function thumbnails() {
  const {path} = manifestPath ? {path: manifestPath} : await manifest();
  const data = JSON.parse(readFileSync(path, 'utf8'));
  for (const variant of [0, 1]) {
    const props = join(p.media, `thumb-${variant}.json`);
    writeFileSync(props, JSON.stringify({...data, variant}));
    remotion(['still', 'src/index.ts', 'Thumbnail', join(p.out, `thumb-${variant}.png`), `--props=${props}`]);
  }
}

function costNote(): string {
  const rows: LedgerEntry[] = readdirSync('ledger')
    .filter((f) => f.endsWith('.jsonl'))
    .flatMap((f) => readFileSync(join('ledger', f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as LedgerEntry))
    .filter((e) => e.episode === p.nnn);
  const sum = (s: string) => rows.filter((r) => r.service === s).reduce((n, r) => n + r.amount, 0);
  return [
    `# Cost — episode ${p.nnn} (${script.title})`,
    '',
    `- OpenAI images: $${sum('openai').toFixed(2)}`,
    `- ElevenLabs: ${Math.round(sum('elevenlabs'))} credits`,
    '',
    `Month to date: OpenAI $${monthTotal('openai').toFixed(2)} of $10; ElevenLabs ${Math.round(monthTotal('elevenlabs'))} of 121,000 credits.`,
    '',
  ].join('\n');
}

async function pack() {
  const {m} = manifestPath ? {m: JSON.parse(readFileSync(manifestPath, 'utf8')).manifest as EpisodeManifest} : await manifest();
  const creditPath = `assets/music/${script.music}.txt`;
  const credit = existsSync(creditPath) ? readFileSync(creditPath, 'utf8').trim().split('\n') : [];
  writeFileSync(join(p.out, 'description.txt'), `${description(script, m.timeline, credit)}\nTags: ${tags(script).join(', ')}\n`);
  writeFileSync(join(p.out, 'captions.srt'), toSrt(m.voiced, m.timeline));
  writeFileSync(join(p.out, 'upload.md'), uploadSheet(script, m.timeline, credit));
  writeFileSync(join(p.out, 'cost.md'), costNote());
  copyFileSync(join(dir, 'script.json'), join(p.out, 'script.json'));
  console.log(`package ready in ${p.out}:`);
  for (const f of readdirSync(p.out).filter((f) => !f.includes('-raw'))) console.log(`  ${f}`);
}

if (stage === 'voice') await voiceStage(script, dir);
if (stage === 'assets') await assetStage(script, dir);
if (stage === 'render' || stage === 'all') await renderVideo('Episode', 'main');
if (stage === 'short' || stage === 'all') await renderVideo('Short', 'short');
if (stage === 'thumbnail' || stage === 'all') await thumbnails();
if (stage === 'package' || stage === 'all') await pack();
if (stage === 'review') {
  const out = join('out/episodes', `${p.nnn}-script-review.md`);
  writeFileSync(out, scriptReview(script));
  console.log(`wrote ${out}`);
}
if (stage === 'validate') console.log(`ok: ${script.scenes.length} scenes, ${warnings.length} warning(s)`);
