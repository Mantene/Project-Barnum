// Professor Ambrose Muddle: a clumsy British heron, as a layered SVG puppet.
import {Arms} from './parts/Arms';
import {Body, Scarf} from './parts/Body';
import type {Emotion} from './parts/Eyes';
import {Head} from './parts/Head';
import {RIG} from './parts/style';
import {poses, type Pose} from './poses';
import type {MouthShape} from './visemes';

export type {Emotion};
export type ProfessorProps = {
  pose: Pose;
  mouth: MouthShape;
  emotion?: Emotion;
  blink?: boolean;
  /** -1 (look left) .. 1 (look right); clamped. */
  lookX?: number;
  scale?: number;
  /** Optional overrides for animating between poses. */
  armLeft?: number;
  armRight?: number;
  bodyTilt?: number;
  /** Vertical head offset in px (for bobs and recoils). */
  headDy?: number;
  /** Hide the pose's held prop, e.g. after it has been dropped. */
  hideProp?: boolean;
  /** A second pair of spectacles pushed up on the crest (running gag). */
  spareSpectacles?: boolean;
};

export const Professor: React.FC<ProfessorProps> = ({
  pose,
  mouth,
  emotion = 'neutral',
  blink = false,
  lookX = 0,
  scale = 1,
  armLeft,
  armRight,
  bodyTilt,
  headDy = 0,
  hideProp = false,
  spareSpectacles = false,
}) => {
  const spec = poses[pose];
  const left = armLeft ?? spec.armLeft;
  const right = armRight ?? spec.armRight;
  const tilt = bodyTilt ?? spec.bodyTilt;
  const look = Math.max(-1, Math.min(1, lookX));
  return (
    <svg
      viewBox="0 0 600 800"
      width={600 * scale}
      height={800 * scale}
      data-pose={pose}
      data-emotion={emotion}
      style={{overflow: 'visible'}}
    >
      <g transform={`rotate(${tilt} ${RIG.feet.x} ${RIG.feet.y})`}>
        <Arms left={left} right={right} layer="back" />
        <Body />
        <g transform={`translate(0 ${headDy})`}>
          <Head mouth={mouth} emotion={emotion} blink={blink} lookX={look} spareSpectacles={spareSpectacles} />
        </g>
        <Scarf />
        <Arms left={left} right={right} prop={hideProp ? undefined : spec.prop} layer="front" />
      </g>
    </svg>
  );
};
