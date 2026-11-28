// Lighthouse Point, beauty pass 13: festive evenings, her voice and moves, the regatta, the polish. Pooled points only, fixed slots, the shared caps.
// Every case names its own clock (`now`, `hour`, `clock: 'off'`); nothing reads the real one, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseSeasons } from '../src/world/lighthouseseasons.js';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { createLighthouseVoice } from '../src/world/lighthousevoice.js';
import { createLighthouseSound } from '../src/world/lighthousesound.js';
import { createCaps } from '../src/world/lighthousecaps.js';
import { festivalOf as lhFest, regattaWalk, middayAt, regattaLife, RG, bulbAt, RAIL_N, SOUTH_N, PORCH_N } from '../src/world/lighthousefest.js';
import { festivalOf as marketFest } from '../src/world/marketfest.js';
import { festivalOf as greenFest } from '../src/world/greenhousefeast.js';
import { KIND } from '../src/world/lighthousesprites.js';
import { bus } from '../src/events.js';
import { TOWER, GALLERY_Y, COTTAGE } from '../src/world/lighthouseplan.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
afterEach(() => { vi.useRealTimers(); });
const DEC24 = new Date(2026, 11, 24, 22, 0); const JUL = new Date(2026, 6, 10, 12, 0); const OCT = new Date(2026, 9, 10, 12, 0); const DEC5 = new Date(2026, 11, 5, 19, 0);
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseSeasons({ scene, clock: 'off', hour: 19, ground: { y: () => 6 }, season: 'winter', ...o }) }; };
const kinds = (s) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((_, i) => z[i] > 0); };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const hourOnly = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { f(); } finally { vi.useRealTimers(); } };

describe('the festival rule', () => {
  it('is the Market and the Greenhouse rule, for every pick and date', () => {
    for (const d of [DEC24, JUL, OCT, DEC5, new Date(2026, 0, 3), new Date(2027, 11, 24)]) for (const pick of ['auto', 'christmas', 'hanukkah', 'off']) for (const season of ['autumn', 'winter', 'summer']) {
      expect(lhFest(pick, d, season)).toEqual(greenFest(pick, d, season));
      const m = marketFest(pick, d, season); const l = lhFest(pick, d, season); expect(l ? l.kind : null).toBe(m ? m.kind : null);
    }
  });
  it('off shows none, harvest only on an autumn day that is no holiday', () => {
    expect(lhFest('off', DEC24, 'winter')).toBe(null); expect(lhFest('auto', JUL, 'summer')).toBe(null);
    expect(lhFest('auto', OCT, 'autumn').kind).toBe('harvest'); expect(lhFest('off', OCT, 'autumn')).toBe(null); expect(lhFest('auto', DEC24, 'winter').christmas).toBe(true);
  });
});

describe('the festive evening', () => {
  it('shows nothing when nothing is named, and the festival through the Settings choice and the date', () => {
    const none = make({}); none.s.update(0.03, 1); expect(kinds(none.s)).not.toContain(KIND.wreath);
    const off = make({ holidayDecor: 'off', now: DEC24 }); off.s.update(0.03, 1); expect(kinds(off.s)).not.toContain(KIND.wreath); expect(off.s.state.fest).toBe(null);
    const xm = make({ holidayDecor: 'auto', now: DEC24 }); xm.s.update(0.03, 1); expect(xm.s.state.fest).toBe('christmas'); expect(kinds(xm.s)).toContain(KIND.wreath); expect(kinds(xm.s)).toContain(KIND.bow);
    expect(live(xm.s)).toBeGreaterThan(live(off.s) + RAIL_N + SOUTH_N + PORCH_N);
  });
  it('Hanukkah has the window lamp and no wreath, harvest has pennants, Winter Lights only lights', () => {
    const hk = make({ fest: { kind: 'hanukkah', christmas: false, hanukkah: true, night: 3 } }); hk.s.update(0.03, 1); expect(kinds(hk.s)).toContain(KIND.lamp); expect(kinds(hk.s)).not.toContain(KIND.wreath);
    const hv = make({ season: 'autumn', holidayDecor: 'auto', now: OCT }); hv.s.update(0.03, 1); expect(kinds(hv.s)).toContain(KIND.flag); expect(kinds(hv.s)).not.toContain(KIND.wreath);
    const wl = make({ fest: { kind: 'winter', christmas: false, hanukkah: false, night: 0 } }); wl.s.update(0.03, 1); expect(kinds(wl.s)).not.toContain(KIND.lamp); expect(kinds(wl.s)).not.toContain(KIND.wreath); expect(kinds(wl.s)).toContain(KIND.dot);
  });
  it('hangs its bulbs on the gallery rail and the cottage eaves, nowhere else', () => {
    const o = [0, 0, 0];
    for (let i = 0; i < RAIL_N; i++) { bulbAt(i, o); expect(Math.hypot(o[0] - TOWER.x, o[2] - TOWER.z)).toBeCloseTo(4.45, 3); expect(o[1]).toBeGreaterThan(GALLERY_Y + 0.7); expect(o[1]).toBeLessThan(GALLERY_Y + 1.1); }
    for (let i = RAIL_N; i < RAIL_N + SOUTH_N + PORCH_N; i++) { bulbAt(i, o); expect(Math.abs(o[0] - COTTAGE.x)).toBeLessThan(COTTAGE.w / 2 + 3); expect(o[1]).toBeGreaterThan(7.5); expect(o[1]).toBeLessThan(8.6); }
  });
  it('glows more at dusk than at noon (halos), and a still walk is the same every hour', () => {
    const f = { kind: 'christmas', christmas: true, hanukkah: false, night: 0 };
    const noon = make({ fest: f, hour: 12 }); noon.s.update(0.03, 1); const dusk = make({ fest: f, hour: 19 }); dusk.s.update(0.03, 1); expect(live(dusk.s, 'glow')).toBeGreaterThan(live(noon.s, 'glow'));
    for (const h of [3, 12, 19, 22]) hourOnly(h, () => { const a = make({ fest: f, hour: h, reducedMotion: true }); a.s.update(0.03, 1); const p = Array.from(a.s.solid.geometry.attributes.position.array); const c = Array.from(a.s.glow.geometry.attributes.color.array); a.s.update(0.03, 60); expect(Array.from(a.s.solid.geometry.attributes.position.array)).toEqual(p); expect(Array.from(a.s.glow.geometry.attributes.color.array)).toEqual(c); });
  });
  it('registers its glow on the caps, never grows and frees its points', () => {
    const caps = createCaps(); const { scene, s } = make({ fest: { kind: 'both', christmas: true, hanukkah: true, night: 2 }, sound: { caps } }); const pos = s.solid.geometry.attributes.position.array;
    for (let t = 0; t < 120; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(caps.state.glowSum).toBeGreaterThan(0); expect(scene.children.length).toBe(3);
    s.dispose(); expect(scene.children.length).toBe(0);
  });
  it('the lite rung hangs fewer bulbs', () => {
    const f = { kind: 'christmas', christmas: true, hanukkah: false, night: 0 }; const a = make({ fest: f }); const b = make({ fest: f, lite: true }); a.s.update(0.03, 1); b.s.update(0.03, 1); expect(live(b.s)).toBeLessThan(live(a.s));
  });
});

describe('the regatta', () => {
  it('is rare, only at midday, never on a still walk, and sails six boats across', () => {
    let n = 0; for (let s = 1; s <= 400; s++) if (regattaWalk(s)) n++; expect(n).toBeGreaterThan(30); expect(n).toBeLessThan(120); expect(regattaWalk(null)).toBe(false);
    expect(middayAt(12.5)).toBeGreaterThan(0.95); expect(middayAt(22)).toBe(0); expect(middayAt(3)).toBe(0);
    const noon = make({ season: 'summer', hour: 12, regatta: 'now' }); let seen = 0; for (let t = 2; t < 100; t += 2) { noon.s.update(2, t); if (kinds(noon.s).includes(KIND.sail)) seen++; } expect(seen).toBeGreaterThan(20); expect(noon.s.state.regattaOn).toBe(true);
    noon.s.update(2, 40); expect(kinds(noon.s).filter((k) => k === KIND.sail).length).toBe(RG.boats);
    let seed = 1; while (!regattaWalk(seed)) seed++; const night = make({ season: 'summer', hour: 22, seed }); night.s.update(2, 40); expect(kinds(night.s)).not.toContain(KIND.sail);
    const day = make({ season: 'summer', hour: 12.5, seed }); day.s.update(2, 40); expect(kinds(day.s)).toContain(KIND.sail);
    for (const h of [3, 12, 22]) { const still = make({ season: 'summer', hour: h, regatta: 'now', reducedMotion: true }); still.s.update(2, 40); expect(kinds(still.s)).not.toContain(KIND.sail); }
    expect(regattaLife(0)).toBe(0); expect(regattaLife(RG.life / 2)).toBeCloseTo(1, 5); expect(regattaLife(RG.life)).toBe(0);
  });
  it('raises the surprise level', () => {
    const caps = createCaps(); const { s } = make({ season: 'summer', hour: 12, regatta: 'now', sound: { caps } }); s.update(2, 40); expect(caps.state.lvl.surprise).toBeGreaterThan(0.05);
  });
});

describe('her voice and moves', () => {
  it('a meow makes the crabs scuttle and the keeper\'s cat lift its head, and the bus listener is freed', () => {
    const scene = new THREE.Scene(); const tide = createLighthouseTide({ scene, clock: 'off', hour: 23, tide: 0, ground: { y: () => 0.2 } });
    tide.update(0.03, 10); const pos0 = Array.from(tide.solid.geometry.attributes.position.array); const kinds0 = Array.from(tide.solid.geometry.attributes.aKind.array).filter((_, i) => tide.solid.geometry.attributes.aSize.array[i] > 0);
    expect(kinds0).toContain(KIND.cat); expect(kinds0).not.toContain(KIND.catUp);
    bus.emit('tip:did', { id: 'call' }); tide.update(0.03, 10.4);
    const kinds1 = Array.from(tide.solid.geometry.attributes.aKind.array).filter((_, i) => tide.solid.geometry.attributes.aSize.array[i] > 0); expect(kinds1).toContain(KIND.catUp); expect(tide.state.counts.meow).toBe(1);
    expect(Array.from(tide.solid.geometry.attributes.position.array)).not.toEqual(pos0);
    tide.update(0.03, 20); expect(Array.from(tide.solid.geometry.attributes.aKind.array).filter((_, i) => tide.solid.geometry.attributes.aSize.array[i] > 0)).toContain(KIND.cat);
    tide.dispose(); bus.emit('tip:did', { id: 'call' }); tide.update(0.03, 30); expect(tide.state.counts.meow).toBe(1);
  });
  it('the foghorn gives one soft note and a plank gives a tick, on a sound that offers them; a bare sound is safe', () => {
    const calls = []; const sound = { caps: createCaps(), gull: () => calls.push('gull'), seal: () => {}, chime: () => {}, fog: () => calls.push('fog'), tick: () => calls.push('tick'), accent: (d, f) => f() };
    const v = createLighthouseVoice({ scene: new THREE.Scene(), sound, ground: { y: () => 6 } }); const porch = { x: -28.4, y: 6, z: -7 };
    v.step(0.1, 1, porch, null); v.state.meowed = true; v.step(0.1, 2, porch, null); v.step(0.1, 3.5, porch, null); expect(calls).toContain('fog'); expect(calls.filter((c) => c === 'fog').length).toBe(1);
    v.state.landed = true; v.step(0.1, 6, porch, null); v.step(0.1, 6.2, porch, null); expect(calls).toContain('tick');
    const sea = { x: 20, y: 0.2, z: 30 }; const n = calls.length; v.state.landed = true; v.step(0.1, 9, sea, null); v.step(0.1, 9.2, sea, null); expect(calls.length).toBe(n);
    const bare = createLighthouseVoice({ scene: new THREE.Scene(), sound: { caps: createCaps() }, ground: { y: () => 6 } }); bare.state.meowed = true; expect(() => { bare.step(0.1, 1, porch, null); bare.step(0.1, 3, porch, null); }).not.toThrow();
    const real = createLighthouseSound(null); expect(typeof real.fog).toBe('function'); expect(typeof real.tick).toBe('function'); expect(() => { real.fog(); real.tick(); }).not.toThrow(); expect(real.fog()).toBe(false);
  });
  it('a landing on the rocks lifts spray puffs, and a still walk keeps the sound only', () => {
    const rock = { x: -30, y: 6, z: -30 }; const sea = { x: 20, y: 0.2, z: 30 };
    const count = (cat, rm) => { const v = createLighthouseVoice({ scene: new THREE.Scene(), sound: { caps: createCaps() }, ground: { y: () => 0.2 }, reducedMotion: rm }); v.step(0.1, 1, cat, null); v.state.landed = true; v.step(0.1, 2, cat, null); let k = 0; for (let i = 0; i < v.ps.length; i++) { const o = {}; v.at(i, 2.2, o); if (o.y > -40) k++; } return k; };
    expect(count(rock, false)).toBeGreaterThan(count({ x: -10, y: 6, z: -10 }, false)); expect(count(rock, true)).toBe(0); expect(count(sea, true)).toBe(0);
  });
});

describe('the polish', () => {
  it('draws the kites and dolphins bigger and the rainbow as a smooth band of many points', () => {
    const k = make({ season: 'summer', hour: 12 }); k.s.update(0.03, 1); const sizes = Array.from(k.s.solid.geometry.attributes.aSize.array); expect(Math.max(...sizes)).toBeGreaterThanOrEqual(5);
    const r = make({ season: 'summer', hour: 12, rainbow: 'now' }); r.s.update(0.03, 1); expect(live(r.s, 'bow')).toBeGreaterThanOrEqual(300);
    const l = make({ season: 'summer', hour: 12, rainbow: 'now', lite: true }); l.s.update(0.03, 1); expect(live(l.s, 'bow')).toBeLessThan(live(r.s, 'bow'));
  });
});
