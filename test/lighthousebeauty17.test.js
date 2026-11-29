// Lighthouse Point, beauty pass 17: a heron, moths, bats, a rare otter and rabbit, and the whale moved off the dark headland. Pooled points only, fixed slots, the shared caps.
// Every case names its own hour (`hour`, `clock: 'off'` or a named walk time); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { createCaps } from '../src/world/lighthousecaps.js';
import { heronWalk, otterWalk, rabbitWalk, otterAt, rabbitAt, D17 } from '../src/world/lighthousedetail17.js';
import { KIND } from '../src/world/lighthousesprites.js';
import { WHALE_AT } from '../src/world/lighthousedetail16.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, ...o }) }; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const kinds = (s) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((_, i) => z[i] > 0); };
const count = (s, kd) => kinds(s).filter((k) => k === kd).length;
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const run = (o, secs = 3, step = 0.25) => { const m = make({ clock: null, ...o }); for (let x = 0; x <= secs; x += step) m.s.update(step, x); return m; };

describe('the pure rules', () => {
  it('the heron (1 in 3), otter (1 in 8) and rabbit (1 in 6) are by chance, and a missing room seed never has one', () => {
    let a = 0; let b = 0; let c = 0; for (let s = 1; s <= 800; s++) { if (heronWalk(s)) a++; if (otterWalk(s)) b++; if (rabbitWalk(s)) c++; }
    expect(a).toBeGreaterThan(200); expect(a).toBeLessThan(330); expect(b).toBeGreaterThan(70); expect(b).toBeLessThan(135); expect(c).toBeGreaterThan(100); expect(c).toBeLessThan(170);
    expect(heronWalk(null)).toBe(false); expect(otterWalk(undefined)).toBe(false); expect(rabbitWalk(null)).toBe(false);
  });
  it('the otter and the rabbit fade at the ends of their visit, and the rabbit sits, then hops', () => {
    expect(otterAt(0).e).toBe(0); expect(otterAt(0.5).e).toBe(1); expect(otterAt(1).e).toBe(0); expect(rabbitAt(0).e).toBe(0); expect(rabbitAt(0.5).e).toBe(1);
    expect(rabbitAt(5 / 60).hop).toBe(0); expect(rabbitAt(9.5 / 60).hop).toBeGreaterThan(0.9);
  });
});

describe('the whale is off the dark headland', () => {
  it('it sits in the open sea between the two far headlands, (118,-38) and (138,26), seen from the near and the play camera', () => {
    const ang = (from, to) => Math.atan2(to[1] - from[1], to[0] - from[0]) * 180 / Math.PI; const W = [WHALE_AT.x, WHALE_AT.z];
    for (const cam of [[40, -18], [30, -10]]) {
      const w = ang(cam, W); const d = (c, r) => { const dist = Math.hypot(c[0] - cam[0], c[1] - cam[1]); return [ang(cam, c) - Math.asin(r / dist) * 180 / Math.PI, ang(cam, c) + Math.asin(r / dist) * 180 / Math.PI]; };
      const h1 = d([118, -38], 26); const h2 = d([138, 26], 16);
      expect(w).toBeGreaterThan(h1[1] - 1); expect(w).toBeLessThan(h2[0] + 1.5);
    }
  });
});

describe('the heron at low tide', () => {
  it('wades at low tide by day, not at high tide, at night, in a storm, or on a walk without one; one slot in lite', () => {
    const a = make({ hour: 12, tide: 0, heron: 'now' }); a.s.update(0.03, 3); expect(count(a.s, KIND.heron)).toBe(1);
    const hi = make({ hour: 12, tide: 1, heron: 'now' }); hi.s.update(0.03, 3); expect(count(hi.s, KIND.heron)).toBe(0);
    const n = make({ hour: 23, tide: 0, heron: 'now' }); n.s.update(0.03, 3); expect(count(n.s, KIND.heron)).toBe(0);
    const w = make({ hour: 12, tide: 0, heron: 'now', wx: { storm: 0.9, fog: 0, stars: 0 } }); w.s.update(0.03, 3); expect(count(w.s, KIND.heron)).toBe(0);
    const none = make({ hour: 12, tide: 0 }); none.s.update(0.03, 3); expect(count(none.s, KIND.heron)).toBe(0);
    const l = make({ hour: 12, tide: 0, heron: 'now', lite: true }); l.s.update(0.03, 3); expect(count(l.s, KIND.heron)).toBe(1);
    let seed = 1; while (!heronWalk(seed)) seed++; const sd = make({ hour: 12, tide: 0, clock: null, seed }); sd.s.update(0.03, 3); expect(count(sd.s, KIND.heron)).toBe(1);
  });
  it('now and then it dips its head to strike, and stands still under reduced motion', () => {
    const m = make({ hour: 12, tide: 0, heron: 'now', clock: null }); let dip = 0; let stand = 0; for (let t = 0; t < 30; t += 0.25) { m.s.update(0.25, t); dip += count(m.s, KIND.heronDip); stand += count(m.s, KIND.heron); }
    expect(dip).toBeGreaterThan(0); expect(stand).toBeGreaterThan(dip);
    const r = make({ hour: 12, tide: 0, heron: 'now', clock: null, reducedMotion: true }); r.s.update(0.03, 1); const s1 = snap(r.s); r.s.update(0.03, 40); expect(snap(r.s)).toBe(s1);
  });
});

describe('moths and bats', () => {
  it('moths flutter at the lantern at night, not by day, in a storm, in winter or in lite; they rest still under reduced motion', () => {
    const night = (o, hour = 22) => { const m = make({ hour, clock: null, ...o }); m.s.update(0.03, 3); return m; };
    const pale = (m) => { const a = m.s.solid.geometry.attributes; let n = 0; for (let i = 0; i < a.aSize.count; i++) if (a.aSize.array[i] > 0 && a.aKind.array[i] === KIND.moth) n++; return n; };
    expect(pale(night({}))).toBe(3); expect(pale(night({}, 12))).toBe(0); expect(pale(night({ wx: { storm: 0.9, fog: 0, stars: 0 } }))).toBe(0); expect(pale(night({ season: 'winter' }))).toBe(0); expect(pale(night({ lite: true }))).toBe(0);
    const mp = (m) => { const a = m.s.solid.geometry.attributes; const o = []; for (let i = 0; i < a.aSize.count; i++) if (a.aSize.array[i] > 0 && a.aKind.array[i] === KIND.moth) o.push(Array.from(a.position.array.slice(i * 3, i * 3 + 3)), a.aSize.array[i]); return JSON.stringify(o); };
    const r = make({ hour: 22, clock: null, reducedMotion: true }); r.s.update(0.03, 1); const s1 = mp(r); r.s.update(0.03, 9); expect(mp(r)).toBe(s1); expect(s1).not.toBe('[]');
  });
  it('bats wheel round the tower at dusk, not by day, at night, in a storm, in winter, lite or still', () => {
    const bats = (o, hour = 18.8) => count(run({ hour, ...o }, 3).s, KIND.bat);
    expect(bats({})).toBe(4); expect(bats({}, 12)).toBe(0); expect(bats({}, 23)).toBe(0); expect(bats({ wx: { storm: 0.9, fog: 0, stars: 0 } })).toBe(0); expect(bats({ season: 'winter' })).toBe(0); expect(bats({ lite: true })).toBe(0); expect(bats({ reducedMotion: true })).toBe(0);
  });
});

describe('the rare ones', () => {
  it('an otter floats in the bay by day and taps its shell once (sound.tick): not at night, in a storm, lite or still', () => {
    const go = (o, hour = 12) => { const tick = vi.fn(() => true); const m = make({ hour, clock: null, mend: 'off', sound: { caps: createCaps(), tick }, ...o }); let seen = 0; for (let t = 0; t < 80; t += 0.25) { m.s.update(0.25, t); if (count(m.s, KIND.otter)) seen++; } return { tick, seen, m }; };
    const a = go({ otter: 'now' }); expect(a.tick).toHaveBeenCalledTimes(1); expect(a.seen).toBeGreaterThan(100); expect(a.m.s.state.counts.tap).toBe(1);
    expect(go({}).seen).toBe(0); expect(go({ otter: 'now' }, 23).seen).toBe(0); expect(go({ otter: 'now', lite: true }).seen).toBe(0); expect(go({ otter: 'now', reducedMotion: true }).seen).toBe(0); expect(go({ otter: 'now', wx: { storm: 0.8, fog: 0, stars: 0 } }).seen).toBe(0);
    let seed = 1; while (!otterWalk(seed)) seed++; expect(go({ seed }).tick).toHaveBeenCalledTimes(1);
  });
  it('a rabbit sits up on the lawn at dawn or dusk, not at noon, at night, lite or still', () => {
    const seen = (o, hour = 7) => { const m = make({ hour, clock: null, ...o }); let n = 0; for (let t = 0; t < 70; t += 1) { m.s.update(1, t); if (count(m.s, KIND.rabbit)) n++; } return n; };
    expect(seen({ rabbit: 'now' })).toBeGreaterThan(40); expect(seen({ rabbit: 'now' }, 17.5)).toBeGreaterThan(40); expect(seen({})).toBe(0); expect(seen({ rabbit: 'now' }, 12)).toBe(0); expect(seen({ rabbit: 'now' }, 23)).toBe(0); expect(seen({ rabbit: 'now', lite: true })).toBe(0); expect(seen({ rabbit: 'now', reducedMotion: true })).toBe(0);
  });
  it('the tick is silent while muted and never a tune (the sound is the tide module\'s optional hook)', () => {
    const tune = vi.fn(); const m = make({ hour: 12, clock: null, otter: 'now', sound: { caps: createCaps(), tick: () => false, playTune: tune } }); for (let t = 0; t < 30; t += 0.5) m.s.update(0.5, t); expect(tune).not.toHaveBeenCalled(); expect(m.s.state.counts.tap).toBe(0);
    const bad = make({ hour: 12, clock: null, otter: 'now', sound: { caps: createCaps(), tick: () => { throw new Error('no audio'); } } }); expect(() => { for (let t = 0; t < 30; t += 0.5) bad.s.update(0.5, t); }).not.toThrow();
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour)', () => {
    for (const hour of [3, 7, 12, 18.8, 22]) { const ref = make({ hour, tide: 0, heron: 'now', reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, tide: 0, heron: 'now', reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  });
  it('every pool stays inside its slots in every rung and weather, rare ones forced', () => {
    for (const lite of [false, true]) for (const hour of [3, 6.5, 7, 12, 17.5, 18.8, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', shoot: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 70; t += 0.5) m.s.update(0.5, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    expect(D17.solid).toBeGreaterThan(D17.solidLite);
  });
  it('never grows and frees its points', () => {
    const { scene, s } = make({ hour: 18.8, clock: null, tide: 0, heron: 'now', otter: 'now', rabbit: 'now' }); const pos = s.solid.geometry.attributes.position.array;
    for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
