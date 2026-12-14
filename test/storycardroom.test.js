// ROOM FOR THE STORY CARD (seen on screen, 2026-12-05): at the start of a walk the story card lay on the "Your cat's stars" card (src/game/celebrate.js), and the
// skill badges and the corner map showed through it. Now the story card waits its turn behind a stars card, and stands under the top of the screen's own things.
import './helpers/jobtools.js';
import { describe, it, expect, beforeEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import { readFileSync } from 'node:fs';
import { createStoryCard, PHONE_SHOW_SECS } from '../src/ui/storycard.js';
import { fakePage } from './helpers/moonpage.js';

const box = (left, top, right, bottom) => ({ getBoundingClientRect: () => ({ left, right, top, bottom, width: right - left, height: bottom - top }) });
// `on` is what is on the screen right now: selector -> boxes. A query for a list of selectors gets every box of every one it names.
function rig({ width = 390, height = 844, on = {}, span = null } = {}) {
  const p = fakePage({ width, height });
  const keys = [];
  const found = (sel) => sel.split(',').flatMap((s) => on[s.trim().split(':')[0].split(' ')[0]] ?? []);
  Object.assign(p.doc, {
    addEventListener: (t, f) => { if (t === 'keydown') keys.push(f); },
    removeEventListener() {},
    querySelector: (sel) => (sel === '#overlay:not(.hidden)' ? null : found(sel)[0] ?? null),
    querySelectorAll: (sel) => found(sel),
    activeElement: null,
  });
  const make = p.doc.createElement;
  if (span) p.doc.createElement = (tag) => Object.assign(make(tag), box(span[0], 0, span[1], 100));
  const c = createStoryCard({ doc: p.doc, win: p.win, nav: null, place: 'moon', progression: { state: { walks: {}, moon: { step: 0, cells: 0 } } }, touch: true });
  return { c, on, key: (code) => keys.forEach((f) => f({ code, repeat: false })), top: () => parseFloat(c.els.card.style.top) };
}

describe('the story card and the "Your cat\'s stars" card', () => {
  it('waits behind it, then shows for its whole time', () => {
    const on = { '.skill-unlock': [{}] };
    const r = rig({ on });
    expect(r.c.els.card.style.display).toBe('none');
    for (let i = 0; i < 10; i++) r.c.update(1);
    expect(r.c.els.card.style.display).toBe('none');
    delete on['.skill-unlock'];
    r.c.update(0.1);
    expect(r.c.els.card.style.display).toBe('block');
    r.c.update(PHONE_SHOW_SECS - 1);
    expect(r.c.isOpen()).toBe(true);
    r.c.dispose();
  });
  it('steps aside for one that comes later, and a key cannot close a card she cannot see', () => {
    const on = {};
    const r = rig({ on });
    expect(r.c.els.card.style.display).toBe('block');
    on['.skill-unlock'] = [{}];
    r.c.update(0.1);
    expect(r.c.els.card.style.display).toBe('none');
    r.key('KeyE');
    expect(r.c.isOpen()).toBe(true);
    delete on['.skill-unlock'];
    r.c.update(0.1);
    expect(r.c.els.card.style.display).toBe('block');
    r.c.dispose();
  });
});

describe('the story card and the top of the screen', () => {
  it('on a phone it opens under the badges, the goals and the corner map', () => {
    const r = rig({ on: { '#hud-goals': [box(16, 92, 230, 119)], '#hud-badges': [box(16, 125, 229, 149)], '#hud-map': [box(277, 16, 374, 127)] }, span: [39, 351] });
    expect(r.top()).toBeGreaterThanOrEqual(149 + 4);
    r.c.dispose();
  });
  it('moves down when the badges come late (they are a lazy chunk)', () => {
    const on = {};
    const r = rig({ on });
    on['#hud-badges'] = [box(16, 125, 229, 149)];
    r.c.update(0.1);
    expect(r.top()).toBeGreaterThanOrEqual(153);
    r.c.dispose();
  });
  it('stays put for things beside it, not under it (a phone on its side)', () => {
    const r = rig({ width: 844, height: 390, on: { '#hud-badges': [box(16, 100, 229, 124)], '#hud-map': [box(731, 16, 828, 127)] }, span: [266, 578] });
    expect(r.c.els.card.style.top).toBe('10%');
    r.c.dispose();
  });
  it('on a tablet a tall badge row moves it down too, and it is not cut short', () => {
    const r = rig({ width: 768, height: 1024, on: { '#hud-badges': [box(16, 221, 292, 249)] }, span: [150, 618] });
    expect(r.top()).toBeGreaterThanOrEqual(253);
    expect(r.c.els.card.style.maxHeight).toBe('');
    r.c.dispose();
  });
});

describe('the "Your cat\'s stars" card on a tablet', () => {
  it('starts below the goals and the badge row', () => {
    const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
    expect(css).toMatch(/@media \(min-width: 600px\) and \(min-height: 700px\) and \(orientation: portrait\) \{ \.skill-unlock \{ top: max\(18%, 232px\); \} \}/);
  });
});

// A little animal's "Say hello!" message comes in the first seconds of a walk, where the stars card is on an upright phone: it goes down above the buttons while the card is up.
describe('the "Your cat\'s stars" card and the messages on a phone', () => {
  it('the walk\'s messages stand below it, and the rule outranks the bubble\'s own', () => {
    const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
    expect(css).toMatch(/body\.touch-mode:has\(\.skill-unlock\) #hud #hud-toasts#hud-toasts \{ top: auto; bottom: calc\(292px \+ env\(safe-area-inset-bottom\)\); flex-direction: column; \}/);
  });
});

// ONE VOICE AT A TIME (seen in a blind fresh-save run): at the start of walk 2 the card lay over "Tap the cat button..." (#hud-hint). Real code path: createStoryCard + its update.
import { HINT_WAIT_S } from '../src/ui/storycard.js';
describe('the story card and a first-walk hint', () => {
  it('waits while the hint is up (holding the toasts), then shows once', () => {
    const on = { '#hud-hint': [{}] };
    const r = rig({ on });
    expect(r.c.isOpen()).toBe(false);
    expect(r.c.isPending()).toBe(true);
    for (let i = 0; i < 20; i++) r.c.update(1);
    expect(r.c.isOpen()).toBe(false);
    delete on['#hud-hint'];
    r.c.update(0.1);
    expect(r.c.isOpen()).toBe(true);
    expect(r.c.isPending()).toBe(false);
    r.c.dispose();
  });
  it('never waits past the cap: a hint that stays up still lets the card show', () => {
    const r = rig({ on: { '#hud-hint': [{}] } });
    for (let i = 0; i < HINT_WAIT_S + 2; i++) r.c.update(1);
    expect(r.c.isOpen()).toBe(true);
    r.c.dispose();
  });
  it('shows at once when no hint is up', () => {
    const r = rig();
    expect(r.c.isOpen()).toBe(true);
    r.c.dispose();
  });
});
