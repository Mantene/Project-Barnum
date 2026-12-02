// The closing card: about 20 s of end-screen space after the lecture. The big avatar sits where
// YouTube's Subscribe element goes; the framed space on the right is for "Best for viewer".
// A small professor mutters to himself about being late (a different line each episode).
import {Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {tokens} from '../brand/tokens';
import {ChannelAvatar} from '../compositions/ChannelArt';
import type {EpisodeManifest} from '../episode/manifest';
import {fonts} from '../puppet/fonts';
import {Professor} from '../puppet/Professor';
import {isBlinking} from '../puppet/timeline';
import {mouthAt} from '../puppet/visemes';
import {Backdrop} from './Backdrop';

const MUTTER_START_S = 2.5;
const MUTTER_VOLUME = 0.6; // muttering to himself, quieter than the lecture

/** Where to put the end-screen elements in YouTube Studio (1920x1080 frame). */
export const END_SCREEN = {
  subscribe: {x: 170, y: 330, size: 440},
  video: {x: 1040, y: 330, w: 720, h: 405},
};

export const Outro: React.FC<{manifest: EpisodeManifest}> = ({manifest}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps - MUTTER_START_S;
  const voiced = manifest.outro;
  const speaking = voiced !== null && t >= 0 && t <= voiced.durationS;
  const pop = spring({frame, fps, config: {damping: 12}});
  const {subscribe: sub, video} = END_SCREEN;

  return (
    <>
      <Backdrop kind="teal" floor collage={manifest.script.series === 'adulting'} seed={9} />
      <div
        style={{
          position: 'absolute', left: 0, right: 0, top: 80, textAlign: 'center', fontFamily: fonts.display, fontWeight: 800,
          fontSize: 120, color: tokens.colors.yellow, WebkitTextStroke: `8px ${tokens.colors.ink}`, paintOrder: 'stroke fill',
          transform: `scale(${pop}) rotate(-2deg)`,
        }}
      >
        CLASS DISMISSED
      </div>
      {/* The avatar, sized for YouTube's Subscribe element. */}
      <div
        style={{
          position: 'absolute', left: sub.x, top: sub.y, width: sub.size, height: sub.size, borderRadius: '50%', overflow: 'hidden',
          boxShadow: `0 0 0 10px ${tokens.colors.paper}, 0 18px 30px rgba(0,0,0,.25)`, transform: `scale(${pop})`,
        }}
      >
        <div style={{width: 800, height: 800, transform: `scale(${sub.size / 800})`, transformOrigin: '0 0'}}>
          <ChannelAvatar />
        </div>
      </div>
      {/* Space for the "Best for viewer" video element. */}
      <div
        style={{
          position: 'absolute', left: video.x, top: video.y, width: video.w, height: video.h, borderRadius: 18,
          border: `6px dashed ${tokens.colors.paper}`, opacity: 0.55, display: 'grid', placeItems: 'center',
          fontFamily: fonts.body, fontWeight: 600, fontSize: 40, color: tokens.colors.paper,
        }}
      >
        next lecture →
      </div>
      {/* A small professor between them, muttering. */}
      <div style={{position: 'absolute', left: 660, top: 1080 - 1536 * 0.3}}>
        <Professor
          pose={speaking ? 'shrug' : 'neutral'}
          emotion={speaking ? 'flustered' : 'neutral'}
          mouth={speaking && voiced ? mouthAt(t, voiced.mouthAlignment) : 'rest'}
          blink={isBlinking(frame, fps)}
          scale={0.3}
        />
      </div>
      {voiced && (
        <Sequence from={Math.round(MUTTER_START_S * fps)} layout="none">
          <Audio src={staticFile(voiced.audio)} volume={MUTTER_VOLUME} />
        </Sequence>
      )}
    </>
  );
};
