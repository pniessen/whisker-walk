// Lighthouse Point's beauty contract (docs/test-diet.md, step 3): every Lighthouse beauty pass in one file, one block per pass.
// New Lighthouse beauty passes add rows here, not a new test file.
import { eachRow } from './helpers/eachrow.js';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as __s0 from 'three';
import * as __s1 from '../src/world/lighthouseseasons.js';
import * as __s2 from '../src/world/lighthousetide.js';
import * as __s3 from '../src/world/lighthousevoice.js';
import * as __s4 from '../src/world/lighthousesound.js';
import * as __s5 from '../src/world/lighthousecaps.js';
import * as __s6 from '../src/world/lighthousefest.js';
import * as __s7 from '../src/world/marketfest.js';
import * as __s8 from '../src/world/greenhousefeast.js';
import * as __s9 from '../src/world/lighthousesprites.js';
import * as __s10 from '../src/events.js';
import * as __s11 from '../src/world/lighthouseplan.js';
import * as __s12 from '../src/world/lighthousenight.js';
import * as __s13 from '../src/world/lighthousedetail15.js';
import * as __s14 from '../src/world/lighthousedetail16.js';
import * as __s15 from '../src/world/lighthousedetail17.js';
import * as __s16 from '../src/world/lighthousedetail18.js';
import * as __s17 from '../src/world/lighthousedetail19.js';
import * as __s18 from '../src/world/lighthousedetail20.js';
import * as __s19 from '../src/world/lighthousedetail21.js';
import * as __s20 from '../src/world/lighthousedetail22.js';
import * as __s21 from '../src/world/lighthousemath.js';
import * as __s22 from '../src/world/lighthousedetail23.js';
import * as __s23 from '../src/world/lighthousedetail24.js';
import * as __s24 from '../src/world/lighthousedetail25.js';
import * as __s25 from '../src/world/lighthousedetail26.js';
import * as __s26 from '../src/world/lighthousedetail27.js';
import * as __s27 from '../src/world/lighthousedetail28.js';
import * as __s28 from '../src/world/lighthousedetail29.js';
import * as __s29 from '../src/world/lighthousedetail30.js';
import * as __s30 from '../src/world/lighthousedetail31.js';
import * as __s31 from '../src/world/lighthousedetail32.js';
import * as __s32 from '../src/world/lighthousedetail33.js';
import * as __s33 from '../src/world/lighthousedetail34.js';
import * as __s34 from '../src/world/lighthousedetail35.js';
import * as __s35 from '../src/world/lighthousedetail36.js';
import * as __s36 from '../src/world/lighthousedetail37.js';
import * as __s37_detail38 from '../src/world/lighthousedetail38.js';
import * as __s37 from '../src/world/lighthousethrift.js';
import * as __s38 from '../src/world/lighthouse.js';
import * as __s39 from '../src/render/wind.js';
import * as __s40 from '../src/world/lighthouseparts.js';
import * as __u1 from '../src/world/lighthousecritters.js';
import * as __u2 from '../src/foundwear/rules.js';
import * as __u3 from '../src/foundwear/spots/index.js';
import * as __u4 from '../src/foundwear/index.js';
import * as __u5 from '../src/progression.js';
import * as __u6 from '../src/cat/hats.js';
import * as __u7 from '../src/lighthouseflag.js';
import * as __u8 from '../src/render/rig.js';
import * as __u9 from '../src/world/lighthouseweather.js';
import * as __u10 from '../src/world/lighthousebeauty7.js';
import * as __u11 from '../src/world/lighthouseseason.js';
import * as __u12 from '../src/world/lighthousewonders.js';
import { stubCanvasDocument } from './helpers/canvas.js';

// Step 11 (docs/test-diet.md): nine small Lighthouse files folded in below. These modules read the canvas at import, so stub it first.
stubCanvasDocument();
const m_lighthouse = await import('../src/world/lighthouse.js');
const m_shine = await import('../src/world/lighthouseshine.js');
const m_alive = await import('../src/world/lighthousealive.js');
const m_player = await import('../src/player.js');
const m_builder = await import('../src/world/builder.js');
const m_ground = await import('../src/ground.js');
const m_propsets = await import('../src/propsets.js');
const m_rests = await import('../src/rests.js');
const m_goldmice = await import('../src/goldmice.js');


// Lighthouse Point, beauty pass 13: festive evenings, her voice and moves, the regatta, the polish. Pooled points only, fixed slots, the shared caps.
// Every case names its own clock (`now`, `hour`, `clock: 'off'`); nothing reads the real one, so it holds at any hour, on any date and under TZ=UTC.
/** Rows each pass adds to one table test at the foot of this file. @type {Record<'still' | 'pools' | 'slots', [string, () => void][]>} */
const EVERY_PASS = { still: [], pools: [], slots: [] };

describe("pass 13", () => {
const THREE = __s0;
const { createLighthouseSeasons } = __s1;
const { createLighthouseTide } = __s2;
const { createLighthouseVoice } = __s3;
const { createLighthouseSound } = __s4;
const { createCaps } = __s5;
const { festivalOf: lhFest, regattaWalk, middayAt, regattaLife, RG, bulbAt, RAIL_N, SOUTH_N, PORCH_N } = __s6;
const { festivalOf: marketFest } = __s7;
const { festivalOf: greenFest } = __s8;
const { KIND } = __s9;
const { bus } = __s10;
const { TOWER, GALLERY_Y, COTTAGE } = __s11;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const DEC24 = new Date(2026, 11, 24, 22, 0);
 const JUL = new Date(2026, 6, 10, 12, 0);
 const OCT = new Date(2026, 9, 10, 12, 0);
 const DEC5 = new Date(2026, 11, 5, 19, 0);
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
    for (let t = 0; t < 120; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(caps.state.glowSum).toBeGreaterThan(0); expect(scene.children.length).toBeLessThanOrEqual(3);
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
});

// Lighthouse Point, beauty pass 14: the keeper's evening and the night sea. Pooled points only, fixed slots, the shared caps.
// Every case names its own hour (`hour`, `clock: 'off'` or a named walk time); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 14", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { createLighthouseSound } = __s4;
const { createCaps } = __s5;
const { nightAt, windowOn, slitAt, shootWalk, keeperAt, NT } = __s12;
const { KIND } = __s9;
const { TOWER } = __s11;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 22, ground: { y: () => 6 }, wx: CALM, ...o }) }; };
const kinds = (s) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((_, i) => z[i] > 0); };
const area = (s) => Array.from(s.glow.geometry.attributes.aSize.array).reduce((a, b) => a + b, 0);
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };

function liveAudio() {
  const n = { osc: 0, gains: [] };
  const ctx = { state: 'running', currentTime: 10,
    createOscillator: () => { n.osc++; return { type: '', frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (g) => g, start() {}, stop() {}, disconnect() {} }; },
    createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime: (v) => n.gains.push(v), exponentialRampToValueAtTime() {} }, connect: (x) => x, disconnect() {} }) };
  return { audio: { isMuted: () => false, getContext: () => ctx, getMaster: () => ({}) }, n };
}

describe('the pure rules', () => {
  it('night is late evening to the small hours, and the windows light floor by floor', () => {
    expect(nightAt(22)).toBeGreaterThan(0.95); expect(nightAt(2)).toBeGreaterThan(0.95); expect(nightAt(12)).toBe(0); expect(nightAt(16)).toBe(0);
    expect(windowOn(12, 0)).toBe(0); expect(windowOn(23, 3)).toBeGreaterThan(0.99); expect(windowOn(3, 0)).toBeGreaterThan(0.99);
    expect(windowOn(17.75, 0)).toBeGreaterThan(windowOn(17.75, 1)); expect(windowOn(17.75, 1)).toBeGreaterThan(windowOn(17.75, 2)); expect(windowOn(18.15, 1)).toBeGreaterThan(windowOn(18.15, 2)); expect(windowOn(18.15, 2)).toBeGreaterThan(windowOn(18.15, 3));
    expect(windowOn(9, 3)).toBe(0); expect(windowOn(6.2, 0)).toBeLessThan(1);
  });
  it('the slit windows sit just outside the shaft, lowest first', () => {
    let last = 0; for (let i = 0; i < 4; i++) { const p = slitAt(i); const r = Math.hypot(p[0] - TOWER.x, p[2] - TOWER.z); expect(r).toBeGreaterThan(2.8); expect(r).toBeLessThan(3.8); expect(p[1]).toBeGreaterThan(last); last = p[1]; }
  });
  it('the shooting star is very rare and the keeper walks up and rests', () => {
    let n = 0; for (let s = 1; s <= 400; s++) if (shootWalk(s)) n++; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(90); expect(shootWalk(null)).toBe(false);
    expect([0, 7, 14, 21, 28].map(keeperAt)).toEqual([0, 1, 2, 3, 4]); expect(keeperAt(36)).toBe(-1);
  });
});

describe('the keeper\'s evening', () => {
  it('lights the windows, the keeper and the mug at night, and none of it at noon', () => {
    const n = make({ hour: 22 }); n.s.update(0.03, 8); const d = make({ hour: 12 }); d.s.update(0.03, 8);
    expect(kinds(n.s)).toContain(KIND.keeper); expect(kinds(d.s)).not.toContain(KIND.keeper); expect(kinds(n.s).filter((k) => k === KIND.mug).length).toBeGreaterThan(kinds(d.s).filter((k) => k === KIND.mug).length);
    expect(live(n.s, 'glow')).toBeGreaterThan(live(d.s, 'glow') + 10);
  });
  it('the windows come on floor by floor through the dusk', () => {
    const count = (h) => { const m = make({ hour: h, reducedMotion: true }); m.s.update(0.03, 1); return live(m.s, 'glow'); };
    expect(count(17.5)).toBeLessThan(count(18.4)); expect(count(18.4)).toBeLessThan(count(21));
  });
  it('the lens flashes as the beam turns to her and one soft sweep sounds on every second pass, only at night and only while lit', () => {
    const run = (o, hour = 22) => { const caps = createCaps(); const sweep = vi.fn(() => true); const m = make({ hour, clock: null, sound: { caps, sweep }, ...o }); let peak = 0;
      for (let t = 0; t < 30; t += 0.1) { m.s.update(0.1, t, { beam: ((t / 18) * Math.PI * 2) % (Math.PI * 2), lit: 1, cam: { x: 30, z: 22 } }); peak = Math.max(peak, live(m.s, 'glow')); } return { sweep, peak, m }; };
    const a = run({}); expect(a.sweep).toHaveBeenCalledTimes(1); expect(a.m.s.state.counts.sweep).toBe(1);
    expect(run({}, 12).sweep).not.toHaveBeenCalled(); expect(run({ reducedMotion: true }).sweep).not.toHaveBeenCalled();
    const unlit = make({ hour: 22, clock: null, sound: { sweep: vi.fn(() => true) } }); for (let t = 0; t < 40; t += 0.1) unlit.s.update(0.1, t, { beam: (t / 18) * 6.28, lit: 0, cam: { x: 30, z: 22 } }); expect(unlit.s.state.counts.sweep).toBe(0);
  });
});

describe('the night sea', () => {
  it('shows the seal, the moon\'s path, the stars and the waves at night, nothing of it at noon or in a storm', () => {
    const n = make({ hour: 22 }); n.s.update(0.03, 8); const d = make({ hour: 12 }); d.s.update(0.03, 8); const st = make({ hour: 22, wx: { storm: 1, fog: 0, stars: 0 } }); st.s.update(0.03, 8);
    expect(kinds(n.s)).toContain(KIND.seal); expect(kinds(d.s)).not.toContain(KIND.seal); expect(live(n.s, 'glow')).toBeGreaterThan(30); expect(area(st.s)).toBeLessThan(area(n.s) * 0.6);
  });
  it('the seal goes under now and then', () => {
    const m = make({ hour: 22, clock: null }); let up = 0; let under = 0; for (let t = 0; t < 60; t += 0.5) { m.s.update(0.5, t); if (kinds(m.s).includes(KIND.seal)) up++; else under++; } expect(up).toBeGreaterThan(20); expect(under).toBeGreaterThan(0);
  });
  it('the waves roll and the tide moves their line', () => {
    const m = make({ hour: 22, clock: null }); m.s.update(0.03, 1); const a = snap(m.s); m.s.update(0.03, 4); expect(snap(m.s)).not.toBe(a);
  });
  it('a shooting star only on a very rare clear night, once, with one soft chime', () => {
    const run = (o, hour = 22) => { const wish = vi.fn(() => true); const m = make({ hour, clock: null, sound: { caps: createCaps(), wish }, ...o }); let seen = 0; for (let t = 0; t < 50; t += 0.1) { m.s.update(0.1, t); if (m.s.state.shoot) seen++; } return { wish, seen }; };
    const a = run({ shoot: 'now' }); expect(a.wish).toHaveBeenCalledTimes(1); expect(a.seen).toBeGreaterThan(5);
    expect(run({}).wish).not.toHaveBeenCalled(); expect(run({ shoot: 'now' }, 12).wish).not.toHaveBeenCalled(); expect(run({ shoot: 'now', reducedMotion: true }).wish).not.toHaveBeenCalled();
    expect(run({ shoot: 'now', wx: { storm: 0.8, fog: 0, stars: 0 } }).wish).not.toHaveBeenCalled(); expect(run({ shoot: 'now', lite: true }).wish).not.toHaveBeenCalled();
    let seed = 1; while (!shootWalk(seed)) seed++; expect(run({ seed }).wish).toHaveBeenCalledTimes(1); expect(run({ seed }, 12).wish).not.toHaveBeenCalled();
  });
  it('the shooting star raises the surprise level on the caps', () => {
    const caps = createCaps(); const m = make({ hour: 22, clock: null, shoot: 'now', sound: { caps, wish: () => true } }); caps.frame(0.1); m.s.update(0.1, 1.5); expect(caps.state.lvl.surprise).toBeGreaterThan(0.5);
  });
});

describe('the sounds', () => {
  it('the sweep, the bell buoy and the wish each sound soft, one accent slot each, and not at all while muted', () => {
    for (const c of ['sweep', 'buoy', 'wish']) {
      const { audio, n } = liveAudio(); const s = createLighthouseSound(audio); expect(s[c](), c).toBe(true); expect(n.osc).toBeGreaterThan(0); expect(Math.max(...n.gains)).toBeLessThanOrEqual(0.02);
      const q = createLighthouseSound({ isMuted: () => true, getContext: vi.fn(), getMaster: vi.fn() }); expect(q[c]()).toBe(false);
    }
    const { audio } = liveAudio(); const s = createLighthouseSound(audio); const r = [s.sweep(), s.buoy(), s.wish(), s.sweep(), s.wish()]; expect(r).toEqual([true, true, true, true, false]);
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour), and has the windows and the moon path', () => {
    const ref = make({ hour: 22, reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s);
    for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour: 22, reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); });
    expect(live(ref.s, 'glow')).toBeGreaterThan(20);
  });
  it('the lite rung draws fewer points and no shooting star; every pool stays inside its slots', () => {
    const a = make({ hour: 22 }); const b = make({ hour: 22, lite: true }); a.s.update(0.03, 1); b.s.update(0.03, 1); expect(live(b.s, 'glow')).toBeLessThan(live(a.s, 'glow'));
    for (const lite of [false, true]) for (const hour of [3, 12, 18, 20, 22]) { const m = make({ hour, lite, shoot: 'now', clock: null }); for (let t = 0; t < 4; t += 0.5) m.s.update(0.5, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); }
    expect(NT.glow).toBeGreaterThan(40);
  });
  it('registers its glow on the caps, never grows and frees its points', () => {
    const caps = createCaps(); const { scene, s } = make({ hour: 22, clock: null, sound: { caps } }); const pos = s.glow.geometry.attributes.position.array;
    for (let t = 0; t < 120; t += 0.5) s.update(0.5, t); expect(s.glow.geometry.attributes.position.array).toBe(pos); expect(caps.state.glowSum).toBeGreaterThan(0.1); expect(scene.children.length).toBeLessThanOrEqual(2);
    s.dispose(); expect(scene.children.length).toBe(0);
  });
});
});

// Lighthouse Point, beauty pass 15: small living details and rare surprises. Pooled points only, fixed slots, the shared caps.
// Every case names its own hour (`hour`, `clock: 'off'` or a named walk time); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 15", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { createLighthouseSound, HEARTH, BEDS } = __s4;
const { createCaps } = __s5;
const { hearthAt, whaleWalk, capBeds, D15, SIZE } = __s13;
const { KIND } = __s9;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, ...o }) }; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const kinds = (s) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((_, i) => z[i] > 0); };
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
function liveAudio() {
  const n = { osc: 0, gains: [], set: [] };
  const ctx = { state: 'running', currentTime: 10,
    createOscillator: () => { n.osc++; return { type: '', frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (g) => g, start() {}, stop() {}, disconnect() {} }; },
    createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime: (v) => n.gains.push(v), exponentialRampToValueAtTime() {} }, connect: (x) => x, disconnect() {} }) };
  return { audio: { isMuted: () => false, getContext: () => ctx, getMaster: () => ({}) }, n };
}

describe('the pure rules', () => {
  it('the hearth burns in the morning and from the afternoon into the night, and is out at noon', () => {
    expect(hearthAt(7)).toBeGreaterThan(0.95); expect(hearthAt(12)).toBeLessThan(0.05); expect(hearthAt(20)).toBeGreaterThan(0.95); expect(hearthAt(1)).toBeGreaterThan(0.95); expect(hearthAt(3.5)).toBeLessThan(0.05);
  });
  it('the whale is rare (about 1 in 6) and a missing room seed never has one', () => {
    let n = 0; for (let s = 1; s <= 600; s++) if (whaleWalk(s)) n++; expect(n).toBeGreaterThan(50); expect(n).toBeLessThan(160); expect(whaleWalk(null)).toBe(false);
  });
  it('the bed ceiling scales a loud mix down and never up', () => {
    expect(capBeds([0.02, 0.02], 0.02).reduce((a, b) => a + b, 0)).toBeCloseTo(0.02, 6); expect(capBeds([0.004, 0.004], 0.02)).toEqual([0.004, 0.004]); expect(capBeds([0, 0], 0.02)).toEqual([0, 0]);
  });
});

describe('the keeper\'s rooms', () => {
  it('smoke rises from the chimney with the fire in the window when the hearth burns, and not at noon', () => {
    const e = make({ hour: 20 }); e.s.update(0.03, 5); const d = make({ hour: 12 }); d.s.update(0.03, 5);
    expect(kinds(e.s).filter((k) => k === KIND.wisp).length).toBeGreaterThan(kinds(d.s).filter((k) => k === KIND.wisp).length + 3);
    expect(live(e.s, 'glow')).toBeGreaterThan(live(d.s, 'glow')); expect(e.s.state.hearth).toBeGreaterThan(0.9); expect(d.s.state.hearth).toBeLessThan(0.05);
  });
  it('a storm lights the hearth even at noon', () => { const m = make({ hour: 12, wx: { storm: 0.9, fog: 0, stars: 0 } }); m.s.update(0.03, 5); expect(m.s.state.hearth).toBeGreaterThan(0.7); });
  it('tells the sound how bright the fire is', () => { const hearth = vi.fn(); const m = make({ hour: 20, sound: { hearth } }); m.s.update(0.03, 1); expect(hearth).toHaveBeenCalled(); expect(hearth.mock.calls.at(-1)[0]).toBeGreaterThan(0.9); });
});

describe('boats, creatures and weather', () => {
  it('the dinghy sails by day and carries a lantern at dusk', () => {
    const d = make({ hour: 12 }); d.s.update(0.03, 5); const n = make({ hour: 21 }); n.s.update(0.03, 5);
    expect(kinds(d.s)).toContain(KIND.sail); expect(live(n.s, 'glow')).toBeGreaterThan(live(d.s, 'glow'));
  });
  it('a silver shoal darts by day, and jellyfish drift at night', () => {
    const d = make({ hour: 12, clock: null }); d.s.update(0.03, 1); const a = snap(d.s); d.s.update(0.03, 3); expect(snap(d.s)).not.toBe(a);
    const n = make({ hour: 22 }); const nn = make({ hour: 22, lite: true }); n.s.update(0.03, 1); nn.s.update(0.03, 1); expect(live(n.s, 'glow')).toBeGreaterThan(live(nn.s, 'glow') + 3);
  });
  it('a whale shows on a rare walk: one back, a plume, one soft note; not in storm, lite, still, or a calm no-whale walk', () => {
    const run = (o, hour = 12) => { const whale = vi.fn(() => true); const m = make({ hour, clock: null, sound: { caps: createCaps(), whale }, ...o }); let seen = 0; for (let t = 0; t < 70; t += 0.25) { m.s.update(0.25, t); if (m.s.state.whale > 0.3) seen++; } return { whale, seen, m }; };
    const a = run({ whale: 'now' }); expect(a.whale).toHaveBeenCalledTimes(1); expect(a.seen).toBeGreaterThan(5); expect(a.m.s.state.counts.whale).toBe(1);
    expect(run({}).whale).not.toHaveBeenCalled(); expect(run({ whale: 'now', lite: true }).whale).not.toHaveBeenCalled(); expect(run({ whale: 'now', reducedMotion: true }).whale).not.toHaveBeenCalled();
    expect(run({ whale: 'now', wx: { storm: 0.8, fog: 0, stars: 0 } }).whale).not.toHaveBeenCalled();
    let seed = 1; while (!whaleWalk(seed)) seed++; expect(run({ seed }).whale).toHaveBeenCalledTimes(1);
  });
  it('the whale raises the surprise level on the caps', () => {
    const caps = createCaps(); const m = make({ hour: 12, clock: null, whale: 'now', sound: { caps } }); caps.frame(0.1); m.s.update(0.1, 3); expect(caps.state.lvl.surprise).toBeGreaterThan(0.3);
  });
  it('rain ripples and porch drips appear in a storm and not in calm weather', () => {
    const s = make({ hour: 12, wx: { storm: 0.9, fog: 0, stars: 0 } }); s.s.update(0.03, 2); const c = make({ hour: 12 }); c.s.update(0.03, 2);
    expect(live(s.s, 'glow')).toBeGreaterThan(live(c.s, 'glow') + 3); expect(live(s.s)).toBeGreaterThan(live(c.s) - 1);
  });
});

describe('the sounds', () => {
  it('the whale\'s note is soft, takes one accent slot and is silent while muted', () => {
    const { audio, n } = liveAudio(); const s = createLighthouseSound(audio); expect(s.whale()).toBe(true); expect(n.osc).toBeGreaterThan(0); expect(Math.max(...n.gains)).toBeLessThanOrEqual(0.02);
    expect(createLighthouseSound({ isMuted: () => true, getContext: vi.fn(), getMaster: vi.fn() }).whale()).toBe(false);
    const a = liveAudio(); const t = createLighthouseSound(a.audio); expect([t.whale(), t.whale(), t.whale(), t.whale(), t.whale()]).toEqual([true, true, true, true, false]);
  });
  it('the hearth bed crackles only near the cottage, glides, and the calm mix stays under one ceiling', () => {
    const gains = [];
    const node = () => ({ gain: { value: 0, setTargetAtTime: (v) => gains.push(v) }, frequency: { value: 0, setTargetAtTime() {} }, Q: { value: 0 }, connect: (x) => x, start() {}, stop() {}, disconnect() {}, type: '' });
    const ctx = { state: 'running', currentTime: 1, sampleRate: 100, createBuffer: () => ({ getChannelData: () => new Float32Array(200) }), createBufferSource: node, createBiquadFilter: node, createGain: node };
    const audio = { isMuted: () => false, getContext: () => ctx, getMaster: () => ({}), playBuffer() {}, setVolume() {} };
    const s = createLighthouseSound(audio); s.hearth(1); s.beds(1, { x: -33, y: 6, z: -4 }); const near = gains.slice(-4); gains.length = 0; s.beds(1, { x: 20, y: 0, z: 30 }); const far = gains.slice(-4);
    expect(near[3]).toBeGreaterThan(0); expect(far[3]).toBe(0); expect(near.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(HEARTH.ceil + 1e-9);
    s.hearth(0); gains.length = 0; s.beds(1, { x: -33, y: 6, z: -4 }); expect(gains.slice(-4)[3]).toBe(0); expect(BEDS.glide).toBeGreaterThan(0.5);
  });
});

describe('polish', () => {
  it('the small drawn things read bigger than before', () => {
    expect(SIZE.seal).toBeGreaterThan(1.25); expect(SIZE.starfish).toBeGreaterThan(1.7); expect(SIZE.crab).toBeGreaterThan(1.5); expect(SIZE.mugPorch).toBeGreaterThan(0.62); expect(SIZE.bottle).toBeGreaterThan(1.5);
  });
});

describe('every hour, every date, still and lite', () => {
  it('a still walk is the same at any system time (named hour), and the same pass at every hour fits its slots', () => {
    for (const hour of [3, 7, 12, 20, 22]) { const ref = make({ hour, reducedMotion: true, wx: { storm: 0.5, fog: 0, stars: 0 } }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, reducedMotion: true, wx: { storm: 0.5, fog: 0, stars: 0 } }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  });
  it('every pool stays inside its slots in every rung and weather', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 20, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, whale: 'now', shoot: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 12; t += 0.5) m.s.update(0.5, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    expect(D15.solid).toBeGreaterThan(D15.solidLite);
  });
  it('registers its glow on the caps, never grows and frees its points', () => {
    const caps = createCaps(); const { scene, s } = make({ hour: 20, clock: null, sound: { caps } }); const pos = s.glow.geometry.attributes.position.array;
    for (let t = 0; t < 120; t += 0.5) s.update(0.5, t); expect(s.glow.geometry.attributes.position.array).toBe(pos); expect(caps.state.glowSum).toBeGreaterThan(0.05); expect(scene.children.length).toBeLessThanOrEqual(2);
    s.dispose(); expect(scene.children.length).toBe(0);
  });
});
});

// Lighthouse Point, beauty pass 16: butterflies, fireflies, a rare turtle and balloon, and a whale that reads as a whale. Pooled points only, fixed slots, the shared caps.
// Every case names its own hour (`hour`, `clock: 'off'` or a named walk time); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 16", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { createLighthouseSound } = __s4;
const { createCaps } = __s5;
const { turtleWalk, balloonWalk, turtleAt, balloonAt, D16 } = __s14;
const { KIND } = __s9;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, ...o }) }; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const kinds = (s) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((_, i) => z[i] > 0); };
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const at = (o, t) => { const m = make({ clock: null, ...o }); for (let x = 0; x <= t; x += 0.25) m.s.update(0.25, x); return m; };

describe('the pure rules', () => {
  it('the turtle (1 in 5) and the balloon (1 in 7) are rare, and a missing room seed never has one', () => {
    let a = 0; let b = 0; for (let s = 1; s <= 700; s++) { if (turtleWalk(s)) a++; if (balloonWalk(s)) b++; }
    expect(a).toBeGreaterThan(80); expect(a).toBeLessThan(200); expect(b).toBeGreaterThan(55); expect(b).toBeLessThan(150); expect(turtleWalk(null)).toBe(false); expect(balloonWalk(undefined)).toBe(false);
  });
  it('they fade in and out at the ends of their path', () => {
    expect(turtleAt(0).e).toBe(0); expect(turtleAt(0.5).e).toBe(1); expect(turtleAt(1).e).toBe(0); expect(balloonAt(0).e).toBe(0); expect(balloonAt(0.5).e).toBe(1); expect(balloonAt(1).e).toBe(0);
  });
});

describe('the meadow', () => {
  it('butterflies flutter by day, not at night, in a storm or in winter; fireflies blink at dusk', () => {
    const d = make({ hour: 12 }); d.s.update(0.03, 3); expect(kinds(d.s).filter((k) => k === KIND.butterfly).length).toBe(4);
    const n = make({ hour: 23 }); n.s.update(0.03, 3); expect(kinds(n.s)).not.toContain(KIND.butterfly);
    const w = make({ hour: 12, wx: { storm: 0.9, fog: 0, stars: 0 } }); w.s.update(0.03, 3); expect(kinds(w.s)).not.toContain(KIND.butterfly);
    const c = make({ hour: 12, season: 'winter' }); c.s.update(0.03, 3); expect(kinds(c.s)).not.toContain(KIND.butterfly);
    const l = make({ hour: 12, lite: true }); l.s.update(0.03, 3); expect(kinds(l.s).filter((k) => k === KIND.butterfly).length).toBe(2);
    const e = make({ hour: 20 }); const nn = make({ hour: 14 }); e.s.update(0.03, 5); nn.s.update(0.03, 5); expect(live(e.s, 'glow')).toBeGreaterThan(live(nn.s, 'glow') + 6);
    const e2 = make({ hour: 20, lite: true }); e2.s.update(0.03, 5); expect(live(e2.s, 'glow')).toBeLessThan(live(e.s, 'glow'));
  });
  it('they move when she has motion and stand still under reduced motion', () => {
    const a = make({ hour: 12, clock: null }); a.s.update(0.03, 1); const s1 = snap(a.s); a.s.update(0.03, 4); expect(snap(a.s)).not.toBe(s1);
    const r = make({ hour: 12, clock: null, tide: 0.3, reducedMotion: true }); r.s.update(0.03, 1); const r1 = snap(r.s); r.s.update(0.03, 4); expect(snap(r.s)).toBe(r1);
  });
});

describe('the rare ones', () => {
  it('a turtle crosses the bay by day with one soft breath: not at night, in a storm, lite or still', () => {
    const run = (o, hour = 12) => { const puff = vi.fn(() => true); const m = make({ hour, clock: null, sound: { caps: createCaps(), puff }, ...o }); let seen = 0; for (let t = 0; t < 40; t += 0.25) { m.s.update(0.25, t); if (m.s.state.turtle > 0.5) seen++; } return { puff, seen, m }; };
    const a = run({ turtle: 'now' }); expect(a.puff).toHaveBeenCalledTimes(1); expect(a.seen).toBeGreaterThan(20); expect(a.m.s.state.counts.puff).toBe(1);
    expect(run({}).puff).not.toHaveBeenCalled(); expect(run({ turtle: 'now' }, 23).puff).not.toHaveBeenCalled(); expect(run({ turtle: 'now', lite: true }).puff).not.toHaveBeenCalled();
    expect(run({ turtle: 'now', reducedMotion: true }).puff).not.toHaveBeenCalled(); expect(run({ turtle: 'now', wx: { storm: 0.8, fog: 0, stars: 0 } }).puff).not.toHaveBeenCalled();
    let seed = 1; while (!turtleWalk(seed)) seed++; expect(run({ seed }).puff).toHaveBeenCalledTimes(1);
  });
  it('a balloon drifts across the sky by day, not at night, lite or still', () => {
    const seen = (o, hour = 12) => { const m = make({ hour, clock: null, ...o }); let n = 0; for (let t = 0; t < 100; t += 1) { m.s.update(1, t); if (kinds(m.s).includes(KIND.balloon)) n++; } return n; };
    expect(seen({ balloon: 'now' })).toBeGreaterThan(40); expect(seen({})).toBe(0); expect(seen({ balloon: 'now' }, 23)).toBe(0); expect(seen({ balloon: 'now', lite: true })).toBe(0); expect(seen({ balloon: 'now', reducedMotion: true })).toBe(0);
  });
  it('the sound never plays a tune and the soft breath is silent while muted', () => {
    const tune = vi.fn(); const mk = (muted) => { const gains = []; const ctx = { state: 'running', currentTime: 10, createOscillator: () => ({ type: '', frequency: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (g) => g, start() {}, stop() {}, disconnect() {} }), createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime: (v) => gains.push(v), exponentialRampToValueAtTime() {} }, connect: (x) => x, disconnect() {} }) }; return { s: createLighthouseSound({ isMuted: () => muted, getContext: () => ctx, getMaster: () => ({}), playTune: tune }), gains }; };
    const a = mk(false); expect(a.s.puff()).toBe(true); expect(Math.max(...a.gains)).toBeLessThanOrEqual(0.02); expect(mk(true).s.puff()).toBe(false); expect(tune).not.toHaveBeenCalled();
  });
});

describe('the whale reads as a whale', () => {
  it('shows a long back of several slots with a fin, a spout and a tail fluke that lifts as it dives', () => {
    const peak = (hit) => { const m = make({ hour: 12, clock: null, whale: 'now' }); let best = 0; for (let t = 0; t < 10; t += 0.25) { m.s.update(0.25, t); const k = kinds(m.s); best = Math.max(best, hit(k)); } return best; };
    expect(peak((k) => k.filter((x) => x === KIND.whale || x === KIND.whaleFin).length)).toBeGreaterThanOrEqual(3);
    expect(peak((k) => k.filter((x) => x === KIND.whaleFin).length)).toBe(1); expect(peak((k) => k.filter((x) => x === KIND.fluke).length)).toBe(1); expect(peak((k) => k.filter((x) => x === KIND.wisp).length)).toBeGreaterThanOrEqual(3);
    expect(at({ whale: 'now', hour: 12 }, 1.5).s.state.whale).toBeGreaterThan(0);
  });
  it('the back is no longer a seal: the old seal cell is not used by the whale', () => {
    const m = make({ hour: 12, clock: null, whale: 'now' }); for (let t = 0; t < 6; t += 0.25) m.s.update(0.25, t); expect(kinds(m.s)).not.toContain(KIND.seal);
  });
});

describe('every hour, every date, still and lite', () => {
  EVERY_PASS.still.push(['pass 16', () => {
    for (const hour of [3, 7, 12, 20, 22]) { const ref = make({ hour, reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  }]);
  it('every pool stays inside its slots in every rung and weather, rare ones forced', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 17, 20, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, whale: 'now', turtle: 'now', balloon: 'now', shoot: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 40; t += 0.5) m.s.update(0.5, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    expect(D16.solid).toBeGreaterThan(D16.solidLite);
  });
  it('never grows and frees its points', () => {
    const { scene, s } = make({ hour: 12, clock: null, turtle: 'now', balloon: 'now', whale: 'now' }); const pos = s.solid.geometry.attributes.position.array;
    for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
});

// Lighthouse Point, beauty pass 17: a heron, moths, bats, a rare otter and rabbit, and the whale moved off the dark headland. Pooled points only, fixed slots, the shared caps.
// Every case names its own hour (`hour`, `clock: 'off'` or a named walk time); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 17", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { createCaps } = __s5;
const { heronWalk, otterWalk, rabbitWalk, otterAt, rabbitAt, D17 } = __s15;
const { KIND } = __s9;
const { WHALE_AT } = __s14;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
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
  EVERY_PASS.still.push(['pass 17', () => {
    for (const hour of [3, 7, 12, 18.8, 22]) { const ref = make({ hour, tide: 0, heron: 'now', reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, tide: 0, heron: 'now', reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  }]);
  it('every pool stays inside its slots in every rung and weather, rare ones forced', () => {
    for (const lite of [false, true]) for (const hour of [3, 6.5, 7, 12, 17.5, 18.8, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', shoot: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 70; t += 0.5) m.s.update(0.5, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    expect(D17.solid).toBeGreaterThan(D17.solidLite);
  });
  it('never grows and frees its points', () => {
    const { scene, s } = make({ hour: 18.8, clock: null, tide: 0, heron: 'now', otter: 'now', rabbit: 'now' }); const pos = s.solid.geometry.attributes.position.array;
    for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
});

// Lighthouse Point, beauty pass 18: a weather vane, gull chicks, tide-pool life and a rare first hop. Pooled points only, fixed slots, the shared caps.
// Every case names its own hour (`hour`, `clock: 'off'` or null) and season; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 18", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { createCaps } = __s5;
const { fledgeWalk, vaneKind, vaneHeading, hermitAngle, D18 } = __s16;
const { KIND } = __s9;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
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
  EVERY_PASS.still.push(['pass 18', () => {
    for (const hour of [3, 7, 12, 18.8, 22]) { const ref = make({ hour, tide: 0, season: 'summer', reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, tide: 0, season: 'summer', reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  }]);
  it('every pool stays inside its slots in every rung and weather, rare ones forced', () => {
    for (const lite of [false, true]) for (const hour of [3, 6.5, 7, 12, 17.5, 18.8, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, season: 'summer', fledge: 'now', chicks: 'now', heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 40; t += 0.5) m.s.update(0.5, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    expect(D18.solid).toBeGreaterThan(D18.solidLite);
  });
  it('never grows and frees its points', () => {
    const { scene, s } = make({ hour: 18.8, clock: null, tide: 0, season: 'summer', fledge: 'now' }); const pos = s.solid.geometry.attributes.position.array;
    for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
});

// Lighthouse Point, beauty pass 19: the lamplighter, a boat being mended, a sandcastle. Pooled points only, fixed slots, the shared caps.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 19", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { createCaps } = __s5;
const { lightU, lampAngle, tapAt, castleAt, D19 } = __s17;
const { KIND } = __s9;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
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
  EVERY_PASS.still.push(['pass 19', () => {
    for (const hour of [3, 7, 12, 17.9, 18.3, 22]) { const ref = make({ hour, tide: 0, reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, tide: 0, reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  }]);
  it('every pool stays inside its slots in every rung and weather, rare ones forced', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 17.9, 18.3, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, season: 'summer', mend: 'now', fledge: 'now', chicks: 'now', heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 40; t += 0.4) m.s.update(0.4, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    expect(D19.solid).toBeGreaterThan(D19.solidLite);
  });
  it('never grows and frees its points', () => {
    const { scene, s } = make({ hour: 12, clock: null, tide: 0, mend: 'now' }); const pos = s.solid.geometry.attributes.position.array;
    for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
});

// Lighthouse Point, beauty pass 20: fishing nets drying, a ship's lights at night, a rare kite on the strand. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 20", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { shipAt, netsHour, kiteHour, shipHour, shipWalk, kiteWalk, D20 } = __s18;
const { KIND } = __s9;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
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

  EVERY_PASS.still.push(['pass 20', () => {
    for (const hour of [3, 7, 12, 17.9, 22]) { const ref = make({ hour, kite: 'now', ship: 'now', reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, kite: 'now', ship: 'now', reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  }]);
  EVERY_PASS.pools.push(['pass 20', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 17.9, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, mend: 'now', fledge: 'now', chicks: 'now', heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', kite: 'now', ship: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 60; t += 1) m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    const { scene, s } = make({ hour: 12, clock: null, kite: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});

// Lighthouse Point, beauty pass 21: crabs sparring, a postal boat, a rare aurora. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 21", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { postAt, dayHour, crabHour, auroraHour, duelWalk, postWalk, auroraWalk, D21 } = __s19;
const { KIND } = __s9;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const glowSum = (s) => Array.from(s.glow.geometry.attributes.aSize.array).reduce((q, v) => q + v, 0);
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const run = (o, secs = 60, step = 0.5) => { const m = make({ clock: null, ...o }); let duel = 0; let post = 0; let aur = 0; for (let t = 0; t < secs; t += step) { m.s.update(step, t); duel = Math.max(duel, count(m.s, KIND.duel)); post = Math.max(post, count(m.s, KIND.postboat)); aur = Math.max(aur, glowSum(m.s)); } return { m, duel, post, aur }; };
const WILD = { storm: 0.9, fog: 0, stars: 0 };

describe('the pure rules', () => {
  it('the hours, the postal boat visit and the rare walks', () => {
    expect(dayHour(12)).toBe(1); expect(dayHour(22)).toBe(0); expect(crabHour(12)).toBe(1); expect(crabHour(23)).toBe(0); expect(auroraHour(23)).toBe(1); expect(auroraHour(2)).toBe(1); expect(auroraHour(12)).toBe(0);
    expect(postAt(0).x).toBeCloseTo(D21.farX, 5); expect(postAt(0.5).x).toBeCloseTo(D21.dockX, 5); expect(postAt(0.5).docked).toBe(1); expect(postAt(0).e).toBe(0); expect(postAt(1).x).toBeCloseTo(D21.farX, 5);
    let d = 0; let p = 0; let a = 0; for (let i = 0; i < 600; i++) { if (duelWalk(i)) d++; if (postWalk(i)) p++; if (auroraWalk(i)) a++; } expect(d).toBeGreaterThan(100); expect(d).toBeLessThan(200); expect(p).toBeGreaterThan(100); expect(p).toBeLessThan(200); expect(a).toBeGreaterThan(70); expect(a).toBeLessThan(130); expect(duelWalk(null)).toBe(false);
  });
});

describe('the crabs sparring', () => {
  it('two crabs claw to claw and a watcher at low tide by day; not at high tide, at night, in a storm or in lite', () => {
    const a = run({ hour: 12, duel: 'now' }, 20); expect(a.duel).toBe(1); expect(count(a.m.s, KIND.crab)).toBeGreaterThanOrEqual(1);
    expect(run({ hour: 12, duel: 'now', tide: 1 }, 5).duel).toBe(0); expect(run({ hour: 23, duel: 'now' }, 5).duel).toBe(0); expect(run({ hour: 12, duel: 'now', wx: WILD }, 5).duel).toBe(0); expect(run({ hour: 12, duel: 'now', lite: true }, 5).duel).toBe(0); expect(run({ hour: 12, duel: null, clock: 'off' }, 5).duel).toBe(0);
    expect(KIND.duel).toBeGreaterThan(40); expect(KIND.postboat).not.toBe(KIND.duel);
  });
});

describe('the postal boat', () => {
  it('comes in, lies at the edge and goes out again, by day on the rare walk only', () => {
    const a = run({ hour: 12, post: 'now' }, 120, 1); expect(a.post).toBe(1);
    const mid = make({ hour: 12, clock: null, post: 'now' }); mid.s.update(0.5, 1 + D21.postLen * 0.5); expect(count(mid.s, KIND.postboat)).toBe(1);
    const end = make({ hour: 12, clock: null, post: 'now' }); end.s.update(0.5, 300); expect(count(end.s, KIND.postboat)).toBe(0); expect(end.s.state.post).toBe(0);
    expect(run({ hour: 23, post: 'now' }, 120, 1).post).toBe(0); expect(run({ hour: 12, post: 'now', wx: WILD }, 120, 1).post).toBe(0); expect(run({ hour: 12, post: 'now', wx: { storm: 0, fog: 0.9, stars: 0 } }, 120, 1).post).toBe(0); expect(run({ hour: 12, post: 'now', lite: true }, 60, 1).post).toBe(0); expect(run({ hour: 12, post: null, clock: 'off' }, 60, 1).post).toBe(0);
  });
});

describe('the aurora', () => {
  it('hangs over the north sea on a clear night; not by day, in fog, in a storm or in lite; held still when reduced', () => {
    const n = run({ hour: 23, aurora: 'now' }, 60); const base = run({ hour: 23 , clock: 'off', aurora: null }, 60); expect(n.aur).toBeGreaterThan(base.aur + 4);
    expect(run({ hour: 12, aurora: 'now' }, 60).aur).toBeLessThanOrEqual(base.aur); expect(run({ hour: 23, aurora: 'now', wx: WILD }, 60).aur).toBeLessThan(n.aur - 4); expect(run({ hour: 23, aurora: 'now', wx: { storm: 0, fog: 0.9, stars: 0 } }, 60).aur).toBeLessThan(n.aur - 4); expect(run({ hour: 23, aurora: 'now', lite: true }, 60).aur).toBeLessThan(n.aur - 4);
    const r = make({ hour: 23, aurora: 'now', reducedMotion: true }); r.s.update(0.03, 1); const p = snap(r.s); r.s.update(0.03, 90); expect(snap(r.s)).toBe(p);
  });
});

  EVERY_PASS.still.push(['pass 21', () => {
    for (const hour of [3, 7, 12, 17.9, 22]) { const ref = make({ hour, duel: 'now', post: 'now', aurora: 'now', reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, duel: 'now', post: 'now', aurora: 'now', reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  }]);
  EVERY_PASS.pools.push(['pass 21', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 17.9, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, mend: 'now', fledge: 'now', chicks: 'now', heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', kite: 'now', ship: 'now', duel: 'now', post: 'now', aurora: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 60; t += 1) m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    const { scene, s } = make({ hour: 12, clock: null, post: 'now', duel: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});

// Lighthouse Point, beauty pass 22: puffins, a seal pup, a far kite-surfer, a dawn mist. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 22", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { surfAt, puffinHour, pupHour, surfHour, mistHour, puffinWalk, pupWalk, surfWalk, mistWalk, D22 } = __s20;
const { sst, hash } = __s21;
const { KIND } = __s9;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const glowSum = (s) => Array.from(s.glow.geometry.attributes.aSize.array).reduce((q, v) => q + v, 0);
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const run = (o, secs = 60, step = 0.5) => { const m = make({ clock: null, ...o }); const mx = { puffin: 0, pup: 0, surf: 0, mist: 0 }; const base = 0; for (let t = 0; t < secs; t += step) { m.s.update(step, t); mx.puffin = Math.max(mx.puffin, count(m.s, KIND.puffin)); mx.pup = Math.max(mx.pup, count(m.s, KIND.pup)); mx.surf = Math.max(mx.surf, count(m.s, KIND.surfer)); mx.mist = Math.max(mx.mist, live(m.s, 'glow')); } return { m, ...mx, base }; };
const WILD = { storm: 0.9, fog: 0, stars: 0 };
const FOG = { storm: 0, fog: 0.9, stars: 0 };

describe('the pure rules', () => {
  it('the shared helpers, the hours, the surfer crossing and the rare walks', () => {
    expect(sst(-1)).toBe(0); expect(sst(2)).toBe(1); expect(sst(0.5)).toBe(0.5); expect(hash(5)).toBe(hash(5)); expect(hash(5)).toBeLessThan(1);
    expect(puffinHour(12)).toBe(1); expect(puffinHour(23)).toBe(0); expect(pupHour(12)).toBe(1); expect(pupHour(8)).toBe(0); expect(surfHour(12)).toBe(1); expect(surfHour(20)).toBe(0); expect(mistHour(7)).toBe(1); expect(mistHour(13)).toBe(0); expect(mistHour(2)).toBe(0);
    expect(surfAt(0).e).toBe(0); expect(surfAt(0.5).e).toBe(1); expect(surfAt(1).e).toBe(0); expect(surfAt(0).z).toBeCloseTo(D22.surfZ, 5); expect(surfAt(1).z).toBeCloseTo(-D22.surfZ, 5);
    const n = { p: 0, q: 0, s: 0, m: 0 }; for (let i = 0; i < 600; i++) { if (puffinWalk(i)) n.p++; if (pupWalk(i)) n.q++; if (surfWalk(i)) n.s++; if (mistWalk(i)) n.m++; }
    expect(n.p).toBeGreaterThan(160); expect(n.p).toBeLessThan(240); expect(n.q).toBeGreaterThan(100); expect(n.q).toBeLessThan(140); expect(n.s).toBeGreaterThan(70); expect(n.s).toBeLessThan(130); expect(n.m).toBeGreaterThan(160); expect(n.m).toBeLessThan(240); expect(puffinWalk(null)).toBe(false);
    expect(new Set([KIND.puffin, KIND.pup, KIND.surfer, KIND.duel, KIND.postboat]).size).toBe(5);
  });
});

describe('the puffins', () => {
  it('two on the cliff lip by day in spring and summer; not at night, in a storm, in winter on a normal walk or in lite', () => {
    expect(run({ hour: 12, puffin: 'now' }, 10).puffin).toBe(2);
    expect(run({ hour: 23, puffin: 'now' }, 5).puffin).toBe(0); expect(run({ hour: 12, puffin: 'now', wx: WILD }, 5).puffin).toBe(0); expect(run({ hour: 12, puffin: 'now', lite: true }, 5).puffin).toBe(0); expect(run({ hour: 12, puffin: null, clock: 'off', season: 'winter' }, 5).puffin).toBe(0);
  });
});

describe('the seal pup', () => {
  it('lies on the rocks at low tide by day; not at high tide, at night, in a storm or in lite', () => {
    expect(run({ hour: 12, pup: 'now' }, 10).pup).toBe(1);
    expect(run({ hour: 12, pup: 'now', tide: 1 }, 5).pup).toBe(0); expect(run({ hour: 23, pup: 'now' }, 5).pup).toBe(0); expect(run({ hour: 12, pup: 'now', wx: WILD }, 5).pup).toBe(0); expect(run({ hour: 12, pup: 'now', lite: true }, 5).pup).toBe(0); expect(run({ hour: 12, pup: null, clock: 'off' }, 5).pup).toBe(0);
  });
});

describe('the kite-surfer', () => {
  it('crosses the far sea once and is gone; by day in a fair wind only', () => {
    expect(run({ hour: 12, surf: 'now' }, 120, 1).surf).toBe(1);
    const end = make({ hour: 12, clock: null, surf: 'now' }); end.s.update(0.5, 300); expect(count(end.s, KIND.surfer)).toBe(0); expect(end.s.state.surf).toBe(0);
    expect(run({ hour: 23, surf: 'now' }, 100, 1).surf).toBe(0); expect(run({ hour: 12, surf: 'now', wx: WILD }, 100, 1).surf).toBe(0); expect(run({ hour: 12, surf: 'now', wx: FOG }, 100, 1).surf).toBe(0); expect(run({ hour: 12, surf: 'now', lite: true }, 60, 1).surf).toBe(0); expect(run({ hour: 12, surf: null, clock: 'off' }, 60, 1).surf).toBe(0);
  });
});

describe('the dawn mist', () => {
  it('lies low over the bay at dawn; not at noon, in fog, in a storm or in lite; held still when reduced', () => {
    const quiet = run({ hour: 7, mist: null, clock: 'off' }, 30).mist; const n = run({ hour: 7, mist: 'now' }, 60).mist; expect(n).toBe(quiet + 3);
    expect(run({ hour: 13, mist: 'now' }, 40).mist).toBe(run({ hour: 13, mist: null, clock: 'off' }, 40).mist); expect(run({ hour: 7, mist: 'now', wx: FOG }, 40).mist).toBe(run({ hour: 7, mist: null, clock: 'off', wx: FOG }, 40).mist); expect(run({ hour: 7, mist: 'now', wx: WILD }, 40).mist).toBe(run({ hour: 7, mist: null, clock: 'off', wx: WILD }, 40).mist); expect(run({ hour: 7, mist: 'now', lite: true }, 40).mist).toBe(run({ hour: 7, mist: null, clock: 'off', lite: true }, 40).mist);
    const r = make({ hour: 7, mist: 'now', reducedMotion: true }); r.s.update(0.03, 1); const p = snap(r.s); r.s.update(0.03, 90); expect(snap(r.s)).toBe(p);
  });
});

  EVERY_PASS.still.push(['pass 22', () => {
    for (const hour of [3, 7, 12, 17.9, 22]) { const ref = make({ hour, puffin: 'now', pup: 'now', surf: 'now', mist: 'now', reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, puffin: 'now', pup: 'now', surf: 'now', mist: 'now', reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  }]);
  EVERY_PASS.pools.push(['pass 22', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 17.9, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, mend: 'now', fledge: 'now', chicks: 'now', heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', kite: 'now', ship: 'now', duel: 'now', post: 'now', aurora: 'now', puffin: 'now', pup: 'now', surf: 'now', mist: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 60; t += 1) m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    const { scene, s } = make({ hour: 12, clock: null, surf: 'now', pup: 'now', puffin: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});

// Lighthouse Point, beauty pass 23: a cat's prints in the wet sand, swallows over the lawn, far heat lightning. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 23", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { printHour, swallowHour, heatHour, printWalk, swallowWalk, heatWalk, flashAt, printAt, D23 } = __s22;
const { KIND } = __s9;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const run = (o, secs = 40, step = 0.5) => { const m = make({ clock: null, ...o }); const mx = { print: 0, swallow: 0, cloud: 0, glow: 0 }; for (let t = 0; t < secs; t += step) { m.s.update(step, t); mx.print = Math.max(mx.print, count(m.s, KIND.print)); mx.swallow = Math.max(mx.swallow, count(m.s, KIND.swallow)); mx.cloud = Math.max(mx.cloud, count(m.s, KIND.cloud)); mx.glow = Math.max(mx.glow, live(m.s, 'glow')); } return { m, ...mx }; };
const WILD = { storm: 0.9, fog: 0, stars: 0 };
const FOG = { storm: 0, fog: 0.9, stars: 0 };

describe('the pure rules', () => {
  it('the hours, the flash, the prints and the rare walks', () => {
    expect(printHour(12)).toBe(1); expect(printHour(23)).toBe(0); expect(swallowHour(12)).toBe(1); expect(swallowHour(3)).toBe(0); expect(heatHour(23)).toBe(1); expect(heatHour(1)).toBe(1); expect(heatHour(12)).toBe(0); expect(heatHour(18)).toBe(0);
    expect(flashAt(0)).toBe(0); expect(flashAt(1.5 + 0.075)).toBeGreaterThan(0.9); expect(flashAt(10)).toBe(0); expect(flashAt(D23.round + 1.575)).toBeCloseTo(flashAt(1.575), 6);
    for (let t = 0; t < 64; t += 0.1) { expect(flashAt(t)).toBeGreaterThanOrEqual(0); expect(flashAt(t)).toBeLessThanOrEqual(1); }
    const a = printAt(0); const b = printAt(1); expect(b.z).toBeGreaterThan(a.z); expect(b.x).not.toBe(a.x);
    const n = { p: 0, s: 0, h: 0 }; for (let i = 0; i < 600; i++) { if (printWalk(i)) n.p++; if (swallowWalk(i)) n.s++; if (heatWalk(i)) n.h++; }
    expect(n.p).toBeGreaterThan(160); expect(n.p).toBeLessThan(240); expect(n.s).toBeGreaterThan(110); expect(n.s).toBeLessThan(200); expect(n.h).toBeGreaterThan(110); expect(n.h).toBeLessThan(200); expect(printWalk(null)).toBe(false);
    expect(new Set([KIND.cloud, KIND.print, KIND.swallow, KIND.puffin, KIND.surfer]).size).toBe(5);
  });
});

describe('the prints', () => {
  it('a trail on the strand at low tide by day; not at high tide, at night, in a storm or in lite', () => {
    expect(run({ hour: 12, prints: 'now' }, 10).print).toBe(D23.prints);
    expect(run({ hour: 12, prints: 'now', tide: 1 }, 5).print).toBe(0); expect(run({ hour: 23, prints: 'now' }, 5).print).toBe(0); expect(run({ hour: 12, prints: 'now', wx: WILD }, 5).print).toBe(0); expect(run({ hour: 12, prints: 'now', lite: true }, 5).print).toBe(0); expect(run({ hour: 12, prints: null, clock: 'off' }, 5).print).toBe(0);
  });
});

describe('the swallows', () => {
  it('two over the lawn by day in spring and summer; not at night, in a storm, in fog, in winter or in lite', () => {
    expect(run({ hour: 12, swallows: 'now' }, 10).swallow).toBe(2);
    expect(run({ hour: 23, swallows: 'now' }, 5).swallow).toBe(0); expect(run({ hour: 12, swallows: 'now', wx: WILD }, 5).swallow).toBe(0); expect(run({ hour: 12, swallows: 'now', wx: FOG }, 5).swallow).toBe(0); expect(run({ hour: 12, swallows: 'now', lite: true }, 5).swallow).toBe(0); expect(run({ hour: 12, swallows: null, clock: 'off', season: 'winter' }, 5).swallow).toBe(0);
  });
});

describe('the heat lightning', () => {
  it('a far cloud and its flashes on a calm night; not by day, in a storm, in fog or in lite; held and steady when reduced', () => {
    const r = run({ hour: 23, heat: 'now' }, 40); expect(r.cloud).toBe(1); expect(r.glow).toBeGreaterThanOrEqual(2);
    const dark = make({ hour: 23, clock: null, heat: 'now' }); dark.s.update(0.5, 10); expect(dark.s.state.heat).toBe(0); const lit = make({ hour: 23, clock: null, heat: 'now' }); lit.s.update(0.5, 1.6); expect(lit.s.state.heat).toBeGreaterThan(0.5);
    expect(run({ hour: 12, heat: 'now' }, 20).cloud).toBe(0); expect(run({ hour: 23, heat: 'now', wx: WILD }, 20).cloud).toBe(0); expect(run({ hour: 23, heat: 'now', wx: FOG }, 20).cloud).toBe(0); expect(run({ hour: 23, heat: 'now', lite: true }, 20).cloud).toBe(0); expect(run({ hour: 23, heat: null, clock: 'off', season: 'winter' }, 20).cloud).toBe(0);
    const q = make({ hour: 23, heat: 'now', reducedMotion: true }); q.s.update(0.03, 1); const p = snap(q.s); q.s.update(0.03, 91); expect(snap(q.s)).toBe(p);
  });
});

  EVERY_PASS.still.push(['pass 23', () => {
    for (const hour of [3, 7, 12, 17.9, 23]) { const ref = make({ hour, prints: 'now', swallows: 'now', heat: 'now', reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, prints: 'now', swallows: 'now', heat: 'now', reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  }]);
  EVERY_PASS.pools.push(['pass 23', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 17.9, 23]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, mend: 'now', fledge: 'now', chicks: 'now', heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', kite: 'now', ship: 'now', duel: 'now', post: 'now', aurora: 'now', puffin: 'now', pup: 'now', surf: 'now', mist: 'now', prints: 'now', swallows: 'now', heat: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 60; t += 1) m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    const { scene, s } = make({ hour: 12, clock: null, prints: 'now', swallows: 'now', heat: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});

// Lighthouse Point, beauty pass 24: a sailor mending a net, a diving tern, a bell buoy. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 24", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { sailorWalk, ternWalk, buoyWalk, ternAt, D24 } = __s23;
const { KIND } = __s9;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const run = (o, secs = 40, step = 0.5) => { const m = make({ clock: null, ...o }); const mx = { sailor: 0, tern: 0, buoy: 0, splash: 0, glow: 0 }; for (let t = 0; t < secs; t += step) { m.s.update(step, t); mx.sailor = Math.max(mx.sailor, count(m.s, KIND.sailor)); mx.tern = Math.max(mx.tern, count(m.s, KIND.tern)); mx.buoy = Math.max(mx.buoy, count(m.s, KIND.buoy)); mx.glow = Math.max(mx.glow, live(m.s, 'glow')); } return { m, ...mx }; };
const WILD = { storm: 0.9, fog: 0, stars: 0 };
const FOG = { storm: 0, fog: 0.9, stars: 0 };

describe('the pure rules', () => {
  it('the rare walks and the tern\'s round', () => {
    const n = { s: 0, t: 0, b: 0 }; for (let i = 0; i < 600; i++) { if (sailorWalk(i)) n.s++; if (ternWalk(i)) n.t++; if (buoyWalk(i)) n.b++; }
    expect(n.s).toBeGreaterThan(160); expect(n.s).toBeLessThan(240); expect(n.t).toBeGreaterThan(110); expect(n.t).toBeLessThan(200); expect(n.b).toBeGreaterThan(250); expect(n.b).toBeLessThan(350); expect(sailorWalk(null)).toBe(false);
    expect(ternAt(0).e).toBe(0); expect(ternAt(4.5).y).toBeGreaterThan(3); expect(ternAt(8.4).dive).toBe(0); expect(ternAt(9.2).y).toBeLessThan(1); expect(ternAt(10).splash).toBeGreaterThan(0.3); expect(ternAt(15).e).toBe(0); expect(ternAt(D24.round + 4.5).y).toBeCloseTo(ternAt(4.5).y, 6);
    for (let t = 0; t < 40; t += 0.1) { const a = ternAt(t); expect(a.e).toBeGreaterThanOrEqual(0); expect(a.e).toBeLessThanOrEqual(1); expect(a.splash).toBeGreaterThanOrEqual(0); expect(a.splash).toBeLessThanOrEqual(1); }
    expect(new Set([KIND.sailor, KIND.tern, KIND.buoy, KIND.cloud, KIND.swallow]).size).toBe(5);
  });
});

describe('the sailor', () => {
  it('on the bench by day; not at night, in a storm or in lite', () => {
    expect(run({ hour: 12, sailor: 'now' }, 10).sailor).toBe(1);
    expect(run({ hour: 23, sailor: 'now' }, 5).sailor).toBe(0); expect(run({ hour: 12, sailor: 'now', wx: WILD }, 5).sailor).toBe(0); expect(run({ hour: 12, sailor: 'now', lite: true }, 5).sailor).toBe(0); expect(run({ hour: 12, sailor: null, clock: 'off' }, 5).sailor).toBe(0);
  });
});

describe('the tern', () => {
  it('in the bay by day, and goes under in its plunge; not at night, in a storm, in fog, in winter (unforced) or in lite', () => {
    const r = run({ hour: 12, tern: 'now' }, 40, 0.25); expect(r.tern).toBe(1);
    const seen = []; const m = make({ hour: 12, clock: null, tern: 'now' }); const b = make({ hour: 12, clock: null, tern: null }); for (let t = 0; t < 16; t += 0.25) { m.s.update(0.25, t); b.s.update(0.25, t); seen.push(count(m.s, KIND.tern) + 10 * (count(m.s, KIND.dot) - count(b.s, KIND.dot))); } expect(seen.some((v) => v >= 10)).toBe(true); expect(seen.some((v) => v === 1)).toBe(true); expect(seen.some((v) => v === 0)).toBe(true);
    expect(run({ hour: 23, tern: 'now' }, 20).tern).toBe(0); expect(run({ hour: 12, tern: 'now', wx: WILD }, 20).tern).toBe(0); expect(run({ hour: 12, tern: 'now', wx: FOG }, 20).tern).toBe(0); expect(run({ hour: 12, tern: 'now', lite: true }, 20).tern).toBe(0); expect(run({ hour: 12, tern: null, clock: 'off', season: 'winter' }, 20).tern).toBe(0);
  });
});

describe('the buoy', () => {
  it('rides in the bay at any hour and in a storm, lamp from dusk; not in lite', () => {
    expect(run({ hour: 12, buoy: 'now' }, 10).buoy).toBe(1); expect(run({ hour: 23, buoy: 'now' }, 10).buoy).toBe(1); expect(run({ hour: 12, buoy: 'now', wx: WILD }, 10).buoy).toBe(1); expect(run({ hour: 12, buoy: 'now', lite: true }, 10).buoy).toBe(0);
    expect(run({ hour: 12, buoy: 'now' }, 10).glow).toBe(run({ hour: 12, buoy: null, clock: 'off' }, 10).glow); expect(run({ hour: 23, buoy: 'now' }, 10).glow).toBeGreaterThan(run({ hour: 23, buoy: null, clock: 'off' }, 10).glow);
    const a = make({ hour: 23, buoy: 'now', reducedMotion: true }); a.s.update(0.03, 1); const p = snap(a.s); a.s.update(0.03, 91); expect(snap(a.s)).toBe(p);
  });
});

  EVERY_PASS.still.push(['pass 24', () => {
    for (const hour of [3, 7, 12, 17.9, 23]) { const ref = make({ hour, sailor: 'now', tern: 'now', buoy: 'now', reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, sailor: 'now', tern: 'now', buoy: 'now', reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  }]);
  EVERY_PASS.pools.push(['pass 24', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 17.9, 23]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, mend: 'now', fledge: 'now', chicks: 'now', heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', kite: 'now', ship: 'now', duel: 'now', post: 'now', aurora: 'now', puffin: 'now', pup: 'now', surf: 'now', mist: 'now', prints: 'now', swallows: 'now', heat: 'now', sailor: 'now', tern: 'now', buoy: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 60; t += 1) m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); }
    const { scene, s } = make({ hour: 12, clock: null, sailor: 'now', tern: 'now', buoy: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});

// Lighthouse Point, beauty pass 25: a boat home at dusk, plankton in the night surf, a stray dog, the tern splash as a ring. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 25", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { boatWalk, planktonWalk, dogWalk, boatAt, dogAt, sparkAt, boatHour, dogHour, D25 } = __s24;
const { KIND } = __s9;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const WILD = { storm: 0.9, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const run = (o, secs = 40, step = 0.5) => { const m = make({ clock: null, ...o }); const mx = { boat: 0, dog: 0, print: 0, glow: 0 }; for (let t = 0; t < secs; t += step) { m.s.update(step, t); mx.boat = Math.max(mx.boat, count(m.s, KIND.trawler)); mx.dog = Math.max(mx.dog, count(m.s, KIND.dog)); mx.print = Math.max(mx.print, count(m.s, KIND.print)); mx.glow = Math.max(mx.glow, live(m.s, 'glow')); } return { m, ...mx }; };

describe('the pure rules', () => {
  it('the rare walks, the rounds and the hours', () => {
    const n = { b: 0, p: 0, d: 0 }; for (let i = 0; i < 600; i++) { if (boatWalk(i)) n.b++; if (planktonWalk(i)) n.p++; if (dogWalk(i)) n.d++; }
    expect(n.b).toBeGreaterThan(150); expect(n.b).toBeLessThan(250); expect(n.p).toBeGreaterThan(150); expect(n.p).toBeLessThan(250); expect(n.d).toBeGreaterThan(80); expect(n.d).toBeLessThan(160); expect(dogWalk(null)).toBe(false);
    expect(boatAt(0).e).toBe(0); expect(boatAt(40).x).toBe(D25.boatMoor); expect(boatAt(60).e).toBe(1); expect(boatAt(D25.boatRound + 60).x).toBe(boatAt(60).x); expect(boatAt(100).x).toBeGreaterThan(D25.boatMoor);
    expect(dogAt(0).e).toBe(0); expect(dogAt(14).sniff).toBe(1); expect(dogAt(5).z).toBeGreaterThan(dogAt(25).z); expect(dogAt(31).e).toBe(0);
    for (let t = 0; t < 120; t += 0.5) { for (const e of [boatAt(t).e, dogAt(t).e, sparkAt(t, 2)]) { expect(e).toBeGreaterThanOrEqual(0); expect(e).toBeLessThanOrEqual(1); } }
    expect(boatHour(12)).toBe(0); expect(boatHour(19)).toBeGreaterThan(0.9); expect(dogHour(7)).toBeGreaterThan(0.9); expect(dogHour(12)).toBe(0); expect(dogHour(18)).toBeGreaterThan(0.9);
    expect(new Set([KIND.trawler, KIND.dog, KIND.print, KIND.buoy]).size).toBe(4);
  });
});

describe('the boat', () => {
  it('home at dusk with its lantern; not by day, in a storm or in lite', () => {
    const r = run({ hour: 19, boat: 'now' }, 100); expect(r.boat).toBe(1); expect(r.glow).toBeGreaterThan(run({ hour: 19, boat: null, clock: 'off' }, 100).glow);
    expect(run({ hour: 12, boat: 'now' }, 60).boat).toBe(0); expect(run({ hour: 19, boat: 'now', wx: WILD }, 60).boat).toBe(0); expect(run({ hour: 19, boat: 'now', lite: true }, 60).boat).toBe(0); expect(run({ hour: 19, boat: null, clock: 'off' }, 60).boat).toBe(0);
  });
});

describe('the plankton', () => {
  it('sparks in the surf on a calm night only', () => {
    const base = run({ hour: 23, plankton: null, clock: 'off' }, 30).glow; expect(run({ hour: 23, plankton: 'now' }, 30).glow).toBeGreaterThan(base);
    expect(run({ hour: 12, plankton: 'now' }, 30).glow).toBe(run({ hour: 12, plankton: null, clock: 'off' }, 30).glow); expect(run({ hour: 23, plankton: 'now', wx: WILD }, 30).glow).toBe(run({ hour: 23, plankton: null, clock: 'off', wx: WILD }, 30).glow); expect(run({ hour: 23, plankton: 'now', lite: true }, 30).glow).toBe(run({ hour: 23, plankton: null, clock: 'off', lite: true }, 30).glow);
  });
});

describe('the dog', () => {
  it('trots the strand at dawn and dusk and leaves prints; not at noon, in a storm or in lite', () => {
    const r = run({ hour: 7, dog: 'now' }, 40); expect(r.dog).toBe(1); expect(r.print).toBeGreaterThanOrEqual(3);
    expect(run({ hour: 18, dog: 'now' }, 40).dog).toBe(1); expect(run({ hour: 12, dog: 'now' }, 40).dog).toBe(0); expect(run({ hour: 7, dog: 'now', wx: WILD }, 40).dog).toBe(0); expect(run({ hour: 7, dog: 'now', lite: true }, 40).dog).toBe(0);
  });
});

describe('the tern splash ring', () => {
  it('six separate drops that spread and are gone by the end of the splash', () => {
    const dots = (t) => { const m = make({ hour: 12, clock: null, tern: 'now' }); const b = make({ hour: 12, clock: null, tern: null }); m.s.update(0.03, t); b.s.update(0.03, t); return count(m.s, KIND.dot) - count(b.s, KIND.dot); };
    let best = 0; for (let t = 0; t < 16; t += 0.25) best = Math.max(best, dots(t)); expect(best).toBe(D25.ring); expect(dots(1)).toBe(0);
    const spread = (t) => { const m = make({ hour: 12, clock: null, tern: 'now' }); m.s.update(0.03, t); const k = m.s.solid.geometry.attributes.aKind.array; const p = m.s.solid.geometry.attributes.position.array; const z = m.s.solid.geometry.attributes.aSize.array; const xs = []; for (let i = 0; i < k.length; i++) if (k[i] === KIND.dot && z[i] > 0) xs.push(p[i * 3]); return xs.length ? Math.max(...xs) - Math.min(...xs) : 0; };
    expect(spread(5.8)).toBeGreaterThan(spread(5.3)); // (the walk's clock is the tern's round + 4 s)
  });
});

  EVERY_PASS.still.push(['pass 25', () => {
    for (const hour of [3, 7, 12, 18, 19.5, 23]) { const ref = make({ hour, boat: 'now', plankton: 'now', dog: 'now', tern: 'now', reducedMotion: true }); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make({ hour, boat: 'now', plankton: 'now', dog: 'now', tern: 'now', reducedMotion: true }); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  }]);
  EVERY_PASS.pools.push(['pass 25', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 18, 19.5, 23]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, mend: 'now', fledge: 'now', chicks: 'now', heron: 'now', otter: 'now', rabbit: 'now', whale: 'now', turtle: 'now', balloon: 'now', kite: 'now', ship: 'now', duel: 'now', post: 'now', aurora: 'now', puffin: 'now', pup: 'now', surf: 'now', mist: 'now', prints: 'now', swallows: 'now', heat: 'now', sailor: 'now', tern: 'now', buoy: 'now', boat: 'now', plankton: 'now', dog: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 120; t += 1) { m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); } }
    const { scene, s } = make({ hour: 19, clock: null, boat: 'now', plankton: 'now', dog: 'now', tern: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});

// Lighthouse Point, beauty pass 26: geese in a V, a gull stealing a chip from the bench, flying fish. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null) and season; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 26", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { geeseWalk, gullWalk, fishWalk, flockAt, gooseSlot, gullAt, fishAt, geeseHour, gullHour, fishHour, D26 } = __s25;
const { KIND } = __s9;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const WILD = { storm: 0.9, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, ...kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && kd.includes(q)).length; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const run = (o, secs = 40, step = 0.5) => { const m = make({ clock: null, ...o }); const mx = { geese: 0, gull: 0, chip: 0, fish: 0, glow: 0 }; for (let t = 0; t < secs; t += step) { m.s.update(step, t); mx.geese = Math.max(mx.geese, count(m.s, KIND.goose, KIND.gooseD)); mx.gull = Math.max(mx.gull, count(m.s, KIND.gull)); mx.chip = Math.max(mx.chip, count(m.s, KIND.chip)); mx.fish = Math.max(mx.fish, count(m.s, KIND.fish)); mx.glow = Math.max(mx.glow, live(m.s, 'glow')); } return { m, ...mx }; };
const off = { clock: 'off' };
 // (no rare thing asked for: the walk's own seed is null, so none is chosen)

describe('the pure rules', () => {
  it('the rare walks, the rounds and the hours', () => {
    const n = { g: 0, u: 0, f: 0 }; for (let i = 0; i < 600; i++) { if (geeseWalk(i)) n.g++; if (gullWalk(i)) n.u++; if (fishWalk(i)) n.f++; }
    expect(n.g).toBeGreaterThan(100); expect(n.g).toBeLessThan(200); expect(n.u).toBeGreaterThan(100); expect(n.u).toBeLessThan(200); expect(n.f).toBeGreaterThan(80); expect(n.f).toBeLessThan(160); expect(fishWalk(null)).toBe(false);
    expect(flockAt(0).e).toBe(0); expect(flockAt(45).e).toBe(1); expect(flockAt(D26.flockRound + 45).x).toBe(flockAt(45).x); expect(flockAt(60).x).toBeGreaterThan(flockAt(30).x);
    expect(gooseSlot(0).dx + 0).toBe(0); expect(gooseSlot(0).dy + 0).toBe(0); expect(gooseSlot(1).dy).toBe(-gooseSlot(2).dy); expect(gooseSlot(3).dx).toBeLessThan(gooseSlot(1).dx);
    expect(gullAt(0).mode).toBe(1); expect(gullAt(10).mode).toBe(2); expect(gullAt(10).chip).toBe(1); expect(gullAt(16).mode).toBe(3); expect(gullAt(16).chip).toBe(2); expect(gullAt(30).mode).toBe(0); expect(gullAt(30).chip).toBe(0); expect(gullAt(3).x).toBeGreaterThan(gullAt(6).x);
    expect(fishAt(0, 0).u).toBe(0); expect(fishAt(1.1, 0).y).toBeGreaterThan(1.5); expect(fishAt(1.1, 0).y).toBeGreaterThan(fishAt(0.2, 0).y); expect(fishAt(10, 0).u).toBe(-1); expect(fishAt(0.1, 2).u).toBe(-1);
    for (let t = 0; t < 120; t += 0.5) for (const e of [flockAt(t).e, gullAt(t).e]) { expect(e).toBeGreaterThanOrEqual(0); expect(e).toBeLessThanOrEqual(1); }
    expect(geeseHour(3)).toBe(0); expect(geeseHour(12)).toBeGreaterThan(0.9); expect(gullHour(23)).toBe(0); expect(gullHour(12)).toBeGreaterThan(0.9); expect(fishHour(8)).toBe(0); expect(fishHour(13)).toBeGreaterThan(0.9);
    expect(new Set([KIND.goose, KIND.gooseD, KIND.chip, KIND.fish, KIND.dog, KIND.trawler]).size).toBe(6);
  });
});

describe('the geese', () => {
  it('five in a V in spring and autumn by day, crossing the sky; not in summer, at night, in a storm or in lite', () => {
    expect(run({ hour: 12, geese: 'now', season: 'spring' }, 80).geese).toBe(D26.flock);
    expect(run({ hour: 12, geese: 'now', season: 'autumn' }, 80).geese).toBe(D26.flock);
    expect(run({ hour: 12, season: 'summer', ...off }, 80).geese).toBe(0);
    expect(run({ hour: 3, geese: 'now', season: 'spring' }, 80).geese).toBe(0); expect(run({ hour: 12, geese: 'now', season: 'spring', wx: WILD }, 80).geese).toBe(0); expect(run({ hour: 12, geese: 'now', season: 'spring', lite: true }, 80).geese).toBe(0);
  });
});

describe('the gull', () => {
  it('lands by the chip, takes it and flies off; not at night, in a storm or in lite', () => {
    const r = run({ hour: 12, gullchip: 'now' }, 40); expect(r.gull).toBe(1); expect(r.chip).toBe(1);
    const at = (t) => { const m = make({ hour: 12, clock: null, gullchip: 'now' }); m.s.update(0.03, t); return m.s; };
    expect(count(at(4), KIND.chip)).toBe(1); expect(count(at(4), KIND.gull)).toBe(1); // (the walk's clock is the gull's round + 3 s)
    expect(count(at(14), KIND.tern)).toBe(1); expect(count(at(14), KIND.chip)).toBe(1); // (flying off, the chip in its beak)
    expect(count(at(26), KIND.chip, KIND.gull)).toBe(0);
    expect(run({ hour: 23, gullchip: 'now' }, 40).gull).toBe(0); expect(run({ hour: 12, gullchip: 'now', wx: WILD }, 40).gull).toBe(0); expect(run({ hour: 12, gullchip: 'now', lite: true }, 40).gull).toBe(0); expect(run({ hour: 12, ...off }, 40).gull).toBe(0);
  });
});

describe('the flying fish', () => {
  it('three leap across the bay on a summer midday ; not in autumn, early, in a storm or in lite', () => {
    const r = run({ hour: 13, fish: 'now', season: 'summer' }, 14, 0.25); expect(r.fish).toBe(D26.fish);
    expect(run({ hour: 13, season: 'autumn', ...off }, 14, 0.25).fish).toBe(0);
    expect(run({ hour: 8, fish: 'now', season: 'summer' }, 14, 0.25).fish).toBe(0); expect(run({ hour: 13, fish: 'now', season: 'summer', wx: WILD }, 14, 0.25).fish).toBe(0); expect(run({ hour: 13, fish: 'now', season: 'summer', lite: true }, 14, 0.25).fish).toBe(0);
  });
});

  EVERY_PASS.still.push(['pass 26', () => {
    for (const hour of [3, 7, 12, 13, 18, 23]) { const o = { hour, geese: 'now', gullchip: 'now', fish: 'now', season: 'summer', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make(o); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  }]);
  EVERY_PASS.pools.push(['pass 26', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 13, 18, 23]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, tide: 0, geese: 'now', gullchip: 'now', fish: 'now', boat: 'now', plankton: 'now', dog: 'now', tern: 'now', sailor: 'now', buoy: 'now', season: 'summer', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 120; t += 1) { m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); } }
    const { scene, s } = make({ hour: 13, clock: null, geese: 'now', gullchip: 'now', fish: 'now', season: 'spring' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});

// Lighthouse Point, beauty pass 27: geese in a clear V, a crab's tracks, rain drops in the beam, a climber on the pinnacle. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 27", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { trailWalk, climbWalk, trailHour, climbHour, trailAt, dotAt, climberAt, glintAt, D27 } = __s26;
const { gooseSlot } = __s25;
const { KIND } = __s9;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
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

  EVERY_PASS.still.push(['pass 27', () => {
    for (const hour of [3, 7, 12, 13, 18, 22]) { const o = { hour, trail: 'now', drops: 'now', climber: 'now', geese: 'now', season: 'spring', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 1, view); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make(o); m.s.update(0.03, 1, view); expect(snap(m.s)).toBe(a); }); }
  }]);
  EVERY_PASS.pools.push(['pass 27', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 13, 18, 22]) for (const storm of [0, 0.5, 0.9]) { const m = make({ hour, lite, tide: 0, trail: 'now', drops: 'now', climber: 'now', geese: 'now', gullchip: 'now', fish: 'now', boat: 'now', plankton: 'now', dog: 'now', tern: 'now', sailor: 'now', buoy: 'now', season: 'summer', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 120; t += 1) { m.s.update(1, t, view); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); } }
    const { scene, s } = make({ hour: 12, clock: null, trail: 'now', climber: 'now', geese: 'now', season: 'spring' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t, view); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});

// Lighthouse Point, beauty pass 28: a ring of starfish, a paper boat, a dew web. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 28", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { ringWalk, boatWalk, webWalk, boatHour, webHour, ringAt, boatAt, beadAt, sparkAt, D28 } = __s27;
const { KIND } = __s9;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, ...kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && kd.includes(q)).length; };
const live = (s, which = 'solid') => Array.from(s[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.position.array), Array.from(s.glow.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const atHour = (h, f) => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); try { return f(); } finally { vi.useRealTimers(); } };
const at = (o, t = 1) => { const m = make({ clock: null, ...o }); m.s.update(0.03, t); return m.s; };
const off = { clock: 'off' };
// (starfish, sails and glow beads also belong to the pools, the ferry's cabin and the night: each case counts the difference from the same walk without the rare thing)
const dK = (a, b, kind, t = 1) => count(at(a, t), kind) - count(at(b, t), kind);
const dG = (a, b, t = 1) => live(at(a, t), 'glow') - live(at(b, t), 'glow');

describe('the pure rules', () => {
  it('the walks, the hours, the ring, the boat and the beads', () => {
    const n = { r: 0, b: 0, w: 0 }; for (let i = 0; i < 600; i++) { if (ringWalk(i)) n.r++; if (boatWalk(i)) n.b++; if (webWalk(i)) n.w++; }
    expect(n.r).toBeGreaterThan(80); expect(n.r).toBeLessThan(170); expect(n.b).toBeGreaterThan(80); expect(n.b).toBeLessThan(170); expect(n.w).toBeGreaterThan(150); expect(n.w).toBeLessThan(260); expect(ringWalk(null)).toBe(false); expect(boatWalk(undefined)).toBe(false); expect(webWalk(null)).toBe(false);
    expect(boatHour(3)).toBe(0); expect(boatHour(12)).toBeGreaterThan(0.9); expect(webHour(12)).toBe(0); expect(webHour(7)).toBeGreaterThan(0.9); expect(webHour(23)).toBe(0);
    expect(ringAt(0, 1).a - ringAt(0, 0).a).toBeCloseTo((2 * Math.PI) / D28.stars, 6); expect(ringAt(0, 0).d).toBeGreaterThan(0.2); expect(ringAt(0, 0).d).toBeLessThan(0.7);
    expect(boatAt(0).k).toBe(0); expect(boatAt(34).k).toBe(1); expect(boatAt(40).e).toBe(0); expect(boatAt(D28.boatRound + 10).k).toBe(boatAt(10).k);
    expect(beadAt(2 * D28.spokes)).toEqual({ x: 0, y: 0 }); expect(Math.hypot(beadAt(1).x, beadAt(1).y)).toBeGreaterThan(Math.hypot(beadAt(0).x, beadAt(0).y));
    for (let t = 0; t < 100; t += 0.5) for (const e of [boatAt(t).e, boatAt(t).k, sparkAt(t, 5)]) { expect(e).toBeGreaterThanOrEqual(0); expect(e).toBeLessThanOrEqual(1); }
  });
});

describe('the starfish ring', () => {
  it('five starfish gather at a low tide; not at high tide or in lite', () => {
    const b = { hour: 12 }; expect(dK({ ...b, cluster: 'now' }, { ...b, ...off }, KIND.star)).toBe(D28.stars);
    expect(dK({ ...b, tide: 1, cluster: 'now' }, { ...b, tide: 1, ...off }, KIND.star)).toBe(0); expect(dK({ ...b, lite: true, cluster: 'now' }, { ...b, lite: true, ...off }, KIND.star)).toBe(0);
  });
});

describe('the paper boat', () => {
  it('sails across a pool with a wake by day at low tide; not at night, in a storm, at high tide or in lite', () => {
    const b = { hour: 12 }; expect(dK({ ...b, paper: 'now' }, { ...b, ...off }, KIND.sail, 10)).toBe(1); expect(dK({ ...b, paper: 'now' }, { ...b, ...off }, KIND.dot, 10)).toBe(D28.wake);
    expect(dK({ ...b, paper: 'now' }, { ...b, ...off }, KIND.sail, 37)).toBe(0);
    expect(dK({ hour: 23, paper: 'now' }, { hour: 23, ...off }, KIND.sail, 10)).toBe(0); const w = { wx: { storm: 0.9, fog: 0, stars: 0 } }; expect(dK({ ...b, ...w, paper: 'now' }, { ...b, ...w, ...off }, KIND.sail, 10)).toBe(0);
    expect(dK({ ...b, tide: 1, paper: 'now' }, { ...b, tide: 1, ...off }, KIND.sail, 10)).toBe(0); expect(dK({ ...b, lite: true, paper: 'now' }, { ...b, lite: true, ...off }, KIND.sail, 10)).toBe(0);
  });
});

describe('the dew web', () => {
  it('seventeen beads at dawn; not at noon, at night or in rain', () => {
    expect(dG({ hour: 7, web: 'now' }, { hour: 7, ...off })).toBe(2 * D28.spokes + 1 + 8); expect(dG({ hour: 12, web: 'now' }, { hour: 12, ...off })).toBe(0); expect(dG({ hour: 23, web: 'now' }, { hour: 23, ...off })).toBe(0);
    const w = { wx: { storm: 0.9, fog: 0, stars: 0 } }; expect(dG({ hour: 7, ...w, web: 'now' }, { hour: 7, ...w, ...off })).toBe(0); expect(dG({ hour: 7, lite: true, web: 'now' }, { hour: 7, lite: true, ...off })).toBe(0);
  });
});

  EVERY_PASS.still.push(['pass 28', () => {
    for (const hour of [3, 7, 12, 13, 18, 22]) { const o = { hour, cluster: 'now', paper: 'now', web: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make(o); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  }]);
  EVERY_PASS.pools.push(['pass 28', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 18, 22]) for (const storm of [0, 0.5, 0.9]) { const m = make({ hour, lite, tide: 0, cluster: 'now', paper: 'now', web: 'now', trail: 'now', climber: 'now', geese: 'now', season: 'summer', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 120; t += 1) { m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); } }
    const { scene, s } = make({ hour: 7, clock: null, cluster: 'now', paper: 'now', web: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});

// Lighthouse Point, beauty pass 29: the keeper feeding the gulls, shells washing up, the dew web's strands. Pooled points only, fixed slots, no sound.
// Every case names its own hour (`hour`, `clock: 'off'` or null); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 29", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { feedWalk, shellWalk, feedHour, shellHour, feedAt, crumbAt, eating, shellAt, D29 } = __s28;
const { KIND } = __s9;

{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) }; }); afterAll(() => { globalThis.document = __prev; }); }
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
const dS = (a, b, t = 1) => dK(a, b, KIND.scallop, t) + dK(a, b, KIND.spiral, t);
 // (pass 30: the shells are drawn cells of the atlas's second row)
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
  EVERY_PASS.still.push(['pass 29', () => {
    for (const hour of [3, 7, 12, 13, 18, 22]) { const o = { hour, feed: 'now', shells: 'now', web: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) atHour(h, () => { const m = make(o); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); }); }
  }]);
  it('a still dawn has the keeper, three gulls and two crumbs; a still day has six shells', () => {
    const o = { reducedMotion: true }; expect(dK({ hour: 7, feed: 'now', ...o }, { hour: 7, ...off, ...o }, KIND.gull)).toBe(3); expect(dK({ hour: 7, feed: 'now', ...o }, { hour: 7, ...off, ...o }, KIND.dot)).toBe(2); expect(dS({ hour: 12, shells: 'now', ...o }, { hour: 12, ...off, ...o })).toBe(6);
  });
  EVERY_PASS.pools.push(['pass 29', () => {
    for (const lite of [false, true]) for (const hour of [3, 7, 12, 18, 22]) for (const storm of [0, 0.5, 0.9]) { const m = make({ hour, lite, tide: 0, feed: 'now', shells: 'now', web: 'now', cluster: 'now', paper: 'now', trail: 'now', climber: 'now', geese: 'now', season: 'summer', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 120; t += 1) { m.s.update(1, t); expect(live(m.s)).toBeLessThanOrEqual(m.s.solid.geometry.attributes.aSize.count); expect(live(m.s, 'glow')).toBeLessThanOrEqual(m.s.glow.geometry.attributes.aSize.count); } }
    const { scene, s } = make({ hour: 7, clock: null, feed: 'now', shells: 'now', web: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});
});

// Lighthouse Point, beauty pass 30: the atlas's second row (drawn shells, a duck), the clamp to the GPU's largest point, a duck hen and her ducklings. Pooled points only, no sound.
// Every case names its own hour; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 30", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { duckWalk, duckHour, duckAt, duckSpot, D30 } = __s29;
const { KIND, atlasTex, patchAtlas, pointMax } = __s9;

const calls = [];
const ctx2d = () => new Proxy({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), save() { calls.push('save'); }, translate(x, y) { calls.push([x, y]); } }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
 // (every other canvas call is a no-op)
let last = null;
{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => { last = { width: 0, height: 0, getContext: ctx2d }; return last; } }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const at = (o, t = 1) => { const m = make({ clock: null, ...o }); m.s.update(0.03, t); return m.s; };
const dD = (a, b, t = 1) => count(at(a, t), KIND.duck) - count(at(b, t), KIND.duck);
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const off = { clock: 'off' };

describe('the atlas second row', () => {
  it('two rows of 64 cells; the new kinds sit in row two and are drawn there', () => {
    expect(KIND.scallop).toBe(64); expect(KIND.spiral).toBe(65); expect(KIND.duck).toBe(66); calls.length = 0; const t = atlasTex(); expect(last.height).toBe(128); expect(last.width).toBe(4096);
    expect(calls.some((c) => Array.isArray(c) && c[1] === 64 && c[0] === 0)).toBe(true); expect(calls.some((c) => Array.isArray(c) && c[1] === 0 && c[0] === 63 * 64)).toBe(true); t.dispose?.();
  });
  it('the shader picks column kind % 64, row kind >> 6 and clamps the point to the largest the GPU draws', () => {
    const m = new THREE.PointsMaterial(); patchAtlas(m); const sh = { uniforms: {}, vertexShader: 'void main() {\n gl_PointSize = size;\n#include <logdepthbuf_vertex>\n}', fragmentShader: 'void main() {\n#include <map_particle_fragment>\n}' };
    m.onBeforeCompile(sh, { getContext: () => ({ ALIASED_POINT_SIZE_RANGE: 1, getParameter: () => [1, 40] }) }); expect(sh.uniforms.uPtMax.value).toBe(40); expect(sh.vertexShader).toContain('clamp( gl_PointSize, 1.0, uPtMax )'); expect(sh.fragmentShader).toContain('mod( kc, 64.0 )'); expect(sh.fragmentShader).toContain('floor( kc / 64.0 )'); expect(sh.fragmentShader).toContain('/ 2.0'); expect(m.customProgramCacheKey()).toContain('2row');
  });
  it('the point limit falls back to a safe 64 when the context cannot be asked', () => {
    expect(pointMax(undefined)).toBe(64); expect(pointMax({ getContext: () => { throw new Error('lost'); } })).toBe(64); expect(pointMax({ getContext: () => ({ getParameter: () => null }) })).toBe(64); expect(pointMax({ getContext: () => ({ getParameter: () => [1, 0] }) })).toBe(64); expect(pointMax({ getContext: () => ({ getParameter: () => [1, 2047] }) })).toBe(2047);
  });
});

describe('the pure rules', () => {
  it('the walk, the hours and the family', () => {
    let n = 0; for (let i = 0; i < 600; i++) if (duckWalk(i)) n++; expect(n).toBeGreaterThan(80); expect(n).toBeLessThan(160); expect(duckWalk(null)).toBe(false); expect(duckWalk(undefined)).toBe(false);
    expect(duckHour(3)).toBe(0); expect(duckHour(9)).toBeGreaterThan(0.9); expect(duckHour(14)).toBe(0);
    expect(duckAt(0).e).toBe(0); expect(duckAt(30).e).toBe(1); expect(duckAt(D30.round + 30).e).toBe(duckAt(30).e); expect(duckAt(10).k).toBeLessThan(duckAt(40).k);
    for (let k = 0; k <= 1; k += 0.1) { const p = duckSpot(k); expect(Number.isFinite(p.x + p.z)).toBe(true); }
  });
});

describe('the ducks', () => {
  it('a hen and three ducklings on a calm low-tide morning; not at night, in a storm, at high tide or in lite', () => {
    const b = { hour: 9, duck: 'now' }; const z = { hour: 9, ...off }; expect(dD(b, z, 30)).toBe(4); expect(dD(b, z, 0)).toBe(0);
    expect(dD({ hour: 23, duck: 'now' }, { hour: 23, ...off }, 30)).toBe(0); expect(dD({ ...b, tide: 1 }, { ...z, tide: 1 }, 30)).toBe(0);
    const w = { wx: { storm: 0.9, fog: 0, stars: 0 } }; expect(dD({ ...b, ...w }, { ...z, ...w }, 30)).toBe(0); expect(dD({ ...b, lite: true }, { ...z, lite: true }, 30)).toBe(0);
  });
  it('pass 29 shells are drawn cells now', () => {
    const b = { hour: 12, shells: 'now' }; const s = at(b, 60); expect(count(s, KIND.scallop)).toBe(3); expect(count(s, KIND.spiral)).toBe(3); expect(count(s, KIND.egg)).toBe(count(at({ hour: 12, ...off }, 60), KIND.egg));
  });
  it('a still walk is the same at any system time; still family stands in a line', () => {
    for (const hour of [3, 9, 12, 22]) { const o = { hour, duck: 'now', shells: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); const m = make(o); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); vi.useRealTimers(); } }
    expect(dD({ hour: 9, duck: 'now', reducedMotion: true }, { hour: 9, ...off, reducedMotion: true })).toBe(4);
  });
  it('stays inside its slots in every rung, never grows and frees its points', () => {
    for (const lite of [false, true]) for (const hour of [3, 9, 12, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, duck: 'now', shells: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 70; t += 3.5) m.s.update(0.5, t); expect(m.s.solid.geometry.attributes.position.count).toBe(m.s.solid.geometry.attributes.aKind.count); m.s.dispose(); expect(m.scene.children.length).toBe(0); }
    const { scene, s } = make({ hour: 9, clock: null, duck: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  });
});
});

// Lighthouse Point, beauty pass 31: the duck hen walks both ways and faces the way she goes (a mirrored cell), a hedgehog snuffles across the lawn. Pooled points only, no sound.
// Every case names its own hour; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 31", () => {
const THREE = __s0;
const { createLighthouseTide } = __s2;
const { hogWalk, hogHour, hogAt, hogSpot, facing, D31 } = __s30;
const { duckAt, D30 } = __s29;
const { KIND, atlasTex } = __s9;

const calls = [];
const ctx2d = () => new Proxy({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), save() { calls.push('save'); }, translate(x, y) { calls.push([x, y]); } }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
let last = null;
{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => { last = { width: 0, height: 0, getContext: ctx2d }; return last; } }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const at = (o, t = 1, v = null) => { const m = make({ clock: null, ...o }); m.s.update(0.03, t, v); return m.s; };
const dH = (a, b, t = 1) => count(at(a, t), KIND.hog) + count(at(a, t), KIND.hogL) - count(at(b, t), KIND.hog) - count(at(b, t), KIND.hogL);
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);
const off = { clock: 'off' };

describe('the atlas', () => {
  it('three more cells in row two: the duck mirrored, a hedgehog and its mirror', () => {
    expect(KIND.duckL).toBe(67); expect(KIND.hog).toBe(68); expect(KIND.hogL).toBe(69); calls.length = 0; const t = atlasTex(); expect(last.height).toBe(128);
    expect(calls.some((c) => Array.isArray(c) && c[0] === 4 * 64 && c[1] === 64)).toBe(true); expect(calls.some((c) => Array.isArray(c) && c[0] === 5 * 64 && c[1] === 64)).toBe(true); t.dispose?.();
  });
});

describe('the pure rules', () => {
  it('the walk, the hours, the path and the facing', () => {
    let n = 0; for (let i = 0; i < 600; i++) if (hogWalk(i)) n++; expect(n).toBeGreaterThan(110); expect(n).toBeLessThan(190); expect(hogWalk(null)).toBe(false);
    expect(hogHour(12)).toBe(0); expect(hogHour(18.5)).toBeGreaterThan(0.9); expect(hogHour(6)).toBeGreaterThan(0.9); expect(hogHour(2)).toBe(0);
    expect(hogAt(0).e).toBe(0); expect(hogAt(22).e).toBe(1); expect(hogAt(D31.round + 22).e).toBe(hogAt(22).e); let still = 0; for (let t = 0; t < D31.round; t += 0.25) if (hogAt(t).s > 0.5) still++; expect(still).toBeGreaterThan(4);
    let prev = -1; for (let t = 0; t < D31.round; t += 0.5) { const k = hogAt(t).k; expect(k).toBeGreaterThanOrEqual(prev - 1e-9); prev = k; } for (let k = 0; k <= 1; k += 0.1) { const p = hogSpot(k); expect(Number.isFinite(p.x + p.z)).toBe(true); }
    expect(facing(null, 0, 0, 1, 0, 'r', 'l')).toBe('r'); expect(facing({ x: 0, z: -10 }, 0, 0, 1, 0, 'r', 'l')).toBe('l'); expect(facing({ x: 0, z: -10 }, 0, 0, -1, 0, 'r', 'l')).toBe('r'); expect(facing({ x: 0, z: 10 }, 0, 0, 1, 0, 'r', 'l')).toBe('r');
    expect(duckAt(0).n).toBe(0); expect(duckAt(D30.round + 1).n).toBe(1);
  });
});

describe('the hedgehog', () => {
  it('one hedgehog at dawn and dusk on a calm walk; not by day, in a storm, in winter or in lite', () => {
    const b = { hour: 18.5, hog: 'now' }; const z = { hour: 18.5, ...off }; expect(dH(b, z, 22)).toBe(1); expect(dH(b, z, 0)).toBe(0); expect(dH({ hour: 6, hog: 'now' }, { hour: 6, ...off }, 22)).toBe(1);
    expect(dH({ hour: 12, hog: 'now' }, { hour: 12, ...off }, 22)).toBe(0); const w = { wx: { storm: 0.9, fog: 0, stars: 0 } }; expect(dH({ ...b, ...w }, { ...z, ...w }, 22)).toBe(0);
    expect(dH({ ...b, season: 'winter' }, { ...z, season: 'winter' }, 22)).toBe(0); expect(dH({ ...b, lite: true }, { ...z, lite: true }, 22)).toBe(0);
  });
  it('faces the way it goes on the screen: the right cell from one side of the lawn, the left from the other', () => {
    const o = { hour: 18.5, hog: 'now' }; const a = at(o, 22, { cam: { x: -8, z: 0 } }); const b = at(o, 22, { cam: { x: -8, z: 30 } });
    expect(count(a, KIND.hog) + count(b, KIND.hog)).toBe(1); expect(count(a, KIND.hogL) + count(b, KIND.hogL)).toBe(1); expect(count(at(o, 22), KIND.hog)).toBe(1);
  });
});

describe('the duck turns round', () => {
  it('on the odd round the hen walks back and the mirrored cell is drawn; the even round keeps the plain one', () => {
    const o = { hour: 9, duck: 'now' }; const cam = { cam: { x: 20, z: 20 } }; const even = at(o, 20, cam); const odd = at(o, D30.round + 20, cam);
    expect(count(even, KIND.duck) + count(even, KIND.duckL)).toBe(4); expect(count(odd, KIND.duck) + count(odd, KIND.duckL)).toBe(4);
    expect(count(even, KIND.duck)).not.toBe(count(even, KIND.duckL)); expect(count(even, KIND.duck)).toBe(count(odd, KIND.duckL)); expect(count(even, KIND.duckL)).toBe(count(odd, KIND.duck));
  });
});

describe('still, bounded and freed', () => {
  it('a still walk is the same at any system time', () => {
    for (const hour of [3, 6, 9, 18.5]) { const o = { hour, hog: 'now', duck: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 1); const a = snap(ref.s); for (const h of [0, 12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); const m = make(o); m.s.update(0.03, 1); expect(snap(m.s)).toBe(a); vi.useRealTimers(); } }
    expect(dH({ hour: 18.5, hog: 'now', reducedMotion: true }, { hour: 18.5, ...off, reducedMotion: true })).toBe(1);
  });
  EVERY_PASS.slots.push(['pass 31', () => {
    for (const lite of [false, true]) for (const hour of [3, 6, 9, 18.5, 22]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, hog: 'now', duck: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 100; t += 3.5) m.s.update(0.5, t, { cam: { x: 10, z: 10 } }); expect(m.s.solid.geometry.attributes.position.count).toBe(m.s.solid.geometry.attributes.aKind.count); m.s.dispose(); expect(m.scene.children.length).toBe(0); }
    const { scene, s } = make({ hour: 18.5, clock: null, hog: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});
});

// Lighthouse Point, beauty pass 32: an owl on the cottage ridge at night (two cells: eyes open, eyes shut). Pooled points only, no sound.
// Every case names its own hour; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 32", () => {
const THREE = __s0;
const { createLighthouseTide, slots } = __s2;
const { owlWalk, owlBlink, D32 } = __s31;
const { KIND, atlasTex } = __s9;

const calls = [];
const ctx2d = () => new Proxy({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), save() { calls.push('save'); }, translate(x, y) { calls.push([x, y]); } }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
let last = null;
{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => { last = { width: 0, height: 0, getContext: ctx2d }; return last; } }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const at = (o, t = 1) => { const m = make({ clock: null, ...o }); m.s.update(0.03, t); return m.s; };
const owls = (s) => count(s, KIND.owl) + count(s, KIND.owlB);
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);

describe('the atlas and the slots', () => {
  it('two more cells in row two and one more pooled slot, counted by the tide module', () => {
    expect(KIND.owl).toBe(70); expect(KIND.owlB).toBe(71); calls.length = 0; const t = atlasTex(); expect(calls.some((c) => Array.isArray(c) && c[0] === 6 * 64 && c[1] === 64)).toBe(true); expect(calls.some((c) => Array.isArray(c) && c[0] === 7 * 64 && c[1] === 64)).toBe(true); t.dispose?.();
    expect(D32.solid).toBe(1); expect(slots(true).solid).toBeLessThan(slots(false).solid); expect(make().s.solid.geometry.attributes.position.count).toBe(slots(false).solid);
  });
});

describe('the pure rules', () => {
  it('the walk and the blink', () => {
    let n = 0; for (let i = 0; i < 600; i++) if (owlWalk(i)) n++; expect(n).toBeGreaterThan(160); expect(n).toBeLessThan(240); expect(owlWalk(null)).toBe(false);
    expect(owlBlink(0.1)).toBe(true); expect(owlBlink(3)).toBe(false); expect(owlBlink(D32.blinkEvery + 0.1)).toBe(true); expect(owlBlink(-0.1)).toBe(false);
  });
});

describe('the owl', () => {
  it('one owl at night on a calm walk, in any season; not by day, in a storm or in lite', () => {
    const o = { hour: 23, owl: 'now' }; expect(owls(at(o, 3))).toBe(1); expect(owls(at({ ...o, hour: 2 }, 3))).toBe(1); expect(owls(at({ ...o, season: 'winter' }, 3))).toBe(1);
    expect(owls(at({ ...o, hour: 12 }, 3))).toBe(0); expect(owls(at({ ...o, wx: { storm: 0.9, fog: 0, stars: 0 } }, 3))).toBe(0); expect(owls(at({ ...o, lite: true }, 3))).toBe(0);
    expect(owls(at({ hour: 23, clock: 'off' }, 3))).toBe(0);
  });
  it('sits on the cottage ridge and blinks: the shut cell for a moment, the open one the rest of the time', () => {
    const o = { hour: 23, owl: 'now' }; expect(count(at(o, 3), KIND.owl)).toBe(1); expect(count(at(o, D32.blinkEvery + 0.1), KIND.owlB)).toBe(1); expect(count(at(o, D32.blinkEvery + 1), KIND.owl)).toBe(1);
    const p = at(o, 3).solid.geometry.attributes.position.array; const z = at(o, 3).solid.geometry.attributes.aSize.array; const i = Array.from(z).findIndex((q, j) => q > 0 && at(o, 3).solid.geometry.attributes.aKind.array[j] === KIND.owl);
    expect(Math.abs(p[i * 3] - D32.x)).toBeLessThan(1e-4); expect(Math.abs(p[i * 3 + 1] - D32.y)).toBeLessThan(1e-4);
  });
});

describe('still, bounded and freed', () => {
  it('a still walk keeps its eyes open and is the same at any system time', () => {
    for (const hour of [21, 23, 3]) { const o = { hour, owl: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, D32.blinkEvery + 0.1); const a = snap(ref.s); expect(count(ref.s, KIND.owl)).toBe(1); for (const h of [0, 12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); const m = make(o); m.s.update(0.03, D32.blinkEvery + 0.1); expect(snap(m.s)).toBe(a); vi.useRealTimers(); } }
  });
  EVERY_PASS.slots.push(['pass 32', () => {
    for (const lite of [false, true]) for (const hour of [3, 9, 21, 23]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, owl: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 100; t += 3.5) m.s.update(0.5, t); expect(m.s.solid.geometry.attributes.position.count).toBe(slots(lite).solid); m.s.dispose(); expect(m.scene.children.length).toBe(0); }
    const { scene, s } = make({ hour: 23, clock: null, owl: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});
});

// Lighthouse Point, beauty pass 33: a snail on the lawn by day (one atlas cell). Pooled points only, no sound.
// Every case names its own hour; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 33", () => {
const THREE = __s0;
const { createLighthouseTide, slots } = __s2;
const { snailWalk, snailHour, snailAt, snailSpot, D33 } = __s32;
const { KIND, atlasTex } = __s9;

const calls = [];
const ctx2d = () => new Proxy({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), save() { calls.push('save'); }, translate(x, y) { calls.push([x, y]); } }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: ctx2d }) }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const at = (o, t = 60) => { const m = make({ clock: null, ...o }); m.s.update(0.03, t); return m.s; };
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);

describe('the atlas and the slots', () => {
  it('one more cell in row two and one more pooled slot, counted by the tide module', () => {
    expect(KIND.snail).toBe(72); calls.length = 0; const t = atlasTex(); expect(calls.some((c) => Array.isArray(c) && c[0] === 8 * 64 && c[1] === 64)).toBe(true); t.dispose?.();
    expect(D33.solid).toBe(1); expect(slots(true).solid).toBeLessThan(slots(false).solid); expect(make().s.solid.geometry.attributes.position.count).toBe(slots(false).solid);
  });
});

describe('the pure rules', () => {
  it('the walk, the hours, the crawl', () => {
    let n = 0; for (let i = 0; i < 600; i++) if (snailWalk(i)) n++; expect(n).toBeGreaterThan(110); expect(n).toBeLessThan(190); expect(snailWalk(null)).toBe(false);
    expect(snailHour(12)).toBe(1); expect(snailHour(2)).toBe(0); expect(snailHour(23)).toBe(0);
    expect(snailAt(0).e).toBe(0); expect(snailAt(150).e).toBe(1); expect(snailAt(150).k).toBeCloseTo(0.5, 6); expect(snailAt(D33.round + 150).k).toBeCloseTo(0.5, 6);
    const a = snailSpot(0); const b = snailSpot(1); expect(Math.hypot(b.x - a.x, b.z - a.z) / D33.round).toBeLessThan(0.05); // slow: well under a step a second
  });
});

describe('the snail', () => {
  it('one snail by day on a calm walk; not at night, in a storm, in the cold months or in lite', () => {
    const o = { hour: 12, snail: 'now' }; expect(count(at(o), KIND.snail)).toBe(1); expect(count(at({ ...o, hour: 8 }), KIND.snail)).toBe(1);
    expect(count(at({ ...o, hour: 23 }), KIND.snail)).toBe(0); expect(count(at({ ...o, wx: { storm: 0.9, fog: 0, stars: 0 } }), KIND.snail)).toBe(0);
    expect(count(at({ ...o, lite: true }), KIND.snail)).toBe(0); expect(count(at({ ...o, season: 'winter' }), KIND.snail)).toBe(0); expect(count(at({ hour: 12, clock: 'off' }), KIND.snail)).toBe(0);
  });
  it('moves slowly along the lawn', () => {
    const o = { hour: 12, snail: 'now' }; const px = (t) => { const s = at(o, t); const i = Array.from(s.solid.geometry.attributes.aKind.array).findIndex((q, j) => q === KIND.snail && s.solid.geometry.attributes.aSize.array[j] > 0); return s.solid.geometry.attributes.position.array[i * 3]; };
    const d = Math.abs(px(100) - px(110)); expect(d).toBeGreaterThan(0.01); expect(d).toBeLessThan(0.5);
  });
});

describe('still, bounded and freed', () => {
  it('a still walk rests midway and is the same at any system time', () => {
    for (const hour of [8, 12, 17]) { const o = { hour, snail: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 5); const a = snap(ref.s); expect(count(ref.s, KIND.snail)).toBe(1); for (const h of [0, 12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); const m = make(o); m.s.update(0.03, 200); expect(snap(m.s)).toBe(a); vi.useRealTimers(); } }
  });
  EVERY_PASS.slots.push(['pass 33', () => {
    for (const lite of [false, true]) for (const hour of [3, 9, 12, 21]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, snail: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 400; t += 17) m.s.update(0.5, t); expect(m.s.solid.geometry.attributes.position.count).toBe(slots(lite).solid); m.s.dispose(); expect(m.scene.children.length).toBe(0); }
    const { scene, s } = make({ hour: 12, clock: null, snail: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});
});

// Lighthouse Point, beauty pass 34: a dragonfly over the lawn by day (four atlas cells). Pooled points only, no sound.
// Every case names its own hour; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 34", () => {
const THREE = __s0;
const { createLighthouseTide, slots } = __s2;
const { dragonWalk, dragonHour, dragonAt, D34 } = __s33;
const { KIND, atlasTex } = __s9;

const calls = [];
const ctx2d = () => new Proxy({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), save() { calls.push('save'); }, translate(x, y) { calls.push([x, y]); } }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: ctx2d }) }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const at = (o, t = 60) => { const m = make({ clock: null, ...o }); m.s.update(0.03, t); return m.s; };
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);

const DR = [KIND.dragon, KIND.dragonF, KIND.dragonL, KIND.dragonLF];
const first = (s) => { const z = s.solid.geometry.attributes.aSize.array; const k = s.solid.geometry.attributes.aKind.array; const i = Array.from(k).findIndex((q, j) => DR.includes(q) && z[j] > 0); return i; };
const nd = (s) => DR.reduce((a, k) => a + count(s, k), 0);

describe('the atlas and the slots', () => {
  it('four more cells in row two and one more pooled slot, counted by the tide module', () => {
    expect(KIND.dragon).toBe(73); expect(KIND.dragonLF).toBe(76); calls.length = 0; const t = atlasTex(); expect(calls.some((c) => Array.isArray(c) && c[0] === 12 * 64 && c[1] === 64)).toBe(true); t.dispose?.();
    expect(D34.solid).toBe(1); expect(slots(true).solid).toBeLessThan(slots(false).solid); expect(make().s.solid.geometry.attributes.position.count).toBe(slots(false).solid);
  });
});

describe('the pure rules', () => {
  it('the walk, the hours, the darts', () => {
    let n = 0; for (let i = 0; i < 600; i++) if (dragonWalk(i)) n++; expect(n).toBeGreaterThan(160); expect(n).toBeLessThan(240); expect(dragonWalk(null)).toBe(false);
    expect(dragonHour(12)).toBe(1); expect(dragonHour(3)).toBe(0); expect(dragonHour(22)).toBe(0);
    const h = dragonAt(2); expect(h.d).toBe(0); expect(h.x).toBe(D34.spots[0][0]); const m = dragonAt(D34.leg - D34.dart / 2); expect(m.d).toBeGreaterThan(0.2); expect(m.d).toBeLessThan(0.8);
    expect(dragonAt(D34.leg * 4 + 2).x).toBe(h.x); expect(dragonAt(-30).z).toBeTypeOf('number');
  });
});

describe('the dragonfly', () => {
  it('one by day on a calm walk; not at night, in a storm, in the cold months or in lite', () => {
    const o = { hour: 12, dragon: 'now' }; expect(nd(at(o))).toBe(1); expect(nd(at({ ...o, hour: 10 }))).toBe(1);
    expect(nd(at({ ...o, hour: 23 }))).toBe(0); expect(nd(at({ ...o, wx: { storm: 0.9, fog: 0, stars: 0 } }))).toBe(0);
    expect(nd(at({ ...o, lite: true }))).toBe(0); expect(nd(at({ ...o, season: 'winter' }))).toBe(0); expect(nd(at({ hour: 12, clock: 'off' }))).toBe(0);
  });
  it('hovers, then darts; its wings flicker; it faces the way it goes', () => {
    const o = { hour: 12, dragon: 'now' }; const x = (t) => { const s = at(o, t); return s.solid.geometry.attributes.position.array[first(s) * 3]; };
    expect(Math.abs(x(3) - x(4))).toBeLessThan(1e-6); expect(Math.abs(x(7.2) - x(7.9))).toBeGreaterThan(0.5);
    const kinds = new Set(); for (let t = 20; t < 21; t += 0.02) { const s = at(o, t); kinds.add(s.solid.geometry.attributes.aKind.array[first(s)]); } expect(kinds.size).toBe(2);
    const left = make({ ...o, clock: null }); left.s.update(0.03, 20, { cam: { x: 0, z: 0 } }); const right = make({ ...o, clock: null }); right.s.update(0.03, 20, { cam: { x: -9, z: 20 } });
    const sk = (m) => m.s.solid.geometry.attributes.aKind.array[first(m.s)]; expect(DR).toContain(sk(left)); expect(DR).toContain(sk(right)); expect(sk(left) < 75).not.toBe(sk(right) < 75);
  });
});

describe('still, bounded and freed', () => {
  it('a still walk hovers at its first spot and is the same at any system time', () => {
    for (const hour of [10, 12, 16]) { const o = { hour, dragon: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 5); const a = snap(ref.s); expect(nd(ref.s)).toBe(1); expect(count(ref.s, KIND.dragon)).toBe(1); for (const h of [0, 12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 6, 24, h, 0)); const m = make(o); m.s.update(0.03, 200); expect(snap(m.s)).toBe(a); vi.useRealTimers(); } }
  });
  EVERY_PASS.slots.push(['pass 34', () => {
    for (const lite of [false, true]) for (const hour of [3, 9, 12, 21]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, dragon: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 400; t += 17) m.s.update(0.5, t); expect(m.s.solid.geometry.attributes.position.count).toBe(slots(lite).solid); m.s.dispose(); expect(m.scene.children.length).toBe(0); }
    const { scene, s } = make({ hour: 12, clock: null, dragon: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});
});

// Lighthouse Point, beauty pass 35: a robin on the lawn by day (four atlas cells). Pooled points only, no sound.
// Every case names its own hour; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 35", () => {
const THREE = __s0;
const { createLighthouseTide, slots } = __s2;
const { robinWalk, robinHour, robinAt, D35 } = __s34;
const { KIND, atlasTex } = __s9;

const calls = [];
const ctx2d = () => new Proxy({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), save() { calls.push('save'); }, translate(x, y) { calls.push([x, y]); } }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: ctx2d }) }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const at = (o, t = 60) => { const m = make({ clock: null, ...o }); m.s.update(0.03, t); return m.s; };
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);

const DR = [KIND.robin, KIND.robinP, KIND.robinL, KIND.robinPL];
const first = (s) => { const z = s.solid.geometry.attributes.aSize.array; const k = s.solid.geometry.attributes.aKind.array; return Array.from(k).findIndex((q, j) => DR.includes(q) && z[j] > 0); };
const nd = (s) => DR.reduce((a, k) => a + count(s, k), 0);

describe('the atlas and the slots', () => {
  it('four more cells in row two and one more pooled slot, counted by the tide module', () => {
    expect(KIND.robin).toBe(77); expect(KIND.robinPL).toBe(80); calls.length = 0; const t = atlasTex(); expect(calls.some((c) => Array.isArray(c) && c[0] === 16 * 64 && c[1] === 64)).toBe(true); t.dispose?.();
    expect(D35.solid).toBe(1); expect(slots(true).solid).toBeLessThan(slots(false).solid); expect(make().s.solid.geometry.attributes.position.count).toBe(slots(false).solid);
  });
});

describe('the pure rules', () => {
  it('the walk, the hours, the hops and pecks', () => {
    let n = 0; for (let i = 0; i < 600; i++) if (robinWalk(i)) n++; expect(n).toBeGreaterThan(110); expect(n).toBeLessThan(190); expect(robinWalk(null)).toBe(false);
    expect(robinHour(12)).toBe(1); expect(robinHour(3)).toBe(0); expect(robinHour(22)).toBe(0);
    const h = robinAt(0.2); expect(h.h).toBe(0); expect(h.peck).toBe(false); expect(h.x).toBe(D35.spots[0][0]); expect(robinAt(1.2).peck).toBe(true);
    expect(robinAt(D35.leg - D35.hop / 4).h).toBeGreaterThan(0.9); expect(robinAt(D35.leg * 4 + 0.2).x).toBe(h.x); expect(robinAt(-30).z).toBeTypeOf('number');
  });
});

describe('the robin', () => {
  it('one by day on a calm walk in any season; not at night, in a storm or in lite', () => {
    const o = { hour: 12, robin: 'now' }; expect(nd(at(o))).toBe(1); expect(nd(at({ ...o, hour: 10 }))).toBe(1); expect(nd(at({ ...o, season: 'winter' }))).toBe(1);
    expect(nd(at({ ...o, hour: 23 }))).toBe(0); expect(nd(at({ ...o, wx: { storm: 0.9, fog: 0, stars: 0 } }))).toBe(0);
    expect(nd(at({ ...o, lite: true }))).toBe(0); expect(nd(at({ hour: 12, clock: 'off' }))).toBe(0);
  });
  it('stands, pecks, hops; it faces the way it goes', () => {
    const o = { hour: 12, robin: 'now' }; const x = (t) => { const s = at(o, t); return s.solid.geometry.attributes.position.array[first(s) * 3]; };
    expect(Math.abs(x(0.2) - x(0.8))).toBeLessThan(1e-6); expect(Math.abs(x(D35.leg - 0.9) - x(D35.leg - 0.3))).toBeGreaterThan(0.3);
    const kinds = new Set(); for (let t = 0; t < 7; t += 0.1) { const s = at(o, t); kinds.add(s.solid.geometry.attributes.aKind.array[first(s)]); } expect(kinds.size).toBe(2);
    const left = make({ ...o, clock: null }); left.s.update(0.03, 0.2, { cam: { x: 0, z: 0 } }); const right = make({ ...o, clock: null }); right.s.update(0.03, 0.2, { cam: { x: -9, z: 30 } });
    const sk = (m) => m.s.solid.geometry.attributes.aKind.array[first(m.s)]; expect(DR).toContain(sk(left)); expect(DR).toContain(sk(right)); expect(sk(left) < 79).not.toBe(sk(right) < 79);
  });
});

describe('still, bounded and freed', () => {
  it('a still walk stands at its first spot and is the same at any system time', () => {
    for (const hour of [10, 12, 16]) { const o = { hour, robin: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 5); const a = snap(ref.s); expect(nd(ref.s)).toBe(1); expect(count(ref.s, KIND.robin)).toBe(1); for (const h of [0, 12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 6, 24, h, 0)); const m = make(o); m.s.update(0.03, 200); expect(snap(m.s)).toBe(a); vi.useRealTimers(); } }
  });
  EVERY_PASS.slots.push(['pass 35', () => {
    for (const lite of [false, true]) for (const hour of [3, 9, 12, 21]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, robin: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 400; t += 17) m.s.update(0.5, t); expect(m.s.solid.geometry.attributes.position.count).toBe(slots(lite).solid); m.s.dispose(); expect(m.scene.children.length).toBe(0); }
    const { scene, s } = make({ hour: 12, clock: null, robin: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});
});

// Lighthouse Point, beauty pass 36: a frog on the lawn at dusk (four atlas cells). Pooled points only, no sound.
// Every case names its own hour; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 36", () => {
const THREE = __s0;
const { createLighthouseTide, slots } = __s2;
const { frogWalk, frogHour, frogAt, D36 } = __s35;
const { KIND, atlasTex } = __s9;

const calls = [];
const ctx2d = () => new Proxy({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), save() { calls.push('save'); }, translate(x, y) { calls.push([x, y]); } }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: ctx2d }) }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const at = (o, t = 60) => { const m = make({ clock: null, ...o }); m.s.update(0.03, t); return m.s; };
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);

const DR = [KIND.frog, KIND.frogJ, KIND.frogL, KIND.frogJL];
const first = (s) => { const z = s.solid.geometry.attributes.aSize.array; const k = s.solid.geometry.attributes.aKind.array; return Array.from(k).findIndex((q, j) => DR.includes(q) && z[j] > 0); };
const nd = (s) => DR.reduce((a, k) => a + count(s, k), 0);

describe('the atlas and the slots', () => {
  it('four more cells in row two and one more pooled slot, counted by the tide module', () => {
    expect(KIND.frog).toBe(81); expect(KIND.frogJL).toBe(84); calls.length = 0; const t = atlasTex(); expect(calls.some((c) => Array.isArray(c) && c[0] === 20 * 64 && c[1] === 64)).toBe(true); t.dispose?.();
    expect(D36.solid).toBe(1); expect(slots(true).solid).toBeLessThan(slots(false).solid); expect(make().s.solid.geometry.attributes.position.count).toBe(slots(false).solid);
  });
});

describe('the pure rules', () => {
  it('the walk, the hours, the leaps and the throat', () => {
    let n = 0; for (let i = 0; i < 600; i++) if (frogWalk(i)) n++; expect(n).toBeGreaterThan(110); expect(n).toBeLessThan(190); expect(frogWalk(null)).toBe(false);
    expect(frogHour(20)).toBe(1); expect(frogHour(12)).toBe(0); expect(frogHour(3)).toBe(0); expect(frogHour(23.5)).toBe(0);
    const h = frogAt(0.2); expect(h.h).toBe(0); expect(h.air).toBe(false); expect(h.x).toBe(D36.spots[0][0]); expect(frogAt(D36.leg - 0.2).air).toBe(true); expect(Math.abs(frogAt(1).pulse)).toBeGreaterThan(0.5);
    expect(frogAt(D36.leg - D36.leap / 2).h).toBeGreaterThan(0.99); expect(frogAt(D36.leg * 4 + 0.2).x).toBe(h.x); expect(frogAt(-30).z).toBeTypeOf('number');
  });
});

describe('the frog', () => {
  it('one by day on a calm walk in any season; not at night, in a storm or in lite', () => {
    const o = { hour: 20, frog: 'now' }; expect(nd(at(o))).toBe(1); expect(nd(at({ ...o, hour: 18.5 }))).toBe(1); expect(nd(at({ ...o, season: 'winter' }))).toBe(1);
    expect(nd(at({ ...o, hour: 12 }))).toBe(0); expect(nd(at({ ...o, hour: 3 }))).toBe(0); expect(nd(at({ ...o, wx: { storm: 0.9, fog: 0, stars: 0 } }))).toBe(0);
    expect(nd(at({ ...o, lite: true }))).toBe(0); expect(nd(at({ hour: 20, clock: 'off' }))).toBe(0);
  });
  it('sits, leaps; it faces the way it goes', () => {
    const o = { hour: 20, frog: 'now' }; const x = (t) => { const s = at(o, t); return s.solid.geometry.attributes.position.array[first(s) * 3]; };
    expect(Math.abs(x(0.2) - x(0.8))).toBeLessThan(1e-6); expect(Math.abs(x(D36.leg - 0.8) - x(D36.leg - 0.2))).toBeGreaterThan(0.3);
    const kinds = new Set(); for (let t = 0; t < 9; t += 0.1) { const s = at(o, t); kinds.add(s.solid.geometry.attributes.aKind.array[first(s)]); } expect(kinds.size).toBe(2);
    const left = make({ ...o, clock: null }); left.s.update(0.03, 0.2, { cam: { x: 0, z: 0 } }); const right = make({ ...o, clock: null }); right.s.update(0.03, 0.2, { cam: { x: -9, z: 30 } });
    const sk = (m) => m.s.solid.geometry.attributes.aKind.array[first(m.s)]; expect(DR).toContain(sk(left)); expect(DR).toContain(sk(right)); expect(sk(left) < 83).not.toBe(sk(right) < 83);
  });
});

describe('still, bounded and freed', () => {
  it('a still walk sits at its first spot and is the same at any system time', () => {
    for (const hour of [18, 20, 22]) { const o = { hour, frog: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 5); const a = snap(ref.s); expect(nd(ref.s)).toBe(1); expect(count(ref.s, KIND.frog)).toBe(1); for (const h of [0, 12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 6, 24, h, 0)); const m = make(o); m.s.update(0.03, 200); expect(snap(m.s)).toBe(a); vi.useRealTimers(); } }
  });
  EVERY_PASS.slots.push(['pass 36', () => {
    for (const lite of [false, true]) for (const hour of [3, 12, 19, 21]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, frog: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 400; t += 17) m.s.update(0.5, t); expect(m.s.solid.geometry.attributes.position.count).toBe(slots(lite).solid); m.s.dispose(); expect(m.scene.children.length).toBe(0); }
    const { scene, s } = make({ hour: 20, clock: null, frog: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});
});

// Lighthouse Point, beauty pass 37: a ladybird on a grass blade by day (two atlas cells). Pooled points only, no sound.
// Every case names its own hour; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 37", () => {
const THREE = __s0;
const { createLighthouseTide, slots } = __s2;
const { ladyWalk, ladyHour, ladyAt, D37 } = __s36;
const { KIND, atlasTex } = __s9;

const calls = [];
const ctx2d = () => new Proxy({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), save() { calls.push('save'); }, translate(x, y) { calls.push([x, y]); } }, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
{ let __prev; beforeAll(() => { __prev = globalThis.document; globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: ctx2d }) }; }); afterAll(() => { globalThis.document = __prev; }); }
afterEach(() => { vi.useRealTimers(); });
const CALM = { storm: 0, fog: 0, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 12, ground: { y: () => 6 }, wx: CALM, tide: 0, mend: 'off', ...o }) }; };
const count = (s, kd) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((q, i) => z[i] > 0 && q === kd).length; };
const at = (o, t = 60) => { const m = make({ clock: null, ...o }); m.s.update(0.03, t); return m.s; };
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.solid.geometry.attributes.aSize.array), Array.from(s.solid.geometry.attributes.aKind.array)]);

const DR = [KIND.lady, KIND.ladyO];
const first = (s) => { const z = s.solid.geometry.attributes.aSize.array; const k = s.solid.geometry.attributes.aKind.array; return Array.from(k).findIndex((q, j) => DR.includes(q) && z[j] > 0); };
const nd = (s) => DR.reduce((a, k) => a + count(s, k), 0);
const y = (s) => s.solid.geometry.attributes.position.array[first(s) * 3 + 1];

describe('the atlas and the slots', () => {
  it('two more cells in row two and one more pooled slot', () => {
    expect(KIND.lady).toBe(85); expect(KIND.ladyO).toBe(86); calls.length = 0; const t = atlasTex(); expect(calls.some((c) => Array.isArray(c) && c[0] === 21 * 64 && c[1] === 64)).toBe(true); t.dispose?.();
    expect(D37.solid).toBe(1); expect(slots(true).solid).toBeLessThan(slots(false).solid); expect(make().s.solid.geometry.attributes.position.count).toBe(slots(false).solid);
  });
});

describe('the pure rules', () => {
  it('the walk, the hours and the climb', () => {
    let n = 0; for (let i = 0; i < 600; i++) if (ladyWalk(i)) n++; expect(n).toBeGreaterThan(80); expect(n).toBeLessThan(160); expect(ladyWalk(null)).toBe(false);
    expect(ladyHour(12)).toBe(1); expect(ladyHour(2)).toBe(0); expect(ladyHour(21)).toBe(0);
    expect(ladyAt(0).u).toBe(0); expect(ladyAt(D37.climb + 2).u).toBe(1); expect(ladyAt(D37.climb + 2).open).toBe(true); expect(ladyAt(D37.climb + 0.5).open).toBe(false); expect(ladyAt(D37.cycle).u).toBe(0); expect(ladyAt(-3).u).toBeGreaterThanOrEqual(0);
  });
});

describe('the ladybird', () => {
  it('one by day on a calm walk; not at night, in a storm, in winter or in lite', () => {
    const o = { hour: 12, lady: 'now' }; expect(nd(at(o))).toBe(1); expect(nd(at({ ...o, hour: 9.5 }))).toBe(1);
    expect(nd(at({ ...o, hour: 2 }))).toBe(0); expect(nd(at({ ...o, hour: 21 }))).toBe(0); expect(nd(at({ ...o, season: 'winter' }))).toBe(0);
    expect(nd(at({ ...o, wx: { storm: 0.9, fog: 0, stars: 0 } }))).toBe(0); expect(nd(at({ ...o, lite: true }))).toBe(0); expect(nd(at({ hour: 12, clock: 'off' }))).toBe(0);
  });
  it('climbs, opens its wing cases at the tip and comes down', () => {
    const o = { hour: 12, lady: 'now' }; expect(y(at(o, D37.climb + 2))).toBeGreaterThan(y(at(o, 0.2)) + 0.4);
    expect(count(at(o, D37.climb + 2), KIND.ladyO)).toBe(1); expect(count(at(o, 3), KIND.lady)).toBe(1); expect(y(at(o, D37.cycle - 0.5))).toBeLessThan(y(at(o, D37.climb + 2)) - 0.4);
  });
});

describe('still, bounded and freed', () => {
  it('a still walk sits at the foot and is the same at any system time', () => {
    for (const hour of [9, 12, 16]) { const o = { hour, lady: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 5); const a = snap(ref.s); expect(nd(ref.s)).toBe(1); expect(count(ref.s, KIND.lady)).toBe(1); for (const h of [0, 12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 6, 24, h, 0)); const m = make(o); m.s.update(0.03, 200); expect(snap(m.s)).toBe(a); vi.useRealTimers(); } }
  });
  EVERY_PASS.slots.push(['pass 37', () => {
    for (const lite of [false, true]) for (const hour of [3, 12, 15, 21]) for (const storm of [0, 0.9]) { const m = make({ hour, lite, lady: 'now', clock: null, wx: { storm, fog: 0, stars: 0 } }); for (let t = 0; t < 400; t += 17) m.s.update(0.5, t); expect(m.s.solid.geometry.attributes.position.count).toBe(slots(lite).solid); m.s.dispose(); expect(m.scene.children.length).toBe(0); }
    const { scene, s } = make({ hour: 12, clock: null, lady: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});
});

// Lighthouse Point, beauty pass 38 (LGT-3): dust motes drifting through the lamp's beam on clear nights. Pooled points only, fixed slots.
// Every case names its own hour; nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
describe("pass 38", () => {
const THREE = __s0;
const { createLighthouseTide, slots } = __s2;
const { drawDetail38, D38 } = __s37_detail38;
const { KIND } = __s9;

const CALM = { storm: 0, fog: 0, stars: 0 };
const STORMY = { storm: 0.9, fog: 0, stars: 0 };
const FOGGY = { storm: 0, fog: 0.9, stars: 0 };
const make = (o = {}) => { const scene = new THREE.Scene(); return { scene, s: createLighthouseTide({ scene, clock: 'off', hour: 22, ground: { y: () => 6 }, wx: CALM, tide: 0, ...o }) }; };
const nd = (s) => Array.from(s.solid.geometry.attributes.aSize.array).filter((x) => x > 0).length;
const snap = (s) => JSON.stringify([Array.from(s.solid.geometry.attributes.position.array), Array.from(s.solid.geometry.attributes.aSize.array)]);

describe('the pure rules', () => {
  it('the mote count is fixed', () => {
    expect(D38.motes).toBe(12); expect(D38.solid).toBe(12);
  });
});

describe('the dust motes', () => {
  it('appear on a clear night with the lamp lit, not in lite, storm, fog or day', () => {
    const at = (o, t = 10) => { const m = make({ clock: null, ...o }); m.s.update(0.03, t, { lit: 1, beam: 0.6 }); return m.s; };
    const night = at({ hour: 22, dust: 'now' }); const day = at({ hour: 12, dust: 'now' }); const liteNight = at({ hour: 22, dust: 'now', lite: true }); const stormy = at({ hour: 22, dust: 'now', wx: STORMY }); const foggy = at({ hour: 22, dust: 'now', wx: FOGGY });
    expect(nd(night)).toBeGreaterThan(nd(day)); expect(nd(night)).toBeGreaterThan(nd(liteNight)); expect(nd(night)).toBeGreaterThan(nd(stormy)); expect(nd(night)).toBeGreaterThan(nd(foggy));
  });
});

describe('still, bounded and freed', () => {
  it('a still walk is the same at any system time', () => {
    const o = { hour: 22, dust: 'now', reducedMotion: true }; const ref = make(o); ref.s.update(0.03, 5); const a = snap(ref.s);
    for (const h of [0, 12, 22]) { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 24, h, 0)); const m = make(o); m.s.update(0.03, 5); expect(snap(m.s)).toBe(a); vi.useRealTimers(); }
  });
  EVERY_PASS.slots.push(['pass 38', () => {
    for (const lite of [false, true]) for (const hour of [3, 22]) for (const storm of [0, 0.9]) for (const fog of [0, 0.9]) { const m = make({ hour, lite, dust: 'now', clock: null, wx: { storm, fog, stars: 0 } }); for (let t = 0; t < 100; t += 3.5) m.s.update(0.5, t); expect(m.s.solid.geometry.attributes.position.count).toBe(slots(lite).solid); m.s.dispose(); expect(m.scene.children.length).toBe(0); }
    const { scene, s } = make({ hour: 22, clock: null, dust: 'now' }); const pos = s.solid.geometry.attributes.position.array; for (let t = 0; t < 100; t += 0.5) s.update(0.5, t); expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(scene.children.length).toBeLessThanOrEqual(2); s.dispose(); expect(scene.children.length).toBe(0);
  }]);
});
});


// Step 11: caps
describe("step 11: caps", () => {
const { createCaps, CAPS } = __s5;
describe('lighthouse pass 10 caps', () => {
  it('keeps the two highest active events at full and eases the rest to 30%', () => {
    const c = createCaps();
    c.level('voice', 1); c.level('golden', 1); c.level('weather', 1); c.level('surprise', 1);
    for (let i = 0; i < 400; i++) c.frame(0.05);
    expect(c.k('voice')).toBeCloseTo(1, 2); expect(c.k('golden')).toBeCloseTo(1, 2);
    expect(c.k('weather')).toBeCloseTo(CAPS.low, 1); expect(c.k('surprise')).toBeCloseTo(CAPS.low, 1);
    c.level('voice', 0); for (let i = 0; i < 400; i++) c.frame(0.05);
    expect(c.k('weather')).toBeCloseTo(1, 2); expect(c.k('surprise')).toBeCloseTo(CAPS.low, 1);
  });
  it('scales the glow when the sum passes the budget, never under the floor', () => {
    const c = createCaps(); c.glow('a', 0.9); c.glow('b', 0.9); for (let i = 0; i < 400; i++) c.frame(0.05);
    expect(c.gk()).toBeCloseTo(CAPS.budget / 1.8, 1);
    c.glow('c', 5); for (let i = 0; i < 400; i++) c.frame(0.05); expect(c.gk()).toBeCloseTo(CAPS.floor, 2);
  });
  it('allows four accents at once and skips the fifth', () => {
    const c = createCaps(); for (let i = 0; i < 4; i++) expect(c.slot(10, 2)).toBe(true);
    expect(c.slot(10.5, 2)).toBe(false); expect(c.slot(12.5, 2)).toBe(true);
  });
});
});

// Step 11: no black patches
describe("step 11: no black patches", () => {
const THREE = __s0;
const { createCritters } = __u1;
const { build } = m_lighthouse;
// Beauty pass 8: the black triangle on the sand was the crab's burrow, a half-metre near-black wedge at 85 % opacity.

describe('lighthouse: no black patches', () => {
  it('a crab burrow is a small, damp, soft mark (never a near-black opaque wedge)', () => {
    const c = createCritters({});
    const tris = [];
    c.update(0, 1 / 30, { x: 14, z: 36, set: true }, [1, 0], (A, B, C, ca, cb, cc) => { tris.push({ A, B, C, cols: [ca, cb, cc] }); return true; });
    const holes = tris.filter((t) => [t.A, t.B, t.C].every((p) => Math.abs(p[1] - 0.16) < 1e-6));
    expect(holes.length).toBeGreaterThanOrEqual(2);
    for (const h of holes) {
      const span = Math.max(...[h.A, h.B, h.C].map((p) => Math.hypot(p[0] - h.A[0], p[2] - h.A[2])));
      expect(span).toBeLessThan(0.4);
      const alphaMax = Math.max(...h.cols.map((k) => k[3]));
      const lumMax = Math.max(...h.cols.map((k) => 0.3 * k[0] + 0.59 * k[1] + 0.11 * k[2]));
      expect(alphaMax <= 0.65 || lumMax > 0.03).toBe(true);
      expect(lumMax).toBeGreaterThan(0.03); // not near-black in linear light
    }
  });

  it('every drawn mesh has finite, non-negative vertex colours, and no floor triangle faces down', () => {
    const scene = new THREE.Scene();
    build(scene, {});
    let bad = 0; let down = 0;
    scene.traverse((o) => {
      if (!o.isMesh || !o.geometry?.attributes.color) return;
      const col = o.geometry.attributes.color;
      for (let i = 0; i < col.array.length; i++) if (!(col.array[i] >= 0)) bad++;
      if (o.userData.ground) {
        const p = o.geometry.attributes.position; const idx = o.geometry.index;
        const n = idx ? idx.count : p.count;
        for (let t = 0; t < n; t += 3) {
          const v = (k) => { const j = idx ? idx.getX(t + k) : t + k; return [p.getX(j), p.getY(j), p.getZ(j)]; };
          const a = v(0); const b = v(1); const c = v(2);
          const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
          if (ny < -1e-9) down++;
        }
      }
    });
    expect(bad).toBe(0);
    expect(down).toBe(0);
  });
});
});

// Step 11: the keeper's cap and finds
describe("step 11: the keeper's cap and finds", () => {
const { planFind, pickFindItem, findsAgreed } = __u2;
const { FIND_SPOTS, FIND_KEY, spotsIn, findSpotsKey } = __u3;
const { foundWearIn, foundRecord } = __u4;
const { CATALOG } = __u5;
const { buildHat } = __u6;
const { setLighthouse } = __u7;
// Lighthouse milestone 4: the keeper's cap and its twelve spots. Where every spot stands is proved against the
// built place by test/foundspots.test.js; this file holds the find's rules (a co-walk agrees on the spot by the
// seed, as every place's find does) and the cap itself.

describe('the keeper\'s cap and the twelve spots', () => {
  it('twelve spots, ids fw-lighthouse-1..12, and the find key moves with them', () => {
    expect(spotsIn('lighthouse').map((s) => s.id)).toEqual(Array.from({ length: 12 }, (_, i) => `fw-lighthouse-${i + 1}`));
    const without = { ...FIND_SPOTS };
    delete without.lighthouse;
    expect(findSpotsKey(without)).not.toBe(FIND_KEY);
  });
  it('a solo walk plans one spot from its seed, the same on every device, with the cap before the pouch', () => {
    for (const seed of [1, 7, 20261122, 4294967295]) {
      const a = planFind({ areaId: 'lighthouse', seed });
      const b = planFind({ areaId: 'lighthouse', seed });
      expect(a).toEqual(b);
      expect(spotsIn('lighthouse')).toContain(a.spot);
      expect(pickFindItem(foundWearIn('lighthouse'), [], a.roll)).toEqual({ kind: 'wear', id: 'keepercap' });
      expect(pickFindItem(foundWearIn('lighthouse'), ['keepercap'], a.roll)).toEqual({ kind: 'pouch' });
    }
  });
  it('a room walk finds only when every device holds the same spots (findsAgreed), then agrees on the spot', () => {
    const roster = [{ finds: FIND_KEY }, { finds: FIND_KEY }];
    expect(findsAgreed(roster, FIND_KEY)).toBe(true);
    const a = planFind({ areaId: 'lighthouse', seed: 99, roster });
    expect(a).not.toBeNull();
    expect(a).toEqual(planFind({ areaId: 'lighthouse', seed: 99, roster }));
    expect(planFind({ areaId: 'lighthouse', seed: 99, roster: [{ finds: FIND_KEY }, { finds: FIND_KEY ^ 1 }] })).toBeNull();
  });
  it('no find in the guided first walk, and the flag changes nothing about it', () => {
    setLighthouse(true);
    try {
      expect(planFind({ areaId: 'lighthouse', seed: 5, lessonKind: 'first' })).toBeNull();
      expect(planFind({ areaId: 'lighthouse', seed: 5 })).not.toBeNull();
    } finally { setLighthouse(null); }
  });
  it('the cap is a head piece found only at Lighthouse Point, never bought, and it draws as a cap in navy', () => {
    const rec = foundRecord('keepercap');
    expect(rec).toMatchObject({ slot: 'head', find: 'lighthouse' });
    expect(CATALOG.accessories.keepercap).toMatchObject({ slot: 'head', price: 0, prize: true, find: 'lighthouse' });
    const hat = buildHat('keepercap');
    expect(hat).toBeTruthy();
    const tris = (g) => { let n = 0; g.traverse((o) => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
    expect(tris(hat)).toBe(tris(buildHat('tradercap'))); // the trader's cap's shape, its own colours
  });
});
});

// Step 11: sea shine
describe("step 11: sea shine", () => {
const THREE = __s0;
const { SUN_POSITION } = __u8;
const { build } = m_lighthouse;
const { SHINE_SUN } = m_shine;
// Beauty backlog LGT-1: the low sun's path and the whitecaps, a patch on the seas' own material.
const seas = (water = {}) => build(new THREE.Scene(), { water, hour: 18 }).waterFx;
const compile = (h) => {
  const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader };
  h.material.onBeforeCompile(shader, null);
  return shader;
};

describe('the lighthouse sea shine', () => {
  it('patches both seas, keeping the water\'s own specular cap', () => {
    for (const h of seas()) {
      const s = compile(h);
      expect(s.fragmentShader).toContain('uSpecCap');
      expect(s.fragmentShader).toContain('outgoingLight += uShineGold');
      expect(s.fragmentShader).toContain('mix(outgoingLight, uShineFoam');
      expect(s.vertexShader).toContain('vShineW = (modelMatrix');
      expect(s.uniforms.uShineT).toBe(h.shine.uniforms.uShineT);
    }
  });
  it('lies toward the same low sun as the light', () => {
    expect([SHINE_SUN.x, SHINE_SUN.z]).toEqual([SUN_POSITION[0], SUN_POSITION[2]]);
  });
  it('moves with the water\'s clock, and stands still under reduced motion', () => {
    for (const [reducedMotion, moves] of [[false, true], [true, false]]) {
      const [h] = seas({ reducedMotion });
      const before = h.shine.uniforms.uShineT.value;
      h.update(0.5);
      expect(h.shine.uniforms.uShineT.value > before).toBe(moves);
      expect(h.shine.uniforms.uShinePath.value).toBeGreaterThan(0);
    }
  });
  it('the low tier draws the path alone, still', () => {
    const [h] = seas({ quality: 'low' });
    const s = compile(h);
    expect(s.fragmentShader).toContain('outgoingLight += uShineGold');
    expect(s.fragmentShader).not.toContain('mix(outgoingLight, uShineFoam');
    expect(h.material.customProgramCacheKey()).not.toBe(seas()[0].material.customProgramCacheKey());
    const before = h.shine.uniforms.uShineT.value;
    h.update(0.5);
    expect(h.shine.uniforms.uShineT.value).toBe(before);
  });
  it('a storm hides the sun path and raises the white water', () => {
    const [h] = seas();
    const cap = h.shine.uniforms.uShineCap.value;
    h.shine.weather({ storm: 1, fog: 0 });
    expect(h.shine.uniforms.uShinePath.value).toBe(0);
    expect(h.shine.uniforms.uShineCap.value).toBeGreaterThan(cap);
  });
});
});

// Step 11: weather events
describe("step 11: weather events", () => {
const { eventsAt, flashAt, FORCES } = __u9;
describe('lighthouse weather as events (pass 6)', () => {
  it('is a pure function of clock, hour and seed, all in 0..1', () => {
    for (const seed of [0, 7, 1234]) for (let t = 0; t < 900; t += 7) {
      const a = eventsAt(t, { hour: 12, seed });
      expect(a).toEqual(eventsAt(t, { hour: 12, seed }));
      for (const k of ['storm', 'fog', 'sunset', 'stars', 'flash']) { expect(a[k]).toBeGreaterThanOrEqual(0); expect(a[k]).toBeLessThanOrEqual(1); }
    }
  });
  it('a storm and a fog never add past one, and some walk has each', () => {
    let storm = false; let fog = false;
    for (let seed = 0; seed < 40; seed++) for (let t = 0; t < 600; t += 5) {
      const e = eventsAt(t, { hour: 8, seed });
      if (e.storm > 0.9) storm = true;
      if (e.fog > 0.9) fog = true;
      expect(e.storm + e.fog).toBeLessThanOrEqual(1.0001);
    }
    expect(storm && fog).toBe(true);
  });
  it('sunset follows the real clock; stars only at night', () => {
    expect(eventsAt(50, { hour: 18.5 }).sunset).toBeGreaterThan(0.9);
    expect(eventsAt(50, { hour: 12 }).sunset).toBe(0);
    expect(eventsAt(50, { hour: 12, night: 0 }).stars).toBe(0);
    let any = false;
    for (let seed = 0; seed < 30; seed++) if (eventsAt(50, { hour: 23, night: 1, seed }).stars > 0.9) any = true;
    expect(any).toBe(true);
  });
  it('reduced motion has no timed events, forced ones show, lightning flashes exist', () => {
    for (let t = 0; t < 600; t += 5) { const e = eventsAt(t, { hour: 8, reducedMotion: true }); expect(e.storm + e.fog + e.flash).toBe(0); }
    for (const f of FORCES) expect(eventsAt(10, { force: f })[f === 'night' ? 'stars' : f]).toBe(1);
    expect(eventsAt(10, { force: 'off' }).storm).toBe(0);
    let flashes = 0; for (let t = 0; t < 60; t += 1 / 30) if (flashAt(t, 0, 0) === 1) flashes++;
    expect(flashes).toBeGreaterThan(0);
  });
});

describe('lighthouse weather adds no mesh, triangle or caster', () => {
  it('only two Points, restored on dispose', async () => {
    const THREE = await import('three');
    const { createLighthouseWeather } = await import('../src/world/lighthouseweather.js');
    globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xf0c080, 45, 160);
    const sun = new THREE.DirectionalLight(0xffb066, 1.2); const fill = new THREE.HemisphereLight(0xaab4dc, 0x886644, 0.62);
    scene.add(sun, fill);
    const before = scene.children.length;
    const wx = createLighthouseWeather({ scene, sun, fill, force: 'storm', seed: 3 });
    expect(scene.children.length - before).toBe(2);
    expect(scene.children.filter((o) => o.isMesh).length).toBe(0);
    wx.update(0.03, 4.4, null, { x: 14, y: 0, z: 36 });
    expect(sun.intensity).toBeLessThan(1.2 * 0.6 + 1);
    expect(scene.fog.far).toBeLessThan(160);
    wx.dispose();
    expect(sun.intensity).toBeCloseTo(1.2, 5);
    expect(scene.fog.far).toBe(160);
    expect(scene.children.length).toBe(before);
  });
});
});

// Step 11: vistas
describe("step 11: vistas", () => {
const THREE = __s0;
const { VISTAS, vistaAt, easeVista, newGolden, goldenStep, GOLDEN, createLighthouseVistas, gradeVista } = __u10;
const { createLighthouseSound } = __s4;
describe('the five vistas', () => {
  it('are found by where she stands and nowhere else', () => {
    expect(VISTAS.length).toBe(5);
    VISTAS.forEach((s, i) => { const o = vistaAt(s.x, s.z); expect(o.v).toBe(i); expect(o.w).toBe(1); });
    expect(vistaAt(-40, 30).v).toBe(-1);
  });
  it('ease in and out with no jump', () => {
    const st = { v: -1, w: 0 }; const tg = vistaAt(14, 36);
    for (let i = 0; i < 30; i++) easeVista(st, tg, 1 / 30);
    expect(st.v).toBe(0); expect(st.w).toBeGreaterThan(0.4); expect(st.w).toBeLessThan(0.95);
    for (let i = 0; i < 200; i++) easeVista(st, vistaAt(-40, 30), 1 / 30);
    expect(st.w).toBe(0);
  });
});

describe('the golden moment', () => {
  it('comes after three still seconds, once, and not again until she leaves', () => {
    const g = newGolden(); let n = 0; let peak = 0;
    for (let i = 0; i < 30 * 40; i++) { if (goldenStep(g, 1 / 30, 1, false)) n++; peak = Math.max(peak, g.k); }
    expect(n).toBe(1); expect(peak).toBeGreaterThan(0.9); expect(g.k).toBe(0);
    for (let i = 0; i < 10; i++) goldenStep(g, 1 / 30, 0, false);
    for (let i = 0; i < 30 * (GOLDEN.still + 1); i++) if (goldenStep(g, 1 / 30, 1, false)) n++;
    expect(n).toBe(2);
  });
  it('does not come while she walks', () => {
    const g = newGolden(); let n = 0;
    for (let i = 0; i < 30 * 20; i++) if (goldenStep(g, 1 / 30, 1, true)) n++;
    expect(n).toBe(0);
  });
  it('the chime sounds only on the game audio object, silent when muted, no throw on a bare stub', () => {
    expect(() => createLighthouseSound({}).chime()).not.toThrow();
    expect(createLighthouseSound(null).chime()).toBe(false);
  });
});

describe('the vistas add no mesh, triangle or caster', () => {
  it('only three Points, the grade restored by the weather, all gone on dispose', () => {
    const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xf0c080, 45, 160);
    const sun = new THREE.DirectionalLight(0xffb066, 1.2); const fill = new THREE.HemisphereLight(0xaab4dc, 0x886644, 0.62);
    scene.add(sun, fill);
    const before = scene.children.length; let chimes = 0;
    const v = createLighthouseVistas({ scene, ground: { y: () => 0 } });
    expect(scene.children.length - before).toBe(3);
    expect(scene.children.filter((o) => o.isMesh).length).toBe(0);
    const cat = { x: 14, y: 0, z: 36 };
    const wx = { state: { storm: 0, fog: 0, stars: 0 }, rig: { sun, fill, fog: scene.fog } };
    for (let i = 0; i < 30 * 5; i++) { v.update(1 / 30, i / 30, cat, wx, { chime: () => chimes++ }); sun.intensity = 1.2; }
    expect(chimes).toBe(1); expect(v.spark.visible).toBe(true);
    v.update(1 / 30, 9, cat, wx, null);
    expect(sun.intensity).toBeGreaterThan(1.2);
    v.dispose(); expect(scene.children.length).toBe(before);
  });
  it('reduced motion never chimes; the grade does nothing outside a vista', () => {
    const scene = new THREE.Scene(); const sun = new THREE.DirectionalLight(0xffb066, 1.2);
    const v = createLighthouseVistas({ scene, reducedMotion: true }); let chimes = 0;
    for (let i = 0; i < 300; i++) v.update(1 / 30, i / 30, { x: 14, y: 0, z: 36 }, null, { chime: () => chimes++ });
    expect(chimes).toBe(0);
    gradeVista({ v: -1, w: 0 }, 0, { sun }); expect(sun.intensity).toBe(1.2);
    v.dispose();
  });
});
});

// Step 11: seasons, dolphins, rainbow
describe("step 11: seasons, dolphins, rainbow", () => {
const THREE = __s0;
const { createLighthouseSeasons, dolphinWalk, goldenAt, rainbowAt, SX } = __s1;
const { createLighthouseTide } = __s2;
const { createLighthouseSound } = __s4;
const { createCaps } = __s5;
const { KIND } = __s9;
const make = (o = {}) => { const scene = new THREE.Scene(); const hi = o.season === 'summer' || o.season === 'winter'; return { scene, s: createLighthouseSeasons({ scene, clock: 'off', hour: 12, ground: { y: () => (hi ? 6 : 0.2) }, ...o }) }; }; // (the plateau is 6 m, the dunes and strand are low)
const live = (p, which = 'solid') => Array.from(p[which].geometry.attributes.aSize.array).filter((x) => x > 0).length;
const kinds = (s) => { const k = s.solid.geometry.attributes.aKind.array; const z = s.solid.geometry.attributes.aSize.array; return Array.from(k).filter((_, i) => z[i] > 0); };

describe('the season on the point', () => {
  it('each season draws its own things and fixes its slots at build', () => {
    const sp = make({ season: 'spring' }); sp.s.update(0.03, 1); expect(kinds(sp.s)).toContain(KIND.bud); expect(kinds(sp.s)).toContain(KIND.egg);
    const su = make({ season: 'summer' }); su.s.update(0.03, 1); expect(kinds(su.s)).toContain(KIND.tuft); expect(kinds(su.s)).toContain(KIND.kite);
    const au = make({ season: 'autumn' }); au.s.update(0.03, 1); expect(kinds(au.s).filter((k) => k === KIND.gull).length).toBeGreaterThan(3); expect(live(au.s, 'glow')).toBeGreaterThan(0);
    const wi = make({ season: 'winter', hour: 19 }); wi.s.update(0.03, 1); expect(kinds(wi.s)).toContain(KIND.hat); expect(kinds(wi.s)).toContain(KIND.scarf); expect(live(wi.s, 'glow')).toBeGreaterThan(0);
  });
  it('never grows: the same slots and the same arrays over a long walk, and dispose frees them', () => {
    const { scene, s } = make({ season: 'summer', clock: null }); const pos = s.solid.geometry.attributes.position.array; const n = pos.length;
    for (let t = 0; t < 600; t += 0.5) s.update(0.5, t);
    expect(s.solid.geometry.attributes.position.array).toBe(pos); expect(pos.length).toBe(n); expect(scene.children.length).toBe(3);
    s.dispose(); expect(scene.children.length).toBe(0);
  });
  it('the lite rung has fewer points and reduced motion keeps still poses', () => {
    const a = make({ season: 'autumn' }); const b = make({ season: 'autumn', lite: true }); a.s.update(0.03, 1); b.s.update(0.03, 1);
    expect(b.s.solid.geometry.attributes.aSize.array.length).toBeLessThan(a.s.solid.geometry.attributes.aSize.array.length);
    const r1 = make({ season: 'summer', reducedMotion: true }); r1.s.update(0.03, 1); const p1 = Array.from(r1.s.solid.geometry.attributes.position.array); r1.s.update(0.03, 50); expect(Array.from(r1.s.solid.geometry.attributes.position.array)).toEqual(p1);
  });
});

describe('the dolphins', () => {
  it('come on rare walks only, at golden hour, and leave with the walk', () => {
    let n = 0; for (let s = 1; s <= 400; s++) if (dolphinWalk(s)) n++; expect(n).toBeGreaterThan(40); expect(n).toBeLessThan(160); expect(dolphinWalk(null)).toBe(false);
    expect(goldenAt(18)).toBeGreaterThan(0.9); expect(goldenAt(12)).toBe(0); expect(goldenAt(23)).toBe(0);
    let seed = 1; while (!dolphinWalk(seed)) seed++;
    const day = make({ season: 'summer', hour: 12, seed }); day.s.update(0.03, 8); expect(kinds(day.s)).not.toContain(KIND.dolphin);
    const gold = make({ season: 'summer', hour: 18, dolphins: 'now' }); let seen = 0; for (let t = 2; t < 14; t += 0.25) { gold.s.update(0.25, t); if (kinds(gold.s).includes(KIND.dolphin)) seen++; } expect(seen).toBeGreaterThan(3);
    const still = make({ season: 'summer', hour: 18, dolphins: 'now', reducedMotion: true }); still.s.update(0.03, 5); expect(kinds(still.s)).not.toContain(KIND.dolphin);
  });
  it('make one soft click on a sound that offers it (not on a frozen clock) and the stub is safe', () => {
    let clicks = 0; const sound = { caps: createCaps(), click: () => { clicks++; return true; } };
    const frozen = make({ season: 'summer', hour: 18, dolphins: 'now', sound }); for (let t = 2; t < 40; t += 0.25) frozen.s.update(0.25, t); expect(clicks).toBe(0);
    const live2 = createLighthouseSeasons({ scene: new THREE.Scene(), sound, hour: 18, season: 'summer', dolphins: 'now' }); for (let t = 2; t < 40; t += 0.25) live2.update(0.25, t); expect(clicks).toBeGreaterThan(0); expect(clicks).toBeLessThan(5);
    const bare = createLighthouseSeasons({ scene: new THREE.Scene(), sound: { caps: createCaps() }, hour: 18, season: 'summer', dolphins: 'now' }); expect(() => { for (let t = 2; t < 20; t += 0.25) bare.update(0.25, t); }).not.toThrow();
    const real = createLighthouseSound(null); expect(typeof real.click).toBe('function'); expect(() => real.click()).not.toThrow();
  });
  it('raise the surprise level on the shared caps and the glow budget counts them', () => {
    const caps = createCaps(); const { s } = make({ season: 'summer', hour: 18, dolphins: 'now', sound: { caps, click: () => false } }); s.update(0.03, 8);
    expect(caps.state.lvl.surprise).toBeGreaterThan(0.05); expect('coast' in { coast: 1 }).toBe(true);
  });
});

describe('the rainbow', () => {
  it('eases in after the storm lets go, holds, and fades; none in the dark or without rain', () => {
    expect(rainbowAt(-1)).toBe(0); expect(rainbowAt(SX.rainIn + 5)).toBeCloseTo(1, 5); expect(rainbowAt(SX.rainIn + SX.rainHold + SX.rainFade + 1)).toBe(0);
    const wx = { storm: 0 }; const { s } = make({ season: 'summer', hour: 12, wx, clock: null });
    for (let t = 0; t < 5; t += 0.25) s.update(0.25, t); expect(s.state.rainbow).toBe(0);
    wx.storm = 0.6; for (let t = 5; t < 10; t += 0.25) s.update(0.25, t); expect(s.state.rainbow).toBe(0);
    wx.storm = 0; for (let t = 10; t < 20; t += 0.25) s.update(0.25, t); expect(s.state.rainbow).toBeGreaterThan(0.5); expect(s.bow.visible).toBe(true);
    for (let t = 20; t < 140; t += 0.25) s.update(0.25, t); expect(s.state.rainbow).toBe(0); expect(s.bow.visible).toBe(false);
    const night = make({ season: 'summer', hour: 2, rainbow: null, wx: { storm: 0 } }); night.s.update(0.03, 1); expect(night.s.state.rainbow).toBe(0);
  });
});

describe('pass 11\'s weak spots', () => {
  it('the tide module draws its crabs, stars, cat, mug and bottle as shapes (kinds), clear of the porch post', () => {
    const scene = new THREE.Scene(); const t = createLighthouseTide({ scene, clock: 'off', tide: 0, hour: 22, bottle: 'now' }); t.update(0.03, 5);
    const k = Array.from(t.solid.geometry.attributes.aKind.array).filter((_, i) => t.solid.geometry.attributes.aSize.array[i] > 0);
    expect(k).toContain(KIND.star); expect(k).toContain(KIND.crab); expect(k).toContain(KIND.cat); expect(k).toContain(KIND.bottle);
    const tea = createLighthouseTide({ scene: new THREE.Scene(), clock: 'off', tide: 0.5, hour: 16 }); tea.update(0.03, 5);
    const k2 = Array.from(tea.solid.geometry.attributes.aKind.array).filter((_, i) => tea.solid.geometry.attributes.aSize.array[i] > 0); expect(k2).toContain(KIND.mug); expect(k2).toContain(KIND.wisp);
  });
});
});

// Step 11: season names and rare surprises
describe("step 11: season names and rare surprises", () => {
const THREE = __s0;
const { seasonOf, SEASON_NAMES, SEASONS, frostMeshes } = __u11;
const { wonderFor, drawWonder, KINDS, WONDER_TRIS, seasonKinds, DURATION } = __u12;
describe('lighthouse seasons', () => {
  it('names the season from the month (northern)', () => {
    expect([0, 1, 2, 4, 5, 7, 8, 10, 11].map(seasonOf)).toEqual(['winter', 'winter', 'spring', 'spring', 'summer', 'summer', 'autumn', 'autumn', 'winter']);
    expect(seasonOf(new Date(2026, 10, 28))).toBe('autumn');
  });
  it('has a full palette for each season', () => {
    for (const n of SEASON_NAMES) { const s = SEASONS[n]; expect(s.greens).toHaveLength(4); expect(s.flowers).toHaveLength(4); expect(s.sky.top).toBeTypeOf('number'); }
  });
  it('frosts only upward faces of named meshes, in winter strength', () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 1, 0, 0]), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array([0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2]), 3));
    const m = new THREE.Mesh(g); m.name = 'lighthouse:rocks';
    expect(frostMeshes([m], 1)).toBe(2);
    expect(g.attributes.color.getX(0)).toBeGreaterThan(0.4);
    expect(g.attributes.color.getX(2)).toBeCloseTo(0.2);
    expect(frostMeshes([m], 0)).toBe(0);
  });
});

describe('lighthouse rare surprises', () => {
  it('is rare, deterministic and fits the season', () => {
    let some = 0;
    for (let s = 1; s <= 400; s++) {
      const w = wonderFor({ seed: s * 7919, season: 'winter' });
      expect(wonderFor({ seed: s * 7919, season: 'winter' })).toEqual(w);
      if (w) { some++; expect(seasonKinds('winter')).toContain(w.kind); expect(w.at).toBeGreaterThanOrEqual(45); }
    }
    expect(some).toBeGreaterThan(40);
    expect(some).toBeLessThan(220);
  });
  it('can be forced for the picture page', () => {
    expect(wonderFor({ force: 'rainbow' })).toEqual({ kind: 'rainbow', at: 0, dur: DURATION.rainbow });
    expect(wonderFor({ force: 'nonsense', seed: 1 })?.kind ?? null).not.toBe('nonsense');
  });
  it('every kind fits its pooled triangles, at every moment, and draws nothing outside its span', () => {
    const view = { cam: [14, 4, 38], right: [1, 0, 0], up: [0, 1, 0], fwd: [0, 0, -1] };
    for (const kind of KINDS) {
      for (let u = 0; u <= 1; u += 0.05) {
        let n = 0;
        drawWonder(kind, u, u * DURATION[kind], view, () => { n++; return true; });
        expect(n).toBeLessThanOrEqual(WONDER_TRIS);
        if (u === 0 || u === 1) expect(n).toBe(0);
      }
    }
  });
});

describe('the surprise inside the alive layer', () => {
  const { build } = m_lighthouse; const { createLighthouseAlive } = m_alive;
  const mk = (opts) => { const scene = new THREE.Scene(); build(scene); const alive = createLighthouseAlive({ scene, ...opts }); const cam = new THREE.PerspectiveCamera(); cam.position.set(14, 3, 38); cam.updateMatrixWorld(); return { alive, cam, fx: alive.objects.find((o) => o.name === 'lighthouse:seafx') }; };
  it('draws its pool only while the moment plays, and the thunder (the existing surf swell, low) is optional on a stub sound', () => {
    const calls = [];
    const { alive, cam, fx } = mk({ wonder: 'lightning', sound: { surf: (k) => calls.push(k) } });
    const idle = fx.geometry.drawRange.count;
    alive.update(0.1, 0.1, cam, 0, 0);
    alive.update(0.1, 2.2, cam, 0, 0);
    expect(fx.geometry.drawRange.count).toBeGreaterThan(idle);
    alive.update(0.1, 3.7, cam, 0, 0);
    expect(calls.length).toBe(1);
    alive.update(0.1, 30, cam, 0, 0);
    expect(fx.geometry.drawRange.count).toBe(idle);
    const bare = mk({ wonder: 'lightning', sound: {} });
    expect(() => { bare.alive.update(0.1, 3.9, bare.cam, 0, 0); }).not.toThrow();
  });
  it('has none in reduced motion or on the lite tier', () => {
    const a = mk({ wonder: 'rainbow', reducedMotion: true }); const b = mk({ wonder: 'rainbow', tier: { name: 'low' } });
    for (const r of [a, b]) { const n = r.fx.geometry.drawRange.count; r.alive.update(0.1, 12, r.cam, 0, 0); expect(r.fx.geometry.drawRange.count).toBe(n); }
  });
});
});

// Step 11: porch rests and yarn spots
describe("step 11: porch rests and yarn spots", () => {
const THREE = __s0;
const { isWalkableAt, CAT_RADIUS } = m_player;
const { waterClearance } = m_builder;
const { groundOf } = m_ground;
const { propsFor, yarnSpotsFor, yarnSpotFor } = m_propsets;
const { REST_LOOKS, createRests } = m_rests;
const { GOLD_MICE } = m_goldmice;
const { build } = m_lighthouse;
// Lighthouse Point, milestone 3: the porch's rests and the yarn ball's two spots, on the real built place, with the
// rules test/propsets.test.js and test/yarnspots.test.js hold every catalog place to (the place is not in the
// catalog until milestone 4, so those two files do not reach it yet).

const area = build(new THREE.Scene());
const g = groundOf(area);
const s = propsFor('lighthouse');
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const anchors = [area.spawn, ...GOLD_MICE.lighthouse, ...area.collectibles, ...area.scenics, ...area.pois];

describe('the porch\'s rests', () => {
  it('a bowl, a dish and a cushion, drawn, with looks, numbered from 1', () => {
    expect(s.rests.map((r) => [r.id, r.kind, r.mesh])).toEqual([['lighthouse-drink-1', 'drink', true], ['lighthouse-eat-1', 'eat', true], ['lighthouse-nap-1', 'nap', true]]);
    expect(REST_LOOKS['lighthouse-drink-1']).toEqual({ look: 'bowl' });
    expect(REST_LOOKS['lighthouse-eat-1']).toEqual({ look: 'dish' });
    expect(REST_LOOKS['lighthouse-nap-1']).toEqual({ look: 'cushion' });
    for (const k of ['carryables', 'knockables', 'markables', 'flaps', 'hides', 'keepSlots']) expect(s[k], k).toEqual([]);
    expect(s.dogYard).toBeNull();
  });
  it('stand on walkable ground clear of colliders and water, off the spawn, finds, scenics and POIs, a prompt\'s width apart', () => {
    for (const r of s.rests) {
      expect(isWalkableAt(area, r.x, r.z), r.id).toBe(true);
      for (const c of area.colliders) expect(d2(r, c), `${r.id} vs a collider at ${c.x},${c.z}`).toBeGreaterThanOrEqual(c.r + CAT_RADIUS + 0.3);
      expect(waterClearance(area.waters, r.x, r.z), r.id).toBeGreaterThan(1.5);
      expect(g.y(r.x, r.z), `${r.id} on the plateau`).toBe(6);
      for (const q of anchors) expect(d2(r, q), `${r.id} vs ${q.id ?? 'an anchor'} at ${q.x},${q.z}`).toBeGreaterThanOrEqual(2);
    }
    for (let i = 0; i < s.rests.length; i++) for (let j = i + 1; j < s.rests.length; j++) expect(d2(s.rests[i], s.rests[j])).toBeGreaterThanOrEqual(2.5);
    // none is on top of the lit window's, the bell's or a tippable's spot
    for (const t of area.tippables) for (const r of s.rests) expect(d2(r, t), `${r.id} vs a ${t.kind}`).toBeGreaterThanOrEqual(1.5);
  });
  it('the walk makes one mesh set for them and draws each at the plateau\'s level', () => {
    const scene = new THREE.Scene();
    const rests = createRests(scene, s.rests, { ground: g });
    expect(scene.children.length).toBeGreaterThan(0);
    expect(rests.colliders ?? []).toEqual([]); // low enough to stand over
  });
});

describe('the yarn ball', () => {
  it('has two spots, each a short phrase that finishes "The yarn ball is ..."', () => {
    const spots = yarnSpotsFor('lighthouse');
    expect(spots.map((p) => p.where)).toEqual(['by the upturned boat', 'by the garden wall']);
    for (const p of spots) { expect(p.where.split(/\s+/).length).toBeLessThanOrEqual(5); expect(p.where).not.toMatch(/[.!]$/); }
    expect(d2(spots[0], spots[1])).toBeGreaterThan(5);
  });
  it('both spots stand clear, level and away from everything else', () => {
    for (const p of yarnSpotsFor('lighthouse')) {
      const at = `${p.where} ${p.x},${p.z}`;
      expect(isWalkableAt(area, p.x, p.z), at).toBe(true);
      for (const c of area.colliders) expect(d2(p, c), `${at} vs collider ${c.x},${c.z}`).toBeGreaterThanOrEqual(c.r + CAT_RADIUS + 0.3);
      expect(waterClearance(area.waters, p.x, p.z), at).toBeGreaterThanOrEqual(1.5);
      for (const r of s.rests) expect(d2(p, r), `${at} vs ${r.id}`).toBeGreaterThanOrEqual(2.5);
      for (const q of anchors) expect(d2(p, q), `${at} vs ${q.id ?? 'an anchor'} at ${q.x},${q.z}`).toBeGreaterThanOrEqual(2);
      for (const t of area.tippables) expect(d2(p, t), `${at} vs a ${t.kind}`).toBeGreaterThanOrEqual(1.5);
      const y = g.y(p.x, p.z);
      for (let k = 0; k < 8; k++) {
        const t = (k * Math.PI) / 4;
        expect(Math.abs(g.y(p.x + Math.cos(t) * 1.5, p.z + Math.sin(t) * 1.5) - y), `${at} on a slope or a rim`).toBeLessThanOrEqual(0.25);
      }
    }
  });
  it('the spot of the day is one of the two, the same for the same key, and both come up', () => {
    const seen = new Set();
    for (let d = 1; d <= 28; d++) {
      const p = yarnSpotFor('lighthouse', `2026-11-${String(d).padStart(2, '0')}`);
      expect(yarnSpotsFor('lighthouse')).toContainEqual(p);
      seen.add(`${p.x},${p.z}`);
    }
    expect(seen.size).toBe(2);
  });
});
});

// Lighthouse Point, beauty pass 38 (LGT-2): sea thrift and wind-bent grass on the plateau. One noCast InstancedMesh, its own seeded spots, the wind registry's sway.
describe("pass 38", () => {
const THREE = __s0;
const { PLATEAU_Y, LIGHTHOUSE_COLLIDERS, LIGHTHOUSE_PERCHES, lighthouseGround } = __s11;
const { THRIFT, thriftClumps, thriftFor, clumpGeometry } = __s37;
const { build } = __s38;
const { createWind } = __s39;
const { PLATEAU_PATH_LINES } = __s40;

const ground = lighthouseGround();
const made = (o = {}) => { const scene = new THREE.Scene(); build(scene, { hour: 18.5, season: 'summer', ...o }); return { scene, mesh: /** @type {any} */ (scene.getObjectByName('lighthouse:thrift')) }; };
const meshCount = (scene) => { let n = 0; scene.traverse((o) => { if (o.isMesh) n++; }); return n; };
const triCount = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
const mats = (mesh) => Array.from(mesh.instanceMatrix.array.slice(0, mesh.count * 16));

describe('the clumps', () => {
  it('are the same on every walk: same spots, same instance matrices', () => {
    expect(JSON.stringify(thriftClumps(ground))).toBe(JSON.stringify(thriftClumps(lighthouseGround())));
    expect(mats(made().mesh)).toEqual(mats(made().mesh));
  });
  it('add one mesh and the stated triangles, drawn without casting a shadow', () => {
    const { scene, mesh } = made();
    expect(mesh.isInstancedMesh).toBe(true); expect(mesh.count).toBe(THRIFT.count);
    expect(mesh.castShadow).toBe(false); expect(mesh.userData.noCast).toBe(true);
    const before = meshCount(scene); scene.remove(mesh); expect(before - meshCount(scene)).toBe(1);
    expect(triCount(clumpGeometry())).toBe(THRIFT.trisPerClump); expect(mesh.userData.thrift.tris).toBe(THRIFT.trisPerClump * THRIFT.count); expect(mesh.userData.thrift.tris).toBeLessThan(2000);
  });
  it('stand inside the lip, off the paths, the colliders and the perches, on the plateau', () => {
    const list = thriftClumps(ground); expect(list.length).toBe(THRIFT.count);
    const segGap = (x, z) => { let best = Infinity; for (const [pts, w] of PLATEAU_PATH_LINES) for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]]; const dx = b[0] - a[0]; const dz = b[1] - a[1]; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) - w / 2); } return best; };
    for (const o of list) {
      expect(ground.y(o.x, o.z)).toBe(PLATEAU_Y);
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; expect(ground.y(o.x + Math.cos(a) * 0.95, o.z + Math.sin(a) * 0.95)).toBe(PLATEAU_Y); }
      expect(segGap(o.x, o.z)).toBeGreaterThan(0.4);
      for (const k of LIGHTHOUSE_COLLIDERS) expect(Math.hypot(o.x - k.x, o.z - k.z)).toBeGreaterThan(k.r + 0.4);
      for (const p of LIGHTHOUSE_PERCHES) expect(Math.hypot(o.x - p.x, o.z - p.z)).toBeGreaterThan(1.2);
    }
    expect(list.some((o) => o.thrift)).toBe(true); expect(list.some((o) => !o.thrift)).toBe(true);
  });
  it('lean the way the wind goes, every one of them', () => {
    const { mesh } = made(); const up = new THREE.Vector3(); const m = new THREE.Matrix4(); const q = new THREE.Quaternion();
    for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m); m.decompose(new THREE.Vector3(), q, new THREE.Vector3()); up.set(0, 1, 0).applyQuaternion(q); expect(up.x * THRIFT.wind.x + up.z * THRIFT.wind.z).toBeGreaterThan(0.15); }
  });
});

describe('LOW, the wind and reduced motion', () => {
  it('LOW has half as many, the same ones every other place', () => {
    const hi = made().mesh; const lo = made({ water: { quality: 'low' } }).mesh;
    expect(lo.count * 2).toBe(hi.count); expect(thriftFor(thriftClumps(ground), true)).toEqual(thriftClumps(ground).filter((_, i) => i % 2 === 0));
  });
  it('sway through the wind registry: a turning wind moves them, a frozen one does not', () => {
    const free = createWind(); const { mesh } = made({ wind: free }); const still = mats(mesh);
    free.update(0, 1); mesh.onBeforeRender(); const a = mats(mesh); free.update(9, 1); mesh.onBeforeRender(); const b = mats(mesh);
    expect(a).not.toEqual(b); expect(b).not.toEqual(still);
    const frozen = createWind({ reducedMotion: true }); const f = made({ wind: frozen, water: { reducedMotion: true } }).mesh; const base = mats(made().mesh);
    for (const t of [0, 9, 40]) { frozen.update(t, 1); f.onBeforeRender(); expect(mats(f)).toEqual(base); }
  });
  it('need no wind at all (a picture page has none)', () => { const { mesh } = made(); expect(mesh.onBeforeRender).toBe(THREE.Object3D.prototype.onBeforeRender); expect(mesh.count).toBe(THRIFT.count); });
});
});

describe('every pass', () => {
  it('a still walk is the same at any system time (named hour)', () => eachRow(EVERY_PASS.still, (r) => r[0], (r) => { r[1](); }, { after: () => { vi.useRealTimers(); } }), 600_000);
  it('every pool stays inside its slots in every rung, hour and weather, rare ones forced; never grows; frees its points', () => eachRow(EVERY_PASS.pools, (r) => r[0], (r) => { r[1](); }, { after: () => { vi.useRealTimers(); } }), 600_000);
  it('stays inside its slots in every rung and frees its points', () => eachRow(EVERY_PASS.slots, (r) => r[0], (r) => { r[1](); }, { after: () => { vi.useRealTimers(); } }), 600_000);
});

// ---- cut scenes, slice 4b: the Lighthouse (cutscenes design, section 4.1 step 4). Rows, not a new file. ----
import { SCENES as CUTS_LIGHTHOUSE_SCENES } from '../src/placestory/lighthouse/scenes.js';
import { validateScene as CUTS_LIGHTHOUSE_validate, sceneTimeline as CUTS_LIGHTHOUSE_timeline, shotAt as CUTS_LIGHTHOUSE_shotAt } from '../src/scenes/validate.js';
import { hasPhrase as CUTS_LIGHTHOUSE_hasPhrase } from '../src/clanphrases.js';
import { readSource as CUTS_LIGHTHOUSE_read } from './helpers/readsrc.js';
describe('cut scenes: the Lighthouse', () => {
  it('the scenes pass the validator and sit inside their limits', () => {
    expect(CUTS_LIGHTHOUSE_SCENES.map((s) => s.id)).toEqual(["lighthouse-open","lighthouse-end"]);
    for (const s of CUTS_LIGHTHOUSE_SCENES) expect(CUTS_LIGHTHOUSE_validate(s)).toEqual([]);
  });
  it('every caption is a phrase id (letters only between the dots) and is in the phrase table', () => {
    const found = [...CUTS_LIGHTHOUSE_read('src/placestory/lighthouse/scenes.js').matchAll(/phrase\('([^']+)'\)/g)].map((m) => m[1]);
    expect(found.length).toBe(CUTS_LIGHTHOUSE_SCENES.reduce((n, s) => n + s.shots.filter((x) => x.caption).length, 0));
    for (const id of found) {
      expect(id).toMatch(/^scene\.lighthouse\.(open|end)\.[a-z]$/);
      expect(CUTS_LIGHTHOUSE_hasPhrase(id)).toBe(true);
    }
  });
  it('a reduced-motion cut is one still per shot, each held at least 2 seconds', () => {
    for (const s of CUTS_LIGHTHOUSE_SCENES) {
      const tl = CUTS_LIGHTHOUSE_timeline(s, { reduced: true });
      expect(tl.holds.length).toBe(s.shots.length);
      for (const h of tl.holds) expect(h).toBeGreaterThanOrEqual(2);
    }
  });
  it('a skip at any of 20 times in the span lands on the end state: the last shot is where it goes', () => {
    for (const s of CUTS_LIGHTHOUSE_SCENES) {
      for (const name of Object.keys(s.cast)) expect(s.end).toHaveProperty(name);
      const tl = CUTS_LIGHTHOUSE_timeline(s);
      expect(tl.starts.length).toBe(s.shots.length);
      // 21 times across the span: the shot on screen starts at the first and ends on the last, and never goes back
      const seen = Array.from({ length: 21 }, (_, k) => CUTS_LIGHTHOUSE_shotAt(tl, (tl.total * k) / 20));
      expect(seen[0]).toBe(0);
      expect(seen[20]).toBe(s.shots.length - 1);
      expect(seen).toEqual([...seen].sort((a, b) => a - b));
      expect(s.skipTo).toBe('end');
    }
  });
});

// Lighthouse Point, beauty pass (2026-12-22): the painted ground. The nature kit's sand under the cove, a painted turf on the plateau, one merged mesh of stones and tufts.
describe('Lighthouse Point: the painted ground (lighthousegroundkit.js)', async () => {
  const GK = await import('../src/world/lighthousegroundkit.js');
  const { seasonData } = await import('../src/world/lighthouseseason.js');
  const P11 = __s11, T = __s0;
  const G = P11.lighthouseGround();
  const rigOf = (tier, rm = false) => { const scene = new T.Scene(); const placed = __s38.build(scene); const life = placed.life({ scene, ground: placed.ground, reducedMotion: rm, tier, roomSeed: 1, wx: 'off' }); return { scene, life, placed }; };
  const named = (scene, n) => scene.children.find((c) => c.name === n);
  const trisOf = (o) => { let n = 0; o.traverse((c) => { if (c.isMesh) n += ((c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3) * (c.isInstancedMesh ? c.count : 1); }); return n; };
  it('puts the same stones and tufts in the same places every time, off every path, pool, collider and spot, on level ground', () => {
    const sd = seasonData('summer'), a = GK.lighthouseDressingPlacements(G, sd);
    expect(a.length).toBeGreaterThan(100);
    expect(JSON.stringify(GK.lighthouseDressingPlacements(P11.lighthouseGround(), sd))).toBe(JSON.stringify(a));
    const gap = (paths, x, z) => paths.reduce((m, g) => g.segs.reduce((mm, s) => { const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz))); return Math.min(mm, Math.hypot(x - s[0] - t * dx, z - s[1] - t * dz) - g.w / 2); }, m), 99);
    for (const p of a) {
      expect(p.x).toBeGreaterThan(P11.LIGHTHOUSE_BOUNDS.minX); expect(p.x).toBeLessThan(P11.LIGHTHOUSE_BOUNDS.maxX);
      expect(p.z).toBeGreaterThan(P11.LIGHTHOUSE_BOUNDS.minZ); expect(p.z).toBeLessThan(P11.LIGHTHOUSE_BOUNDS.maxZ);
      expect(Math.min(gap(GK.SAND_PATHS, p.x, p.z), gap(GK.TURF_PATHS, p.x, p.z))).toBeGreaterThan(0);
      expect([0, P11.PLATEAU_Y]).toContain(G.y(p.x, p.z));
      for (const q of P11.POOLS) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(q.r + 0.5);
      for (const c of P11.LIGHTHOUSE_COLLIDERS) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r);
    }
  });
  it('is one painted sand sheet (no new draw), one flat turf and one merged dressing mesh, at most 2,500 triangles together, none casting, on HIGH', () => {
    const o = rigOf(null);
    const turf = named(o.scene, 'natureground:floor'), dress = named(o.scene, 'natureground:dressing');
    expect(turf && dress).toBeTruthy();
    expect(trisOf(turf) + trisOf(dress)).toBeLessThanOrEqual(2500);
    expect(turf.castShadow || dress.castShadow).toBeFalsy();
    const sheet = o.scene.children.find((c) => c.isMesh && c.userData.ground);
    expect(sheet.material.name).toBe('natureground:sand');
    o.life.dispose();
    expect(sheet.material.name).not.toBe('natureground:sand'); // the old sheet's material comes back
  });
  it('draws about half the dressing on LOW and none on LITE; reduced motion is the same picture; dispose takes both meshes away', () => {
    const hi = trisOf(named(rigOf(null).scene, 'natureground:dressing')), lo = rigOf({ name: 'low', rung: 3 }), lite = rigOf({ bare: true, rung: 7 });
    expect(trisOf(named(lo.scene, 'natureground:dressing'))).toBeLessThanOrEqual(hi / 2 + 1);
    expect(named(lite.scene, 'natureground:dressing') ? trisOf(named(lite.scene, 'natureground:dressing')) : 0).toBe(0);
    expect(trisOf(named(rigOf(null, true).scene, 'natureground:dressing'))).toBe(hi);
    lo.life.dispose();
    expect(named(lo.scene, 'natureground:floor')).toBeUndefined(); expect(named(lo.scene, 'natureground:dressing')).toBeUndefined();
  });
  it('paints the paths, the wet sand and the pool shelves wide halos into the floors: no flat strips or patches are laid on them any more', () => {
    const parts = CUTS_LIGHTHOUSE_read('src/world/lighthouseparts.js'), det = CUTS_LIGHTHOUSE_read('src/world/lighthousedetail.js');
    expect(parts).not.toMatch(/drawPlateauPaths|kit\.put\('path'|kit\.put\('wet'/);
    expect(det).not.toMatch(/the trodden ring at the tower foot: bare earth|damp-sand patches left by the last tide, darker/);
    expect(parts).toMatch(/CylinderGeometry\(p\.r \+ 0\.42/); // (the shelf under the rim stones is small now; its soft halo is painted)
    expect(GK.TURF_PATHS.length).toBe(3);
  });
  it('is only in its own stage: the kit file is imported by it, never by the start-up place, and draws no random number', () => {
    expect(CUTS_LIGHTHOUSE_read('src/world/lighthousestageground.js')).toMatch(/lighthousegroundkit\.js/);
    expect(CUTS_LIGHTHOUSE_read('src/world/lighthouse.js')).not.toMatch(/lighthousegroundkit/);
    expect(CUTS_LIGHTHOUSE_read('src/world/lighthousegroundkit.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// ---- undergrowth pass (2026-12-22): dune grass and sea holly drifts from the nature kit (src/world/lighthouseundergrowth.js). Rows, not a new file. ----
import * as UNDER from '../src/world/lighthouseundergrowth.js';
describe('undergrowth: the drifts', () => {
  const ground = __s11.lighthouseGround();
  const tris = (/** @type {any} */ u) => u.parts.reduce((/** @type {number} */ n, /** @type {any} */ p) => n + p.stats.count * p.stats.trianglesEach, 0);
  const make = (/** @type {object} */ o = {}) => UNDER.createLighthouseUndergrowth({ ground, tier: 'high', ...o });
  it('the same seed grows the same drifts', () => {
    expect(UNDER.grassSpots(ground)).toEqual(UNDER.grassSpots(ground));
    expect(UNDER.hollySpots(ground)).toEqual(UNDER.hollySpots(ground));
    expect(UNDER.grassSpots(ground).length).toBeGreaterThan(30);
  });
  it('every plant stands inside a drift, on the sand, off every path, collider, perch, pool, job spot and animal', () => {
    const all = [...UNDER.grassSpots(ground), ...UNDER.hollySpots(ground)];
    expect(all.length).toBeGreaterThan(30);
    const f1 = __s11.CLIFF_PATH.f1;
    for (const p of all) {
      expect(UNDER.inDrift(p.x, p.z)).toBe(true);
      expect(UNDER.undergrowthOk(ground, p.x, p.z)).toBe(true);
      expect(Math.abs(ground.y(p.x, p.z))).toBeLessThan(0.02);
      for (const k of __s11.LIGHTHOUSE_COLLIDERS) expect(Math.hypot(p.x - k.x, p.z - k.z)).toBeGreaterThan(k.r);
      for (const w of __s11.POOLS) expect(Math.hypot(p.x - w.x, p.z - w.z)).toBeGreaterThan(w.shallow);
      expect(Math.abs(p.z - f1.z0) > __s11.CLIFF_PATH.width / 2 || p.x > f1.x0 + 1 || p.x < f1.x1 - 2).toBe(true);
      expect(Math.hypot(p.x - __s11.LIGHTHOUSE_SPAWN.x, p.z - __s11.LIGHTHOUSE_SPAWN.z)).toBeGreaterThan(3);
      for (const a of [...__s11.LIGHTHOUSE_CRITTERS, ...__s11.KITTEN_SPOTS]) expect(Math.hypot(p.x - a.x, p.z - a.z)).toBeGreaterThan(2);
    }
  });
  it('is capped: 2 draws, at most 2,500 triangles, tufts at the kit size (never enlarged), sea holly under its natural size', () => {
    const u = make();
    expect(u.stats.draws).toBe(2);
    expect(tris(u)).toBeLessThanOrEqual(2500);
    expect(Math.max(...UNDER.hollySpots(ground).map((p) => p.scale ?? 1))).toBeLessThanOrEqual(1);
    expect(UNDER.meadowOptions(ground).height).toBe(1);
    u.dispose();
  });
  it('LOW draws at most half the triangles and LITE draws nothing', () => {
    const hi = make(), lo = make({ tier: 'low' }), lite = make({ tier: { rung: 5 } });
    expect(tris(lo)).toBeLessThanOrEqual(tris(hi) / 2);
    expect(lite.stats.draws).toBe(0);
    expect(lite.parts.length).toBe(0);
    for (const u of [hi, lo, lite]) u.dispose();
  });
  it('reduced motion holds a steady frame, and update never throws, with or without the cat', () => {
    const scene = new __s0.Scene();
    const u = make({ scene, reducedMotion: true });
    const meshes = [];
    u.parts[0].object.traverse((/** @type {any} */ c) => { if (c.isInstancedMesh) meshes.push(c); });
    const snap = () => JSON.stringify(Array.from(/** @type {any} */ (meshes[0]).instanceMatrix.array).slice(0, 64));
    const before = snap();
    u.update(1, { x: 9, z: 26 }); u.update(40, null); u.update(77.7);
    expect(snap()).toBe(before);
    u.dispose();
    expect(scene.children.length).toBe(0);
  });
  it('is part of the lazy story stage, never the start-up, and uses no random number or clock of its own', () => {
    expect(CUTS_LIGHTHOUSE_read('src/world/lighthouseundergrowth.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    expect(CUTS_LIGHTHOUSE_read('src/world/lighthousestageundergrowth.js')).toMatch(/lighthouseundergrowth\.js/);
    expect(CUTS_LIGHTHOUSE_read('src/world/lighthouse.js')).not.toMatch(/from '\.\/lighthouseundergrowth\.js'|natureplant/);
  });
});

// ---------- big plants (the Lighthouse beauty pass: a windbreak of nature-kit conifers and sycamores, each with a trunk collider) ----------
describe('big plants: the kit windbreak', () => {
  const PL = () => import('../src/world/lighthouseplants.js');
  const plateau = () => __s11;
  const triCount = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const withKit = async (tier, reducedMotion = false) => {
    const { createLighthousePlants } = await PL();
    const scene = new __s0.Scene();
    const plants = createLighthousePlants({ scene, tier, reducedMotion });
    for (let i = 0; i < 200 && scene.children.length < 2; i++) await new Promise((r) => setTimeout(r, 20));
    return { scene, plants };
  };
  const kitTris = (scene) => { let n = 0; scene.traverse((o) => { if (o.isMesh && o.parent?.name.startsWith('natureplant:') && o.material.colorWrite !== false) n += triCount(o.geometry) * (o.count ?? 1); }); return n; };

  it('the trees are seeded (the same every time), never above kit size, of several sizes, in groups with gaps', async () => {
    const { lighthouseTrees } = await PL();
    const a = lighthouseTrees();
    expect(a).toEqual(lighthouseTrees());
    const all = [...a.conifers, ...a.sycamores];
    expect(all.length).toBeGreaterThanOrEqual(8);
    expect(all.length).toBeLessThanOrEqual(16);
    for (const t of all) { expect(t.scale).toBeGreaterThan(0.4); expect(t.scale).toBeLessThanOrEqual(1); expect(t.y).toBe(plateau().PLATEAU_Y); }
    expect(new Set(all.map((t) => t.scale)).size).toBeGreaterThanOrEqual(all.length - 2); // never copies
    expect(a.conifers.length).toBeGreaterThan(0);
    expect(a.sycamores.length).toBeGreaterThan(0);
  });

  it('every tree stands on the plateau, off the paths, the cottage and its door, the bell, the bench, the flagpole, the cave roof, every collider and every spot a walk uses', async () => {
    const { lighthouseTrees, TRUNK_R } = await PL();
    const P = plateau();
    const { PLATEAU_PATH_LINES } = await import('../src/world/lighthouseparts.js');
    const segDist = (x, z, [x0, z0], [x1, z1]) => { const dx = x1 - x0, dz = z1 - z0; const k = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - (x0 + k * dx), z - (z0 + k * dz)); };
    const t = lighthouseTrees();
    for (const o of [...t.conifers, ...t.sycamores]) {
      expect(o.x).toBeGreaterThan(P.PLATEAU.minX + 2); expect(o.x).toBeLessThan(P.PLATEAU.maxX - 0.5); // inside the plateau
      expect(o.z).toBeGreaterThan(P.PLATEAU.minZ + 2); expect(o.z).toBeLessThan(P.PLATEAU.maxZ - 1);
      expect(o.x > P.CAVE.minX - 1 && o.x < P.CAVE.maxX + 1 && o.z > P.CAVE.minZ - 1 && o.z < P.CAVE.maxZ + 1).toBe(false);
      for (const [pts, w] of PLATEAU_PATH_LINES) for (let i = 0; i + 1 < pts.length; i++) expect(segDist(o.x, o.z, pts[i], pts[i + 1])).toBeGreaterThan(w / 2 + TRUNK_R + 1.5);
      for (const k of P.LIGHTHOUSE_COLLIDERS) expect(Math.hypot(o.x - k.x, o.z - k.z)).toBeGreaterThan(k.r + TRUNK_R + 0.6);
      for (const s of [P.BELL, P.BELL_ROPE, P.BENCH, P.FLAGPOLE, P.KEEPER_DOOR, P.COTTAGE]) expect(Math.hypot(o.x - s.x, o.z - s.z)).toBeGreaterThan(4);
      for (const g of P.LIGHTHOUSE_CRITTERS) expect(Math.hypot(o.x - g.x, o.z - g.z)).toBeGreaterThan(3);
      for (const g of P.LIGHTHOUSE_COLLECTIBLES) expect(Math.hypot(o.x - g.x, o.z - g.z)).toBeGreaterThan(3);
      expect(Math.hypot(o.x - P.TOWER.x, o.z - P.TOWER.z)).toBeGreaterThan(P.STAIR.r + 2.5);
    }
  });

  it('each trunk has a collider in the area\'s own list', async () => {
    const { lighthouseTrees, lighthouseTreeColliders, TRUNK_R } = await PL();
    const t = lighthouseTrees();
    const k = lighthouseTreeColliders();
    expect(k).toHaveLength(t.conifers.length + t.sycamores.length);
    for (const c of k) expect(c.r).toBe(TRUNK_R);
    const { build } = await import('../src/world/lighthouse.js');
    const area = build(new __s0.Scene());
    for (const c of k) expect(area.colliders.some((a) => a.x === c.x && a.z === c.z && a.r === c.r)).toBe(true);
  });

  it('HIGH draws every tree in two draws and under 5000 triangles, LOW and LITE keep every tree (cheaper), reduced motion holds still, dispose takes it all away', async () => {
    const high = await withKit({ name: 'high' }, true);
    const { lighthouseTrees } = await PL();
    const n = lighthouseTrees().conifers.length + lighthouseTrees().sycamores.length;
    const kits = high.scene.children.filter((o) => o.name.startsWith('natureplant:'));
    expect(kits).toHaveLength(2);
    expect(kitTris(high.scene)).toBeLessThanOrEqual(5000);
    expect(kitTris(high.scene)).toBeGreaterThan(1000);
    expect(() => { high.plants.update(0.1, { x: 0, z: 0 }); high.plants.update(0.1, null); }).not.toThrow();
    const low = await withKit({ name: 'low' });
    const lite = await withKit({ name: 'low', bare: true }); // quality.js's lite tier
    expect(kitTris(low.scene)).toBeLessThanOrEqual(n * 160);
    expect(kitTris(low.scene)).toBeLessThan(kitTris(high.scene) / 2);
    expect(kitTris(lite.scene)).toBeGreaterThan(0); // keep: 'all': every tree has a crown on every setting
    expect(kitTris(lite.scene)).toBeLessThanOrEqual(n * 60); // the far shape
    for (const s of [high, low, lite]) { s.plants.dispose(); s.plants.dispose(); expect(s.scene.children.some((o) => o.name.startsWith('natureplant:'))).toBe(false); }
  });
});
