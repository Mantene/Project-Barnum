import type {Prop} from '../poses';
import {C, OUTLINE, RIG} from './style';

/** A tweed sleeve ending in a feathered wing-hand, hanging down from (0,0). */
const Arm: React.FC<{prop?: Prop}> = ({prop}) => (
  <g>
    {/* tapered tweed sleeve with an elbow patch */}
    <path d="M-17 -6 Q0 -14 17 -6 L15 122 Q0 128 -15 122 Z" fill={C.tweed} {...OUTLINE} />
    <ellipse cx={0} cy={86} rx={9} ry={15} fill={C.tweedDark} />
    <path d="M-15 120 Q0 126 15 120 L14 130 Q0 135 -14 130 Z" fill={C.white} {...OUTLINE} strokeWidth={4} />
    {/* wing-hand: a fan of long feathers */}
    <path d="M-15 128 Q-30 170 -30 214 L-18 190 L-12 226 L-2 196 L6 230 L12 194 L24 216 Q24 168 15 128 Z" fill={C.feather} {...OUTLINE} />
    {prop === 'pointer' && <path data-prop="pointer" d="M4 190 L4 440" stroke={C.tweedDark} strokeWidth={9} strokeLinecap="round" />}
    {prop === 'chalk' && <rect data-prop="chalk" x={-7} y={206} width={14} height={40} rx={3} fill="#ffffff" {...OUTLINE} strokeWidth={3} />}
    {prop === 'book' && (
      <g data-prop="book">
        <rect x={-42} y={176} width={84} height={62} rx={4} fill={C.scarfDark} {...OUTLINE} />
        <path d="M-32 188 L32 188" stroke={C.waistcoat} strokeWidth={4} />
      </g>
    )}
  </g>
);

/** Arms rotate about the shoulder pivots. Angles are outward raise in degrees. */
export const Arms: React.FC<{left: number; right: number; prop?: Prop; layer: 'back' | 'front'}> = ({left, right, prop, layer}) => {
  // The figure's right hand (viewer's right) holds props.
  return layer === 'back' ? (
    <g data-part="arm-left" transform={`translate(${RIG.shoulderL.x} ${RIG.shoulderL.y}) rotate(${left})`}>
      <Arm />
    </g>
  ) : (
    <g data-part="arm-right" transform={`translate(${RIG.shoulderR.x} ${RIG.shoulderR.y}) rotate(${-right})`}>
      <Arm prop={prop} />
    </g>
  );
};
