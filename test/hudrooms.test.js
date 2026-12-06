// WHERE THINGS MAY SIT AT THE TOP OF A WALK (the second walk of every place, 2026-12-05): one rule for the direction line, a job's caption, the Reef's soft line, a phone's toasts,
// the race counter and a guide's speech chip. src/world/guideroom.js and guidegeo.js chipSpot.
import { describe, it, expect } from 'vitest';
import './helpers/jobtools.js';
import { readFileSync } from 'node:fs';
import * as room from '../src/world/guideroom.js';
import * as geo from '../src/world/guidegeo.js';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const rect = (left, top, right, bottom) => ({ left, right, top, bottom, width: right - left, height: bottom - top });
const box = (...a) => ({ getBoundingClientRect: () => rect(...a) });
// An element whose own place (the stylesheet's) is `home`; a px top moves it.
const mover = (home) => ({
  style: { top: '', visibility: '' }, setAttribute() {},
  getBoundingClientRect() { const t = this.style.top.endsWith('px') ? parseFloat(this.style.top) : home.top; return rect(home.left, t, home.right, t + home.height); },
});
const page = (on, toasts = null) => ({
  querySelectorAll: (sel) => sel.split(',').flatMap((s) => on[s.trim().split(':')[0]] ?? []),
  querySelector: (sel) => (sel === '#hud-toasts' ? toasts : null),
});
const phone = { innerWidth: 390, innerHeight: 844 };

describe('a guide\'s speech chip stays on the page and off the direction line', () => {
  const spot = (p, minTop = 0) => geo.chipSpot(p, 20, 222, 30, 390, 844, 28, 16, minTop);
  const span = (o) => (o.flip ? [o.x - 222, o.x] : [o.x, o.x + 222]);
  it('a picture far off to the right: the chip stops at the right edge (the page was 1560 wide)', () => {
    for (const x of [380, 600, 1560, 9000]) { const [l, r] = span(spot({ ok: true, x, y: 300 })); expect(r, String(x)).toBeLessThanOrEqual(374); expect(l).toBeGreaterThanOrEqual(16); }
  });
  it('far off to the left, or behind her: on the page too', () => {
    for (const p of [{ ok: true, x: -900, y: 300 }, { ok: false, x: 0, y: 0 }]) { const [l, r] = span(spot(p)); expect(l).toBeGreaterThanOrEqual(16); expect(r).toBeLessThanOrEqual(374); }
  });
  it('beside the picture when there is room', () => { expect(spot({ ok: true, x: 60, y: 300 })).toMatchObject({ x: 86, flip: false }); });
  it('never up on the line: its top stays at or below the line\'s foot', () => { expect(spot({ ok: true, x: 60, y: 200 }, 260).y).toBe(275); });
  it('all three chips are placed with it, in a layer that cannot widen the page', () => {
    for (const f of ['moonguidelive', 'reefguidelive', 'crystalguidelive']) {
      const src = read(`world/${f}.js`);
      expect(src, f).toMatch(/chipSpot\(pOut, half,.*lineBottom, at\)/);
      expect(src, f).toMatch(/lineBottom = underLine\(line, doc, win\)/);
      expect(src, f).toMatch(/overflow: 'hidden', pointerEvents: 'none'/);
    }
  });
});

describe('a phone\'s toasts stand under the direction line', () => {
  const toasts = (top) => ({ style: { top: '' }, getBoundingClientRect() { const t = this.style.top ? parseFloat(this.style.top) : top; return rect(195, t, 195, t); } });
  it('below the line that reaches into their place, and home again when it has gone', () => {
    const t = toasts(226);
    const on = { '[data-guide-line]': [box(16, 192, 374, 262)] };
    room.clearToasts(page(on, t), phone);
    expect(t.style.top).toBe('268px');
    delete on['[data-guide-line]'];
    room.clearToasts(page(on, t), phone);
    expect(t.style.top).toBe('');
  });
  it('under the badges the Moon keeps below its line, too', () => {
    const t = toasts(226);
    room.clearToasts(page({ '[data-guide-line]': [box(16, 160, 374, 230)], '#hud-badges': [box(16, 236, 137, 264)] }, t), phone);
    expect(t.style.top).toBe('270px');
  });
  it('toasts anchored low on the screen, and the couch layout, are left alone', () => {
    for (const [top, tv] of [[700, false], [226, true]]) { const t = toasts(top); room.clearToasts(page({ '[data-guide-line]': [box(16, 192, 374, 262)] }, t), phone, tv); expect(t.style.top).toBe(''); }
  });
  it('a chip\'s floor is the foot of the line, or of a toast under it', () => {
    const line = box(16, 160, 374, 230);
    expect(room.underLine(line, page({}), phone)).toBe(236);
    expect(room.underLine(line, page({ '#hud-toasts > *': [box(60, 236, 330, 270)] }), phone)).toBe(276);
    expect(room.underLine(line, page({ '#hud-toasts > *': [box(60, 640, 330, 680)] }), phone)).toBe(236);
  });
  it('placing a line moves them', () => {
    const t = toasts(226);
    const line = mover({ left: 16, right: 374, top: 192, height: 50 });
    room.placeLine(line, page({ '[data-guide-line]': [line] }, t), phone);
    expect(t.style.top).toBe('248px');
  });
});

describe('a floating line stands under the top of the screen', () => {
  it('a job\'s caption: under the rank pill, the place\'s name and the skill badges', () => {
    const caption = mover({ left: 40, right: 350, top: 80, height: 90 });
    room.placeBelow(caption, page({ '.hud-rank': [box(70, 52, 178, 78)], '#hud-area': [box(244, 112, 374, 128)], '#hud-badges': [box(16, 125, 121, 149)] }), phone);
    expect(caption.style.top).toBe('155px');
  });
  it('the Reef\'s soft line: never on the points', () => {
    const wrap = mover({ left: 80, right: 310, top: 64, height: 24 });
    room.placeBelow(wrap, page({ '.hud-points': [box(70, 16, 136, 48)], '[data-guide-line]': [box(16, 60, 374, 108)] }), phone, '[data-guide-line]');
    expect(wrap.style.top).toBe('114px');
    expect(read('world/reeflife.js')).not.toMatch(/position:absolute;top:10px/);
    expect(read('world/reeflife.js')).toMatch(/placeBelow\(gauge\.wrap/);
  });
  it('the caption uses it', () => { expect(read('jobs/glimpselive.js')).toMatch(/placeBelow\(caption/); });
});

describe('the race counter on a tablet', () => {
  it('stands beside the goals list or a job\'s box, never on them', () => {
    expect(read('style.css')).toMatch(/@media \(min-width: 601px\) and \(max-width: 960px\) \{ #hud:has\(\.hud-goals:not\(\.hidden\), \.hud-job:not\(\.hidden\)\) \.hud-objective \{ left: calc\(max\(16px, env\(safe-area-inset-left\)\) \+ 312px\); \}/);
  });
});

describe('the Rooftops garage doors', () => {
  const push = async (x, z0 = 41, step = -0.1, n = 150) => {
    const { roofsArea } = await import('../src/world/roofsplan.js');
    const { ground } = roofsArea();
    const p = { x, z: z0 };
    for (let i = 0; i < n; i++) { const px = p.x; const pz = p.z; p.z += step; ground.slide(px, pz, p); }
    return p.z;
  };
  it('walked straight at, she stops with her head short of the door (it went through)', async () => {
    for (const x of [-20, 4, 11]) expect(await push(x)).toBeCloseTo(34.45, 2);
  });
  it('the roof above is as it was: she walks to its edge', async () => { expect(await push(4, 30, 0.1)).toBeGreaterThan(33.8); });
});
