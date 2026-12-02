// YouTube channel branding: profile picture (800x800, shown as a circle) and banner
// (2560x1440; only the centre 1546x423 is guaranteed visible on every device).
import {AbsoluteFill} from 'remotion';
import {tokens} from '../brand/tokens';
import {Backdrop} from '../components/Backdrop';
import {fonts} from '../puppet/fonts';
import {Professor} from '../puppet/Professor';

export const ChannelAvatar: React.FC = () => (
  <AbsoluteFill style={{background: tokens.colors.teal, overflow: 'hidden'}}>
    <div style={{position: 'absolute', inset: 40, borderRadius: '50%', background: '#22b8b2'}} />
    {/* Head and shoulders: the head sits around (615, 210) in the 1024x1536 sprite. */}
    <div style={{position: 'absolute', left: 400 - 615 * 1.45, top: 395 - 210 * 1.45}}>
      <Professor pose="neutral" mouth="rest" emotion="neutral" scale={1.45} />
    </div>
  </AbsoluteFill>
);

const SAFE = {x: 507, y: 508, w: 1546, h: 423};

export const ChannelBanner: React.FC = () => (
  <AbsoluteFill>
    <Backdrop kind="teal" floor={false} seed={5} />
    <div style={{position: 'absolute', left: SAFE.x, top: SAFE.y, width: SAFE.w * 0.7, height: SAFE.h, display: 'grid', alignContent: 'center', gap: 18}}>
      <div style={{fontFamily: fonts.display, fontWeight: 800, fontSize: 112, lineHeight: 1, whiteSpace: 'nowrap', color: tokens.colors.yellow, WebkitTextStroke: `8px ${tokens.colors.ink}`, paintOrder: 'stroke fill'}}>
        The Muddled Lectures
      </div>
      <div style={{fontFamily: fonts.body, fontWeight: 600, fontSize: 40, color: tokens.colors.paper, lineHeight: 1.25}}>
        Why is it like this? Surprising origins of everyday words and things, from a professor who means well.
      </div>
    </div>
    {/* The professor stands at the right of the safe area; his legs run off the bottom on phones. */}
    <div style={{position: 'absolute', left: SAFE.x + SAFE.w * 0.7, top: SAFE.y - 6}}>
      <Professor pose="explain" mouth="E" emotion="neutral" scale={0.5} />
    </div>
  </AbsoluteFill>
);
