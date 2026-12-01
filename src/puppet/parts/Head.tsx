import type {MouthShape} from '../visemes';
import {Brows, Eyes, type Emotion} from './Eyes';
import {Mouth} from './Mouth';
import {C, OUTLINE} from './style';

/** Neck, head, crest, eyes, beak and spectacles. The head group can bob via headDy. */
export const Head: React.FC<{mouth: MouthShape; emotion: Emotion; blink: boolean; lookX: number; spareSpectacles?: boolean}> = ({
  mouth,
  emotion,
  blink,
  lookX,
  spareSpectacles = false,
}) => (
  <g data-part="head">
    {/* long S-curved neck: dark outline stroke under a white stroke */}
    <path d="M300 330 C270 280 330 230 302 160" fill="none" stroke={C.ink} strokeWidth={44} strokeLinecap="round" />
    <path d="M300 330 C270 280 330 230 302 160" fill="none" stroke={C.white} strokeWidth={34} strokeLinecap="round" />
    <path d="M292 300 C282 270 316 236 300 200" fill="none" stroke={C.feather} strokeWidth={6} strokeLinecap="round" opacity={0.8} />
    {/* Everything above the neck is drawn at 1.35x about the top of the neck: a big readable head. */}
    <g transform="translate(302 170) scale(1.35) translate(-302 -170)">
    {/* crest: untidy feathers sweeping back */}
    <g fill={C.feather} {...OUTLINE} strokeWidth={4}>
      <path d={emotion === 'flustered' ? 'M268 100 L214 54 L262 86 L232 30 L284 80 L280 26 L300 84 Z' : 'M270 104 L206 84 L262 92 L222 52 L282 84 L268 34 L300 86 Z'} />
    </g>
    {/* head */}
    <ellipse cx={300} cy={128} rx={50} ry={44} fill={C.white} {...OUTLINE} />
    <path d="M262 118 Q258 150 286 166" fill="none" stroke={C.feather} strokeWidth={8} strokeLinecap="round" />
    <Mouth shape={mouth} />
    <Eyes emotion={emotion} blink={blink} lookX={lookX} />
    <Brows emotion={emotion} />
    {/* round gold spectacles perched on the beak */}
    <g fill="none" stroke="#c99a2e" strokeWidth={4}>
      <circle cx={344} cy={146} r={13} />
      <circle cx={372} cy={150} r={13} />
      <path d="M357 148 L359 148 M331 142 L312 132" />
    </g>
    {spareSpectacles && (
      <g data-part="spare-spectacles" fill="none" stroke="#c99a2e" strokeWidth={4} transform="rotate(-12 296 84)">
        <circle cx={282} cy={84} r={12} fill="#ffffff" fillOpacity={0.35} />
        <circle cx={310} cy={84} r={12} fill="#ffffff" fillOpacity={0.35} />
        <path d="M294 84 L298 84" />
      </g>
    )}
    {emotion === 'flustered' && <path d="M250 104 q-8 14 0 20 q8 -6 0 -20 z" fill="#8fd3ff" stroke={C.ink} strokeWidth={3} />}
    </g>
  </g>
);
