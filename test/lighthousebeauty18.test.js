// Lighthouse Point, beauty pass 18: a weather vane, gull chicks, tide-pool life and a rare first hop. Pooled points only, fixed slots, the shared caps.
// Every case names its own hour (`hour`, `clock: 'off'` or null) and season; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { createCaps } from '../src/world/lighthousecaps.js';
import { fledgeWalk, vaneKind, vaneHeading, hermitAngle, D18 } from '../src/world/lighthousedetail18.js';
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
const vanes = (s) => count(s, KIND.vane) + count(s, KIND.vaneL) + count(s, KIND.vaneEnd);

describe('the pure rules', () => {
  it('a chick hops on about 1 walk in 6 and never without a room seed; the vane turns end-on between its two faces', () => {
    let n = 0; for (let s = 1; s <= 800; s++) if (fledgeWalk(s)) n++; expect(n).toBeGreaterThan(100); expect(n).toBeLessThan(170); expect(fledgeWalk(null)).toBe(false); expect(fledgeWalk(undefined)).toBe(false);
    expect(vaneKind(0)).toBe(KIND.vane); expect(vaneKind(Math.PI)).toBe(KIND.vaneL); expect(vaneKind(Math.PI / 2)).toBe(KIND.vaneEnd);
    const seen = new Set(); for (let t = 0; t < 400; t += 0.5) seen.add(vaneKind(vaneHeading(t))); expect(seen.size).toBe(3);
    expect(vaneKind(vaneHeading(5, 1, false))).toBe(KIND.vane); expect(hermitAngle(9, false)).toBe(hermitAngle(0, false));
  });
});

describe('the weather vane', () => {
  it('is on the cottage ridge by day and night, even in a storm and in lite; it moves, and stays still under reduced motion', () => {
    for (const o of [{ hour: 12 }, { hour: 23 }, { hour: 12, lite: true }, { hour: 12, wx: { storm: 0.9, fog: 0, stars: 0 } }]) { const m = make(o); m.s.update(0.03, 3); expect(vanes(m.s)).toBe(1); }
    const m = make({ hour: 12, clock: null }); const seen = new Set(); for (let t = 0; t < 120; t += 0.5) { m.s.update(0.5, t); for (const k of [KIND.vane, KIND.vaneL, KIND.vaneEnd]) if (count(m.s, k)) seen.add(k); } expect(seen.size).toBe(3);
    const r = make({ hour: 12, clock: null, reducedMotion: true }); r.s.update(0.03, 1); const a = snap(r.s); r.s.update(0.03, 90); expect(snap(r.s)).toBe(a); expect(count(r.s, KIND.vane)).toBe(1);
  });
});

describe('the gull rocks and the pools', () => {
  it('summer by day: a parent on each stack and three chicks; not in spring, at night, in a storm or in lite; forced for the picture', () => {
    const chicks = (o) => { const m = make({ hour: 12, season: 'summer', ...o }); m.s.update(0.03, 3); return count(m.s, KIND.chick); };
    expect(chicks({})).toBe(3); expect(chicks({ season: 'spring' })).toBe(0); expect(chicks({ hour: 23 })).toBe(0); expect(chicks({ wx: { storm: 0.9, fog: 0, stars: 0 } })).toBe(0); expect(chicks({ lite: true })).toBe(0); expect(chicks({ season: 'spring', chicks: 'now' })).toBe(3);
    const m = make({ hour: 12, season: 'summer' }); m.s.update(0.03, 3); expect(count(m.s, KIND.gull)).toBeGreaterThanOrEqual(2);
  });
  it('at low tide a hermit crab and two anemones; at high tide none; the crab alone in lite', () => {
    const at = (o) => { const m = make({ hour: 12, ...o }); m.s.update(0.03, 3); return [count(m.s, KIND.hermit), count(m.s, KIND.bud)]; };
    expect(at({ tide: 0 })).toEqual([1, 2]); expect(at({ tide: 1 })).toEqual([0, 0]); expect(at({ tide: 0, lite: true })).toEqual([1, 0]);
  });
});

describe('the rare first hop', () => {
  it('one chick hops clear of the rock with one tick (sound.tick, never a tune); not by walk without it, nor under reduced motion', () => {
    const go = (o) => { const tick = vi.fn(() => true); const tune = vi.fn(); const m = make({ hour: 12, season: 'summer', clock: null, mend: 'off', sound: { caps: createCaps(), tick, playTune: tune }, ...o }); let hi = 0; for (let t = 0; t < 40; t += 0.25) { m.s.update(0.25, t); hi = Math.max(hi, m.s.state.fledge || 0); } return { tick, tune, hi, m }; };
    const a = go({ fledge: 'now' }); expect(a.tick).toHaveBeenCalledTimes(1); expect(a.hi).toBeGreaterThan(0.9); expect(a.tune).not.toHaveBeenCalled(); expect(a.m.s.state.counts.hop).toBe(1);
    expect(go({}).tick).not.toHaveBeenCalled(); expect(go({ fledge: 'now', reducedMotion: true }).tick).not.toHaveBeenCalled();
    let seed = 1; while (!fledgeWalk(seed)) seed++; expect(go({ seed }).tick).toHaveBeenCalledTimes(1);
    const mute = make({ hour: 12, season: 'summer', clock: null, fledge: 'now', sound: { caps: createCaps(), tick: () => false } }); for (let t = 0; t < 30; t += 0.5) mute.s.update(0.5, t); expect(mute.s.state.counts.hop).toBe(0);
    const bad = make({ hour: 12, season: 'summer', clock: null, fledge: 'now', sound: { caps: createCaps(), tick: () => { throw new Error('no audio'); } } }); expect(() => { for (let t = 0; t < 30; t += 0.5) bad.s.update(0.5, t); }).not.toThrow();
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour)', () => {
    for (const hour of [3, 7, 12, 18.8, 22]) { const ref = make({ hour, tide: 0, season: 'summer', reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, tide: 0, season: 'summer', reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  });
  it('every pool stays inside its slots in every rung and weather, rare ones forced', () => {
    for (const lite of [false, true]) for (const hour of [3, 6.5, 7, 12, 17.5, 18.8, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, season: 'summer', fledge: 'now', chicks: 'now', heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 40; t += 0.5) m.s.update(0.5, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    expect(D18.solid).toBeGreaterThan(D18.solidLite);
  });
  it('never grows and frees its points', () => {
    const { scene, s } = make({ hour: 18.8, clock: null, tide: 0, season: 'summer', fledge: 'now' }); const pos = s.solid.geometry.attributes.position.array;
    for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
