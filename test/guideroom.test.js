// THE DIRECTION LINE AND THE TOP OF THE SCREEN (seen on screen, 2026-12-05): the written guide's line has a fixed place from the stylesheet, so the tip bubble, the race
// counter and the goals list lay on it or under it. It now stands below whatever is already there (src/world/guideroom.js).
import './helpers/jobtools.js';
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { placeLine } from '../src/world/guideroom.js';
import { createStoryCard } from '../src/ui/storycard.js';
import { fakePage } from './helpers/moonpage.js';

const rect = (left, top, right, bottom) => ({ left, right, top, bottom, width: right - left, height: bottom - top });
const box = (...a) => ({ getBoundingClientRect: () => rect(...a) });
// A line whose own place (the stylesheet's) is `home`; a px top moves it. `on`: selector -> boxes now on screen.
export function rig({ width = 390, height = 844, home = rect(16, 138, 374, 186), on = {} } = {}) {
  const line = {
    style: { top: 'calc(1px)', visibility: '' }, attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    getBoundingClientRect() { const h = home.height; const t = this.style.top.endsWith('px') ? parseFloat(this.style.top) : home.top; return rect(home.left, t, home.right, t + h); },
  };
  const doc = { querySelectorAll: (sel) => sel.split(',').flatMap((s) => on[s.trim().split(':')[0]] ?? []) };
  return { line, doc, win: { innerWidth: width, innerHeight: height }, on, place: () => placeLine(line, doc, { innerWidth: width, innerHeight: height }) };
}

describe('the direction line and the tip bubble', () => {
  it('stays where the stylesheet puts it when nothing is there', () => {
    const r = rig();
    expect(r.place()).toBe(null);
    expect(r.line.style.top).toBe('calc(1px)');
  });
  it('stands below the tip bubble, and goes home when the bubble has gone', () => {
    const on = { '#hud-hint': [box(16, 148, 374, 196)] };
    const r = rig({ on });
    expect(r.place()).toBe(202);
    expect(r.line.style.top).toBe('202px');
    expect(r.place()).toBe(202); // asked again, it does not creep
    delete on['#hud-hint'];
    expect(r.place()).toBe(null);
    expect(r.line.style.top).toBe('calc(1px)');
  });
  it('ignores what is beside it', () => {
    const r = rig({ home: rect(300, 64, 500, 94), width: 800, on: { '#hud-hint': [box(16, 64, 280, 120)] } });
    expect(r.place()).toBe(null);
  });
  it('keeps its own place rather than drop onto her in the middle of a short screen', () => {
    const r = rig({ width: 844, height: 390, home: rect(16, 64, 700, 94), on: { '#hud-hint': [box(16, 60, 700, 180)] } });
    expect(r.place()).toBe(null);
  });
  it('is out of sight only where the "Your cat\'s stars" card would lie on it', () => {
    const on = { '.skill-unlock-inner': [box(98, 219, 293, 377)] };
    const r = rig({ on });
    r.place();
    expect(r.line.style.visibility).toBe('');
    on['#hud-hint'] = [box(16, 148, 374, 196)];
    r.place();
    expect(r.line.style.visibility).toBe('hidden');
    delete on['.skill-unlock-inner'];
    r.place();
    expect(r.line.style.visibility).toBe('');
  });
  it('the race counter: the line stands below it, and below a bubble that has stepped down for it', () => {
    const r = rig({ on: { '#hud-objective': [box(83, 148, 207, 175)], '#hud-hint': [box(16, 192, 374, 240)] } });
    expect(r.place()).toBe(246);
  });
  it('the goals list, the badges, a job\'s box and the corner map: below what is above it, beside nothing', () => {
    // a tablet: the goals list and the skill badges under it, a line the whole width
    const r = rig({ width: 768, height: 1024, home: rect(16, 64, 630, 112), on: { '#hud-goals': [box(16, 64, 286, 171)], '#hud-badges': [box(16, 177, 137, 205)], '#hud-map': [box(642, 16, 752, 153)] } });
    expect(r.place()).toBe(211);
    // a phone: the badges were on the line's left edge
    expect(rig({ on: { '#hud-goals': [box(16, 92, 230, 119)], '#hud-badges': [box(16, 125, 121, 149)] } }).place()).toBe(155);
    expect(rig({ on: { '.hud-job': [box(16, 100, 300, 160)] } }).place()).toBe(166);
  });
  it('the story card stands under the line', () => {
    const p = fakePage({ width: 390, height: 844 });
    const on = { '[data-guide-line]': [box(16, 262, 374, 310)] };
    const found = (sel) => sel.split(',').flatMap((s) => on[s.trim()] ?? []);
    Object.assign(p.doc, { addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: found, activeElement: null });
    const c = createStoryCard({ doc: p.doc, win: p.win, nav: null, place: 'moon', progression: { state: { walks: {}, moon: { step: 0, cells: 0 } } }, touch: true });
    expect(parseFloat(c.els.card.style.top)).toBeGreaterThanOrEqual(316);
    c.dispose();
  });
  it('all four written guides place their line with it', () => {
    for (const f of ['moonguidelive', 'reefguidelive', 'crystalguidelive', 'greenhouseguidelive']) {
      const src = readFileSync(new URL(`../src/world/${f}.js`, import.meta.url), 'utf8');
      expect(src, f).toMatch(/placeLine\(line, doc, win/);
      if (f === 'moonguidelive') expect(src).toMatch(/placeLine\(line, doc, win, U\.tv, live\.chipOn\);\n    nudge\(\);/); // the Moon puts the badges under its line, so they follow it
    }
  });
});
