// Regions of the 1024x1536 master heron (media/phase0/spike/master.png), measured on
// 2026-12-01. Protected regions (head, torso, legs) are never repainted by pose edits;
// beak and eye regions are the swappable patches.
export type Point = [number, number];
export type Polygon = Point[];

export const CANVAS = {w: 1024, h: 1536};

export const REGIONS: {head: Polygon[]; torso: Polygon[]; legs: Polygon[]; beak: Polygon; eyes: Polygon; crest: Polygon; jaw: Polygon} = {
  // crest, head, beak (with room for it to open) and neck
  head: [[[380, 0], [655, 0], [655, 200], [708, 209], [846, 316], [856, 428], [580, 440], [575, 480], [440, 480], [380, 330]]],
  // scarf, jacket front, waistcoat and belly; the sleeves stay outside so poses can move them
  torso: [[[398, 480], [655, 480], [655, 530], [648, 905], [605, 1000], [430, 1000], [402, 905], [402, 530]]],
  legs: [[[435, 1000], [610, 1000], [610, 1536], [435, 1536]]],
  // beak and spectacles, extended downwards so an open lower beak fits
  beak: [[470, 213], [642, 213], [705, 214], [840, 322], [848, 410], [720, 418], [575, 418], [552, 330], [482, 258]],
  // eyes and brows
  eyes: [[462, 96], [648, 96], [648, 212], [462, 212]],
  // top of the head and crest feathers (for the spare-spectacles gag)
  crest: [[381, 1], [654, 1], [654, 95], [462, 95], [462, 212], [440, 300], [385, 320]],
  // Under the closed beak, where an open lower beak would hang. Some pose edits paint their
  // own open beak here; those poses clear it (clearJaw) so only the lip-sync beak shows.
  jaw: [[505, 262], [555, 275], [800, 362], [848, 410], [720, 418], [575, 418], [556, 330]],
};

// Spectacle rims (measured at 4x zoom). Drawn from the master as a fixed top layer so the
// spectacles never flicker when beak or eye patches change.
export const GLASSES = {
  lenses: [
    {cx: 570, cy: 235.5, outer: 32, inner: 22},
    {cx: 645.5, cy: 223, outer: 28, inner: 18},
  ],
  bridge: [[596, 213], [624, 213], [624, 229], [596, 229]] as Polygon,
};

/** Even-odd ray casting. */
export function inside([x, y]: Point, poly: Polygon): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

const pathOf = (poly: Polygon) => `M${poly.map(([x, y]) => `${x} ${y}`).join(' L')} Z`;

/** SVG that is opaque inside the polygons and transparent elsewhere. */
export function regionSvg(polys: Polygon[]): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS.w}" height="${CANVAS.h}"><path d="${polys.map(pathOf).join(' ')}" fill="#000"/></svg>`;
}

/** SVG that is opaque everywhere except inside the polygons (the API's "edit here" mask). */
export function holesSvg(polys: Polygon[]): string {
  const outer = `M0 0 L${CANVAS.w} 0 L${CANVAS.w} ${CANVAS.h} L0 ${CANVAS.h} Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS.w}" height="${CANVAS.h}"><path d="${outer} ${polys.map(pathOf).join(' ')}" fill="#000" fill-rule="evenodd"/></svg>`;
}

/** SVG opaque on the spectacle rims and bridge only. */
export function glassesSvg(): string {
  const ring = ({cx, cy, outer, inner}: {cx: number; cy: number; outer: number; inner: number}) =>
    `M${cx - outer} ${cy} a${outer} ${outer} 0 1 0 ${2 * outer} 0 a${outer} ${outer} 0 1 0 ${-2 * outer} 0 Z ` +
    `M${cx - inner} ${cy} a${inner} ${inner} 0 1 0 ${2 * inner} 0 a${inner} ${inner} 0 1 0 ${-2 * inner} 0 Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS.w}" height="${CANVAS.h}"><path d="${GLASSES.lenses.map(ring).join(' ')}" fill="#000" fill-rule="evenodd"/><path d="${pathOf(GLASSES.bridge)}" fill="#000"/></svg>`;
}
