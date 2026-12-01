// Generates mascot concept drafts. Re-runnable: skips concepts that already exist.
import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {generateImage, imageCostUsd} from '../src/pipeline/images';
import {totalByPurposePrefix} from '../src/pipeline/ledger';

const PHASE0_CAP_USD = 5;
const OUT = 'media/phase0/concepts';
const {base, concepts} = JSON.parse(readFileSync('prompts/mascot/concepts.json', 'utf8')) as {
  base: string;
  concepts: {id: string; prompt: string}[];
};
// Upper-bound estimate for one medium 1024x1024 gpt-image-2 draft, used for the phase cap.
const perImage = imageCostUsd('gpt-image-2', {input_tokens: 400, output_tokens: 800});

for (const c of concepts) {
  const outPath = join(OUT, `${c.id}.png`);
  if (existsSync(outPath)) {
    console.log(`skip ${c.id} (exists)`);
    continue;
  }
  const spent = totalByPurposePrefix('openai', 'phase0-');
  if (spent + perImage > PHASE0_CAP_USD) {
    console.error(`Stopping: phase 0 spend $${spent.toFixed(3)} + $${perImage.toFixed(3)} would exceed $${PHASE0_CAP_USD}.`);
    process.exit(1);
  }
  const r = await generateImage({
    prompt: `${base}\n\nCharacter: ${c.prompt}`,
    model: 'gpt-image-2',
    size: '1024x1024',
    quality: 'medium',
    outPath,
    purpose: 'phase0-concepts',
  });
  console.log(`${c.id}: $${r.costUsd.toFixed(4)}`);
}
console.log(`phase 0 image spend so far: $${totalByPurposePrefix('openai', 'phase0-').toFixed(3)}`);
