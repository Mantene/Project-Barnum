// Contact sheet of all poses (top row) and emotions (bottom row), for visual review.
import {AbsoluteFill} from 'remotion';
import {tokens} from '../brand/tokens';
import {Professor} from '../puppet/Professor';
import {POSES} from '../puppet/poses';

const EMOTIONS = ['neutral', 'happy', 'surprised', 'smug', 'flustered'] as const;
const label = {fontFamily: 'sans-serif', fontSize: 22, color: tokens.colors.ink, textAlign: 'center' as const};

export const PuppetSheet: React.FC = () => (
  <AbsoluteFill style={{background: tokens.colors.paper, padding: 20, display: 'grid', gridTemplateRows: '1fr 1fr'}}>
    <div style={{display: 'flex', justifyContent: 'space-around'}}>
      {POSES.map((p) => (
        <div key={p}>
          <Professor pose={p} mouth="rest" scale={0.32} />
          <div style={label}>{p}</div>
        </div>
      ))}
    </div>
    <div style={{display: 'flex', justifyContent: 'space-around'}}>
      {EMOTIONS.map((e, i) => (
        <div key={e}>
          <Professor pose="neutral" mouth={i % 2 ? 'A' : 'O'} emotion={e} scale={0.32} />
          <div style={label}>{e}</div>
        </div>
      ))}
    </div>
  </AbsoluteFill>
);
