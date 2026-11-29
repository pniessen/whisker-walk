import { describe, it, expect } from 'vitest';
import { filterFormattable, parseArgs } from '../scripts/format-changed.mjs';

describe('format-changed', () => {
  it('keeps only formattable extensions', () => {
    const files = ['src/a.js', 'scripts/b.mjs', 'x.json', 'y.css', 'README.md', '.github/w.yml', 'img.png', 'q.sql', 'a.yaml', 'c.html', 'noext'];
    expect(filterFormattable(files)).toEqual(['src/a.js', 'scripts/b.mjs', 'x.json', 'y.css', 'README.md', '.github/w.yml']);
  });
  it('drops ignored files, blanks and duplicates', () => {
    const files = ['src/a.js', '', 'src/a.js', 'dist/x.js', ' src/b.js \n'];
    expect(filterFormattable(files, (f) => f.startsWith('dist/'))).toEqual(['src/a.js', 'src/b.js']);
  });
  it('parses args', () => {
    expect(parseArgs([])).toEqual({ write: false, base: 'origin/main' });
    expect(parseArgs(['--write', '--base', 'abc'])).toEqual({ write: true, base: 'abc' });
    expect(parseArgs(['--base=xyz'])).toEqual({ write: false, base: 'xyz' });
  });
});
