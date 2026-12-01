// Phase 0 test clip: Professor Ambrose Muddle delivers the audition line with lip-sync,
// pose changes on cue, a chalk drop, and the "oll korrect" -> OK kinetic-type reveal.
import {AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction} from 'remotion';
import {tokens} from '../brand/tokens';
import {charsToWords, type CharAlignment, type Word} from '../pipeline/alignment';
import {fonts} from '../puppet/fonts';
import {Professor} from '../puppet/Professor';
import {isBlinking, puppetStateAt, type Beat} from '../puppet/timeline';
import {mouthAt} from '../puppet/visemes';

export type PuppetTestProps = {audioSrc: string; alignment: CharAlignment};

const FPS = 30;
const TAIL_S = 1.5;
const SCALE = 1.2;
const PUP = {x: 230, y: 96}; // top-left of the puppet's 600x800 box, in frame pixels

export const calculatePuppetTestMetadata: CalculateMetadataFunction<PuppetTestProps> = ({props}) => {
  const ends = props.alignment.character_end_times_seconds;
  const last = ends.length ? ends[ends.length - 1] : 3;
  return {durationInFrames: Math.ceil((last + TAIL_S) * FPS)};
};

/** Start time of the first word whose letters (ignoring punctuation) start with `prefix`. */
function at(words: Word[], prefix: string, fallback: number): number {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  return words.find((w) => norm(w.text).startsWith(norm(prefix)))?.start ?? fallback;
}

const Kinetic: React.FC<{t: number; appear: number; collapse: number; exit: number}> = ({t, appear, collapse, exit}) => {
  const {fps} = useVideoConfig();
  const frame = useCurrentFrame();
  const letters = [...'oll korrect'];
  const keep = (i: number) => i === 0 || i === 4;
  const badgeIn = spring({frame: frame - Math.round((collapse + 0.55) * fps), fps, config: {damping: 9}});
  const badgeOut = interpolate(t, [exit, exit + 0.3], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const wordOpacity = interpolate(t, [collapse + 0.45, collapse + 0.65], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 1000, top: 330, width: 820, height: 420}}>
      <div style={{display: 'flex', justifyContent: 'center', fontFamily: fonts.kinetic, fontSize: 132, opacity: wordOpacity}}>
        {letters.map((ch, i) => {
          const pop = spring({frame: frame - Math.round((appear + i * 0.04) * fps), fps, config: {damping: 12}});
          const fall = keep(i) ? 0 : interpolate(t, [collapse, collapse + 0.45], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                whiteSpace: 'pre',
                color: keep(i) ? tokens.colors.yellow : tokens.colors.paper,
                transform: `translateY(${(1 - pop) * 60 + fall * fall * 420}px) rotate(${fall * (i % 2 ? 50 : -40)}deg) scale(${pop})`,
                opacity: 1 - fall,
              }}
            >
              {ch}
            </span>
          );
        })}
      </div>
      <div
        style={{
          position: 'absolute', left: 230, top: 10, width: 360, height: 220, borderRadius: 40,
          background: tokens.colors.yellow, display: 'grid', placeItems: 'center',
          fontFamily: fonts.display, fontWeight: 800, fontSize: 190, color: tokens.colors.ink,
          transform: `scale(${badgeIn}) rotate(-4deg)`, opacity: badgeOut, boxShadow: `0 14px 0 ${tokens.colors.tealDark}`,
        }}
      >
        OK
      </div>
    </div>
  );
};

export const PuppetTest: React.FC<PuppetTestProps> = ({audioSrc, alignment}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const words = charsToWords(alignment);
  const T = {
    ok: at(words, 'OK', 0.7),
    born: at(words, 'Born', 1.8),
    eighteen: at(words, 'eighteen', 3),
    joke: at(words, 'joke', 4.5),
    oll: at(words, 'Oll', 5.3),
    dreadful: at(words, 'Dreadful', 6.5),
    deliberately: at(words, 'Deliberately', 7.8),
    fashion: at(words, 'fashion', 9.9),
    now: at(words, 'Now', 11.4),
    spectacles: at(words, 'spectacles', 12.6),
    ah2: words.filter((w) => w.text.toLowerCase().startsWith('ah'))[1]?.start ?? 13.7,
    head: at(words, 'head', 14.7),
    splendid: at(words, 'Splendid', 15.3),
  };
  const beats: Beat[] = [
    {t: 0, pose: 'explain', emotion: 'surprised'},
    {t: T.ok, pose: 'explain', emotion: 'happy'},
    {t: T.born, pose: 'point', emotion: 'neutral', lookX: 0.6},
    {t: T.joke, pose: 'shrug', emotion: 'happy'},
    {t: T.oll, pose: 'explain', emotion: 'neutral', lookX: 1},
    {t: T.dreadful, pose: 'think', emotion: 'smug', lookX: 1},
    {t: T.deliberately, pose: 'triumph', emotion: 'happy'},
    {t: T.fashion, pose: 'explain', emotion: 'neutral'},
    {t: T.now, pose: 'neutral', emotion: 'neutral', lookX: -1},
    {t: T.spectacles - 0.2, pose: 'oops', emotion: 'flustered', lookX: -1},
    {t: T.ah2, pose: 'shrug', emotion: 'surprised', lookX: 0},
    {t: T.head, pose: 'neutral', emotion: 'smug'},
    {t: T.splendid, pose: 'triumph', emotion: 'happy'},
  ];
  const s = puppetStateAt(t, beats);
  const mouth = mouthAt(t, alignment);
  const blink = s.emotion !== 'happy' && isBlinking(frame, fps);

  // Chalk: held in the oops pose, released shortly after, falls with one bounce.
  const drop = T.spectacles + 0.35;
  const dropped = t >= drop;
  const fallT = Math.max(0, t - drop);
  const handX = PUP.x + 505 * SCALE;
  const handY = PUP.y + 540 * SCALE;
  const floorY = PUP.y + 760 * SCALE;
  const g = 2600;
  const y1 = Math.min(floorY, handY + 0.5 * g * fallT * fallT);
  const tHit = Math.sqrt((2 * (floorY - handY)) / g);
  const bounce = fallT > tHit ? Math.max(0, 140 * (fallT - tHit) - 0.5 * g * (fallT - tHit) ** 2) : 0;
  const chalkY = y1 - bounce;
  const chalkX = handX + Math.min(fallT, 0.6) * 160;
  const chalkRot = Math.min(fallT, 0.6) * 520;

  // Highlight ring on the spare spectacles at "head".
  const ring = spring({frame: frame - Math.round(T.head * fps), fps, config: {damping: 10}});
  const ringFade = interpolate(t, [T.splendid + 0.3, T.splendid + 0.8], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  // "1839" stamp.
  const stamp = spring({frame: frame - Math.round(T.eighteen * fps), fps, config: {damping: 8}});
  const stampOut = interpolate(t, [T.oll - 0.3, T.oll], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{background: tokens.colors.teal}}>
      <Audio src={staticFile(audioSrc)} />
      <div style={{position: 'absolute', right: -160, top: -200, width: 760, height: 760, borderRadius: '50%', background: '#22b8b2'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: floorY - 14, bottom: 0, background: tokens.colors.tealDark}} />
      <div style={{position: 'absolute', left: PUP.x, top: PUP.y}}>
        <Professor
          pose={s.pose}
          mouth={mouth}
          emotion={s.emotion}
          blink={blink}
          lookX={s.lookX}
          armLeft={s.armLeft}
          armRight={s.armRight}
          bodyTilt={s.bodyTilt}
          scale={SCALE}
          hideProp={dropped}
          spareSpectacles
        />
      </div>
      {dropped && (
        <div
          style={{
            position: 'absolute', left: chalkX, top: chalkY, width: 16, height: 46, borderRadius: 4,
            background: '#ffffff', border: `3px solid ${tokens.colors.ink}`, transform: `rotate(${chalkRot}deg)`,
          }}
        />
      )}
      {t >= T.head && (
        <div
          style={{
            position: 'absolute', left: PUP.x + 222 * SCALE, top: PUP.y + 18 * SCALE, width: 150, height: 110,
            border: `8px solid ${tokens.colors.yellow}`, borderRadius: '50%',
            transform: `scale(${ring})`, opacity: ringFade,
          }}
        />
      )}
      <div
        style={{
          position: 'absolute', left: 1180, top: 120, padding: '18px 34px', background: tokens.colors.paper,
          border: `6px solid ${tokens.colors.ink}`, borderRadius: 12, fontFamily: fonts.kinetic, fontSize: 88,
          color: tokens.colors.ink, transform: `scale(${stamp}) rotate(5deg)`, opacity: stampOut,
        }}
      >
        BOSTON, 1839
      </div>
      <Kinetic t={t} appear={T.oll} collapse={T.dreadful + 0.3} exit={T.now} />
    </AbsoluteFill>
  );
};
