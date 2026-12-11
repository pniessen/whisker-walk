// The page (CSS) animations on home and in cards stop for BOTH ways of asking: the device's prefers-reduced-motion and the
// game's own "Reduced motion" switch (html.still-motion). Findings 2 and 4 of the 2026-12-10 reduced-motion review.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { createSettings } from '../src/settings.js';

const url = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => (existsSync(url(path)) ? readFileSync(url(path), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '') : '');
const SHEETS = ['src/style.css', 'src/stillmotion.css'];

// Flat list of { selector, body, media }; @keyframes blocks are skipped.
function rules(css, media = '', out = []) {
  let at = 0;
  for (let open = css.indexOf('{'); open !== -1; open = css.indexOf('{', at)) {
    const head = css.slice(at, open).trim();
    let depth = 1; let end = open + 1;
    for (; depth && end < css.length; end++) depth += css[end] === '{' ? 1 : css[end] === '}' ? -1 : 0;
    const body = css.slice(open + 1, end - 1);
    if (head.startsWith('@media')) rules(body, head, out);
    else if (!head.startsWith('@')) for (const selector of head.split(',')) out.push({ selector: selector.trim(), body, media });
    at = end;
  }
  return out;
}

const ALL = SHEETS.flatMap((path) => rules(read(path)));
const CSS = SHEETS.map(read).join('\n');
const STILL = /(^|[;\s])(animation:\s*none|animation-name:\s*visit-welcome-(still|fade)|display:\s*none)/;
const stops = (selector, media) => ALL.some((r) => r.selector === selector && r.media === media && STILL.test(r.body));
const DEVICE = '@media (prefers-reduced-motion: reduce)';

// [keyframes, the selector that plays it, the selector that stops it]
const MOVING = [
  ['visit-confetti-fall', '.visit-confetti i', '.visit-confetti'],
  ['visit-cel-pop', '.visit-cel-card', '.visit-cel-card'],
  ['visit-cel-pop', '.style-c .visit-cel-bubble', '.visit-cel.style-c .visit-cel-bubble'],
  ['visit-cel-wiggle', '.visit-cel-gift', '.visit-cel-gift'],
  ['guide-key', '.hud-hint-keys.turns kbd', '.hud-hint-keys.turns kbd'],
  ['skill-unlock-pop', '.skill-unlock-inner', '.skill-unlock-inner'],
  ['visit-badge-pop', '.hb-pill.dr-visit.milestone.pop', '.hb-pill.dr-visit.milestone.pop'],
  ['dp-pulse', '.dp-spot.open', '.dp-spot.open'],
  ['visit-welcome', '.visit-welcome', '.visit-welcome'],
  ['cb-attention', '.cb-row.cb-attention', '.cb-row.cb-attention'],
  ['fight-wait', '.fight-moves.idle .fight-move', '.fight-moves.idle .fight-move'],
  ['badge-pop', '.hud-badge.pop', '.hud-badge.pop'],
];

describe('reduced motion stills the home and card animations', () => {
  it.each(MOVING)('%s on %s stops both ways', (name, player, stopper) => {
    expect(CSS).toContain(`@keyframes ${name} `);
    const playing = ALL.filter((r) => r.selector === player && new RegExp(`animation:\\s*${name}\\s`).test(r.body));
    expect(playing.length).toBeGreaterThan(0);
    expect(stops(`html.still-motion ${stopper}`, '')).toBe(true);
    // cb-attention is only ever played when the device has no preference.
    const device = playing.every((r) => r.media === '@media (prefers-reduced-motion: no-preference)') || stops(stopper, DEVICE);
    expect(device).toBe(true);
  });

  it('is loaded by the page, after style.css', () => {
    const html = read('index.html');
    expect(html.indexOf('/src/stillmotion.css')).toBeGreaterThan(html.indexOf('/src/style.css'));
  });
});

describe('html.still-motion follows the switch', () => {
  afterEach(() => vi.unstubAllGlobals());
  const page = () => {
    const on = new Set();
    vi.stubGlobal('document', { documentElement: { classList: { toggle: (c, v) => (v ? on.add(c) : on.delete(c)) } } });
    return on;
  };
  const storage = (value) => ({ getItem: () => value, setItem: () => {} });

  it('is set at start from the saved switch', () => {
    const on = page();
    createSettings(storage(JSON.stringify({ reducedMotion: true })), { quiet: false });
    expect(on.has('still-motion')).toBe(true);
  });

  it('changes when the switch changes', () => {
    const on = page();
    const settings = createSettings(storage(null), { quiet: false });
    expect(on.has('still-motion')).toBe(false);
    settings.set('reducedMotion', true);
    expect(on.has('still-motion')).toBe(true);
    settings.set('muted', true);
    expect(on.has('still-motion')).toBe(true);
    settings.set('reducedMotion', false);
    expect(on.has('still-motion')).toBe(false);
  });
});
