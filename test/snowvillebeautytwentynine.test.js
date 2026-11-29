// Snowville beauty pass 29: a blue jay hopping across the snow (snowvillesmall29.js, slots of pass 12's one night Points).
// Run also under TZ=UTC (nothing here reads a clock).
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const S = await import('../src/world/snowvillesmall29.js');
const S28 = await import('../src/world/snowvillesmall28.js');
const N = await import('../src/world/snowvillenight.js');
const { setBareGate } = await import('../src/render/baregate.js');

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const DT = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? DT(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.small29.offsets.all + i + (n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count - n.small22.count - n.small23.count - n.small24.count - n.small25.count - n.small26.count - n.small27.count - n.small28.count - n.small29.count);
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 29: the blue jay', () => {
  it('no new object; slots of the one night Points (fewer on lite); three cells after pass 28', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small29.count).toBe(S.small29Count(rung)); expect(S.small29Count(rung)).toBe(rung === 'lite' ? 5 : 6); }
    expect(S.JAYUP).toBe(S28.CELLS); expect(S.CELLS).toBe(S.BREAST + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall29Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * S.CELLS);
  });
  it('it drops in, hops six times leaving prints, pecks, flies off, the prints fade, and it begins again', () => {
    const K = S.SMALL29; expect(S.jayAt(0).a).toBe(0); expect(S.jayAt(K.gl + 0.1).x).toBe(0);
    expect(S.jayAt(K.h0 + K.hop / 2).y).toBeGreaterThan(0.1); expect(S.jayAt(K.h0 + K.hop + 0.3).prints).toBe(1);
    expect(S.jayAt(K.h0 + K.gap * 5 + K.hop + 0.1).prints).toBe(K.hops); expect(S.jayAt(K.h0 + K.gap * 5 + K.hop + 0.1).x).toBeCloseTo(K.step * K.hops, 3);
    let down = 0; for (let u = 0; u < K.ev; u += 0.05) down += S.jayAt(u).down; expect(down).toBeGreaterThan(10);
    expect(S.jayAt(K.ot + 1).y).toBeGreaterThan(0.3); expect(S.jayAt(K.ot + 3).a).toBe(0); expect(S.jayAt(K.pe).fade).toBe(0); expect(S.jayAt(K.ev + K.h0)).toEqual(S.jayAt(K.h0));
    const { n } = mk(12); let prints = 0; let blue = 0; for (let t = 0; t < K.ev; t += 0.1) { n.step(0.1, t, { x: 0, y: 0, z: 30 }, null); for (let j = 0; j < 4; j++) if (A(n, 'color', slot(n, 2 + j) * 4 + 3) > 0.3) prints++; blue = Math.max(blue, A(n, 'color', slot(n, 0) * 4 + 2) * A(n, 'color', slot(n, 0) * 4 + 3)); }
    expect(prints).toBeGreaterThan(20); expect(blue).toBeGreaterThan(0.8);
  });
  it('it is blue with a pale breast, and sleeps at night', () => {
    const { n } = mk(12); run(n, 3, 4); const col = n.points.geometry.attributes.color.array; const c = slot(n, 0) * 4; expect(col[c + 2]).toBeGreaterThan(col[c] * 5); expect(col[c + 3]).toBeGreaterThan(0.5);
    expect(col[slot(n, 1) * 4]).toBeGreaterThan(0.9);
    const nt = mk(23); run(nt.n, 3, 4); expect(A(nt.n, 'aS', slot(nt.n, 0))).toBe(0);
  });
  it('reduced motion is the jay standing, still, no prints, identical at every hour and date; bare draws nothing; dispose clears', () => {
    for (const now of [DT(5, 10, 12), DT(11, 24, 22)]) for (const h of [12, 22, 7.5]) { const { n } = mk(h, { now, motion: false }); run(n, 1, 2); const s = snap(n); run(n, 500, 560); expect(snap(n)).toEqual(s); expect(n.small29.state.vis[0]).toBe(1); expect(n.small29.state.vis[2]).toBe(0); }
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 14); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 12); n.dispose(); expect(n.small29.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
