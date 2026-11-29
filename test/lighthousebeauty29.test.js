// Lighthouse Point, beauty pass 29: the keeper feeding the gulls, shells washing up, the dew web's strands. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { feedWalk, shellWalk, feedHour, shellHour, feedAt, crumbAt, eating, shellAt, D29 } from '../src/world/lighthousedetail29.js';
import { KIND } from '../src/world/lighthousesprites.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, ...kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && kd.includes(q)).length; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const at = (o, t = 1) => { const m = make({ clock: null, ...o }); m.s.update(0.03, t); return m.s; };
const off = { clock: 'off' };
// (keepers, gulls, eggs and glow beads also belong to the rest of the point: each case counts the difference from the same walk without the rare thing)
const dS = (a, b, t = 1) => dK(a, b, KIND.scallop, t) + dK(a, b, KIND.spiral, t); // (pass 30: the shells are drawn cells of the atlas's second row)
const dK = (a, b, kind, t = 1) => count(at(a, t), kind) - count(at(b, t), kind);
const dG = (a, b, t = 1) => live(at(a, t), 'glow') - live(at(b, t), 'glow');

describe('the pure rules', () => {
  it('the walks, the hours, the feeding, the crumbs and the shells', () => {
    const n = { f: 0, s: 0 }; for (let i = 0; i < 600; i++) { if (feedWalk(i)) n.f++; if (shellWalk(i)) n.s++; }
    expect(n.f).toBeGreaterThan(100); expect(n.f).toBeLessThan(200); expect(n.s).toBeGreaterThan(100); expect(n.s).toBeLessThan(200); expect(feedWalk(null)).toBe(false); expect(shellWalk(undefined)).toBe(false);
    expect(feedHour(12)).toBe(0); expect(feedHour(7.5)).toBeGreaterThan(0.9); expect(shellHour(3)).toBe(0); expect(shellHour(13)).toBeGreaterThan(0.9);
    expect(feedAt(0).e).toBe(0); expect(feedAt(20).e).toBe(1); expect(feedAt(44).e).toBe(0); expect(feedAt(D29.round + 20).e).toBe(feedAt(20).e); expect(feedAt(2).a).toBeLessThan(feedAt(6).a); expect(feedAt(36).l).toBe(1);
    expect(crumbAt(3, 0).on).toBe(false); expect(crumbAt(4, 0).u).toBeGreaterThan(0); expect(crumbAt(4, 0).u).toBeLessThan(1); expect(crumbAt(6, 0).on).toBe(true); expect(crumbAt(7.5, 0).on).toBe(false);
    expect(eating(6, 0)).toBe(true); expect(eating(6, 1)).toBe(false); expect(eating(1, 0)).toBe(false);
    expect(shellAt(0, 0)).toBe(0); expect(shellAt(60, 5)).toBe(1); expect(shellAt(5, 1)).toBe(0); for (let t = 0; t < 100; t += 0.5) for (let k = 0; k < D29.shells; k++) { expect(shellAt(t, k)).toBeGreaterThanOrEqual(0); expect(shellAt(t, k)).toBeLessThanOrEqual(1); }
  });
});

describe('the feeding', () => {
  it('a keeper, three gulls and crumbs at dawn; not at noon, at night, in a storm or in lite', () => {
    const b = { hour: 7, feed: 'now' }; const z = { hour: 7, ...off };
    expect(dK(b, z, KIND.keeper, 20)).toBe(1); expect(dK(b, z, KIND.gull, 20)).toBe(3); expect(dK(b, z, KIND.dot, 20)).toBeGreaterThan(0); expect(dK(b, z, KIND.dot, 45)).toBe(0);
    expect(dK({ hour: 7, feed: 'now' }, z, KIND.keeper, 33)).toBe(1); expect(dK(b, z, KIND.tern, 33)).toBe(3);
    expect(dK({ hour: 12, feed: 'now' }, { hour: 12, ...off }, KIND.keeper, 20)).toBe(0); expect(dK({ hour: 23, feed: 'now' }, { hour: 23, ...off }, KIND.keeper, 20)).toBe(0);
    const w = { wx: { storm: 0.9, fog: 0, stars: 0 } }; expect(dK({ ...b, ...w }, { ...z, ...w }, KIND.keeper, 20)).toBe(0); expect(dK({ ...b, lite: true }, { ...z, lite: true }, KIND.keeper, 20)).toBe(0);
  });
});

describe('the shells', () => {
  it('six shells wash up one by one at a low day tide; not at high tide, at night or in lite', () => {
    const b = { hour: 12, shells: 'now' }; const z = { hour: 12, ...off }; expect(dS(b, z, 60)).toBe(D29.shells); expect(dS(b, z, 5)).toBe(1); expect(dS(b, z, 1)).toBe(0);
    expect(dS({ ...b, tide: 1 }, { ...z, tide: 1 }, 60)).toBe(0); expect(dS({ hour: 23, shells: 'now' }, { hour: 23, ...off }, 60)).toBe(0); expect(dS({ ...b, lite: true }, { ...z, lite: true }, 60)).toBe(0);
  });
});

describe('the web strands', () => {
  it('eight faint strands join the web at dawn; not at noon, in rain or in lite', () => {
    expect(dG({ hour: 7, web: 'now' }, { hour: 7, ...off })).toBe(17 + D29.glow); expect(D29.glow).toBe(8); expect(dG({ hour: 12, web: 'now' }, { hour: 12, ...off })).toBe(0);
    const w = { wx: { storm: 0.9, fog: 0, stars: 0 } }; expect(dG({ hour: 7, ...w, web: 'now' }, { hour: 7, ...w, ...off })).toBe(0); expect(dG({ hour: 7, lite: true, web: 'now' }, { hour: 7, lite: true, ...off })).toBe(0);
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour)', () => {
    for (const hour of [3, 7, 12, 13, 18, 22]) { const o = { hour, feed: 'now', shells: 'now', web: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make(o); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  });
  it('a still dawn has the keeper, three gulls and two crumbs; a still day has six shells', () => {
    const o = { reducedMotion: true }; expect(dK({ hour: 7, feed: 'now', ...o }, { hour: 7, ...off, ...o }, KIND.gull)).toBe(3); expect(dK({ hour: 7, feed: 'now', ...o }, { hour: 7, ...off, ...o }, KIND.dot)).toBe(2); expect(dS({ hour: 12, shells: 'now', ...o }, { hour: 12, ...off, ...o })).toBe(6);
  });
  it('every pool stays inside its slots in every rung, hour and weather, rare ones forced; never grows; frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 18, 22]) for (const storm of [0, 0.5, 0.9]) { const m = make({ hour, lite, tide: 0, feed: 'now', shells: 'now', web: 'now', cluster: 'now', paper: 'now', trail: 'now', climber: 'now', geese: 'now', season: 'summer', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 120; t += 1) { m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); } }
    const { scene, s } = make({ hour: 7, clock: null, feed: 'now', shells: 'now', web: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
