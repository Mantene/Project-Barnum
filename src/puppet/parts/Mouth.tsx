import type {MouthShape} from '../visemes';
import {C, OUTLINE} from './style';

// The beak is the mouth. Each shape sets how far the lower mandible drops (degrees,
// about the hinge) and how "rounded" the gape looks.
const SHAPES: Record<MouthShape, {drop: number; round: number}> = {
  rest: {drop: 0, round: 0},
  MBP: {drop: -2, round: 0},
  FV: {drop: 5, round: 0},
  I: {drop: 7, round: 2},
  U: {drop: 6, round: 10},
  E: {drop: 11, round: 4},
  L: {drop: 12, round: 2},
  O: {drop: 15, round: 14},
  A: {drop: 21, round: 6},
};

const HINGE = {x: 330, y: 140};

export const Mouth: React.FC<{shape: MouthShape}> = ({shape}) => {
  const {drop, round} = SHAPES[shape];
  return (
    <g data-part="mouth" data-mouth={shape}>
      {/* lower mandible, rotated open about the hinge */}
      <g transform={`rotate(${drop} ${HINGE.x} ${HINGE.y})`}>
        <path d={`M${HINGE.x - 6} ${HINGE.y + 2} L478 ${186 + round * 0.2} Q${400} ${168 + round} ${HINGE.x - 6} ${HINGE.y + 14} Z`} fill={C.beak} {...OUTLINE} />
      </g>
      {drop > 3 && <path d={`M${HINGE.x} ${HINGE.y + 6} L${360 + round} ${150 + drop * 0.8} L${HINGE.x + 4} ${HINGE.y + 12} Z`} fill="#7a2e1c" />}
      {/* upper mandible */}
      <path d={`M${HINGE.x - 8} ${HINGE.y - 14} L486 184 Q${400} ${158} ${HINGE.x - 8} ${HINGE.y + 4} Z`} fill={C.beak} {...OUTLINE} />
      <path d="M350 150 L470 182" stroke="#d9702a" strokeWidth={3} />
    </g>
  );
};
