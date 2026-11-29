// Snowville beauty pass 22: a mailbox with a flag and a cat weathervane (snowvillesmall22.js, slots of pass 12's one night Points) and the kit's shared hash and black.
// Run also under TZ=UTC (nothing here reads a clock).
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const S = await import('../src/world/snowvillesmall22.js');
const S21 = await import('../src/world/snowvillesmall21.js');
const K = await import('../src/world/snowvillesmallkit.js');
const N = await import('../src/world/snowvillenight.js');
const P = await import('../src/world/snowvilleplan.js');
const { setBareGate } = await import('../src/render/baregate.js');

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? D(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count - n.small22.count + n.small22.offsets.all + i;
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 22: the kit', () => {
  it('hash is stable in 0..1 and black is near-black', () => {
    expect(K.hash(3)).toBe(K.hash(3)); for (let i = 0; i < 20; i++) { expect(K.hash(i)).toBeGreaterThanOrEqual(0); expect(K.hash(i)).toBeLessThan(1); } expect(Math.max(...K.BLACK)).toBeLessThan(0.1);
  });
});

describe('snowville beauty pass 22: the mailbox and the weathervane', () => {
  it('the mailbox stands off the gate cottage on the snow; the vane sits above the baker\'s eave', () => {
    const m = S.mailSpot(); const c = P.COTTAGES.find((k) => k.id === S.SMALL22.mail); expect(Math.hypot(m.x - c.x, m.z - c.z)).toBeGreaterThan(c.d / 2 + 1); expect(m.y).toBeCloseTo(P.snowY(m.x, m.z), 5);
    const v = S.vaneSpot(); const b = P.COTTAGES.find((k) => k.id === S.SMALL22.vane); expect(v.y).toBeGreaterThan(P.snowY(b.x, b.z) + b.h); expect(Math.hypot(v.x - b.x, v.z - b.z)).toBeLessThan(b.w / 2);
  });
  it('no new object; slots of the one night Points; four cells after pass 21; lite has fewer slots', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small22.count).toBe(S.small22Count(rung)); }
    expect(S.small22Count('lite')).toBeLessThan(S.small22Count('high')); expect(S.MAIL).toBe(S21.CELLS); expect(S.CELLS).toBe(S.VANE + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall22Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * S.CELLS);
  });
  it('they show day and night; the flag goes up and down; the vane turns and flips', () => {
    for (const h of [12, 23]) { const { n } = mk(h); run(n, 1, 2); expect(A(n, 'aS', slot(n, 0))).toBeGreaterThan(0); expect(Math.abs(A(n, 'aK', slot(n, 2)))).toBe(S.VANE); }
    const { n } = mk(12); const cells = new Set(); const faces = new Set(); for (let t = 1; t < 200; t += 0.5) { n.step(0.5, t, { x: 0, y: 0, z: 30 }, null); cells.add(A(n, 'aK', slot(n, 1))); faces.add(Math.sign(A(n, 'aK', slot(n, 2)))); }
    expect([...cells].sort()).toEqual([S.FLAGUP, S.FLAGDN].sort()); expect(faces.size).toBe(2);
  });
  it('reduced motion is still and identical at every hour and date; the bare rung draws nothing; dispose clears', () => {
    for (const now of [D(5, 10, 12), D(11, 24, 22)]) for (const h of [12, 22, 7.5]) { const { n } = mk(h, { now, motion: false }); run(n, 1, 2); const a = snap(n); run(n, 500, 560); expect(snap(n)).toEqual(a); expect(A(n, 'aK', slot(n, 1))).toBe(S.FLAGDN); expect(A(n, 'aK', slot(n, 2))).toBe(S.VANE); }
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 3); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 5); n.dispose(); expect(n.small22.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
