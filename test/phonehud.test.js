// The simpler phone screen (docs/phone-hud-proposal.md): the lazy sheet is phone-only, the story card is short by itself on a phone, and the whole card stays one tap away.
import './helpers/jobtools.js';
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createStoryCard, PHONE_SHOW_SECS, SHOW_SECS } from '../src/ui/storycard.js';
import { pauseCardHtml } from '../src/game/walkcards.js';
import { readSource } from './helpers/readsrc.js';

const css = readFileSync(new URL('../src/ui/phonehud.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

function topLevel(/** @type {string} */ list) { // split on commas outside any bracket
  const out = []; let depth = 0; let cur = '';
  for (const ch of list) { if ('([' .includes(ch)) depth++; if (')]'.includes(ch)) depth--; if (ch === ',' && !depth) { out.push(cur.trim()); cur = ''; } else cur += ch; }
  return [...out, cur.trim()].filter(Boolean);
}

describe('the hint bubble on a phone', () => {
  it('hides its empty keys and second line, so the text sits centred, not against the top edge', () => {
    expect(css).toMatch(/html\.phone \.hud-hint \.hud-hint-more:empty, html\.phone \.hud-hint \.hud-hint-keys:empty \{ display: none; \}/);
  });
});

describe('phonehud.css', () => {
  it('starts every selector with html.phone (the tablet, the laptop and the TV never see it)', () => {
    const flat = css.replace(/@media[^{]*\{/g, '');
    const preludes = flat.split('}').map((r) => r.split('{')[0].trim()).filter(Boolean);
    expect(preludes.length).toBeGreaterThan(10);
    for (const p of preludes) for (const sel of topLevel(p)) expect(sel.startsWith('html.phone'), sel).toBe(true);
  });
  it('keeps the skill card\'s kicker and feat for a screen reader: it undoes the display:none of style.css, and hides them from the eye only', () => {
    const style = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
    expect(style).toContain('html:not(.phone) .skill-unlock-kicker, html:not(.phone) .skill-unlock-feat { display: none; }'); // the narrow-window rule, which a phone gets too
    const mine = /html\.phone \.skill-unlock-kicker, html\.phone \.skill-unlock-feat \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(mine).toMatch(/(?:^|;)\s*display: block\b/); // (display:none drops a box from the accessibility tree)
    expect(mine).toMatch(/position: absolute[^}]*clip-path: inset\(50%\)/);
    expect(mine).not.toMatch(/visibility: hidden|display: none/);
  });
  it('is loaded lazily, on a phone only, at boot and again at each walk start, and a failed download is caught (ui/phonesheetload.js)', () => {
    const load = readSource('../src/ui/phonesheetload.js');
    expect(load).toContain("if (getProfile() != 'phone') return null;");
    expect(load).toContain("import('./phonehud.js').then((m) => m.PHONE_SHEET).catch(");
    expect(load).toContain('onProfile(() => loadPhoneSheet())');
    expect(readSource('../src/main.js')).toContain('startPhoneSheet();');
    expect(readSource('../src/game/walkstart.js')).toContain('loadPhoneSheet();');
  });
  it('gives a short phone a 72 px map as an extra rule, not a new profile value', () => {
    expect(css).toMatch(/@media \(max-height: 700px\)\s*\{\s*html\.phone body\.touch-mode \{ --map-size: 72px; \}/);
  });
});

const el = () => ({ style: {}, children: [], appendChild(c) { this.children.push(c); }, setAttribute() {}, addEventListener(t, f) { (this.on ??= {})[t] = f; }, remove() {}, classList: { add() {}, remove() {}, contains: () => false }, set textContent(t) { this.text = t; this.children = []; }, get textContent() { return this.text ?? ''; } });
const page = () => ({ body: el(), documentElement: { classList: { contains: () => false } }, createElement: el, getElementById: () => null, addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
const progression = { state: { walks: {} } };
const make = (win) => createStoryCard({ doc: page(), win, place: 'moon', progression, touch: true, nav: null });

describe('the story card on a phone', () => {
  it('comes by itself as one sentence with no title and no OK button, and a tap on the card closes it', () => {
    const c = make({ innerWidth: 390, innerHeight: 844 });
    expect(c.isOpen()).toBe(true);
    const [title, body, , ok] = c.els.card.children;
    expect(title.style.display).toBe('none');
    expect(ok.style.display).toBe('none');
    expect(body.children.length).toBe(1);
    expect(c.els.card.style.pointerEvents).toBe('auto');
    c.els.card.on.click();
    expect(c.isOpen()).toBe(false);
    c.dispose();
  });
  it('leaves after 12 seconds, and the pause card (open()) brings the whole card back with its title and button', () => {
    const c = make({ innerWidth: 390, innerHeight: 844 });
    c.update(PHONE_SHOW_SECS + 1);
    expect(c.isOpen()).toBe(false);
    expect(PHONE_SHOW_SECS).toBeLessThan(SHOW_SECS);
    c.open();
    const [title, , , ok] = c.els.card.children;
    expect(title.style.display).toBe('');
    expect(ok.style.display).toBe('');
    c.update(PHONE_SHOW_SECS + 1);
    expect(c.isOpen()).toBe(true);
    c.dispose();
  });
  it('is the full card on a wide screen', () => {
    const c = make({ innerWidth: 1000, innerHeight: 800 });
    expect(c.els.card.children[0].style.display).toBe('');
    c.dispose();
  });
});

describe('the rank on the pause card', () => {
  it('is not on the card any more (the owner, 2026-12-08): the walking screen keeps the cup', () => {
    for (const mode of ['paused', 'ready']) expect(pauseCardHtml({ touch: true, mode, rank: 'Neighborhood Legend' })).not.toContain('pause-rank');
  });
});

// ---- Folded from test/phonequarter.test.js (test diet step 5, docs/test-diet.md), whole. ----
{
// Phone messages: no walking-screen message takes more than a quarter of the screen (390x844 upright, 844x390 on its side).
// Layout is not available under Vitest, so each box's height is computed from the caps in src/ui/phonehud.css (lines x font x line height + padding + border),
// and each box also carries a hard max-height of 25vh. The pictures (tools/verify/verify-phone-messages.html) show the real thing.

const SHEET = readFileSync(new URL('../src/ui/phonehud.css', import.meta.url), 'utf8');
const css = SHEET.replace(/\/\*[\s\S]*?\*\//g, '');
const STYLE = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
const SCREENS = [[390, 844], [844, 390], [360, 640], [640, 360]];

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
  it('goals, badges, caption and job box wait (hidden, not removed) while a card or a pill is up; the line, hint and toasts also wait during a pill', () => {
    expect(css).toContain('html.phone:has([data-story-card]:not([style*="display: none"]), .skill-unlock) :is(#hud-goals, #hud-badges, #hud-area, .hud-job) { visibility: hidden !important; }');
    expect(css).toContain('html.phone:has(.skill-unlock) :is([data-guide-line], #hud-hint, #hud-toasts) { visibility: hidden !important; }');
    const src = readSource('../src/ui/hud.js') + readSource('../src/ui/skillbadges.js');
    for (const id of ['hud-goals', 'hud-badges', 'hud-area']) expect(src, id).toContain(id);
  });
  it('sideways the job box is one line and at most 62vw wide (and, as one line, still at most a quarter tall)', () => {
    const m = /@media \(max-height: 500px\) \{ html\.phone \.hud-job:not\(\.hidden\) \{ max-width: min\((\d+)vw, (\d+)px\) !important; \} html\.phone \.hud-job \.job-head \{ -webkit-line-clamp: (\d) !important; \} \}/.exec(css);
    expect(m).not.toBeNull();
    expect(Number(m?.[1])).toBeLessThanOrEqual(62);
    expect(Number(m?.[3])).toBe(1);
    expect(1 * 14 * 1.2 + 2 * 3).toBeLessThanOrEqual(360 * 0.25);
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
  it('while the new-skill card is up (fading too), the hint, the direction line and every guide\'s speech chip wait, hidden and not cancelled', () => {
    const waits = /html\.phone:has\(\.skill-unlock\) :is\(([^{]*)\) \{ visibility: hidden !important; \}/.exec(css)?.[1] ?? '';
    const chips = ['reef', 'moon', 'crystal'].map((p) => `[data-${p}-guide] > div[aria-hidden="true"]:nth-child(3)`);
    for (const sel of ['#hud-hint', '[data-guide-line]', ...chips]) expect(waits, sel).toContain(sel);
    expect(waits).not.toContain('data-story-card'); // the story card's own turn is ui/storycard.js's, not this rule's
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
}
