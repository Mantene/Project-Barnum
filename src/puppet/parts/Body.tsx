import {C, OUTLINE} from './style';

/** Legs, feet, belly, waistcoat, tweed jacket and scarf. */
export const Body: React.FC = () => (
  <g data-part="body">
    {/* legs */}
    {[272, 326].map((x, i) => (
      <g key={x}>
        <path d={`M${x} 560 L${x + (i ? 4 : -4)} 655 L${x} 760`} fill="none" stroke={C.ink} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M${x} 560 L${x + (i ? 4 : -4)} 655 L${x} 760`} fill="none" stroke={C.feather} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={x + (i ? 4 : -4)} cy={655} r={8} fill={C.feather} {...OUTLINE} strokeWidth={4} />
        {/* three-toed foot */}
        <path d={`M${x} 762 l-34 10 M${x} 762 l6 14 M${x} 762 l36 8`} fill="none" stroke={C.ink} strokeWidth={13} strokeLinecap="round" />
        <path d={`M${x} 762 l-34 10 M${x} 762 l6 14 M${x} 762 l36 8`} fill="none" stroke={C.feather} strokeWidth={6} strokeLinecap="round" />
      </g>
    ))}
    {/* white belly below the jacket */}
    <path d="M250 520 Q300 600 350 520 L350 560 Q300 610 250 560 Z" fill={C.white} {...OUTLINE} />
    {/* jacket */}
    <path d="M232 350 Q300 322 368 350 L382 572 Q300 590 218 572 Z" fill={C.tweed} {...OUTLINE} />
    {/* herringbone hint */}
    {[250, 270, 330, 350].map((x) => (
      <path key={x} d={`M${x} 390 l6 8 l-6 8 m0 40 l6 8 l-6 8 m0 40 l6 8 l-6 8`} fill="none" stroke={C.tweedDark} strokeWidth={2.5} />
    ))}
    {/* waistcoat */}
    <path d="M276 345 L324 345 L330 540 L300 555 L270 540 Z" fill={C.waistcoat} {...OUTLINE} />
    {[400, 440, 480, 515].map((y) => (
      <circle key={y} cx={300} cy={y} r={5} fill={C.tweedDark} />
    ))}
    {/* lapels */}
    <path d="M276 345 L300 430 L262 470 Z M324 345 L300 430 L338 470 Z" fill={C.tweedDark} {...OUTLINE} strokeWidth={4} />
    {/* orange pocket square */}
    <path d="M346 400 l16 -2 l-3 12 z" fill={C.beak} />
  </g>
);

/** Scarf drawn above the neck base. */
export const Scarf: React.FC = () => (
  <g data-part="scarf">
    <path d="M262 318 Q300 300 338 318 Q346 340 336 352 Q300 368 264 352 Q254 338 262 318 Z" fill={C.scarf} {...OUTLINE} />
    <path d="M286 350 L280 470 L312 466 L306 354 Z" fill={C.scarf} {...OUTLINE} />
    <path d="M268 330 L332 330 M283 400 L309 398 M281 440 L311 438 M296 352 L296 466" stroke={C.waistcoat} strokeWidth={3} fill="none" />
    <path d="M282 468 l-2 14 m10 -14 l0 14 m10 -14 l2 14 m10 -16 l3 14" stroke={C.scarfDark} strokeWidth={4} strokeLinecap="round" />
  </g>
);
