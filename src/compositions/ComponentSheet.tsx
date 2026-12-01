// Visual check: every layout with the host, a prop and each text kind, landscape and portrait.
import {AbsoluteFill} from 'remotion';
import {Backdrop} from '../components/Backdrop';
import {layoutFor} from '../components/layouts';
import {PropCard} from '../components/PropCard';
import {TextItem} from '../components/TextItem';
import {LAYOUT_NAMES} from '../episode/schema';
import {Professor} from '../puppet/Professor';

const KINDS = ['title', 'kinetic', 'stamp', 'label', 'title'] as const;
const W = 1920;
const H = 1080;

const Cell: React.FC<{i: number; portrait?: boolean}> = ({i, portrait}) => {
  const f = portrait ? {w: H, h: W} : {w: W, h: H};
  const name = LAYOUT_NAMES[i];
  const l = layoutFor(name, f);
  return (
    <div style={{position: 'relative', width: f.w, height: f.h, overflow: 'hidden'}}>
      <Backdrop kind={(['teal', 'navy', 'paper', 'chalkboard', 'teal'] as const)[i]} collage={i === 2} seed={i + 1} />
      {l.host && (
        <div style={{position: 'absolute', left: l.host.x, top: l.host.y}}>
          <Professor pose="explain" mouth="E" scale={l.host.scale} />
        </div>
      )}
      <PropCard src="puppet/pose-think.png" slot={l.propSlots.center} enterFrame={0} collage={i === 2} />
      <TextItem kind={KINDS[i]} content={KINDS[i] === 'kinetic' ? 'oll korrect' : name} box={l.textBox} enterFrame={-60} keep={[0, 4]} dark={i !== 2} />
    </div>
  );
};

export const ComponentSheet: React.FC = () => (
  <AbsoluteFill style={{background: '#000', display: 'flex', flexWrap: 'wrap', alignContent: 'flex-start', gap: 20}}>
    {LAYOUT_NAMES.map((_, i) => (
      <Cell key={i} i={i} />
    ))}
    <Cell i={0} portrait />
  </AbsoluteFill>
);
