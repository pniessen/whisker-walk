// The Crystal Cave, beauty pass 11 (2026-11-28): the cave remembers her. No new triangle or caster; one pooled normal-blend Points; visual and audio only.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const { measureWithLife } = await import('./helpers/lifebudget.js');
const { build } = await import('../src/world/crystal.js');
const E = await import('../src/world/crystalecho.js');
const { bus } = await import('../src/events.js');

const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
const mkAudio = (rings) => { const node = () => ({ connect() {}, gain: param(), frequency: param(), start() { rings.push(1); }, stop() {} }); return { isMuted: () => false, getContext: () => ({ currentTime: 0, destination: {}, createGain: node, createOscillator: node }) }; };
const mk = (o = {}) => { const scene = new THREE.Scene(); const v = E.createCrystalEcho({ scene, holidayDecor: 'off', ...o }); return { scene, v }; };
const walk = (v, t0, x0, z0, x1, z1, s) => { let t = t0; const n = Math.round(s * 30); for (let i = 1; i <= n; i++) { t += 1 / 30; v.update(1 / 30, t, { x: x0 + ((x1 - x0) * i) / n, y: 0, z: z0 + ((z1 - z0) * i) / n }, null, null); } return t; };
const lit = (v, t) => { const o = { x: 0, y: 0, z: 0, a: 0, rgb: [0, 0, 0] }; let n = 0; for (let i = 0; i < v.points.geometry.attributes.position.count; i++) { v.at(i, t, o); if (o.a > 0.004) n++; } return n; };

describe('crystal beauty pass 11', () => {
  it('adds no caster and no triangles, and the frame stays inside its row', () => {
    const r = measureWithLife(build);
    console.log('PASS11 whole', JSON.stringify(r.whole));
    expect(r.whole.meshes).toBeLessThanOrEqual(32);
    expect(r.whole.casters).toBe(1);
    expect(r.whole.triangles).toBeLessThanOrEqual(42200);
  });
  it('walking lays prints that fade away; the ring never grows', () => {
    const { v } = mk(); let t = walk(v, 0, -10, 20, 10, 20, 12);
    expect(v.state.laid).toBeGreaterThan(10); expect(lit(v, t)).toBeGreaterThan(10);
    const len = v.pr.length; t = walk(v, t, 10, 20, -10, 20, 60); expect(v.pr.length).toBe(len); expect(v.points.geometry.attributes.position.count).toBeLessThan(260 + v.fest.n);
    t += 100; expect(v.pr.filter((q) => t - q.t0 < E.CE.life).length).toBe(0);
    v.dispose();
  });
  it('a path walked again glows warmer', () => {
    const { v } = mk(); let t = walk(v, 0, -10, 20, 10, 20, 6); t = walk(v, t, 10, 20, -10, 20, 6); walk(v, t, -10, 20, 10, 20, 6);
    expect(Math.max(...v.pr.map((q) => q.often))).toBeGreaterThanOrEqual(3); expect(E.printGlow(5, 3)).toBeGreaterThan(E.printGlow(5, 1)); expect(E.printGlow(-1, 1)).toBe(0); expect(E.printGlow(90, 1)).toBe(0);
    v.dispose();
  });
  it('a returning wave after a landing, once per gap; none under reduced motion', () => {
    const { v } = mk(); bus.emit('pounce:land', {}); let t = walk(v, 0, 0, 20, 0, 20, 1); expect(v.state.waves).toBe(1);
    t = walk(v, t, 0, 20, 0, 20, 1); expect(lit(v, t)).toBeGreaterThan(5);
    bus.emit('pounce:land', {}); walk(v, t, 0, 20, 0, 20, 0.2); expect(v.state.waves).toBe(1);
    const r = mk({ reducedMotion: true }); bus.emit('pounce:land', {}); walk(r.v, 0, 0, 20, 0, 20, 1); expect(r.v.state.waves).toBe(0);
    v.dispose(); r.v.dispose();
  });
  it('a crystal she stood beside warms, hums softly after she leaves, and the far ones brighten as she explores', () => {
    const rings = []; const { v } = mk({ audio: mkAudio(rings) }); const s = { x: -22, z: 1.5 };
    let t = walk(v, 0, s.x + 2, s.z, s.x + 2, s.z, 8); expect(Math.max(...v.warm)).toBeGreaterThan(0.5);
    t = walk(v, t, s.x + 2, s.z, 20, 20, 6); t = walk(v, t, 20, 20, 20, 20, 5); expect(v.state.hums).toBeGreaterThan(0); expect(rings.length).toBeGreaterThan(0);
    const before = v.state.know; t = walk(v, t, 20, 20, -30, -25, 20); expect(v.state.know).toBeGreaterThan(before);
    expect(E.knowing(1000)).toBe(1); expect(E.cellOf(1e6, 0)).toBe(-1);
    v.dispose();
  });
  it('lite pool is smaller, the bare rung builds nothing, no audio is fine', () => {
    expect(mk({ tier: { name: 'low', rung: 5, shadows: false } }).v.pr.length).toBe(E.CE.prints.lite);
    const b = mk({ tier: { rung: 6 } }); expect(b.v.points).toBeNull(); expect(() => walk(b.v, 0, 0, 0, 5, 5, 1)).not.toThrow();
    const { v } = mk(); expect(() => walk(v, 0, -22, 1.5, 0, 20, 12)).not.toThrow(); v.dispose();
  });
});
