// Episode script format (episodes/NNN-slug/script.json) and its validation.
// Browser-safe (the renderer imports it): file checks are passed in by the caller.
import {z} from 'zod';
import {EMOTIONS, POSES} from '../puppet/poses';

const LAYOUTS = ['host-left', 'host-right', 'host-small', 'prop-full', 'kinetic-full'] as const;
const id = z.string().regex(/^[a-z0-9-]+$/, 'ids use a-z, 0-9 and -');
const cue = z.object({atWord: z.string().min(1), occurrence: z.number().int().positive().optional()});

const sceneSchema = z.object({
  id,
  layout: z.enum(LAYOUTS),
  narration: z.string().min(1),
  background: z.enum(['teal', 'navy', 'paper', 'chalkboard']).optional(),
  beats: z.array(cue.extend({pose: z.enum(POSES), emotion: z.enum(EMOTIONS).optional()})),
  props: z.array(
    z.object({id, prompt: z.string().min(3), at: cue.optional(), position: z.enum(['left', 'right', 'center']).optional()}),
  ),
  text: z.array(
    cue.extend({
      kind: z.enum(['kinetic', 'title', 'label', 'stamp', 'speech']),
      content: z.string().min(1),
      keep: z.array(z.number().int().nonnegative()).optional(),
      collapseAt: cue.optional(),
    }),
  ),
  sfx: z.array(
    z
      .object({id, atWord: z.string().min(1).optional(), occurrence: z.number().int().positive().optional(), atSceneStart: z.boolean().optional()})
      .refine((x) => !!x.atWord !== !!x.atSceneStart, 'each sfx needs either atWord or atSceneStart: true'),
  ),
  /** Seconds of silence before the narration (a scene-start sound can play in it). */
  pauseBefore: z.number().min(0).max(3).optional(),
  /** Seconds the scene stays on screen after its narration (lets a punchline land). */
  pauseAfter: z.number().min(0).max(3).optional(),
  chapter: z.string().optional(),
});

const scriptSchema = z.object({
  number: z.number().int().positive(),
  slug: id,
  title: z.string().min(3),
  series: z.enum(['words', 'things', 'adulting']),
  music: id,
  sources: z
    .array(z.object({label: z.string().min(3), url: z.string().url().startsWith('https://', 'source urls must be https')}))
    .min(2, 'at least 2 sources are required'),
  scenes: z.array(sceneSchema).min(3),
  short: z.object({sceneIds: z.array(id).min(1), hook: z.string().min(3)}),
  /** The closing card: a line the professor mutters to himself (different every episode). */
  outro: z.object({mutter: z.string().min(3)}).optional(),
  thumbnail: z.object({
    texts: z.tuple([z.string().min(1), z.string().min(1)]),
    pose: z.enum(POSES),
    emotion: z.enum(EMOTIONS),
    prop: id.optional(),
  }),
});

export type EpisodeScript = z.infer<typeof scriptSchema>;
export type Scene = EpisodeScript['scenes'][number];
export type Cue = z.infer<typeof cue>;
export type Series = EpisodeScript['series'];
export type Layout = Scene['layout'];
export const LAYOUT_NAMES = LAYOUTS;

export class ScriptError extends Error {
  constructor(public problems: string[]) {
    super(`script has ${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
    this.name = 'ScriptError';
  }
}

/** Lowercase, keep letters, digits and apostrophes: "O.K.!" -> "ok". */
export const normWord = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, '');
export const wordsOf = (text: string) => text.split(/\s+/).map(normWord).filter(Boolean);

export const wordCount = (s: EpisodeScript) => s.scenes.reduce((n, sc) => n + wordsOf(sc.narration).length, 0);

export function parseScript(
  json: unknown,
  opts: {fileExists?: (path: string) => boolean} = {},
): {script: EpisodeScript; warnings: string[]} {
  const parsed = scriptSchema.safeParse(json);
  if (!parsed.success) {
    throw new ScriptError(parsed.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`));
  }
  const script = parsed.data;
  const problems: string[] = [];
  const warnings: string[] = [];

  const seen = new Set<string>();
  for (const sc of script.scenes) {
    if (seen.has(sc.id)) problems.push(`duplicate scene id "${sc.id}"`);
    seen.add(sc.id);

    const words = wordsOf(sc.narration);
    const tokens = sc.narration.split(/\s+/).filter((w) => normWord(w));
    const check = (c: Cue | undefined, what: string) => {
      if (!c) return;
      const want = c.occurrence ?? 1;
      const at = tokens.map((w, i) => (normWord(w) === normWord(c.atWord) ? i : -1)).filter((i) => i >= 0);
      if (at.length === 0) problems.push(`scene "${sc.id}": ${what} cue word "${c.atWord}" is not in the narration`);
      else if (want > at.length) problems.push(`scene "${sc.id}": ${what} cue "${c.atWord}" occurrence ${want}, but it appears ${at.length} time(s)`);
      else {
        // Matching ignores case and punctuation, so "Three:" also matches the "three" in
        // "three theories" before it. Warn when the cue is spelled exactly like a later word.
        const hit = at[want - 1];
        const later = at.slice(want).find((i) => tokens[i] === c.atWord);
        if (tokens[hit] !== c.atWord && later !== undefined) {
          warnings.push(`scene "${sc.id}": ${what} cue "${c.atWord}" matches "${tokens[hit]}" (word ${hit + 1}), not "${tokens[later]}" (word ${later + 1}); set occurrence ${at.indexOf(later) + 1} if you meant the later one`);
        }
      }
    };
    sc.beats.forEach((b) => check(b, 'beat'));
    sc.props.forEach((p) => check(p.at, `prop "${p.id}"`));
    sc.text.forEach((t) => {
      check(t, `${t.kind} text`);
      check(t.collapseAt, `${t.kind} collapse`);
    });
    sc.sfx.forEach((s) => check(s.atWord ? (s as Cue) : undefined, `sfx "${s.id}"`));

    if (sc.layout === 'kinetic-full' || sc.layout === 'prop-full') {
      const first = [...sc.text.map((t) => t as Cue), ...sc.props.map((p) => p.at)].filter(Boolean) as Cue[];
      const starts = first.some((c) => (c.occurrence ?? 1) === 1 && words.indexOf(normWord(c.atWord)) <= 1);
      if (!starts) warnings.push(`scene "${sc.id}": ${sc.layout} has no host, so cue its first text or prop on the first or second word to avoid an empty screen`);
    }
    if (sc.layout === 'kinetic-full' && sc.props.length > 0) {
      warnings.push(`scene "${sc.id}": kinetic-full puts props in a thin strip above the text, so they render tiny; use prop-full for a scene with a prop`);
    }
    const digits = sc.narration.match(/\d[\d,.]*/g);
    if (digits) warnings.push(`scene "${sc.id}": digits ${digits.join(', ')} — spell numbers out so the voice and lip-sync match`);
  }

  for (const sid of script.short.sceneIds) if (!seen.has(sid)) problems.push(`short: scene "${sid}" does not exist`);
  const propIds = new Set(script.scenes.flatMap((s) => s.props.map((p) => p.id)));
  if (script.thumbnail.prop && !propIds.has(script.thumbnail.prop)) problems.push(`thumbnail: prop "${script.thumbnail.prop}" does not exist`);
  if (opts.fileExists && !opts.fileExists(`assets/music/${script.music}.mp3`)) problems.push(`music "${script.music}" is not in assets/music/`);

  if (script.series === 'adulting') {
    const last = script.scenes[script.scenes.length - 1];
    if (!last.text.some((t) => t.kind === 'title' && /not advice/i.test(t.content))) {
      problems.push('adulting episodes must end with a title card that says it is history, "not advice"');
    }
  }

  if (!script.outro) warnings.push('no outro: add outro.mutter, a line the professor mutters while hurrying to his next lecture (different every episode)');

  const n = wordCount(script);
  if (n < 450 || n > 750) warnings.push(`script has ${n} words; aim for 450–750 words (3–5 minutes)`);

  if (problems.length) throw new ScriptError(problems);
  return {script, warnings};
}
