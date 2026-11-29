// The Crystal Cave, beauty pass 12 (2026-11-28): seasons, creatures and a secret. Extra slots of the pooled crystal:echo Points; no triangle, mesh or caster added.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const { measureWithLife } = await import('./helpers/lifebudget.js');
const { build } = await import('../src/world/crystal.js');
const E = await import('../src/world/crystalecho.js');
const S = await import('../src/world/crystalseason.js');
const { STATUE } = await import('../src/world/crystaltalesplan.js');
const { bus } = await import('../src/events.js');

const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
const mkAudio = (rings) => { const node = () => ({ connect() {}, gain: param(), frequency: param(), start() { rings.push(1); }, stop() {} }); return { isMuted: () => false, getContext: () => ({ currentTime: 0, destination: {}, createGain: node, createOscillator: node }) }; };
const at = (iso) => () => new Date(iso);
const mk = (o = {}) => { const scene = new THREE.Scene(); const v = E.createCrystalEcho({ scene, now: at('2026-12-21T12:30:00'), holidayDecor: 'off', ...o }); return { scene, v }; };
const stay = (v, t0, x, z, s) => { let t = t0; for (let i = 0; i < Math.round(s * 30); i++) { t += 1 / 30; v.update(1 / 30, t, { x, y: 0, z }, null, null); } return t; };
const lit = (v, t, a, b) => { const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0], s: 1 }; let n = 0; for (let i = a; i < b; i++) { v.at(i, t, o); if (o.a > 0.004) n++; } return n; };

describe('crystal beauty pass 12', () => {
  it('adds no caster and no triangles, and stays inside its row', () => {
    const r = measureWithLife(build); console.log('PASS12 whole', JSON.stringify(r.whole));
    expect(r.whole.meshes).toBeLessThanOrEqual(32); expect(r.whole.casters).toBe(1); expect(r.whole.triangles).toBeLessThanOrEqual(42200);
  });
  it('the season sets the glow temperature: amber in winter, cool in summer, gentle always', () => {
    const w = S.warmth(new Date('2026-12-21T12:00:00')); const s = S.warmth(new Date('2026-06-21T12:00:00'));
    expect(w).toBeGreaterThan(0.95); expect(s).toBeLessThan(0.05);
    const a = S.glowTint(w); const b = S.glowTint(s); expect(a[0]).toBeGreaterThan(a[2]); expect(b[2]).toBeGreaterThan(b[0]);
    for (const x of [...a, ...b]) { expect(x).toBeGreaterThanOrEqual(0.6); expect(x).toBeLessThan(1.35); }
    const { v } = mk(); expect(v.ext.tint[0]).toBeGreaterThan(v.ext.tint[2]); v.dispose();
  });
  it('daylight beams fall at noon only', () => {
    expect(S.noonBeam(12.5)).toBe(1); expect(S.noonBeam(9)).toBe(0); expect(S.noonBeam(18)).toBe(0); expect(S.noonBeam(14.2)).toBe(0);
    const day = mk(); const night = mk({ now: at('2026-12-21T21:30:00') }); 
    const nW = day.v.ext.worms.length; const BD = S.CS.beamDots; const beams = [nW, nW + 3 * BD];
    const t1 = stay(day.v, 0, 0, 0, 1); const t2 = stay(night.v, 0, 0, 0, 1);
    expect(lit(day.v, t1, day.v.points.geometry.attributes.position.count - day.v.ext.n - day.v.grow.n - day.v.fest.n + beams[0], day.v.points.geometry.attributes.position.count - day.v.ext.n - day.v.grow.n - day.v.fest.n + beams[1])).toBeGreaterThan(8);
    expect(lit(night.v, t2, night.v.points.geometry.attributes.position.count - night.v.ext.n - night.v.grow.n - night.v.fest.n + beams[0], night.v.points.geometry.attributes.position.count - night.v.ext.n - night.v.grow.n - night.v.fest.n + beams[1])).toBe(0);
    day.v.dispose(); night.v.dispose();
  });
  it('a call lifts the bats, which flutter off and are gone by the end; one per gap', () => {
    const { v } = mk(); const base = v.points.geometry.attributes.position.count - v.ext.n - v.grow.n - v.fest.n; const b0 = base + v.ext.worms.length + 3 * S.CS.beamDots; const bats = (t) => lit(v, t, b0, b0 + 4);
    let t = stay(v, 0, 0, 20, 1); expect(bats(t)).toBe(0); bus.emit('tip:did', { id: 'call' }); t = stay(v, t, 0, 20, 2); expect(v.ext.st.bats).toBe(1); expect(bats(t)).toBeGreaterThan(1);
    bus.emit('tip:did', { id: 'call' }); t = stay(v, t, 0, 20, 0.3); expect(v.ext.st.bats).toBe(1);
    t = stay(v, t, 0, 20, 4); expect(bats(t)).toBe(0); v.dispose();
  });
  it('the secret: still beside the stone cat, the stars appear once, fade, and come back only after she has left and returned', () => {
    const rings = []; const { v } = mk({ audio: mkAudio(rings) }); const ext = v.ext; const base = v.points.geometry.attributes.position.count - ext.n - v.grow.n - v.fest.n;
    const stars = (t) => lit(v, t, base + ext.o0.t, base + ext.n);
    let t = stay(v, 0, STATUE.x - 2, STATUE.z, 2); expect(ext.st.secretCount).toBe(0);
    t = stay(v, t, STATUE.x - 2, STATUE.z, 3); expect(ext.st.secretCount).toBe(1); expect(rings.length).toBeGreaterThan(3);
    t = stay(v, t, STATUE.x - 2, STATUE.z, 4); expect(stars(t)).toBeGreaterThan(8);
    t = stay(v, t, STATUE.x - 2, STATUE.z, 8); expect(stars(t)).toBe(0); expect(ext.st.secretCount).toBe(1);
    t = stay(v, t, STATUE.x - 2, STATUE.z, 8); expect(ext.st.secretCount).toBe(1); // still there: not again
    t = stay(v, t, STATUE.x - 14, STATUE.z, 1); t = stay(v, t, STATUE.x - 2, STATUE.z, 6); expect(ext.st.secretCount).toBe(2);
    v.dispose();
  });
  it('drips ring softly and near her only; the pool never grows', () => {
    const rings = []; const { v } = mk({ audio: mkAudio(rings) }); const n = v.points.geometry.attributes.position.count;
    stay(v, 0, 13, 8, 60); expect(v.ext.st.drips).toBeGreaterThan(3); expect(rings.length).toBeGreaterThan(0); expect(v.points.geometry.attributes.position.count).toBe(n);
    const far = mk({ audio: mkAudio([]) }); const r2 = []; far.v.dispose();
    const f = mk({ audio: mkAudio(r2) }); { let tf = 0; for (let k = 0; k < 4; k++) tf = stay(f.v, tf, -30 + k * 3, -28, 15); }; expect(r2.length).toBe(0); v.dispose(); f.v.dispose();
  });
  it('the salamander blinks; reduced motion holds still; lite is smaller; bare builds nothing', () => {
    expect(S.eyeOpen(0.05)).toBe(0); expect(S.eyeOpen(1)).toBe(1);
    const { v } = mk({ reducedMotion: true }); stay(v, 0, 0, 20, 2); expect(v.ext.st.clock).toBe(0); v.dispose();
    const lite = mk({ tier: { name: 'low', rung: 5, shadows: false } }); const hi = mk(); expect(lite.v.ext.n).toBeLessThan(hi.v.ext.n);
    const b = mk({ tier: { rung: 6 } }); expect(b.v.points).toBeNull(); lite.v.dispose(); hi.v.dispose();
  });
});
