import { describe, it, expect } from 'vitest';
import { functionLengths, overBaseline, check, isCounted }from '../scripts/fnlength.mjs';

describe('function length ratchet', () => {
  it('measures declarations, arrows, methods and named callbacks, nested ones too', () => {
    const src = [
      'function a() {',
      '  const b = () => {',
      '    return 1;',
      '  };',
      '  return b;',
      '}',
      'const o = { m() { return 2; } };',
      'x.on("e", function () { return 3; });',
    ].join('\n');
    expect(functionLengths(src)).toEqual([
      { name: 'a', lines: 6 },
      { name: 'b', lines: 3 },
      { name: 'm', lines: 1 },
      { name: '(anonymous in (module))', lines: 1 },
    ]);
  });

  it('lets a baselined function stay or shrink, and flags a new long one or one that grew', () => {
    const baseline = { 'f.js::a': 400 };
    expect(overBaseline({ 'f.js::a': 400 }, baseline)).toEqual([]);
    expect(overBaseline({ 'f.js::a': 350 }, baseline)).toEqual([]);
    expect(overBaseline({ 'f.js::a': 401 }, baseline)).toHaveLength(1);
    expect(overBaseline({ 'f.js::b': 301 }, baseline)).toHaveLength(1);
  });

  it('counts the live world code but not the scenery builders', () => {
    const live = ['moonroverlive', 'marketlife', 'greenhouseliving', 'marketsound', 'lighthousealive'];
    for (const f of live) expect(isCounted(`src/world/${f}.js`), f).toBe(true);
    expect(isCounted('src/game/walk.js')).toBe(true);
    expect(isCounted('src/world/park.js')).toBe(false);
  });

  it('the tree has no function over the limit beyond the baseline', () => {
    expect(check().bad).toEqual([]);
  });
});
