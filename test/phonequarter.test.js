// Phone messages: no walking-screen message takes more than a quarter of the screen (390x844 upright, 844x390 on its side).
// Layout is not available under Vitest, so each box's height is computed from the caps in src/ui/phonehud.css (lines x font x line height + padding + border),
// and each box also carries a hard max-height of 25vh. The pictures (tools/verify/verify-phone-messages.html) show the real thing.
import './helpers/jobtools.js';
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createStoryCard } from '../src/ui/storycard.js';

const SHEET = readFileSync(new URL('../src/ui/phonehud.css', import.meta.url), 'utf8');
const css = SHEET.replace(/\/\*[\s\S]*?\*\//g, '');
const STYLE = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
const SCREENS = [[390, 844], [844, 390]];

/** @param {string} selector the exact rule prelude @returns {string} its declarations */
const rule = (selector) => {
  const at = css.indexOf(`${selector} {`);
  if (at < 0) throw new Error(`no rule: ${selector}`);
  return css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at));
};
const num = (/** @type {string} */ body, /** @type {string} */ prop) => parseFloat(new RegExp(`(?:^|[\\s;])${prop}:\\s*([\\d.]+)`).exec(body)?.[1] ?? 'NaN');
const clamp = (/** @type {string} */ body) => parseInt(/-webkit-line-clamp:\s*(\d+)/.exec(body)?.[1] ?? '99', 10);

// The tallest box of each kind: [name, its rule, the lines it can show, padding + border (top and bottom) in px].
const KINDS = [
  ['direction line', 'html.phone [data-guide-line]', clamp(rule('html.phone [data-guide-line]')), 2 * 2 + 2 * 1.5],
  ['hint', 'html.phone #hud:not(.lesson-on) .hud-hint:not(.chip)', clamp(rule('html.phone .hud-hint .hud-hint-text, html.phone .hud-hint .hud-hint-more')) + 1, 2 * 3 + 2 * 1.5],
  ['toast', 'html.phone .toast', 2, 2 * 3], // style.css cuts a toast at two lines (one on its side) and pads it 3 px
];

describe('phone messages stay under a quarter of the screen', () => {
  for (const [name, sel, lines, extra] of KINDS) {
    it(`the ${name} is 14 px or more, capped at 25vh, and at most 25% tall on both phones`, () => {
      const b = rule(String(sel));
      expect(num(b, 'font-size')).toBeGreaterThanOrEqual(14);
      expect(b).toMatch(/max-height: 25vh/);
      const h = Number(lines) * num(b, 'font-size') * num(b, 'line-height') + Number(extra);
      for (const [, screenH] of SCREENS) expect(h, `${name} at ${screenH}`).toBeLessThanOrEqual(screenH * 0.25);
    });
  }
  it('a toast is cut at two lines until it is tapped, then opens to at most a quarter of the screen', () => {
    expect(rule('html.phone .toast[data-full]')).toMatch(/-webkit-line-clamp: unset; overflow-y: auto/);
    expect(readFileSync(new URL('../src/ui/hud.js', import.meta.url), 'utf8')).toContain("t.el.setAttribute?.('data-full', '1')");
  });
  it('the job box is 14 px or more, two lines at most with the stamps on one row, and at most 25% tall on both phones', () => {
    const box = rule('html.phone .hud-job:not(.hidden)');
    const head = rule('html.phone .hud-job .job-head');
    expect(box).toMatch(/max-height: 25vh/);
    expect(num(head, 'font-size')).toBeGreaterThanOrEqual(14);
    expect(num(rule('html.phone .hud-job li'), 'font-size')).toBeGreaterThanOrEqual(14);
    expect(clamp(head)).toBe(2);
    expect(rule('html.phone .hud-job ol')).toMatch(/flex-wrap: nowrap/);
    const h = Math.max(clamp(head) * num(head, 'font-size') * num(head, 'line-height'), num(rule('html.phone .hud-job li'), 'height')) + 2 * 3;
    for (const [, screenH] of SCREENS) expect(h, `job box at ${screenH}`).toBeLessThanOrEqual(screenH * 0.25);
  });
  it('the job box has a 44 px hit area and steps aside (hidden, not cancelled) for a story card or a toast', () => {
    expect(rule('html.phone .hud-job.tap::before')).toMatch(/height: 44px/);
    expect(css).toMatch(/html\.phone:has\(\[data-story-card\][^{]*\) \.hud-job, html\.phone:has\(#hud-toasts > \.toast\) \.hud-job \{ visibility: hidden !important; \}/);
  });
  it('the new skill pill is 14 px or more', () => {
    expect(num(rule('html.phone .skill-unlock-effect'), 'font-size')).toBeGreaterThanOrEqual(14);
    expect(num(rule('html.phone .skill-unlock-name'), 'font-size')).toBeGreaterThanOrEqual(14);
  });
  it('only one message shows at a time: card over toast over hint over the direction line (the lower ones are hidden, not cancelled)', () => {
    expect(css).toContain('html.phone:has([data-story-card]:not([style*="display: none"])) :is([data-guide-line], #hud-hint, #hud-toasts');
    expect(css).toMatch(/html\.phone:has\(#hud-toasts > \.toast\) :is\(#hud-hint, \[data-guide-line\][^{]*\{ visibility: hidden !important; \}/);
    expect(css).toMatch(/html\.phone:has\(#hud-hint:not\(\.hidden\)\) :is\(\[data-guide-line\][^{]*\{ visibility: hidden !important; \}/);
  });
  it('leaves the desktop alone: every rule of the sheet is under html.phone, and the desktop toast and hint rules are as they were', () => {
    for (const p of css.split('}').map((r) => r.split('{')[0].trim()).filter((s) => s && !s.startsWith('@'))) expect(p.startsWith('html.phone'), p).toBe(true);
    expect(STYLE).toMatch(/\.toast \{\s*background: rgba\(20,26,38,0\.75\); padding: 8px 18px;[^}]*font-size: 1\.05rem;/);
    expect(STYLE).toMatch(/\.hud-hint \{\s*position: absolute; bottom: 16px;[^}]*font-size: 18px;/);
  });
});

const el = () => ({ style: {}, children: [], appendChild(c) { this.children.push(c); }, setAttribute() {}, addEventListener() {}, remove() {}, classList: { add() {}, remove() {}, contains: () => false }, set textContent(t) { this.text = t; this.children = []; }, get textContent() { return this.text ?? ''; } });
const page = () => ({ body: el(), documentElement: { classList: { contains: () => false } }, createElement: el, getElementById: () => null, addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });

describe('the story card on a phone', () => {
  for (const [w, h] of SCREENS) {
    it(`is 14 px or more and capped at a quarter of the screen at ${w}x${h}, whether it came by itself or from the pause card`, () => {
      const c = createStoryCard({ doc: page(), win: { innerWidth: w, innerHeight: h }, place: 'moon', progression: { state: { walks: {} } }, touch: true, nav: null });
      expect(parseFloat(c.els.card.style.fontSize)).toBeGreaterThanOrEqual(14);
      expect(c.els.card.style.maxHeight).toBe('25vh');
      expect(c.els.card.style.overflowY).toBe('auto'); // the rest of a long card is a scroll away
      c.dispose();
    });
  }
});
