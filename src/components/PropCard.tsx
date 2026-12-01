// A generated prop image that pops into its slot and then wobbles gently.
import {Img, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Slot} from './layouts';

export const PropCard: React.FC<{src: string; slot: Slot; enterFrame: number; collage?: boolean}> = ({src, slot, enterFrame, collage}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const pop = spring({frame: frame - enterFrame, fps, config: {damping: 11}});
  if (frame < enterFrame) return null;
  const wobble = Math.sin((frame - enterFrame) / fps * 1.6) * 2;
  // Collage props jitter in steps, like stop-motion.
  const step = collage ? Math.floor((frame - enterFrame) / 4) % 2 : 0;
  return (
    <Img
      src={staticFile(src)}
      style={{
        position: 'absolute',
        left: slot.x,
        top: slot.y,
        width: slot.size,
        height: slot.size,
        objectFit: 'contain',
        transform: `scale(${pop}) rotate(${wobble + (step ? 1.2 : -1.2) * (collage ? 1 : 0)}deg)`,
        filter: collage ? 'drop-shadow(6px 10px 0 rgba(0,0,0,.28))' : 'drop-shadow(0 12px 18px rgba(0,0,0,.2))',
      }}
    />
  );
};
