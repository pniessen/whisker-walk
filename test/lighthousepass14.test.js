// Lighthouse Point, beauty pass 14: the keeper's evening and the night sea. Pooled points only, fixed slots, the shared caps.
// Every case names its own hour (`hour`, `clock: 'off'` or a named walk time); nothing reads the real clock, so it holds at any hour, on any date and under TZ=UTC.
import { describe, it, expect, vi, afterEach } from 'vitest';
import * as THREE from 'three';
import { createLighthouseTide } from '../src/world/lighthousetide.js';
import { createLighthouseSound } from '../src/world/lighthousesound.js';
import { createCaps } from '../src/world/lighthousecaps.js';
import { nightAt, windowOn, slitAt, shootWalk, keeperAt, NT } from '../src/world/lighthousenight.js';
import { KIND } from '../src/world/lighthousesprites.js';
import { TOWER } from '../src/world/lighthouseplan.js';

globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {}, fillStyle: '' }) }) };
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
    for (let t = 0; t < 120; t += 0.5) s.update(0.5, t); expect(s.glow.geometry.attributes.position.array).toBe(pos); expect(caps.state.glowSum).toBeGreaterThan(0.1); expect(scene.children.length).toBe(2);
    s.dispose(); expect(scene.children.length).toBe(0);
  });
});
