// Lighthouse Point, beauty pass 27: geese in a clear V, a crab's tracks, rain drops in the beam, a climber on the pinnacle. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { trailWalk, climbWalk, trailHour, climbHour, trailAt, dotAt, climberAt, glintAt, D27 } from '../src/world/lighthousedetail27.js';
import { gooseSlot } from '../src/world/lighthousedetail26.js';
import { KIND } from '../src/world/lighthousesprites.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const RAIN = { storm: 0.5, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, ...kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && kd.includes(q)).length; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const view = { beam: 1, lit: 1, cam: { x: 0, y: 2, z: 0 } };
const run = (o, secs = 60, step = 0.5, v = null) => { const m = make({ clock: null, ...o }); let tr = 0; let cr = 0; let kp = 0; let gl = 0; for (let t = 0; t < secs; t += step) { m.s.update(step, t, v); tr = Math.max(tr, count(m.s, KIND.dot)); cr = Math.max(cr, count(m.s, KIND.crab)); kp = Math.max(kp, count(m.s, KIND.keeper)); gl = Math.max(gl, live(m.s, 'glow')); } return { m, tr, cr, kp, gl }; };
const off = { clock: 'off' };

describe('the pure rules', () => {
  it('the geese V, the walks, the rounds and the hours', () => {
    for (let k = 1; k < 5; k++) { const a = gooseSlot(k); expect(a.dx).toBeLessThan(0); expect(Math.abs(a.dy)).toBeGreaterThan(0.5); expect(a.dz + 0).toBe(0); }
    expect(gooseSlot(1).dy).toBe(-gooseSlot(2).dy); expect(gooseSlot(1).dx).toBe(gooseSlot(2).dx); expect(gooseSlot(3).dx).toBe(2 * gooseSlot(1).dx); expect(gooseSlot(3).dy).toBe(2 * gooseSlot(1).dy); expect(gooseSlot(4).dy).toBe(-gooseSlot(3).dy);
    const n = { t: 0, c: 0 }; for (let i = 0; i < 600; i++) { if (trailWalk(i)) n.t++; if (climbWalk(i)) n.c++; } expect(n.t).toBeGreaterThan(100); expect(n.t).toBeLessThan(200); expect(n.c).toBeGreaterThan(80); expect(n.c).toBeLessThan(160); expect(trailWalk(null)).toBe(false); expect(climbWalk(null)).toBe(false);
    expect(trailAt(0).k).toBe(0); expect(trailAt(30).k).toBe(D27.steps); expect(trailAt(30).e).toBe(0); expect(trailAt(10).e).toBe(1); expect(trailAt(D27.trailRound + 10).k).toBe(trailAt(10).k);
    expect(dotAt(1).z).toBe(dotAt(0).z); expect(dotAt(2).z).toBeGreaterThan(dotAt(0).z); expect(dotAt(0).x).toBeLessThan(dotAt(1).x);
    expect(climberAt(0).u).toBe(0); expect(climberAt(36).u).toBe(1); expect(climberAt(36).hold).toBe(D27.holds); expect(climberAt(20).u).toBeGreaterThan(climberAt(10).u); expect(climberAt(40).e).toBe(0); expect(climberAt(40).m).toBe(1); expect(climberAt(0).hold).toBe(0);
    for (let t = 0; t < 130; t += 0.5) for (const e of [trailAt(t).e, trailAt(t).fade, climberAt(t).e, climberAt(t).m, climberAt(t).chalk, glintAt(t, 3)]) { expect(e).toBeGreaterThanOrEqual(0); expect(e).toBeLessThanOrEqual(1); }
    expect(trailHour(3)).toBe(0); expect(trailHour(12)).toBeGreaterThan(0.9); expect(climbHour(7)).toBe(0); expect(climbHour(12)).toBeGreaterThan(0.9);
  });
});

// (the pools and the sky have crabs, dots and keepers of their own: each case counts the difference from the same walk without the rare thing)
const more = (a, b, key) => run(a, 40)[key] - run(b, 40)[key];
describe('the crab trail', () => {
  it('a crab leaves a double row of dots at low tide by day; not at high tide, at night, in a storm or in lite', () => {
    const b = { hour: 12 }; expect(more({ ...b, trail: 'now' }, { ...b, ...off }, 'cr')).toBe(1); expect(more({ ...b, trail: 'now' }, { ...b, ...off }, 'tr')).toBe(2 * D27.steps);
    expect(more({ ...b, trail: 'now', tide: 1 }, { ...b, tide: 1, ...off }, 'cr')).toBe(0); expect(more({ hour: 23, trail: 'now' }, { hour: 23, ...off }, 'tr')).toBe(0); const w = { wx: { storm: 0.9, fog: 0, stars: 0 } }; expect(more({ ...b, ...w, trail: 'now' }, { ...b, ...w, ...off }, 'tr')).toBe(0); expect(more({ ...b, lite: true, trail: 'now' }, { ...b, lite: true, ...off }, 'tr')).toBe(0);
  });
});

describe('the rain in the beam', () => {
  it('eight drops glint along the beam on a rainy night with the lamp lit; not dry, by day, unlit or in lite', () => {
    const g = (o, v = view) => run({ ...o }, 3, 1, v).gl; const base = g({ hour: 22, ...off }); const rain = g({ hour: 22, wx: RAIN, ...off }); expect(rain).toBeGreaterThan(g({ hour: 22, wx: RAIN, ...off }, { ...view, lit: 0 }));
    expect(g({ hour: 22, drops: 'now', ...off }) - base).toBe(D27.drops);
    expect(g({ hour: 22, drops: 'now', ...off }, { ...view, lit: 0 })).toBe(g({ hour: 22, ...off }, { ...view, lit: 0 })); expect(g({ hour: 12, drops: 'now', ...off })).toBe(g({ hour: 12, ...off })); expect(g({ hour: 22, drops: 'now', lite: true, ...off })).toBe(g({ hour: 22, lite: true, ...off }));
  });
});

describe('the climber', () => {
  it('works up the pinnacle leaving chalk marks; not at night, in a storm or in lite', () => {
    const b = { hour: 12 }; expect(more({ ...b, climber: 'now' }, { ...b, ...off }, 'kp')).toBe(1);
    const at = (o, t) => { const m = make({ hour: 12, clock: null, ...o }); m.s.update(0.03, t); return m.s; };
    expect(count(at({ climber: 'now' }, 30), KIND.dot) - count(at({ ...off }, 30), KIND.dot)).toBeGreaterThanOrEqual(2 * D27.holds); expect(count(at({ climber: 'now' }, 30), KIND.keeper) - count(at({ ...off }, 30), KIND.keeper)).toBe(1);
    expect(count(at({ climber: 'now' }, 46), KIND.keeper) - count(at({ ...off }, 46), KIND.keeper)).toBe(0); expect(count(at({ climber: 'now' }, 46), KIND.dot) - count(at({ ...off }, 46), KIND.dot)).toBe(2 * D27.holds);
    expect(more({ hour: 23, climber: 'now' }, { hour: 23, ...off }, 'kp')).toBe(0); const w = { wx: { storm: 0.9, fog: 0, stars: 0 } }; expect(more({ ...b, ...w, climber: 'now' }, { ...b, ...w, ...off }, 'kp')).toBe(0); expect(more({ ...b, lite: true, climber: 'now' }, { ...b, lite: true, ...off }, 'kp')).toBe(0);
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour)', () => {
    for (const hour of [3, 7, 12, 13, 18, 22]) { const o = { hour, trail: 'now', drops: 'now', climber: 'now', geese: 'now', season: 'spring', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 1, view); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make(o); m.s.update(0.03, 1, view); expect(snap(m.s)).toBe(a); }); }
  });
  it('every pool stays inside its slots in every rung, hour and weather, rare ones forced; never grows; frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 13, 18, 22]) for (const storm of [0, 0.5, 0.9]) { const m = make({ hour, lite, tide: 0, trail: 'now', drops: 'now', climber: 'now', geese: 'now', gullchip: 'now', fish: 'now', boat: 'now', plankton: 'now', dog: 'now', tern: 'now', sailor: 'now', buoy: 'now', season: 'summer', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 120; t += 1) { m.s.update(1, t, view); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); } }
    const { scene, s } = make({ hour: 12, clock: null, trail: 'now', climber: 'now', geese: 'now', season: 'spring' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t, view); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
