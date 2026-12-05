// The home screen never lays one thing over another (at 320x568 the stats card lay over Dress up, and a tap there
// opened Skills). There is no layout engine here, so this holds the rules that keep it so; the sizes themselves were
// checked in a browser.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const FIT = read('../src/ui/homefit.css');
const CARD = read('../src/catstats/card.css');
const UPRIGHT = '@media (max-width: 600px), (orientation: portrait) and (max-width: 1100px)';
const SHORT = '@media (max-width: 600px) and (min-height: 431px) and (max-height: 640px)';

// the bodies of every block that opens with this media query
function blocks(css, query) {
  const out = [];
  for (let at = css.indexOf(`${query} {`); at >= 0; at = css.indexOf(`${query} {`, at + 1)) {
    const from = css.indexOf('{', at) + 1;
    let depth = 1;
    let i = from;
    for (; depth && i < css.length; i++) depth += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0;
    out.push(css.slice(from, i - 1));
  }
  return out.join('\n');
}

describe('the home screen on an upright phone', () => {
  it('the rules are loaded, after style.css', () => {
    expect(read('../index.html')).toMatch(/href="\/src\/style\.css" \/>\s*<link rel="stylesheet" href="\/src\/ui\/homefit\.css"/);
  });
  it("the cat's row is never shorter than what is in it, with one column of doors or two", () => {
    expect(blocks(FIT, UPRIGHT)).toContain('.dr.dr-view-home { height: auto; min-height: 100%; grid-template-rows: auto minmax(min-content, 1fr) auto auto; }');
    expect(blocks(FIT, '@media (max-width: 340px)')).toContain('.dr.dr-view-home { grid-template-rows: auto minmax(min-content, 1fr) auto auto auto; }');
  });
  it('Start stays at the bottom edge when home has to scroll', () => {
    expect(blocks(FIT, UPRIGHT)).toContain('.dr-view-home .dr-dock { position: sticky; bottom: 0; z-index: 2; }');
  });
  it('a short phone gets the smaller cat, doors and card', () => {
    expect(blocks(FIT, SHORT)).toContain('.dr-view-home .dr-stage { min-height: 116px; }');
    expect(blocks(CARD, SHORT)).toContain('.dr-view-home .cs-card {');
  });
});
