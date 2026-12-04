// Renders one scene of an episode: backdrop, host (lip-synced, posed on cue), props, on-screen
// text, narration and sound effects. Used by both the 16:9 Episode and the 9:16 Short.
import {Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Backdrop, type BackdropKind} from '../components/Backdrop';
import {layoutFor} from '../components/layouts';
import {PropCard} from '../components/PropCard';
import {TextItem} from '../components/TextItem';
import {Professor} from '../puppet/Professor';
import {eyesFor, isBlinking, puppetStateAt, type Beat} from '../puppet/timeline';
import {mouthAt} from '../puppet/visemes';
import type {EpisodeManifest} from './manifest';
import {cueTime} from './timing';

/** Sound effects sit under the voice: present, never jarring. */
export const SFX_VOLUME = 0.32;

const BACKDROPS: BackdropKind[] = ['teal', 'navy', 'teal', 'paper', 'chalkboard'];

export const SceneView: React.FC<{
  manifest: EpisodeManifest;
  sceneIndex: number;
  /** Frames from this Sequence's start to the start of the scene's narration. */
  audioOffset: number;
  frameSize: {w: number; h: number};
  /** Hide on-screen text before this frame (the Short's hook card owns the top of the frame). */
  hideTextBefore?: number;
}> = ({manifest, sceneIndex, audioOffset, frameSize, hideTextBefore = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const scene = manifest.script.scenes[sceneIndex];
  const voiced = manifest.voiced[sceneIndex];
  const collage = manifest.script.series === 'adulting';
  const layout = layoutFor(scene.layout, frameSize);
  const t = (frame - audioOffset) / fps; // seconds since the narration started
  const at = (cue: Parameters<typeof cueTime>[1] | undefined) => audioOffset + Math.round((cue ? cueTime(voiced, cue) : 0) * fps);

  const beats: Beat[] = [{t: -1e9, pose: scene.layout === 'host-small' ? 'neutral' : 'explain'}, ...scene.beats.map((b) => ({t: cueTime(voiced, b), pose: b.pose, emotion: b.emotion}))];
  const state = puppetStateAt(t, beats);
  const squash = state.sincePoseChange < 0.18 ? 0.94 + (0.06 * state.sincePoseChange) / 0.18 : 1;

  // Only one text item shows at a time: each lasts until the next one enters.
  const texts = scene.text.map((x) => ({...x, enter: at(x), collapse: x.collapseAt ? at(x.collapseAt) : null})).sort((a, b) => a.enter - b.enter);
  const current = texts.filter((x) => x.enter <= frame).pop();
  const dark = !['paper'].includes(scene.background ?? BACKDROPS[sceneIndex % BACKDROPS.length]);

  return (
    <>
      <Backdrop kind={scene.background ?? BACKDROPS[sceneIndex % BACKDROPS.length]} collage={collage} floor={!!layout.host} seed={sceneIndex + 1} />
      {scene.props.map((p) => (
        <PropCard key={p.id} src={manifest.props[p.id]} slot={layout.propSlots[p.position ?? 'center']} enterFrame={at(p.at)} collage={collage} />
      ))}
      {layout.host && (
        <div
          style={{
            position: 'absolute',
            left: layout.host.x,
            top: layout.host.y,
            // On the right he faces into the frame.
            transform: scene.layout === 'host-right' ? 'scaleX(-1)' : undefined,
          }}
        >
          <Professor
            pose={state.pose}
            emotion={eyesFor(state)}
            mouth={mouthAt(t, voiced.mouthAlignment)}
            blink={eyesFor(state) !== 'happy' && isBlinking(frame + sceneIndex * 23, fps)}
            scale={layout.host.scale}
            squash={squash}
          />
        </div>
      )}
      {current && frame >= hideTextBefore && (
        <TextItem
          key={`${current.kind}-${current.enter}`}
          kind={current.kind}
          content={current.content}
          box={layout.textBox}
          enterFrame={current.enter}
          collapseFrame={current.collapse}
          keep={current.keep}
          dark={dark}
          // The speaker is the prop in the right-hand slot; aim at the top of it (a head, usually).
          pointAt={{x: layout.propSlots.right.x + layout.propSlots.right.size * 0.5, y: layout.propSlots.right.y + layout.propSlots.right.size * 0.08}}
        />
      )}
      <Sequence from={audioOffset} layout="none">
        <Audio src={staticFile(voiced.audio)} />
      </Sequence>
    </>
  );
};

/**
 * A scene's sound effects, rendered outside the scene's own time window so a sound cued near
 * the end of a scene can ring on past the cut. Place it in a Sequence starting where the scene
 * starts, without a duration.
 */
export const SceneSfx: React.FC<{manifest: EpisodeManifest; sceneIndex: number; audioOffset: number}> = ({manifest, sceneIndex, audioOffset}) => {
  const {fps} = useVideoConfig();
  const scene = manifest.script.scenes[sceneIndex];
  const voiced = manifest.voiced[sceneIndex];
  return (
    <>
      {scene.sfx.map((s, i) => (
        <Sequence
          key={i}
          from={s.atSceneStart ? 0 : audioOffset + Math.round(cueTime(voiced, s as Parameters<typeof cueTime>[1]) * fps)}
          layout="none"
        >
          <Audio src={staticFile(manifest.sfx[s.id])} volume={SFX_VOLUME} />
        </Sequence>
      ))}
    </>
  );
};
