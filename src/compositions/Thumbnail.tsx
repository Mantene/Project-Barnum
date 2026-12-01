// 1280x720 YouTube thumbnail: big professor, the episode's prop, and 2–4 loud words.
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {tokens} from '../brand/tokens';
import {Backdrop} from '../components/Backdrop';
import type {EpisodeManifest} from '../episode/manifest';
import {fonts} from '../puppet/fonts';
import {Professor} from '../puppet/Professor';

export type ThumbnailProps = {manifest: EpisodeManifest; variant: 0 | 1};

export const Thumbnail: React.FC<ThumbnailProps> = ({manifest, variant}) => {
  const t = manifest.script.thumbnail;
  const prop = t.prop ? manifest.props[t.prop] : undefined;
  const text = t.texts[variant];
  return (
    <AbsoluteFill>
      <Backdrop kind={variant === 0 ? 'teal' : 'navy'} collage={manifest.script.series === 'adulting'} floor={false} seed={variant + 3} />
      {/* Cropped to head and shoulders: the face sells the thumbnail. */}
      <div style={{position: 'absolute', left: variant === 0 ? -150 : 640, top: -40, transform: variant === 0 ? undefined : 'scaleX(-1)'}}>
        <Professor pose={t.pose} emotion={t.emotion} mouth="A" scale={1.05} />
      </div>
      {prop && (
        <Img
          src={staticFile(prop)}
          style={{position: 'absolute', width: 430, height: 430, objectFit: 'contain', left: variant === 0 ? 800 : 70, top: 250, transform: 'rotate(-6deg)', filter: 'drop-shadow(0 14px 18px rgba(0,0,0,.35))'}}
        />
      )}
      <div
        style={{
          position: 'absolute', left: variant === 0 ? 560 : 40, top: 40, width: 680, fontFamily: fonts.display, fontWeight: 800,
          fontSize: text.length > 8 ? 130 : 170, lineHeight: 0.95, color: tokens.colors.yellow,
          WebkitTextStroke: `10px ${tokens.colors.ink}`, paintOrder: 'stroke fill', textAlign: variant === 0 ? 'right' : 'left',
          transform: 'rotate(-3deg)',
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};
