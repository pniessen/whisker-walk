// The Old House, beauty pass 21: the egg's dark rim and the larger yarn, plus the parlour's piano notes, the kids' room's block tower and the solarium's seedling (rare moments, pooled voice points only).
// Numbers only; the hour comes in as `now` and the whole file runs under TZ=UTC as CI does.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
const { createHouseNooks, nooksPlan, NOOKS, noteDay, towerDay, bloomDay } = await import('../src/world/housenooks.js');
const { createHouseVoice, VX } = await import('../src/world/housevoice.js');

const at = (h) => () => ({ getHours: () => h });
const mk = (o = {}) => { const voice = createHouseVoice({ lite: o.lite, low: o.low, reducedMotion: o.reducedMotion }); const n = createHouseNooks({ voice, dayKey: 3, now: at(12), ...o }); return { voice, n }; };
const run = (u, secs, cat, dt = 0.1) => { for (let i = 0; i < Math.round(secs / dt); i++) u.update(dt, cat); };
const live = (n, pre) => n.slots.filter((s) => s.kind.startsWith(pre) && s.f.on > 0 && s.f.g > 0);
const one = (n, kind, k = 0) => n.slots.find((s) => s.kind === kind && s.k === k).f;
const inParlour = { x: 9, y: 0, z: 7 }, inKids = { x: 44, y: 2.4, z: 7 }, inSun = { x: 26, y: 0, z: 6 }, inKitchen = { x: 10, y: 0, z: -2 }, nowhere = { x: 60, y: 0, z: 30 };

describe.each([[12, 2026, 10, 21], [22, 2026, 11, 24]])('pass 21 with the system clock at %i:00 on %i-%i-%i', (hour, y, mo, d) => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(y, mo, d, hour, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('the plan fits the pool on every rung, the new kinds are crisp, and lite has none', () => {
    for (const [rung, name] of [[0, 'high'], [1, 'low'], [2, 'lite']]) { expect(nooksPlan(rung).length).toBeLessThanOrEqual(VX.nooks[name]); expect(createHouseVoice({ low: rung === 1, lite: rung === 2 }).nooks.length).toBe(VX.nooks[name]); }
    const p = nooksPlan(0); for (const k of ['eggRim', 'noteHead', 'noteStem', 'bloomStem', 'bloomPetal', 'bloomCentre']) expect(p.find((s) => s.kind === k)?.hard, k).toBe(1);
    expect(p.find((s) => s.kind === 'block').hard).toBe(2); // pass 22: the blocks are square
    expect(p.findIndex((s) => s.kind === 'eggRim')).toBeLessThan(p.findIndex((s) => s.kind === 'eggBody')); // the rim is drawn first, the egg over it
    expect(p.find((s) => s.kind === 'yarnBall').size).toBeGreaterThan(0.55);
    expect(nooksPlan(2).some((s) => /^(note|block|bloom)/.test(s.kind))).toBe(false); expect(nooksPlan(1).some((s) => s.kind === 'bloomPetal')).toBe(true);
  });

  it('a rare day each, and not the same days', () => {
    const days = (f) => { let c = 0; for (let k = 0; k < 400; k++) if (f(k)) c++; return c; };
    for (const f of [noteDay, towerDay, bloomDay]) { expect(days(f)).toBeGreaterThan(40); expect(days(f)).toBeLessThan(160); }
    expect([...Array(60).keys()].filter(noteDay).join()).not.toBe([...Array(60).keys()].filter(towerDay).join());
  });

  it('the egg has a dark rim that follows it', () => {
    const { n } = mk(); n.force('egg', 0); n.update(0.1, inKitchen); run(n, 0.5, inKitchen);
    const r = one(n, 'eggRim'), e = one(n, 'eggBody'); expect(r.on * r.g).toBeGreaterThan(0); expect(r.size).toBeGreaterThan(e.size); expect(r.x).toBeCloseTo(e.x, 6);
    run(n, 5, inKitchen); expect(r.size).toBeLessThan(0.8); run(n, 17, inKitchen); expect(live(n, 'egg').length).toBe(0);
  });

  it('three notes rise from the piano, one after another, and are gone', () => {
    const { n } = mk(); n.force('note', 0); run(n, 0.2, inParlour); expect(live(n, 'noteHead').length).toBe(1);
    run(n, 1.6, inParlour); const h0 = one(n, 'noteHead', 0), y0 = h0.y; run(n, 1, inParlour); expect(h0.y).toBeGreaterThan(y0); expect(h0.z).toBeLessThan(NOOKS.note.z);
    run(n, 1, inParlour); expect(live(n, 'noteHead').length).toBe(3); expect(live(n, 'noteStem').length).toBe(6); expect(one(n, 'noteStem', 0).y).toBeGreaterThan(h0.y);
    run(n, 8, inParlour); expect(live(n, 'note').length).toBe(0);
    const far = mk(); far.n.force('note', 3); run(far.n, 1, nowhere); expect(live(far.n, 'note').length).toBe(0);
  });

  it('the tower stands four high, sways and tumbles into a litter of blocks', () => {
    const { n } = mk(); n.force('tower', 0); run(n, 0.5, inKids); const b = [0, 1, 2, 3].map((k) => one(n, 'block', k)); expect(live(n, 'block').length).toBe(4);
    expect(b[3].y).toBeGreaterThan(b[0].y + 0.4); const x0 = b[0].x;
    run(n, 3.5, inKids); let moved = false; for (let i = 0; i < 12; i++) { n.update(0.05, inKids); if (Math.abs(b[2].x - x0) > 0.05) moved = true; } expect(moved).toBe(true);
    run(n, 3, inKids); expect(Math.max(...b.map((f) => f.y)) - Math.min(...b.map((f) => f.y))).toBeLessThan(0.05); expect(Math.hypot(b[1].x - x0, b[1].z - NOOKS.tower.z)).toBeGreaterThan(0.5);
    expect(live(n, 'block').length).toBe(4); run(n, 17, inKids); expect(live(n, 'block').length).toBe(0);
  });

  it('the seedling grows and opens a flower that stays a while, then fades', () => {
    const { n } = mk(); n.force('bloom', 0); run(n, 0.3, inSun); expect(live(n, 'bloomPetal').length).toBe(0); expect(live(n, 'bloomStem').length).toBeLessThanOrEqual(1);
    run(n, 3, inSun); const s3 = one(n, 'bloomStem', 3), y1 = s3.y; run(n, 6, inSun); expect(live(n, 'bloomPetal').length).toBe(5); expect(live(n, 'bloomStem').length).toBe(4); expect(one(n, 'bloomCentre').y).toBeGreaterThan(0.5);
    expect(one(n, 'bloomCentre').y).toBeGreaterThan(y1 - 0.01); run(n, 8, inSun); expect(live(n, 'bloomPetal').length).toBe(5); run(n, 10, inSun); expect(live(n, 'bloom').length).toBe(0);
  });

  it('reduced motion: none of the three, the same at every hour and date', () => {
    const snap = (h, key) => { const m = mk({ reducedMotion: true, dayKey: key, now: at(h) }); const out = []; for (const c of [inParlour, inKids, inSun]) { run(m.n, 8, c); out.push(m.voice.nooks.map((s) => [s.on, s.fl, s.g, s.x, s.y, s.z, s.size, s.rgb.join()].join())); } return out; };
    expect(snap(8, 3)).toEqual(snap(23, 99));
    for (const [k, f, c] of [['note', noteDay, inParlour], ['tower', towerDay, inKids], ['bloom', bloomDay, inSun]]) { const m = mk({ reducedMotion: true, dayKey: [...Array(300).keys()].find(f) }); m.n.force(k); run(m.n, 20, c); expect(live(m.n, k === 'tower' ? 'block' : k).length, k).toBe(0); }
  });

  it('lite draws none, and nothing grows or reads a clock', () => {
    const l = mk({ lite: true, dayKey: [...Array(300).keys()].find(towerDay) }); l.n.force('tower'); run(l.n, 5, inKids); expect(live(l.n, 'block').length).toBe(0);
    const src = readFileSync(new URL('../src/world/housenooks.js', import.meta.url), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/Date\.now|new Date|Math\.random|performance\.now|DataTexture|new THREE|CanvasTexture|playTune/);
    for (const w of ['moonflow', 'great oak', 'bark', 'hiss']) expect(src.toLowerCase().includes(w), w).toBe(false);
    const m = mk({ dayKey: 3 }); const n0 = m.voice.nooks.length; for (const c of [inParlour, inKids, inSun]) run(m.n, 60, c); expect(m.voice.nooks.length).toBe(n0); for (const k of ['notes', 'towers', 'blooms']) expect(m.n.state[k]).toBeLessThanOrEqual(1);
  });
});
