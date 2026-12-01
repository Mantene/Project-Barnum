import {AbsoluteFill, Composition} from 'remotion';
import {tokens} from './brand/tokens';
import {PuppetSheet} from './compositions/PuppetSheet';

const Hello: React.FC = () => <AbsoluteFill style={{background: tokens.colors.teal}} />;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Hello" component={Hello} width={1920} height={1080} fps={30} durationInFrames={60} />
    <Composition id="PuppetSheet" component={PuppetSheet} width={2600} height={1100} fps={30} durationInFrames={1} />
  </>
);
