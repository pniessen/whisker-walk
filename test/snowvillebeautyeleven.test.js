// Snowville beauty pass 11: she leaves her mark in the snow. One pooled Points, no mesh, no caster, bounded pools.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const M = await import('../src/world/snowvillemark.js');
const P = await import('../src/world/snowvilleplan.js');
const { bus } = await import('../src/events.js');
const { setBareGate } = await import('../src/render/baregate.js');

const fakeAudio = () => { const log = { osc: 0 }; const p = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }); const n = () => ({ connect() {}, start() {}, stop() {}, gain: p(), frequency: p(), type: '' }); const ac = { currentTime: 0, destination: {}, createGain: n, createOscillator: () => { log.osc++; return n(); } }; return { log, isMuted: () => false, getContext: () => ac, getMaster: () => null }; };
const mk = (o = {}) => { const scene = new THREE.Scene(); const audio = fakeAudio(); const m = M.createMarks({ scene, audio, rung: 'high', ...o }); return { scene, audio, m }; };
const quiet = () => ({ sniffTime: 0, wasZooming: false, perched: null });
const fwd = { x: 0, z: -1 };
const alive = (m, a, b) => { let n = 0; const s = m.points.geometry.attributes.aS.array; for (let i = a; i < b; i++) if (s[i] > 0) n++; return n; };
// walk from (x0,z0) to (x1,z1) at v m/s from time t0; returns the end time
function walk(m, x0, z0, x1, z1, v, t0, ses = quiet) {
  const L = Math.hypot(x1 - x0, z1 - z0); const dt = 1 / 30; let t = t0;
  for (let s = 0; s < L; s += v * dt) { const u = s / L; t += dt; m.step(dt, t, { x: x0 + (x1 - x0) * u, y: P.snowY(x0 + (x1 - x0) * u, z0 + (z1 - z0) * u), z: z0 + (z1 - z0) * u }, ses(), fwd, { x: 0, y: 3, z: 30 }); }
  return t;
}
const still = (m, x, z, t0, secs, ses = quiet) => { let t = t0; for (let i = 0; i < secs * 30; i++) { t += 1 / 30; m.step(1 / 30, t, { x, y: P.snowY(x, z), z }, ses(), fwd, { x: 0, y: 3, z: 30 }); } return t; };

describe('snowville beauty pass 11', () => {
  it('adds one non-casting Points and no mesh; dispose takes it away', () => {
    const { scene, m } = mk(); expect(scene.children.filter((o) => o.isMesh)).toHaveLength(0); expect(scene.children.filter((o) => o.isPoints).map((o) => o.name)).toEqual(['snowville:marks']); expect(m.points.userData.noCast).toBe(true);
    m.dispose(); expect(scene.children).toHaveLength(0);
  });
  it('lays a paw every stride, caps the ring at 64 and fills prints in over about a minute', () => {
    const { m } = mk(); const t = walk(m, 0, 20, 0, 4, 3.5, 10);
    expect(m.state.prints).toBeGreaterThan(20); expect(m.state.prints).toBeLessThan(40);
    const long = walk(m, 0, 4, 0, 22, 3.5, t); walk(m, 0, 22, 0, 4, 3.5, long); expect(m.prints.length).toBe(64); expect(m.prints.filter((p) => p.on).length).toBeLessThanOrEqual(64);
    const e = still(m, 0, 4, 100, 5); expect(alive(m, 0, 64)).toBeGreaterThan(10); still(m, 0, 4, e, 70); expect(alive(m, 0, 64)).toBe(0);
    expect(M.printLook(0).a).toBeGreaterThan(M.printLook(0.5).a); expect(M.printLook(1).a).toBe(0);
  });
  it('a blizzard fills the prints in faster', () => {
    const w = { state: { kind: 'blizzard' } }; const a = mk({ weather: w }); const b = mk(); const ta = walk(a.m, 0, 20, 0, 10, 3.5, 10); const tb = walk(b.m, 0, 20, 0, 10, 3.5, 10);
    still(a.m, 0, 10, ta, 30); still(b.m, 0, 10, tb, 30); expect(alive(a.m, 0, 64)).toBeLessThan(alive(b.m, 0, 64) + 1); expect(a.m.prints.filter((p) => p.on && p.fill > 0.9).length + a.m.prints.filter((p) => !p.on).length).toBeGreaterThan(b.m.prints.filter((p) => !p.on).length);
  });
  it('leaves no prints on the pond ice', () => { const { m } = mk(); walk(m, P.POND.x - 3, P.POND.z, P.POND.x + 3, P.POND.z, 3.5, 10); expect(m.state.prints).toBe(0); });
  it('breath follows her pace and running kicks up snow', () => {
    const { m } = mk(); walk(m, 0, 20, 0, 10, 2, 10); const slow = m.state.counts.breath; const { m: f } = mk(); walk(f, 0, 20, 0, 10, 6.5, 10); const kicks = f.state.counts.kick;
    expect(slow).toBeGreaterThan(2); expect(kicks).toBeGreaterThan(3); expect(M.breathFor(7).gap).toBeLessThan(M.breathFor(2).gap); expect(M.breathFor(7).size).toBeGreaterThan(M.breathFor(2).size); expect(m.state.counts.kick).toBe(0);
  });
  it('a landing fans powder and clumps snow on her whiskers that melts away', () => {
    const { m } = mk(); let t = still(m, 0, 18, 10, 0.5); bus.emit('pounce:land'); t = still(m, 0, 18, t, 0.2); expect(m.state.counts.land).toBe(1); expect(m.state.counts.clump).toBe(1); expect(alive(m, 64, 64 + 40)).toBeGreaterThan(8);
    still(m, 0, 18, t, 5); expect(alive(m, 64, 64 + 40)).toBe(0);
  });
  it('the snowman gains a detail group on each visit, once per approach, and stops at five', () => {
    const { m, audio } = mk(); const S = M.MARK.snowman; let t = still(m, 0, 30, 10, 0.2); const shown = () => m.born.filter((b) => b !== -1).length;
    expect(shown()).toBe(3);
    for (let v = 1; v <= 7; v++) { t = walk(m, 0, 30, S.x, S.z + 2, 6, t); t = still(m, S.x, S.z + 2, t, 3); expect(m.state.visits).toBe(Math.min(v, 5)); t = still(m, S.x, S.z + 2, t, 1); expect(m.state.visits).toBe(Math.min(v, 5)); t = walk(m, S.x, S.z + 2, 0, 30, 6, t); }
    expect(shown()).toBe(M.SNOWMAN.length); expect(audio.log.osc).toBeGreaterThan(5);
    const stages = new Set(M.SNOWMAN.map((r) => r[0])); expect([...stages].sort()).toEqual([0, 1, 2, 3, 4, 5]);
    const spot = { x: S.x, z: S.z }; expect(P.clearOf(spot.x, spot.z, 1.5)).toBe(true);
  });
  it('an icicle tings as she passes the eave, with a gap between voices, and re-arms', () => {
    const { m, audio } = mk(); const c = P.COTTAGES[1]; const dx = Math.sin(c.yaw); const dz = Math.cos(c.yaw);
    const at = (k) => ({ x: c.x + dx * (c.d / 2 + 0.4 + k), z: c.z + dz * (c.d / 2 + 0.4 + k) });
    let t = 10; const a = at(7); t = still(m, a.x, a.z, t, 0.2); const n0 = m.state.counts.ting; const b = at(0.8); t = walk(m, a.x, a.z, b.x, b.z, 3.5, t); expect(m.state.counts.ting).toBe(n0 + 1); expect(audio.log.osc).toBeGreaterThan(0);
    t = still(m, b.x, b.z, t, 3); expect(m.state.counts.ting).toBe(n0 + 1);
    t = walk(m, b.x, b.z, a.x, a.z, 3.5, t); t = walk(m, a.x, a.z, b.x, b.z, 3.5, t); expect(m.state.counts.ting).toBeGreaterThan(n0 + 1);
  });
  it('window light on the snow brightens as she nears a house', () => {
    const { m } = mk(); const c = P.COTTAGES[0]; const alphas = m.points.geometry.attributes.color.array;
    const spill = (x, z) => { still(m, x, z, 10, 3); return alphas[(64 + 40 + M.SNOWMAN.length + M.SNOWCAT.length + P.COTTAGES.length * 3) * 4 + 3]; };
    const far = spill(c.x + 25, c.z + 25); const near = spill(c.x - Math.sin(c.yaw) * 0, c.z + 3.0); expect(near).toBeGreaterThan(far);
    expect(M.nearness(0)).toBe(1); expect(M.nearness(20)).toBe(0);
  });
  it('reduced motion lays prints and keeps the snowman and window light, but makes no spray, breath or clumps', () => {
    const { m } = mk({ motion: false }); let t = walk(m, 0, 20, 0, 8, 6.5, 10); bus.emit('pounce:land'); t = still(m, 0, 8, t, 0.5);
    expect(m.state.prints).toBeGreaterThan(10); expect(m.state.counts.kick + m.state.counts.breath + m.state.counts.clump + m.state.counts.land).toBe(0); expect(alive(m, 64, 104)).toBe(0);
  });
  it('lite draws fewer points; a bare or muted audio object stays safe; the bare gate skips the frame', () => {
    const a = mk({ rung: 'lite' }); const b = mk(); expect(a.m.count).toBeLessThan(b.m.count); a.m.dispose(); b.m.dispose();
    const m1 = mk({ audio: {} }); walk(m1.m, 0, 30, M.MARK.snowman.x, M.MARK.snowman.z + 2, 6, 10); const m2 = mk({ audio: { ...fakeAudio(), isMuted: () => true } }); walk(m2.m, 0, 30, M.MARK.snowman.x, M.MARK.snowman.z + 2, 6, 10);
    const g = mk(); setBareGate(THREE.Points, true); walk(g.m, 0, 20, 0, 10, 3.5, 10); expect(g.m.state.prints).toBe(0); setBareGate(THREE.Points, false);
  });
  it('stays bounded over a long run (no growth)', () => {
    const { m } = mk(); const n = m.points.geometry.attributes.position.count; let t = 10; for (let r = 0; r < 30; r++) { t = walk(m, 0, 24, 0, 6, 6.5, t); bus.emit('pounce:land'); t = walk(m, 0, 6, 0, 24, 3.5, t); }
    expect(m.points.geometry.attributes.position.count).toBe(n); expect(m.prints.length).toBe(64); expect(m.fx.length).toBe(40);
  });
});
