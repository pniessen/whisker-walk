// What an iPad-size walk found (2026-12-05): the visit bubble lay on the holiday greeting, and three controls were too
// small for a finger. Their LOOK stays; the hit area grows to 44 x 44 and the space round it keeps two targets apart.
// The rules are CSS, so they are read here; sizes were checked in a real browser with touch.
import './helpers/jobtools.js';
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { FLAIR_CSS } from '../src/ui/holidayflair.js';
import { createBadgeStrip } from '../src/ui/skillbadges.js';
import { createStoryCard } from '../src/ui/storycard.js';
import { SKILL_IDS } from '../src/skills.js';
import { fakePage } from './helpers/moonpage.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
// the declarations of the rule with exactly this selector
const rule = (css, selector) => {
  const at = css.split('\n').find((l) => l.startsWith(`${selector} {`));
  return at ? at.slice(selector.length + 2, at.indexOf('}')) : '';
};
const px = (decl, prop) => Number(new RegExp(`(?:^|[ ;{])${prop}: (-?[\\d.]+)px`).exec(decl)?.[1] ?? NaN);

describe('the holiday greeting and the visit bubbles', () => {
  const greetBottom = 10 + 23; // .hf-greet: top 10px, one 13px line
  it('the present bubble starts under the greeting, never on it (not on TV, which lays its own out)', () => {
    expect(px(rule(FLAIR_CSS, 'html:not(.tv):has(.hf-greet) .visit-cel.style-c .visit-cel-bubble'), 'top')).toBeGreaterThanOrEqual(greetBottom + 2);
  });
  it('on a phone turned sideways the greeting waits while that bubble is up', () => {
    expect(FLAIR_CSS).toMatch(/@media \(max-height: 500px\) \{[^\n]*\nhtml:not\(\.tv\):has\(\.visit-cel\.style-c:not\(\.away\)\) \.hf-greet \{ visibility: hidden; \}/);
  });
  it('so does the plain-visit welcome line (it starts 10px down the stage)', () => {
    expect(10 + px(rule(FLAIR_CSS, 'html:not(.tv):has(.hf-greet) .visit-welcome'), 'margin-top')).toBeGreaterThanOrEqual(greetBottom + 2);
  });
  it('a long greeting is not cut short on a tablet: it may run up to the "Drag to spin" corner', () => {
    expect(FLAIR_CSS).toMatch(/\.hf-greet \{[^}]*max-width: calc\(100% - 112px\)/);
  });
  // The bigger shop's phone check (390x844, 2026-12-23): the cat being dressed was a 120px strip with the greeting on its head.
  it('on a phone, Dress up and the shop give the cat a real stage and keep the greeting off it', () => {
    const css = read('../src/style.css');
    const phone = css.slice(css.indexOf('@media (max-width: 600px), (orientation: portrait) and (max-width: 1100px) {'));
    expect(px(/\.dr-view-wardrobe \.dr-stage \{([^}]*)\}/.exec(phone)?.[1] ?? '', 'min-height')).toBeGreaterThanOrEqual(190);
    expect(Number(/\.dr-view-wardrobe \.dr-wearing \{ max-height: (\d+)dvh/.exec(phone)?.[1])).toBeLessThanOrEqual(46);
    expect(css.slice(css.indexOf('phone only (an iPad in portrait keeps them)'))).toMatch(/^[^@]*@media \(max-width: 600px\) \{[^@]*\.dr-view-wardrobe \.hf-greet \{ display: none; \}/);
  });
});

describe('"Skills ›" on the home screen', () => {
  const css = read('../src/catstats/card.css');
  it('takes a 44px finger without looking any bigger', () => {
    expect(css).toMatch(/\.cs-card \.cs-open \{[^}]*position: relative/);
    const m = /\.cs-card \.cs-open::before \{ content: ""; position: absolute; inset: -(\d+)px 0 -(\d+)px; \}/.exec(css);
    expect(m).not.toBeNull();
    expect(16.9 + Number(m[1]) + Number(m[2])).toBeGreaterThanOrEqual(44); // the button draws 17px high
    expect(Number(m[1])).toBeLessThanOrEqual(8); // the stats end 8px above it
    expect(Number(m[2])).toBeLessThanOrEqual(20); // the cat strip starts 20px under it
  });
});

describe('the walk\'s skill badges', () => {
  const css = read('../src/ui/skillbadges.css');
  const sizes = [
    { name: 'tablet', box: 28, row: 'html:not(.tv) body.touch-mode .hud-badges', above: 0 },
    { name: 'phone', box: 24, row: 'html.phone:not(.tv) body.touch-mode .hud-badges', above: 8 },
  ];
  // the hit area: a 44px square centred on the badge (not an inset, which a screen's border rounding would shift)
  const hit = rule(css, 'html:not(.tv) body.touch-mode .hud-badge::before');
  it('each badge has a 44px square hit area centred on it', () => {
    expect(px(hit, 'width')).toBe(44);
    expect(px(hit, 'height')).toBe(44);
    expect(hit).toMatch(/left: 50%; top: 50%/);
    expect(px(hit, 'margin')).toBe(-22);
  });
  for (const s of sizes) {
    it(`${s.name}: neighbouring hit areas do not overlap each other (either way) or the goals pill`, () => {
      const gap = px(rule(css, s.row), 'gap');
      // badge i spans [i*(box+gap), i*(box+gap)+box]; its hit area reaches (44-box)/2 past each side
      const reach = (44 - s.box) / 2;
      const area = (i) => [i * (s.box + gap) - reach, i * (s.box + gap) + s.box + reach];
      for (let i = 0; i < 7; i++) expect(area(i)[1]).toBeLessThanOrEqual(area(i + 1)[0]);
      // the goals pill is above; a phone's has its own hit area 8px past itself
      expect(px(rule(css, s.row), '--hud-gap')).toBeGreaterThanOrEqual(reach + s.above);
    });
  }
  it('the strip brings the sheet with it', () => {
    expect(read('../src/ui/skillbadges.js')).toContain("import './skillbadges.css';");
  });
  it('a phone folds into +n by the room the spaced-out badges really take', () => {
    class El {
      constructor() { this.children = []; this.style = {}; this.dataset = {}; this.classList = { toggle() {}, add() {}, remove() {}, contains: () => false }; }
      set textContent(v) { this.own = String(v); this.children = []; }
      setAttribute() {} appendChild(c) { this.children.push(c); return c; } addEventListener() {} remove() {} querySelector() { return null; }
      getBoundingClientRect() { return { left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 }; }
    }
    const view = { innerWidth: 320, innerHeight: 700, getComputedStyle: () => ({ columnGap: '20px', getPropertyValue: () => '' }) };
    const root = new El();
    root.ownerDocument = { createElement: () => new El(), defaultView: view };
    const strip = createBadgeStrip({ root, hud: { toast() {} }, profile: () => 'phone' });
    strip.set(SKILL_IDS);
    // 320 - 32 - 88 - 12 = 188px of row: four 24px badges with 20px between, on two lines
    expect(strip.element.children.length).toBe(8);
    // every skill is still reachable: the badges shown plus the "+n" they fold into add up to all of them
    const [more, ...shown] = strip.element.children;
    expect(shown.length + Number(more.own.slice(1))).toBe(SKILL_IDS.length);
    expect(shown.map((b) => b.dataset.skill)).toEqual(SKILL_IDS.slice(-shown.length));
    view.innerWidth = 220; // 88px: two to a line, four in all
    strip.set(SKILL_IDS);
    expect(strip.element.children.length).toBe(4);
  });
});

describe("the story card's OK", () => {
  it('has a hit area at least 44px high and wide, reaching up from the button so nothing below moves', () => {
    const p = fakePage({ width: 1024, height: 768 });
    Object.assign(p.doc, { addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
    const c = createStoryCard({ doc: p.doc, win: p.win, nav: null, place: 'moon', progression: { state: { walks: {}, moon: { step: 0, cells: 0 } } }, touch: true });
    const ok = c.els.card.children[3];
    expect(ok.textContent).toBe('OK');
    expect(ok.style.position).toBe('relative');
    expect(ok.style.minWidth).toBe('44px');
    const hit = ok.children[0];
    expect(hit.style).toMatchObject({ position: 'absolute', left: '0', right: '0', bottom: '0', height: 'max(100%, 44px)' });
    c.dispose();
  });
});
