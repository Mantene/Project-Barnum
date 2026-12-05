import {describe, expect, it} from 'vitest';
import fixture from '../fixtures/script-min.json';
import {ScriptError, parseScript, wordCount} from '../../src/episode/schema';

const clone = () => JSON.parse(JSON.stringify(fixture));
const errorOf = (json: unknown) => {
  try {
    parseScript(json);
  } catch (e) {
    expect(e).toBeInstanceOf(ScriptError);
    return (e as Error).message;
  }
  throw new Error('expected parseScript to throw');
};

describe('parseScript', () => {
  it('accepts the minimal fixture', () => {
    const {script} = parseScript(clone());
    expect(script.scenes).toHaveLength(3);
    expect(wordCount(script)).toBeGreaterThan(20);
  });

  it('rejects duplicate scene ids', () => {
    const j = clone();
    j.scenes[1].id = 'intro';
    expect(errorOf(j)).toContain('duplicate scene id "intro"');
  });

  it('rejects cue word not in narration', () => {
    const j = clone();
    j.scenes[0].beats[0].atWord = 'bananas';
    const msg = errorOf(j);
    expect(msg).toContain('scene "intro"');
    expect(msg).toContain('"bananas"');
  });

  it('matches cue words ignoring case and punctuation, and checks occurrence', () => {
    const j = clone();
    j.scenes[0].beats[0].atWord = 'ok'; // narration has "OK!" twice
    j.scenes[0].beats[0].occurrence = 2;
    expect(() => parseScript(j)).not.toThrow();
    j.scenes[0].beats[0].occurrence = 3;
    expect(errorOf(j)).toContain('occurrence 3');
  });

  it('warns when a cue matches an earlier word than the one it is spelled like', () => {
    const j = clone();
    // "Three:" is spelled like the second "three", but occurrence 1 picks the first (007's theories bug).
    j.scenes[1].narration = 'Three theories. One: joke. Three: oll korrect as a joke.';
    j.scenes[1].text[0].atWord = 'Three:';
    const {warnings} = parseScript(j);
    expect(warnings.join('\n')).toContain('cue "Three:" matches "Three" (word 1)');
    j.scenes[1].text[0].occurrence = 2;
    expect(parseScript(j).warnings.join('\n')).not.toContain('cue "Three:"');
  });

  it('accepts speech bubbles and pauseAfter', () => {
    const j = clone();
    j.scenes[0].text.push({atWord: 'come', kind: 'speech', content: 'I AM YELLING!'});
    j.scenes[0].pauseAfter = 1.5;
    expect(() => parseScript(j)).not.toThrow();
    j.scenes[0].pauseAfter = 4;
    expect(errorOf(j)).toContain('pauseAfter');
  });

  it('checks collapseAt and prop cues too', () => {
    const j = clone();
    j.scenes[1].text[0].collapseAt.atWord = 'nope';
    expect(errorOf(j)).toContain('"nope"');
  });

  it('rejects unknown pose', () => {
    const j = clone();
    j.scenes[0].beats[0].pose = 'cartwheel';
    expect(errorOf(j)).toContain('pose');
  });

  it("rejects short sceneIds that don't exist", () => {
    const j = clone();
    j.short.sceneIds = ['intro', 'ghost'];
    expect(errorOf(j)).toContain('"ghost"');
  });

  it('requires 2+ sources with https urls', () => {
    const j = clone();
    j.sources = [{label: 'x', url: 'http://insecure.example'}];
    expect(errorOf(j)).toMatch(/source/i);
  });

  it('warns on digits', () => {
    const j = clone();
    j.scenes[1].narration = 'In 1839, Boston papers wrote oll korrect as a joke.';
    const {warnings} = parseScript(j);
    expect(warnings.join('\n')).toContain('1839');
    expect(warnings.join('\n')).toContain('spell numbers out');
  });

  it('warns outside 450–750 words', () => {
    expect(parseScript(clone()).warnings.join('\n')).toMatch(/words/);
  });

  it('adulting requires a closing not-advice card', () => {
    const j = clone();
    j.series = 'adulting';
    expect(errorOf(j)).toContain('not advice');
    j.scenes[2].text.push({atWord: 'Splendid', kind: 'title', content: 'History, not advice!'});
    expect(() => parseScript(j)).not.toThrow();
  });

  it('checks the music file when given a file check', () => {
    expect(() => parseScript(clone(), {fileExists: () => true})).not.toThrow();
    expect(() => parseScript(clone(), {fileExists: () => false})).toThrow(/music "thingamajig"/);
  });

  it('warns when a host-less scene starts empty', () => {
    expect(parseScript(clone()).warnings.join('\n')).toContain('scene "joke": kinetic-full has no host');
    const j = clone();
    j.scenes[1].text[0].atWord = 'In';
    expect(parseScript(j).warnings.join('\n')).not.toContain('scene "joke": kinetic-full');
  });

  it('warns when a kinetic-full scene has a prop', () => {
    const j = clone();
    expect(parseScript(j).warnings.join('\n')).not.toContain('thin strip');
    j.scenes[1].props.push({id: 'coin', prompt: 'a gold coin', at: {atWord: j.scenes[1].narration.split(' ')[0]}, position: 'center'});
    expect(parseScript(j).warnings.join('\n')).toContain('scene "joke": kinetic-full puts props in a thin strip');
  });

  it('allows a scene-start sound with a pause before the narration', () => {
    const j = clone();
    j.scenes[2].pauseBefore = 1.5;
    j.scenes[2].sfx.push({id: 'ding', atSceneStart: true});
    expect(() => parseScript(j)).not.toThrow();
  });

  it('rejects a sound with neither a cue word nor atSceneStart, and pauses over 3 s', () => {
    const j = clone();
    j.scenes[2].sfx.push({id: 'ding'});
    expect(errorOf(j)).toMatch(/sfx/);
    const k = clone();
    k.scenes[2].pauseBefore = 5;
    expect(errorOf(k)).toMatch(/pauseBefore/);
  });

  it('accepts an outro mutter and warns when it is missing', () => {
    expect(parseScript(clone()).warnings.join('\n')).toContain('outro');
    const j = clone();
    j.outro = {mutter: 'Late again. Room four, room four...'};
    expect(parseScript(j).warnings.join('\n')).not.toContain('outro');
  });

  it('collects every problem in one message', () => {
    const j = clone();
    j.scenes[0].beats[0].atWord = 'bananas';
    j.short.sceneIds = ['ghost'];
    const msg = errorOf(j);
    expect(msg).toContain('"bananas"');
    expect(msg).toContain('"ghost"');
  });
});
