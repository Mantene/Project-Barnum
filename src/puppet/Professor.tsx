// Professor Ambrose Muddle: a painted cut-out puppet built from gpt-image-2.6 sprites.
// Layers (bottom to top): pose sprite, crest patch, eye patch, beak patch, fixed spectacles.
// Every layer is a full 1024x1536 canvas, so they line up without offsets.
import {Img, staticFile} from 'remotion';
import type {Emotion, Pose} from './poses';
import type {MouthShape} from './visemes';

export type {Emotion};
export const PUPPET_CANVAS = {w: 1024, h: 1536};

export type ProfessorProps = {
  pose: Pose;
  mouth: MouthShape;
  emotion?: Emotion;
  blink?: boolean;
  scale?: number;
  /** Whole-sprite rotation in degrees about the feet. */
  bodyTilt?: number;
  /** Vertical squash for the pose-change snap (1 = none). */
  squash?: number;
  /** A second pair of spectacles pushed up on the crest (running gag). */
  spareSpectacles?: boolean;
};

const layer: React.CSSProperties = {position: 'absolute', inset: 0, width: '100%', height: '100%'};

export const Professor: React.FC<ProfessorProps> = ({
  pose,
  mouth,
  emotion = 'neutral',
  blink = false,
  scale = 1,
  bodyTilt = 0,
  squash = 1,
  spareSpectacles = false,
}) => {
  const eyes = blink ? 'closed' : emotion;
  const files = [
    `pose-${pose}`,
    `crest-${spareSpectacles ? 'spectacles' : 'plain'}`,
    `eyes-${eyes}`,
    `beak-${mouth}`,
    'glasses',
  ];
  return (
    <div
      data-pose={pose}
      data-mouth={mouth}
      data-emotion={emotion}
      data-eyes={blink ? 'closed' : 'open'}
      style={{
        position: 'relative',
        width: `${PUPPET_CANVAS.w * scale}px`,
        height: `${PUPPET_CANVAS.h * scale}px`,
        transformOrigin: '50% 97%',
        transform: `rotate(${bodyTilt}deg) scale(${1 / Math.sqrt(squash)}, ${squash})`,
      }}
    >
      {files.map((f) => (
        <Img key={f} src={staticFile(`puppet/${f}.png`)} style={layer} />
      ))}
    </div>
  );
};
