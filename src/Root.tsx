import {AbsoluteFill, Composition} from 'remotion';
import {tokens} from './brand/tokens';

const Hello: React.FC = () => <AbsoluteFill style={{background: tokens.colors.teal}} />;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Hello" component={Hello} width={1920} height={1080} fps={30} durationInFrames={60} />
  </>
);
