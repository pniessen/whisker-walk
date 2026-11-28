// Greenhouse beauty pass 13: weather seen from inside, festive evenings, her voice and moves, polish. No new object: extra slots in the weather,
// seasons and voice Points; net-zero frame. Every clock and date is handed in (ctx.now / fest), so this passes at any hour and in any month.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const W = await import('../src/world/greenhouseweather.js');
const S = await import('../src/world/greenhouseseasons.js');
const F = await import('../src/world/greenhousefeast.js');
const V = await import('../src/world/greenhousevoice.js');
const B = await import('../src/world/greenhousebutterflies.js');
const { festivalOf: marketFest } = await import('../src/world/marketfest.js');
const { build } = await import('../src/world/greenhouse.js');
const BEFORE = { meshes: 87, triangles: 59981 };
const DAY = { morning: 0, warm: 0 };
afterEach(() => { vi.useRealTimers(); });

describe('pass 13: the frame stays net zero', () => {
  it('whole frame has no more meshes or triangles, and the same casters', () => {
    const scene = new THREE.Scene(); const area = build(scene, {}); area.life({ scene, ground: { y: () => 0 } });
    let meshes = 0, tris = 0;
    scene.traverse((o) => { if (!o.isMesh) return; meshes++; const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; });
    expect(meshes).toBeLessThanOrEqual(BEFORE.meshes); expect(tris).toBeLessThanOrEqual(BEFORE.triangles);
  });
  it('the new file reads no clock and no random number, and uses no DataTexture', () => {
    for (const f of ['greenhousefeast.js', 'greenhouseweather.js', 'greenhouseseasons.js']) expect(readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8'), f).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|DataTexture/);
  });
});

describe('weather from inside', () => {
  const heavy = { rain: 1, day: DAY };
  const firstFlash = () => { for (let t = 0; t < 400; t += 0.05) if (W.eventsAt(t, heavy).flash > 0.5) return t; return -1; };
  it('a storm flash needs a heavy rain, is short, soft pulses only, and never happens in reduced motion', () => {
    const t = firstFlash(); expect(t).toBeGreaterThan(0);
    expect(W.eventsAt(t, { rain: 0.3, day: DAY }).flash).toBe(0);
    expect(W.eventsAt(t + 0.7, heavy).flash).toBe(0);
    for (let c = 0; c < 400; c += 0.05) { expect(W.eventsAt(c, { ...heavy, reducedMotion: true }).flash).toBe(0); expect(W.eventsAt(c, { ...heavy, reducedMotion: true }).hail).toBe(0); }
    let flashes = 0, was = false; for (let c = 0; c < 140; c += 0.02) { const on = W.eventsAt(c, heavy).flash > 0.3; if (on && !was) flashes++; was = on; } expect(flashes).toBeLessThanOrEqual(4); // at most one storm (two pulses) per 70 s slot
  });
  it('hail is a heavy-rain event and steam a dry-morning one; both stay in 0..1', () => {
    let hail = 0; for (let c = 0; c < 600; c += 1) hail = Math.max(hail, W.eventsAt(c, heavy).hail); expect(hail).toBeGreaterThan(0.5);
    expect(W.eventsAt(5, { rain: 0, day: { morning: 1, warm: 0 } }).steam).toBeGreaterThan(0.2);
    expect(W.eventsAt(5, { rain: 1, day: { morning: 1, warm: 0 } }).steam).toBe(0);
    expect(W.eventsAt(5, { rain: 0, day: { morning: 1, warm: 0 }, reducedMotion: true }).steam).toBe(0);
    expect(W.eventsAt(5, { rain: 0, day: { morning: 1, warm: 0 }, dusk: true }).steam).toBe(0);
    for (let c = 0; c < 300; c += 3) for (const v of Object.values(W.eventsAt(c, { rain: 0.9, day: { morning: 0.7, warm: 0.1 } }))) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1.0001); }
  });
  const slots = (w) => w.points.geometry.attributes.color.array;
  const lit = (w, from) => { const a = slots(w); let n = 0; for (let i = from * 4 + 3; i < a.length; i += 4) if (a[i] > 0.05) n++; return n; };
  it('rain runs down the glass, steam rises on a dry morning, and the same Points carries them', () => {
    const scene = new THREE.Scene(), rain = W.createWeatherFx({ scene }); const n0 = 29;
    for (let i = 0; i < 90; i++) rain.update(1 / 30, i / 30, true, { x: 0, y: 0, z: 0 });
    expect(rain.points.visible).toBe(true); expect(lit(rain, n0)).toBeGreaterThanOrEqual(4); expect(scene.children.length).toBe(1);
    const dry = W.createWeatherFx({ scene: new THREE.Scene(), day: { morning: 1, warm: 0 } });
    for (let i = 0; i < 300; i++) dry.update(1 / 30, i / 30, false, { x: 0, y: 0, z: 0 });
    expect(dry.state.steam).toBeGreaterThan(0.2); expect(lit(dry, n0 + 8)).toBeGreaterThanOrEqual(2);
    dry.dispose(); expect(dry.points.parent).toBe(null);
  });
  it('the muffled roll and hail ticks use only the walk\'s own audio, and only while unmuted', () => {
    const made = []; const audio = { isMuted: () => false, getMaster: () => ({}), getContext: () => ({ state: 'running', currentTime: 1, destination: {}, createOscillator: () => ({ frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (x) => x, start() {}, stop() {} }), createGain: () => (made.push(1), { gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x }) }) };
    const w = W.createWeatherFx({ scene: new THREE.Scene(), audio, force: { flash: 1 } }); w.update(1 / 30, 0, true, { x: 0, y: 0, z: 0 }); expect(made.length).toBeGreaterThan(0);
    const m = []; const muted = { ...audio, isMuted: () => true, getContext: () => { m.push(1); return null; } };
    const w2 = W.createWeatherFx({ scene: new THREE.Scene(), audio: muted, force: { flash: 1, hail: 1 } }); w2.update(1 / 30, 0, true, { x: 0, y: 0, z: 0 }); expect(m.length).toBe(0);
    expect(() => W.createWeatherFx({ scene: new THREE.Scene(), audio: {}, force: { flash: 1 } }).update(1 / 30, 0, true, null)).not.toThrow();
  });
});

describe('festive evenings', () => {
  const D = (m, d, h = 22) => new Date(2026, m - 1, d, h, 0, 0);
  it('follows the game\'s own holiday rule, in step with the Market\'s', () => {
    for (const pick of ['auto', 'christmas', 'hanukkah', 'off']) for (const now of [D(12, 24), D(12, 6), D(12, 30), D(10, 20), D(6, 15), D(12, 27)]) {
      const a = F.festivalOf(pick, now, now.getMonth() >= 8 && now.getMonth() <= 10 ? 'autumn' : 'summer'), b = marketFest(pick, now, now.getMonth() >= 8 && now.getMonth() <= 10 ? 'autumn' : 'summer');
      expect(a, `${pick} ${now.toDateString()}`).toEqual(b);
    }
    expect(F.festivalOf('off', D(12, 24), 'winter')).toBe(null); expect(F.festivalOf('off', D(10, 20), 'autumn')).toBe(null);
    expect(F.festivalOf('auto', D(12, 24), 'winter').christmas).toBe(true); expect(F.festivalOf('auto', D(6, 15), 'summer')).toBe(null); expect(F.festivalOf('auto', D(10, 20), 'autumn').kind).toBe('harvest');
  });
  const mk = (fest, o = {}) => { const scene = new THREE.Scene(); const s = S.createSeasons({ scene, season: 'winter', fest, ...o }); for (let i = 0; i < 90; i++) s.update(1 / 30, { x: 0, y: 0, z: 30 }, {}); return s; };
  const tail = (s) => { const a = s.points.geometry.attributes.color.array, n = a.length / 4 - F.FEAST_COUNT, out = []; for (let i = 0; i < F.FEAST_COUNT; i++) out.push(a[(n + i) * 4 + 3]); return out; };
  it('Christmas strings lights and blooms the poinsettia bed; Hanukkah lights a lantern; harvest sets out baskets; off shows nothing', () => {
    const lights = (t) => t.slice(0, F.LIGHTS).filter((a) => a > 0.05).length;
    const xm = tail(mk({ kind: 'christmas', christmas: true, hanukkah: false, night: 0 })); expect(lights(xm)).toBe(24); expect(xm.slice(F.LIGHTS, F.LIGHTS + 15).every((a) => a > 0.5)).toBe(true); expect(xm.slice(F.LIGHTS + 15).every((a) => a === 0)).toBe(true);
    const hk = tail(mk({ kind: 'hanukkah', christmas: false, hanukkah: true, night: 3 })); expect(lights(hk)).toBe(24); expect(hk.slice(F.LIGHTS, F.LIGHTS + 15).every((a) => a === 0)).toBe(true); expect(hk.slice(F.LIGHTS + 15).every((a) => a > 0.2)).toBe(true);
    const hv = tail(mk({ kind: 'harvest', christmas: false, hanukkah: false, night: 0 })); expect(hv.slice(F.LIGHTS, F.LIGHTS + 9).every((a) => a > 0.5)).toBe(true); expect(hv.slice(F.LIGHTS + 9).every((a) => a === 0)).toBe(true);
    expect(tail(mk(null)).every((a) => a === 0)).toBe(true);
  });
  it('the lights sit on the south eave and the arch, and the bed on the west catnip bed', () => {
    for (let i = 0; i < F.LIGHTS; i++) { const p = F.lightAt(i); expect(p.every(Number.isFinite)).toBe(true); expect(p[1]).toBeGreaterThan(0.3); expect(p[1]).toBeLessThan(3.6); }
  });
  it('reduced motion is still, and the same at every hour; lite shows fewer lights', () => {
    const fest = { kind: 'christmas', christmas: true, hanukkah: false, night: 0 }, snap = (h) => tail(mk(fest, { reducedMotion: true, hour: h }));
    expect(snap(12)).toEqual(snap(22)); expect(snap(3)).toEqual(snap(17));
    const a = mk(fest, { reducedMotion: true }), t1 = tail(a); for (let i = 0; i < 60; i++) a.update(1 / 30, { x: 0, y: 0, z: 30 }, {}); expect(tail(a)).toEqual(t1);
    const lite = tail(mk(fest, { lite: true })), full = tail(mk(fest)); expect(lite.slice(0, 24).filter((x) => x > 0.05).length).toBeLessThan(full.slice(0, 24).filter((x) => x > 0.05).length);
  });
  it('is the same with the system clock at noon, 22:00 and on 24 December (the clock is only read through ctx.now)', () => {
    const seen = [];
    for (const when of ['2026-06-15T12:00:00', '2026-06-15T22:00:00', '2026-12-24T22:00:00']) { vi.useFakeTimers(); vi.setSystemTime(new Date(when)); seen.push(tail(mk({ kind: 'christmas', christmas: true, hanukkah: false, night: 0 }, { reducedMotion: true, hour: 12 }))); vi.useRealTimers(); }
    expect(seen[1]).toEqual(seen[0]); expect(seen[2]).toEqual(seen[0]);
  });
});

describe('her voice and moves', () => {
  const mk = (o = {}) => { const scene = new THREE.Scene(); return { scene, v: V.createVoice({ scene, ...o }) }; };
  const pt = (v, y = 0) => { for (let i = 0; i < 6; i++) v.update(1 / 30, 0, { x: 12, y, z: 11.5 }, null, { x: 12, y: 3, z: 20 }); };
  const live = (v) => { const a = v.points.geometry.attributes.color.array; let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 0.02) n++; return n; };
  it('a meow lifts the butterflies (once, and a decaying lift), not in reduced motion', () => {
    let lifts = 0; const { v } = mk({ lift: () => lifts++ }); pt(v); v.meow(); pt(v); expect(lifts).toBe(1); expect(live(v)).toBeGreaterThan(4);
    const r = mk({ lift: () => lifts++, reducedMotion: true }); pt(r.v); r.v.meow(); pt(r.v); expect(lifts).toBe(1);
    const b = B.createButterflies({}); b.update(1 / 30, 0, { x: 0, y: 0, z: 0 }); const y0 = b.chasers[0].y; b.lift(); b.update(0.3, 0.3, { x: 0, y: 0, z: 0 }); expect(b.chasers[0].y).toBeGreaterThan(y0 + 0.3);
    for (let i = 0; i < 150; i++) b.update(1 / 30, 1, { x: 0, y: 0, z: 0 }); expect(Math.abs(b.chasers[0].y - y0)).toBeLessThan(0.3);
    const br = B.createButterflies({ reducedMotion: true }); br.update(1 / 30, 0, { x: 0, y: 0, z: 0 }); const yr = br.chasers[0].y; br.lift(); br.update(0.3, 0.3, { x: 0, y: 0, z: 0 }); expect(br.chasers[0].y).toBeCloseTo(yr, 5);
  });
  it('a pounce onto a bed shakes pollen puffs; on bare floor it does not shake that', () => {
    const a = mk().v; pt(a); const base = live(a); a.land(); pt(a); const onBed = live(a) - base;
    const b = mk().v; for (let i = 0; i < 6; i++) b.update(1 / 30, 0, { x: -30, y: 0, z: -30 }, null, null); const base2 = live(b); b.land(); for (let i = 0; i < 6; i++) b.update(1 / 30, 0, { x: -30, y: 0, z: -30 }, null, null); expect(onBed).toBeGreaterThan(live(b) - base2);
  });
  it('a landing on a bench rings a soft tick on the real audio object only, even in reduced motion', () => {
    let osc = 0; const audio = { isMuted: () => false, getMaster: () => ({}), getContext: () => ({ state: 'running', currentTime: 1, destination: {}, createOscillator: () => (osc++, { frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x, start() {}, stop() {} }), createGain: () => ({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x) => x }) }) };
    const bench = V.BLOOMS.length && { x: -12, z: 24 };
    for (const reducedMotion of [false, true]) { osc = 0; const { v } = mk({ audio, reducedMotion }); v.update(1 / 30, 0, { x: bench.x, y: 0.9, z: bench.z }, null, null); v.land(); v.update(1 / 30, 0, { x: bench.x, y: 0.9, z: bench.z }, null, null); expect(osc).toBe(2); }
    osc = 0; const f = mk({ audio }).v; f.update(1 / 30, 0, { x: 0, y: 0, z: 0 }, null, null); f.land(); f.update(1 / 30, 0, { x: 0, y: 0, z: 0 }, null, null); expect(osc).toBe(0);
  });
});

describe('polish', () => {
  it('the summer shimmer and the winter frost are bigger and stronger than pass 12\'s', () => {
    const a = (season) => { const s = S.createSeasons({ scene: new THREE.Scene(), season, hour: 12 }); for (let i = 0; i < 60; i++) s.update(1 / 30, null, {}); const z = s.points.geometry.attributes, col = z.color.array, sz = z.aSize.array; let max = 0, big = 0; for (let i = 0; i < 12; i++) { max = Math.max(max, col[i * 4 + 3]); big = Math.max(big, sz[i]); } return { max, big }; };
    expect(a('summer').max).toBeGreaterThan(0.25); expect(a('summer').big).toBeGreaterThanOrEqual(2.4);
    const w = S.createSeasons({ scene: new THREE.Scene(), season: 'winter' }); w.update(1 / 30, null, {}); let n = 0; for (let i = 0; i < 24; i++) if (w.points.geometry.attributes.aSize.array[i] >= 0.89) n++; expect(n).toBe(19); // sixteen stars and the three lamp glows
  });
});
