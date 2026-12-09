import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it, vi} from 'vitest';

// Remotion's <Img> needs a render context; plain <img> is enough to inspect the layers.
vi.mock('remotion', () => ({
  Img: (p: React.ImgHTMLAttributes<HTMLImageElement>) => <img {...p} />,
  staticFile: (f: string) => `/${f}`,
}));

const {Professor} = await import('../../src/puppet/Professor');
const {POSES, poses} = await import('../../src/puppet/poses');
type Props = Parameters<typeof Professor>[0];
const MOUTHS = ['rest', 'A', 'E', 'I', 'O', 'U', 'MBP', 'FV', 'L'] as const;
const render = (p: Props) => renderToStaticMarkup(<Professor {...p} />);
const srcs = (html: string) => [...html.matchAll(/src="([^"]+)"/g)].map((m) => m[1]);

describe('Professor (painted cut-out puppet)', () => {
  it('has the nine poses', () => {
    expect(POSES).toEqual(['neutral', 'explain', 'point', 'triumph', 'oops', 'shrug', 'think', 'toast', 'hotdog']);
    expect(Object.keys(poses).sort()).toEqual([...POSES].sort());
  });

  it('stacks pose, crest, eyes, beak and spectacles layers in order', () => {
    expect(srcs(render({pose: 'point', mouth: 'O'}))).toEqual([
      '/puppet/pose-point.png',
      '/puppet/crest-plain.png',
      '/puppet/eyes-neutral.png',
      '/puppet/beak-O.png',
      '/puppet/glasses.png',
    ]);
  });

  it('renders every pose × mouth and labels them', () => {
    for (const pose of POSES) {
      for (const mouth of MOUTHS) {
        const html = render({pose, mouth});
        expect(html).toContain(`data-pose="${pose}"`);
        expect(html).toContain(`data-mouth="${mouth}"`);
        expect(srcs(html)).toContain(`/puppet/beak-${mouth}.png`);
      }
    }
  });

  it('emotion picks the eye patch; blink overrides it', () => {
    expect(srcs(render({pose: 'neutral', mouth: 'rest', emotion: 'smug'}))).toContain('/puppet/eyes-smug.png');
    const blink = render({pose: 'neutral', mouth: 'rest', emotion: 'smug', blink: true});
    expect(srcs(blink)).toContain('/puppet/eyes-closed.png');
    expect(blink).toContain('data-eyes="closed"');
    expect(render({pose: 'neutral', mouth: 'rest'})).toContain('data-eyes="open"');
  });

  it('spareSpectacles swaps the crest patch', () => {
    expect(srcs(render({pose: 'neutral', mouth: 'rest', spareSpectacles: true}))).toContain('/puppet/crest-spectacles.png');
  });

  it('scale sets the box size from the 1024x1536 canvas', () => {
    expect(render({pose: 'neutral', mouth: 'rest', scale: 0.5})).toMatch(/width:\s*512px;\s*height:\s*768px/);
  });
});
