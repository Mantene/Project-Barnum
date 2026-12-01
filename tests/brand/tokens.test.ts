import {describe, expect, it} from 'vitest';
import {tokens} from '../../src/brand/tokens';

describe('tokens', () => {
  it('has exactly the seven brand colors', () => {
    expect(Object.keys(tokens.colors).sort()).toEqual(
      ['ink', 'navy', 'orange', 'paper', 'teal', 'tealDark', 'yellow'],
    );
  });
  it('every color is a 6-digit lowercase hex', () => {
    for (const c of Object.values(tokens.colors)) expect(c).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('starts from the style board values', () => {
    expect(tokens.colors).toEqual({
      teal: '#1fa5a0', tealDark: '#178c88', orange: '#ff8a3d', yellow: '#ffd43b',
      ink: '#1b1e27', navy: '#151a33', paper: '#fbfaf6',
    });
    expect(tokens.fonts).toEqual({display: 'Baloo 2', kinetic: 'Archivo Black', body: 'Inter'});
  });
});
