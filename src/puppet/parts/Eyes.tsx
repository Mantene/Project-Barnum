import {C, OUTLINE} from './style';

export type Emotion = 'neutral' | 'happy' | 'surprised' | 'smug' | 'flustered';

const EYES = [
  {cx: 290, cy: 118},
  {cx: 322, cy: 114},
];

export const Eyes: React.FC<{emotion: Emotion; blink: boolean; lookX: number}> = ({emotion, blink, lookX}) => {
  const closed = blink || emotion === 'happy';
  const r = emotion === 'surprised' ? 17 : 14;
  const pupil = emotion === 'surprised' ? 4 : 6.5;
  const dx = Math.max(-1, Math.min(1, lookX)) * 5;
  return (
    <g data-part="eyes" data-eyes={closed ? 'closed' : 'open'}>
      {EYES.map(({cx, cy}) =>
        closed ? (
          <path
            key={cx}
            d={emotion === 'happy' && !blink ? `M${cx - 11} ${cy + 3} Q${cx} ${cy - 9} ${cx + 11} ${cy + 3}` : `M${cx - 12} ${cy} Q${cx} ${cy + 6} ${cx + 12} ${cy}`}
            fill="none"
            stroke={C.ink}
            strokeWidth={5}
            strokeLinecap="round"
          />
        ) : (
          <g key={cx}>
            <circle cx={cx} cy={cy} r={r} fill="#ffffff" {...OUTLINE} strokeWidth={4} />
            <circle cx={cx + dx} cy={cy + 1} r={pupil} fill={C.ink} />
            {emotion === 'smug' && <path d={`M${cx - r} ${cy - 2} L${cx + r} ${cy - 2} L${cx + r} ${cy - r - 2} L${cx - r} ${cy - r - 2} Z`} fill={C.white} stroke={C.ink} strokeWidth={4} />}
          </g>
        ),
      )}
    </g>
  );
};

const BROWS: Record<Emotion, [number, number]> = {
  // [vertical offset, inner-end tilt] per emotion
  neutral: [0, 0],
  happy: [-4, 2],
  surprised: [-12, -2],
  smug: [2, -5],
  flustered: [-6, 8],
};

export const Brows: React.FC<{emotion: Emotion}> = ({emotion}) => {
  const [dy, tilt] = BROWS[emotion];
  return (
    <g data-part="brows" fill="none" stroke={C.ink} strokeWidth={8} strokeLinecap="round">
      <path d={`M${276} ${96 + dy} L${298} ${96 + dy + tilt}`} />
      <path d={`M${312} ${92 + dy + tilt} L${336} ${90 + dy}`} />
    </g>
  );
};
