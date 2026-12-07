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

describe('phonehud.css', () => {
  it('starts every selector with html.phone (the tablet, the laptop and the TV never see it)', () => {
    const flat = css.replace(/@media[^{]*\{/g, '');
    const preludes = flat.split('}').map((r) => r.split('{')[0].trim()).filter(Boolean);
    expect(preludes.length).toBeGreaterThan(10);
    for (const p of preludes) for (const sel of topLevel(p)) expect(sel.startsWith('html.phone'), sel).toBe(true);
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
  it('comes by itself as two lines with no title and no OK button, and a tap on the card closes it', () => {
    const c = make({ innerWidth: 390, innerHeight: 844 });
    expect(c.isOpen()).toBe(true);
    const [title, body, , ok] = c.els.card.children;
    expect(title.style.display).toBe('none');
    expect(ok.style.display).toBe('none');
    expect(body.children.length).toBeLessThanOrEqual(2);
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
  it('shows the rank words (the walking screen keeps only the cup), escaped, only while paused', () => {
    expect(pauseCardHtml({ touch: true, mode: 'paused', rank: 'Neighborhood Legend' })).toContain('<p class="pause-rank">🏆 Neighborhood Legend</p>');
    expect(pauseCardHtml({ touch: true, mode: 'paused', rank: '<b>' })).not.toContain('<b>');
    expect(pauseCardHtml({ touch: true, mode: 'ready', rank: 'X' })).not.toContain('pause-rank');
  });
});
