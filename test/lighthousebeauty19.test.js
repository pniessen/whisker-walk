// Lighthouse Point, beauty pass 19: the lamplighter, a boat being mended, a sandcastle. Pooled points only, fixed slots, the shared caps.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { createCaps } from '../src/world/lighthousecaps.js';
import { lightU, lampAngle, tapAt, castleAt, D19 } from '../src/world/lighthousedetail19.js';
import { KIND } from '../src/world/lighthousesprites.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0.5, ...o }) }; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const kinds = (s) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((_, i) => z[i] > 0); };
const count = (s, kd) => kinds(s).filter((k) => k === kd).length;
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const lampAt = (s) => { const p = s.solid.geometry.attributes.position.array; const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; for (let i = 0; i < k.length; i++) if (z[i] > 0 && k[i] === KIND.lamp && p[i * 3 + 1] > 13) return [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]; return null; };
// the lamplighter is a keeper figure up on the gallery (y above 13); the mender is down on the slip
const upKeepers = (s) => { const p = s.solid.geometry.attributes.position.array; const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; let n = 0; for (let i = 0; i < k.length; i++) if (z[i] > 0 && k[i] === KIND.keeper && p[i * 3 + 1] > 13) n++; return n; };
const lens = (s) => { const p = s.glow.geometry.attributes.position.array; const z = s.glow.geometry.attributes.aSize.array; let n = 0; for (let i = 0; i < z.length; i++) if (z[i] > 0 && Math.abs(p[i * 3] - -22) < 0.01 && Math.abs(p[i * 3 + 1] - 14.9) < 0.01) n++; return n; };

describe('the pure rules', () => {
  it('the lamplighter walks from the stair door round to the sea side; the taps come three or four and then rest; the castle goes with the tide', () => {
    expect(lampAngle(0)).toBeLessThan(lampAngle(0.4)); expect(lampAngle(0.4)).toBeLessThan(lampAngle(0.7)); expect(lampAngle(1)).toBe(lampAngle(0.7));
    expect(lightU(17.3)).toBeCloseTo(0, 5); expect(lightU(18.6)).toBeCloseTo(1, 5); expect(lightU(12)).toBeLessThan(0);
    const ids = new Set(); let rests = 0; for (let t = 0; t < 36; t += 0.05) { const k = tapAt(t); if (k) { ids.add(k.id); expect(k.s).toBeGreaterThanOrEqual(0); expect(k.s).toBeLessThan(1); } else rests++; }
    expect(ids.size).toBe(D19.tapsPerBout * 4); expect(rests).toBeGreaterThan(200);
    expect(castleAt(0)).toBe(1); expect(castleAt(1)).toBe(0); expect(castleAt(0.5)).toBeGreaterThan(0); expect(castleAt(0.5)).toBeLessThan(1);
  });
});

describe('the lamplighter', () => {
  it('a keeper and a lit lantern on the gallery at dusk, moving with time; none by day or at night; the lens warms only while the lamp is unlit', () => {
    const at = (hour, o = {}) => { const m = make({ hour, clock: null, ...o }); m.s.update(0.03, 3); return m; };
    const a = at(17.8); expect(upKeepers(a.s)).toBe(1); expect(lampAt(a.s)).not.toBeNull();
    expect(upKeepers(at(12).s)).toBe(0); expect(upKeepers(at(23).s)).toBe(0); expect(upKeepers(at(16.5).s)).toBe(0);
    const p1 = lampAt(at(17.5).s); const p2 = lampAt(at(18.3).s); expect(Math.hypot(p1[0] - p2[0], p1[2] - p2[2])).toBeGreaterThan(1);
    expect(lens(at(18.3).s)).toBe(1); expect(lens(at(17.5).s)).toBe(0);
    const lit = make({ hour: 18.3, clock: null }); lit.s.update(0.03, 3, { lit: 1, beam: 0, cam: { x: 0, z: 0 } }); expect(lens(lit.s)).toBe(0); expect(upKeepers(lit.s)).toBe(1);
  });
  it('lite keeps him and his lantern; a still walk holds the same pose', () => {
    const l = make({ hour: 18, lite: true }); l.s.update(0.03, 3); expect(upKeepers(l.s)).toBe(1); expect(lampAt(l.s)).not.toBeNull();
    const r = make({ hour: 18.3, reducedMotion: true }); r.s.update(0.03, 1); const a = snap(r.s); r.s.update(0.03, 80); expect(snap(r.s)).toBe(a);
  });
});

describe('the boat being mended', () => {
  const run = (o = {}, secs = 30) => { const tick = vi.fn(() => true); const tune = vi.fn(); const m = make({ hour: 12, clock: null, sound: { caps: createCaps(), tick, playTune: tune }, ...o }); const lift = new Set(); let sp = 0; for (let t = 0; t < secs; t += 0.1) { m.s.update(0.1, t); sp = Math.max(sp, live(m.s, 'glow')); lift.add(count(m.s, KIND.hammer)); } return { tick, tune, m, sp }; };
  it('a keeper and a hammer by day in calm weather; taps with sound.tick (never a tune); sparks fly; none at night, in a storm or in lite', () => {
    const a = run(); expect(count(a.m.s, KIND.hammer)).toBe(1); expect(a.tick.mock.calls.length).toBeGreaterThanOrEqual(8); expect(a.tick.mock.calls.length).toBeLessThanOrEqual(16); expect(a.tune).not.toHaveBeenCalled(); expect(a.m.s.state.counts.mend).toBe(a.tick.mock.calls.length); expect(a.sp).toBeGreaterThan(0);
    for (const o of [{ hour: 23 }, { wx: { storm: 0.9, fog: 0, stars: 0 } }, { lite: true }]) { const b = run(o, 12); expect(count(b.m.s, KIND.hammer)).toBe(0); expect(b.tick).not.toHaveBeenCalled(); }
    expect(run({ hour: 23, mend: 'now' }, 12).tick).toHaveBeenCalled();
  });
  it('is silent and still under reduced motion and on a frozen clock; a muted or broken sound does not break it', () => {
    expect(run({ reducedMotion: true }, 12).tick).not.toHaveBeenCalled(); expect(run({ clock: 'off' }, 12).tick).not.toHaveBeenCalled();
    const mute = make({ hour: 12, clock: null, sound: { caps: createCaps(), tick: () => false } }); for (let t = 0; t < 20; t += 0.1) mute.s.update(0.1, t); expect(mute.s.state.counts.mend).toBe(0);
    const bad = make({ hour: 12, clock: null, sound: { caps: createCaps(), tick: () => { throw new Error('no audio'); } } }); expect(() => { for (let t = 0; t < 20; t += 0.1) bad.s.update(0.1, t); }).not.toThrow();
    const r = make({ hour: 12, clock: null, reducedMotion: true }); r.s.update(0.03, 1); expect(count(r.s, KIND.hammer)).toBe(1); expect(count(r.s, KIND.mender)).toBe(1);
  });
});

describe('the sandcastle', () => {
  it('stands by day at low tide, smaller as the tide rises, gone at high water, at night and in lite', () => {
    const at = (o) => { const m = make({ hour: 12, ...o }); m.s.update(0.03, 3); return count(m.s, KIND.sandcastle); };
    expect(at({ tide: 0 })).toBe(1); expect(at({ tide: 0.6 })).toBe(1); expect(at({ tide: 1 })).toBe(0); expect(at({ tide: 0, hour: 23 })).toBe(0); expect(at({ tide: 0, lite: true })).toBe(0);
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour)', () => {
    for (const hour of [3, 7, 12, 17.9, 18.3, 22]) { const ref = make({ hour, tide: 0, reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, tide: 0, reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  });
  it('every pool stays inside its slots in every rung and weather, rare ones forced', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 17.9, 18.3, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, season: 'summer', mend: 'now', fledge: 'now', chicks: 'now', heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 40; t += 0.4) m.s.update(0.4, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    expect(D19.solid).toBeGreaterThan(D19.solidLite);
  });
  it('never grows and frees its points', () => {
    const { scene, s } = make({ hour: 12, clock: null, tide: 0, mend: 'now' }); const pos = s.solid.geometry.attributes.position.array;
    for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
