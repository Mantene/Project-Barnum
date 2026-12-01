import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it} from 'vitest';
import {Professor} from '../../src/puppet/Professor';
import {POSES, poses} from '../../src/puppet/poses';
import type {MouthShape} from '../../src/puppet/visemes';

const MOUTHS: MouthShape[] = ['rest', 'A', 'E', 'I', 'O', 'U', 'MBP', 'FV', 'L'];
const render = (p: Parameters<typeof Professor>[0]) => renderToStaticMarkup(<Professor {...p} />);

describe('Professor puppet', () => {
  it('has the seven poses', () => {
    expect(POSES).toEqual(['neutral', 'explain', 'point', 'triumph', 'oops', 'shrug', 'think']);
    expect(Object.keys(poses).sort()).toEqual([...POSES].sort());
  });

  it('renders every pose × mouth without throwing', () => {
    for (const pose of POSES) {
      for (const mouth of MOUTHS) {
        const svg = render({pose, mouth});
        expect(svg.startsWith('<svg')).toBe(true);
        expect(svg).toContain(`data-pose="${pose}"`);
        expect(svg).toContain(`data-mouth="${mouth}"`);
      }
    }
  });

  it('mouth shape changes markup', () => {
    expect(render({pose: 'neutral', mouth: 'A'})).not.toEqual(render({pose: 'neutral', mouth: 'MBP'}));
  });

  it('blink closes eyes', () => {
    expect(render({pose: 'neutral', mouth: 'rest', blink: true})).toContain('data-eyes="closed"');
    expect(render({pose: 'neutral', mouth: 'rest'})).toContain('data-eyes="open"');
  });

  it('every emotion renders and differs from neutral', () => {
    const neutral = render({pose: 'neutral', mouth: 'rest'});
    for (const emotion of ['happy', 'surprised', 'smug', 'flustered'] as const) {
      const svg = render({pose: 'neutral', mouth: 'rest', emotion});
      expect(svg).toContain(`data-emotion="${emotion}"`);
      expect(svg).not.toEqual(neutral);
    }
  });

  it('lookX moves the pupils and is clamped', () => {
    expect(render({pose: 'neutral', mouth: 'rest', lookX: 1})).not.toEqual(render({pose: 'neutral', mouth: 'rest', lookX: -1}));
    expect(render({pose: 'neutral', mouth: 'rest', lookX: 5})).toEqual(render({pose: 'neutral', mouth: 'rest', lookX: 1}));
  });

  it('pose props appear only when the pose holds them', () => {
    expect(render({pose: 'point', mouth: 'rest'})).toContain('data-prop="pointer"');
    expect(render({pose: 'neutral', mouth: 'rest'})).not.toContain('data-prop=');
  });

  it('hideProp removes the held prop (for drops)', () => {
    expect(render({pose: 'oops', mouth: 'rest', hideProp: true})).not.toContain('data-prop=');
  });

  it('spareSpectacles draws a second pair on the crest', () => {
    expect(render({pose: 'neutral', mouth: 'rest', spareSpectacles: true})).toContain('data-part="spare-spectacles"');
    expect(render({pose: 'neutral', mouth: 'rest'})).not.toContain('spare-spectacles');
  });
});
