// Lighthouse Point, beauty pass 20: fishing nets drying, a ship's lights at night, a rare kite on the strand. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { shipAt, netsHour, kiteHour, shipHour, shipWalk, kiteWalk, D20 } from '../src/world/lighthousedetail20.js';
import { KIND } from '../src/world/lighthousesprites.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0.5, mend: 'off', ...o }) }; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes[which === 'solid' ? 'aSize' : 'aSize'].array).filter((x) => x > 0).length;
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const run = (o, secs = 60, step = 0.5) => { const m = make({ clock: null, ...o }); let nets = 0; let kite = 0; let ship = 0; let glow = 0; for (let t = 0; t < secs; t += step) { m.s.update(step, t); nets = Math.max(nets, count(m.s, KIND.nets)); kite = Math.max(kite, count(m.s, KIND.kite)); ship = Math.max(ship, count(m.s, KIND.ship)); glow = Math.max(glow, live(m.s, 'glow')); } return { m, nets, kite, ship, glow }; };

describe('the pure rules', () => {
  it('the hours, the ship crossing and the rare walks', () => {
    expect(netsHour(12)).toBe(1); expect(netsHour(23)).toBe(0); expect(kiteHour(12)).toBe(1); expect(kiteHour(18.5)).toBe(0); expect(shipHour(23)).toBe(1); expect(shipHour(1)).toBe(1); expect(shipHour(12)).toBe(0);
    expect(shipAt(0).z).toBeCloseTo(D20.shipZ, 5); expect(shipAt(1).z).toBeCloseTo(-D20.shipZ, 5); expect(shipAt(0.5).e).toBe(1); expect(shipAt(0).e).toBe(0);
    let s = 0; let k = 0; for (let i = 0; i < 600; i++) { if (shipWalk(i)) s++; if (kiteWalk(i)) k++; } expect(s).toBeGreaterThan(130); expect(s).toBeLessThan(270); expect(k).toBeGreaterThan(70); expect(k).toBeLessThan(170); expect(shipWalk(null)).toBe(false);
  });
});

describe('the nets', () => {
  it('hang by the boat by day, not at night, not in a storm; lite keeps them; the sprite is a real cell', () => {
    expect(run({ hour: 12 }, 5).nets).toBe(1); expect(run({ hour: 23 }, 5).nets).toBe(0); expect(run({ hour: 12, wx: { storm: 0.9, fog: 0, stars: 0 } }, 5).nets).toBe(0); expect(run({ hour: 12, lite: true }, 5).nets).toBe(1);
    expect(KIND.nets).toBeGreaterThan(40); expect(KIND.ship).not.toBe(KIND.nets);
  });
});

describe('the ship at night', () => {
  it('passes with three lights and a glitter on a rare night walk, then is gone; none by day, in a storm, in lite or when still', () => {
    const a = run({ hour: 23, ship: 'now' }, 250, 1); expect(a.ship).toBe(1); expect(a.glow).toBeGreaterThanOrEqual(4);
    const end = make({ hour: 23, clock: null, ship: 'now' }); end.s.update(0.5, 300); expect(count(end.s, KIND.ship)).toBe(0); expect(end.s.state.ship).toBe(0);
    expect(run({ hour: 12, ship: 'now' }, 100, 1).ship).toBe(0); expect(run({ hour: 23, ship: 'now', wx: { storm: 0.9, fog: 0, stars: 0 } }, 100, 1).ship).toBe(0);
    expect(run({ hour: 23, ship: 'now', lite: true }, 100, 1).ship).toBe(0); expect(run({ hour: 23, ship: 'now', reducedMotion: true }, 100, 1).ship).toBe(0);
    expect(run({ hour: 23, ship: null, clock: 'off' }, 100, 1).ship).toBe(0);
  });
  it('fog dims its lights', () => {
    const lights = (fog) => { const m = make({ hour: 23, clock: null, ship: 'now', wx: { storm: 0, fog, stars: 0 } }); m.s.update(0.5, 120); return Array.from(m.s.glow.geometry.attributes.aSize.array).reduce((q, v) => q + v, 0); };
    expect(lights(0.9)).toBeLessThan(lights(0));
  });
});

describe('the kite on the strand', () => {
  it('a child and a kite on a string by day on the forced walk; none at night, in lite or in a storm; a still walk holds the pose', () => {
    const a = run({ hour: 12, kite: 'now' }, 10); expect(a.kite).toBe(1); expect(count(a.m.s, KIND.kidkite)).toBe(1);
    expect(run({ hour: 23, kite: 'now' }, 5).kite).toBe(0); expect(run({ hour: 12, kite: 'now', lite: true }, 5).kite).toBe(0); expect(run({ hour: 12, kite: 'now', wx: { storm: 0.9, fog: 0, stars: 0 } }, 5).kite).toBe(0); expect(run({ hour: 12, kite: null, clock: 'off' }, 5).kite).toBe(0);
    const r = make({ hour: 12, kite: 'now', reducedMotion: true }); r.s.update(0.03, 1); expect(count(r.s, KIND.kite)).toBe(1); const p = snap(r.s); r.s.update(0.03, 90); expect(snap(r.s)).toBe(p);
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour)', () => {
    for (const hour of [3, 7, 12, 17.9, 22]) { const ref = make({ hour, kite: 'now', ship: 'now', reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, kite: 'now', ship: 'now', reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  });
  it('every pool stays inside its slots in every rung, hour and weather, rare ones forced; never grows; frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 17.9, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, mend: 'now', fledge: 'now', chicks: 'now', heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', kite: 'now', ship: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 60; t += 1) m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    const { scene, s } = make({ hour: 12, clock: null, kite: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBe(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
