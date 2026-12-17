// The end-of-walk card never lays Continue over its words (owner, 2026-12-10: the sticky button cut "Senses grew: ..."
// through on an iPhone). There is no layout engine here, so this holds the structure and the rules that keep it so: the
// words scroll in their own box and the button has a row of its own under it. The sizes were checked in a browser.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';
import { watchSummaryCard } from '../src/ui/summaryfit.js';

const read = (p) => {
  const url = new URL(p, import.meta.url);
  return existsSync(url) ? readFileSync(url, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '') : '';
};
const CSS = () => read('../src/ui/summarycard.css');
const STYLE = () => read('../src/style.css');
const rule = (css, sel) => {
  const at = css.indexOf(`${sel} {`);
  return at < 0 ? '' : css.slice(at, css.indexOf('}', at));
};
const template = () => {
  const s = readSource('src/game/walk.js');
  const at = s.indexOf('const summaryHtml');
  return s.slice(at, s.indexOf('</div>`;', at));
};

describe('the end-of-walk card: nothing is ever under Continue', () => {
  it('the words are in .summary-body and the button is in .summary-foot, after it', () => {
    const tpl = template();
    const body = tpl.indexOf('<div class="summary-body">');
    const foot = tpl.indexOf('</div><div class="summary-foot">');
    expect(body).toBeGreaterThan(0);
    expect(foot).toBeGreaterThan(body);
    for (const part of ['<h1>', 'summaryStatsHtml(', 'growthCardHtml(', '${crossHtml}']) {
      expect(tpl.indexOf(part)).toBeGreaterThan(body);
      expect(tpl.indexOf(part)).toBeLessThan(foot);
    }
    expect(tpl.indexOf('id="btn-summary-continue"')).toBeGreaterThan(foot);
  });

  it('Continue does not float: no sticky, fixed or absolute anywhere', () => {
    for (const css of [STYLE(), CSS()]) {
      for (const [, body] of css.matchAll(/\.summary-card \.primary\b[^{]*\{([^}]*)\}/g)) {
        expect(body).not.toMatch(/position:\s*(sticky|fixed|absolute)/);
      }
    }
  });

  it('only the words scroll; the panel is a column that fits the screen and the footer keeps its row', () => {
    const css = CSS();
    expect(rule(css, '.screen-panel.summary-panel')).toMatch(/display: flex;[^}]*flex-direction: column;[^}]*max-height: 100%;[^}]*overflow: hidden/);
    expect(rule(css, '.summary-body')).toMatch(/min-height: 0;[^}]*overflow-y: auto/);
    expect(rule(css, '.summary-foot')).toContain('flex: none');
    expect(rule(css, '.summary-card')).toContain('env(safe-area-inset-top)');
    expect(rule(css, '.summary-card')).toContain('env(safe-area-inset-bottom)');
  });

  it('the scrollable body has padding at the bottom so the last line does not hide under the button', () => {
    const css = CSS();
    expect(rule(css, '.summary-body')).toMatch(/padding-bottom:\s*80px/);
  });

  it('a phone gets a smaller portrait and the tiles in one row', () => {
    const css = CSS();
    const at = css.indexOf('@media (max-width: 480px)');
    expect(at).toBeGreaterThan(0);
    const phone = css.slice(at);
    expect(phone).toMatch(/\.summary-panel \.screen-cat \{ width: clamp\(/);
    expect(phone).toMatch(/\.summary-stats \{ grid-template-columns: repeat\(4, /);
  });

  it('the stylesheet and the watcher come with the walk, in its lazy chunk', () => {
    expect(read('../src/ui/summaryfit.js')).toContain("import './summarycard.css';");
    expect(readSource('src/game/walkextras.js')).toContain("export { watchSummaryCard } from '../ui/summaryfit.js';");
    expect(readSource('src/game/walk.js')).not.toContain("from '../ui/summaryfit.js'");
    expect(readSource('src/game/walk.js')).toMatch(/overlay\.classList\.remove\('hidden'\);\s*watchSummaryCard\(overlay\);/);
  });
});

// A card as the watcher sees it: a scrolling body of `content` px in a box of `box` px.
function fakeCard(content, box) {
  const classes = new Set();
  const heard = {};
  const body = {
    scrollTop: 0, scrollHeight: content, clientHeight: box,
    addEventListener: (type, fn) => { heard[type] = fn; },
    scrollBy: ({ top }) => { body.scrollTop = Math.max(0, Math.min(content - box, body.scrollTop + top)); },
  };
  const panel = {
    classList: { add: (c) => classes.add(c), toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) },
    querySelector: () => body,
    addEventListener: (type, fn) => { heard[type] = fn; },
  };
  return { root: { querySelector: () => panel }, body, classes, heard };
}

describe('the "more below" hint', () => {
  it('is off on a card that fits', () => {
    const card = fakeCard(500, 500);
    watchSummaryCard(card.root, {});
    expect([...card.classes]).toEqual([]);
  });

  it('shows while there is more below, and goes at the end', () => {
    const card = fakeCard(900, 500);
    watchSummaryCard(card.root, {});
    expect([...card.classes].sort()).toEqual(['more', 'scrolls']);
    card.body.scrollTop = 400;
    card.heard.scroll();
    expect([...card.classes]).toEqual(['scrolls']);
  });

  it('follows the box when its size changes', () => {
    const card = fakeCard(500, 500);
    let resized;
    watchSummaryCard(card.root, { ResizeObserver: class { constructor(fn) { resized = fn; } observe() {} } });
    card.body.clientHeight = 300;
    resized();
    expect(card.classes.has('more')).toBe(true);
  });

  it('arrow keys scroll the words (focus is on Continue, outside them)', () => {
    const card = fakeCard(900, 500);
    watchSummaryCard(card.root, {});
    let stopped = false;
    card.heard.keydown({ key: 'ArrowDown', preventDefault: () => { stopped = true; } });
    expect(card.body.scrollTop).toBeGreaterThan(0);
    expect(stopped).toBe(true);
  });

  it('does nothing when there is no summary card', () => {
    expect(() => watchSummaryCard({ querySelector: () => null }, {})).not.toThrow();
  });
});
