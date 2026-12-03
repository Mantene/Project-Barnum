// Font size for a title card so its wrapped lines fit inside the text box.
// Before this, the size came from the box height alone, so a long title wrapped onto
// extra lines and spilled out of the box (episode 005: "I CAME, I SNEEZED, I CONQUERED"
// ran off the bottom of the frame). Pure, so it can be tested.

type Box = {w: number; h: number};
/** Width in px of `text` at font size `size`. Without a measurer, assume 0.6 em per character. */
export type Measure = (text: string, size: number) => number;

export const TITLE_MAX = 130;
export const TITLE_MIN = 28;
/** Line height used both here and in the title's CSS, so the estimate matches the render. */
export const TITLE_LINE_HEIGHT = 1.15;
const PAD_X_EM = 0.4; // horizontal padding on each side (matches TextItem)
const PAD_Y_EM = 0.08;

const roughMeasure: Measure = (text, size) => text.length * 0.6 * size;

/** Greedy word wrap: how many lines `content` needs at `size` within `width`, or Infinity if a word can't fit. */
export function linesNeeded(content: string, size: number, width: number, measure: Measure = roughMeasure): number {
  const words = content.split(/\s+/).filter(Boolean);
  let lines = 1;
  let current = '';
  for (const word of words) {
    if (measure(word, size) > width) return Infinity;
    const candidate = current ? `${current} ${word}` : word;
    if (current && measure(candidate, size) > width) {
      lines += 1;
      current = word;
    } else {
      current = candidate;
    }
  }
  return lines;
}

export function titleFontSize(content: string, box: Box, measure: Measure = roughMeasure): number {
  const start = Math.min(box.h * 0.55, TITLE_MAX);
  for (let size = start; size > TITLE_MIN; size *= 0.94) {
    const width = box.w - 2 * PAD_X_EM * size;
    const lines = linesNeeded(content, size, width, measure);
    const height = lines * TITLE_LINE_HEIGHT * size + 2 * PAD_Y_EM * size;
    if (height <= box.h * 0.95) return Math.floor(size);
  }
  return TITLE_MIN;
}

/** Kinetic text is one line of the heavy kinetic font, whose capitals are about 0.8 em wide. */
const KINETIC_EM_PER_CHAR = 0.8;
/** Share of the box width a kinetic line may use (letters pop and wobble a little past their slot). */
const KINETIC_FILL = 0.92;

/**
 * Font size for a kinetic line so it fits the box on one line. `emWidths` are the measured
 * advance widths of each character in em (from the loaded font); without them, estimate.
 * Before this, the size assumed about 0.6 em per character, so long lines such as
 * "AVERAGE = DAMAGE" ran off the right edge of the frame (episode 006).
 */
export function kineticFontSize(content: string, box: Box, emWidths?: number[]): number {
  const em = emWidths && emWidths.length ? emWidths.reduce((a, b) => a + b, 0) : [...content].length * KINETIC_EM_PER_CHAR;
  return Math.min(box.h * 0.6, (box.w * KINETIC_FILL) / Math.max(em, 2.5));
}
