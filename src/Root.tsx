import {AbsoluteFill, Composition} from 'remotion';
import {tokens} from './brand/tokens';
import {ChannelAvatar, ChannelBanner} from './compositions/ChannelArt';
import {ComponentSheet} from './compositions/ComponentSheet';
import {EMPTY_MANIFEST, Episode, Short, calculateEpisodeMetadata, calculateShortMetadata} from './compositions/Episode';
import {Thumbnail} from './compositions/Thumbnail';
import {PuppetSheet} from './compositions/PuppetSheet';
import {PuppetTest, calculatePuppetTestMetadata} from './compositions/PuppetTest';

const Hello: React.FC = () => <AbsoluteFill style={{background: tokens.colors.teal}} />;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Hello" component={Hello} width={1920} height={1080} fps={30} durationInFrames={60} />
    <Composition id="PuppetSheet" component={PuppetSheet} width={2600} height={1100} fps={30} durationInFrames={1} />
    <Composition id="ChannelAvatar" component={ChannelAvatar} width={800} height={800} fps={30} durationInFrames={1} />
    <Composition id="ChannelBanner" component={ChannelBanner} width={2560} height={1440} fps={30} durationInFrames={1} />
    <Composition id="Episode" component={Episode} width={1920} height={1080} fps={30} durationInFrames={30} defaultProps={{manifest: EMPTY_MANIFEST}} calculateMetadata={calculateEpisodeMetadata} />
    <Composition id="Short" component={Short} width={1080} height={1920} fps={30} durationInFrames={30} defaultProps={{manifest: EMPTY_MANIFEST}} calculateMetadata={calculateShortMetadata} />
    <Composition id="Thumbnail" component={Thumbnail} width={1280} height={720} fps={30} durationInFrames={1} defaultProps={{manifest: EMPTY_MANIFEST, variant: 0 as 0 | 1}} />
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
