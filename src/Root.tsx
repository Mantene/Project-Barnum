import {AbsoluteFill, Composition} from 'remotion';
import {tokens} from './brand/tokens';
import {ComponentSheet} from './compositions/ComponentSheet';
import {PuppetSheet} from './compositions/PuppetSheet';
import {PuppetTest, calculatePuppetTestMetadata} from './compositions/PuppetTest';

const Hello: React.FC = () => <AbsoluteFill style={{background: tokens.colors.teal}} />;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Hello" component={Hello} width={1920} height={1080} fps={30} durationInFrames={60} />
    <Composition id="PuppetSheet" component={PuppetSheet} width={2600} height={1100} fps={30} durationInFrames={1} />
    <Composition id="ComponentSheet" component={ComponentSheet} width={3880} height={4340} fps={30} durationInFrames={90} />
    <Composition
      id="PuppetTest"
      component={PuppetTest}
      width={1920}
      height={1080}
      fps={30}
      durationInFrames={300}
      defaultProps={{audioSrc: 'media/phase0/voice.mp3', alignment: {characters: [], character_start_times_seconds: [], character_end_times_seconds: []}}}
      calculateMetadata={calculatePuppetTestMetadata}
    />
  </>
);
