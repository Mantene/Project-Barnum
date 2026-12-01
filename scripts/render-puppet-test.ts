// Renders the Phase 0 puppet test clip with the chosen voice, then normalizes loudness.
import {execFileSync} from 'node:child_process';
import {copyFileSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {identity} from '../src/brand/identity';
import {loudnorm, measureLufs} from '../src/pipeline/loudnorm';

const voice = `media/phase0/voices/${identity.voiceId}.mp3`;
const alignment = JSON.parse(readFileSync(`${voice}.alignment.json`, 'utf8'));
mkdirSync('public/media/phase0', {recursive: true});
copyFileSync(voice, 'public/media/phase0/voice.mp3');
mkdirSync('out/phase0', {recursive: true});
writeFileSync('out/phase0/puppet-test.props.json', JSON.stringify({audioSrc: 'media/phase0/voice.mp3', alignment}));

execFileSync(
  'npx',
  ['remotion', 'render', 'src/index.ts', 'PuppetTest', 'out/phase0/puppet-test-raw.mp4', '--props=out/phase0/puppet-test.props.json', '--log=error'],
  {stdio: 'inherit'},
);
await loudnorm('out/phase0/puppet-test-raw.mp4', 'out/phase0/puppet-test.mp4');
console.log(`loudness: ${(await measureLufs('out/phase0/puppet-test.mp4')).toFixed(1)} LUFS`);
