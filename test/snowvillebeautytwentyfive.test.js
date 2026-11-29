// Snowville beauty pass 25: a lamplighter (snowvillesmall25.js, slots of pass 12's one night Points) and the trim (shared sounds, shade and counts in snowvillesmallkit.js).
// Run also under TZ=UTC (nothing here reads a clock).
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const S = await import('../src/world/snowvillesmall25.js');
const S24 = await import('../src/world/snowvillesmall24.js');
const S23 = await import('../src/world/snowvillesmall23.js');
const N = await import('../src/world/snowvillenight.js');
const P = await import('../src/world/snowvilleplan.js');
const { setBareGate } = await import('../src/render/baregate.js');

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? D(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count - n.small22.count - n.small23.count - n.small24.count - n.small25.count + n.small25.offsets.all + i;
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });


describe('snowville beauty pass 25: the lamplighter and the trim', () => {
  it('stops by two lamp posts of the lane, off the posts, on snow', () => {
    for (const i of [0, 1]) { const s = S.stopSpot(i); const L = P.LAMPS[i]; const d = Math.hypot(s.x - L.x, s.z - L.z); expect(d).toBeGreaterThan(0.5); expect(d).toBeLessThan(2); expect(s.y).toBeCloseTo(P.snowY(s.x, s.z), 5); }
  });
  it('no new object; three slots (two on lite) of the one night Points; two cells after pass 24', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small25.count).toBe(S.small25Count(rung)); expect(S.small25Count(rung)).toBe(rung === 'lite' ? 2 : 3); }
    expect(S.LIGHTA).toBe(S24.CELLS); expect(S.CELLS).toBe(S.LIGHTB + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall25Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * S.CELLS);
  });
  it('he walks to the second lamp, raises the pole and the ember flares, then walks back and mirrors', () => {
    const K = S.SMALL25; const a = S.stopSpot(0); const b = S.stopSpot(1);
    expect(S.roundAt(0)).toMatchObject({ p: 0, go: 0 }); expect(S.roundAt(K.tendB)).toMatchObject({ p: 1, go: 0 }); expect(S.roundAt(K.tendB + 3).up).toBeGreaterThan(0.9); expect(S.roundAt(K.every + 1)).toEqual(S.roundAt(1));
    const { n } = mk(12); const cells = new Set(); const faces = new Set(); let emberMin = 1; let emberMax = 0; const xs = [];
    for (let t = 0; t < K.every; t += 0.25) { n.step(0.25, t, { x: 0, y: 0, z: 30 }, null); const k = A(n, 'aK', slot(n, 0)); cells.add(Math.abs(k)); faces.add(Math.sign(k)); const ea = A(n, 'color', slot(n, 1) * 4 + 3); emberMin = Math.min(emberMin, ea); emberMax = Math.max(emberMax, ea); xs.push(A(n, 'position', slot(n, 0) * 3)); }
    expect(cells.has(S.LIGHTA)).toBe(true); expect(cells.has(S.LIGHTB)).toBe(true); expect(faces.size).toBe(2); expect(emberMax).toBeGreaterThan(emberMin + 0.2);
    expect(Math.min(...xs)).toBeLessThan(Math.min(a.x, b.x) + 0.1); expect(Math.max(...xs)).toBeGreaterThan(Math.max(a.x, b.x) - 0.1);
    const lite = mk(12, { rung: 'lite' }); run(lite.n, 1, 3); expect(lite.n.small25.count).toBe(2);
  });
  it('reduced motion is him standing by the first lamp, ember steady, identical at every hour and date; bare draws nothing; dispose clears', () => {
    for (const now of [D(5, 10, 12), D(11, 24, 22)]) for (const h of [12, 22, 7.5]) { const { n } = mk(h, { now, motion: false }); run(n, 1, 2); const s = snap(n); run(n, 500, 560); expect(snap(n)).toEqual(s); expect(n.small25.state.vis[0]).toBe(1); }
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 14); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 12); n.dispose(); expect(n.small25.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
  it('the shared sounds stay quiet without audio and shape one oscillator and gain when there is some', async () => {
    const K = await import('../src/world/snowvillesmallkit.js'); const small = await import('../src/world/snowvillesmall.js'); const c20 = await import('../src/world/snowvillesmall20.js');
    expect(K.blip(null, 0.3, 'sine', 0.2, () => {})).toBe(false); expect(small.mouseSqueak(null)).toBe(false); expect(c20.catMew({}, 1, 1)).toBe(false);
    expect(K.count((o) => ({ count: o.dry && o.rung === 'lite' ? 7 : 9 }))('lite')).toBe(7);
    const calls = []; const gp = { setValueAtTime: (...a) => calls.push(['s', ...a]), exponentialRampToValueAtTime: (...a) => calls.push(['r', ...a]) }; K.ping(gp, 2, 0.01, 0.1, 0.3);
    expect(calls).toEqual([['s', 0.0001, 2], ['r', 0.0101, 2.1], ['r', 0.0001, 2.3]]); expect(K.SHADE).toHaveLength(3);
  });
});
