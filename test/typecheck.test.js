import { describe, it, expect } from 'vitest';
import { countErrors, compare } from '../scripts/typecheck.mjs';

describe('typecheck ratchet', () => {
  it('counts tsc errors per file and ignores other lines', () => {
    const out = [
      "src/a.js(3,5): error TS2339: Property 'x' does not exist on type '{}'.",
      "src/a.js(9,1): error TS2554: Expected 1 arguments, but got 2.",
      'src/b.js(1,1): error TS2322: Type is wrong.',
      '  continuation line',
    ].join('\n');
    expect(countErrors(out)).toEqual({ 'src/a.js': 2, 'src/b.js': 1 });
  });

  it('flags more errors, and any error in a file the baseline lacks', () => {
    const { worse, better } = compare({ 'src/a.js': 3, 'src/new.js': 1, 'src/c.js': 1 }, { 'src/a.js': 2, 'src/c.js': 4, 'src/gone.js': 1 });
    expect(worse.map((w) => w.file).sort()).toEqual(['src/a.js', 'src/new.js']);
    expect(better).toBe(2);
  });
});
