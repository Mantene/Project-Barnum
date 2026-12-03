// The main 16:9 episode, and the 9:16 Short, both rendered from one EpisodeManifest.
import {Fragment} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig, type CalculateMetadataFunction} from 'remotion';
import channel from '../../config/channel.json';
import {Backdrop} from '../components/Backdrop';
import {ChannelAvatar} from './ChannelArt';
import {Outro} from '../components/Outro';
import {TextItem} from '../components/TextItem';
import type {EpisodeManifest} from '../episode/manifest';
import {musicVolumeAt} from '../episode/music';
import {SceneSfx, SceneView} from '../episode/SceneView';
import {shortPlan} from '../episode/shortPlan';
import {layoutFor} from '../components/layouts';
import {tokens} from '../brand/tokens';
import {fonts} from '../puppet/fonts';

export type EpisodeProps = {manifest: EpisodeManifest};

export const EMPTY_MANIFEST: EpisodeManifest = {
  script: {
    number: 1, slug: 'empty', title: 'Empty', series: 'words', music: 'none', sources: [], scenes: [],
    short: {sceneIds: [], hook: ''}, thumbnail: {texts: ['', ''], pose: 'neutral', emotion: 'neutral'},
  },
  timeline: {fps: 30, totalFrames: 30, scenes: [], outro: null},
  outro: null,
  voiced: [],
  props: {},
  sfx: {},
  music: null,
};

export const calculateEpisodeMetadata: CalculateMetadataFunction<EpisodeProps> = ({props}) => ({
  durationInFrames: Math.max(1, props.manifest.timeline.totalFrames),
});
export const calculateShortMetadata: CalculateMetadataFunction<EpisodeProps> = ({props}) => ({
  durationInFrames: props.manifest.script.short.sceneIds.length ? shortPlan(props.manifest).totalFrames : 30,
});

const Music: React.FC<{m: EpisodeManifest; totalFrames: number}> = ({m, totalFrames}) => {
  const {fps} = useVideoConfig();
  if (!m.music) return null;
  const plan = m.music.plan;
  // 'extend' keeps one volume curve across loops, so the fade-out happens at the real end.
  return <Audio src={staticFile(m.music.src)} loop={plan.loop} loopVolumeCurveBehavior="extend" volume={(f) => musicVolumeAt(f / fps, plan, totalFrames / fps)} />;
};

export const Episode: React.FC<EpisodeProps> = ({manifest}) => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {manifest.timeline.scenes.map((s, i) => (
        <Sequence key={s.id} from={s.startFrame} durationInFrames={s.durationFrames}>
          <SceneView manifest={manifest} sceneIndex={i} audioOffset={s.audioStartFrame - s.startFrame} frameSize={{w: width, h: height}} />
        </Sequence>
      ))}
      {manifest.timeline.scenes.map((s, i) => (
        <Sequence key={`sfx-${s.id}`} from={s.startFrame} layout="none">
          <SceneSfx manifest={manifest} sceneIndex={i} audioOffset={s.audioStartFrame - s.startFrame} />
        </Sequence>
      ))}
      {manifest.timeline.outro && (
        <Sequence from={manifest.timeline.outro.startFrame} durationInFrames={manifest.timeline.outro.durationFrames}>
          <Outro manifest={manifest} />
        </Sequence>
      )}
      <Music m={manifest} totalFrames={manifest.timeline.totalFrames} />
    </AbsoluteFill>
  );
};

const HOOK_S = 2.5;

/** The Short's last 3 s: where to find the full episode (owner, December 2026). */
const ShortEndCard: React.FC = () => {
  const {width, height} = useVideoConfig();
  const url = channel.youtube;
  // Body font, bold: about 0.6 em per character, fitted to 84% of the width (inside the pill).
  const urlSize = Math.min(64, (width * 0.84) / (url.length * 0.6));
  const avatar = Math.round(width * 0.5);
  return (
    <AbsoluteFill>
      <Backdrop kind="teal" />
      <div
        style={{
          position: 'absolute', left: (width - avatar) / 2, top: Math.round(height * 0.12), width: avatar, height: avatar, borderRadius: '50%', overflow: 'hidden',
          boxShadow: `0 0 0 10px ${tokens.colors.paper}, 0 18px 30px rgba(0,0,0,.25)`,
        }}
      >
        <div style={{width: 800, height: 800, transform: `scale(${avatar / 800})`, transformOrigin: '0 0'}}>
          <ChannelAvatar />
        </div>
      </div>
      <TextItem kind="title" content="See the full episode at" box={{x: Math.round(width * 0.06), y: Math.round(height * 0.44), w: Math.round(width * 0.88), h: Math.round(height * 0.2)}} enterFrame={0} />
      <div style={{position: 'absolute', left: 0, right: 0, top: Math.round(height * 0.68), display: 'grid', placeItems: 'center'}}>
        <div
          style={{
            fontFamily: fonts.body, fontWeight: 700, fontSize: urlSize, color: tokens.colors.paper, background: 'rgba(15, 61, 59, .88)',
            padding: '0.45em 0.8em', borderRadius: 999, whiteSpace: 'nowrap',
          }}
        >
          {url}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Short: React.FC<EpisodeProps> = ({manifest}) => {
  const {width, height, fps} = useVideoConfig();
  const plan = shortPlan(manifest);
  let from = 0;
  const hookBox = layoutFor('kinetic-full', {w: width, h: height}).textBox;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {plan.scenes.map((s) => {
        const index = manifest.script.scenes.findIndex((x) => x.id === s.id);
        const start = from;
        from += s.durationFrames;
        return (
          <Fragment key={s.id}>
            <Sequence from={start} durationInFrames={s.durationFrames}>
              <SceneView manifest={manifest} sceneIndex={index} audioOffset={0} frameSize={{w: width, h: height}} hideTextBefore={start === 0 ? Math.round(HOOK_S * fps) : 0} />
            </Sequence>
            <Sequence from={start} durationInFrames={plan.totalFrames - start} layout="none">
              <SceneSfx manifest={manifest} sceneIndex={index} audioOffset={0} />
            </Sequence>
          </Fragment>
        );
      })}
      <Sequence from={plan.endCardFrom} durationInFrames={plan.totalFrames - plan.endCardFrom}>
        <ShortEndCard />
      </Sequence>
      <Sequence from={0} durationInFrames={Math.round(HOOK_S * fps)}>
        <TextItem kind="title" content={manifest.script.short.hook} box={{...hookBox, y: Math.round(height * 0.06), h: Math.round(height * 0.16)}} enterFrame={0} />
      </Sequence>
      <Music m={manifest} totalFrames={plan.totalFrames} />
    </AbsoluteFill>
  );
};
