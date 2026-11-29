// Snowville beauty pass 26: a child rolling a snowball and the bare trail behind it (snowvillesmall26.js, slots of pass 12's one night Points).
// Run also under TZ=UTC (nothing here reads a clock).
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const S = await import('../src/world/snowvillesmall26.js');
const S25 = await import('../src/world/snowvillesmall25.js');
const N = await import('../src/world/snowvillenight.js');
const P = await import('../src/world/snowvilleplan.js');
const { setBareGate } = await import('../src/render/baregate.js');

const wx = (hour) => ({ state: { hour, kind: null }, night: N.eveningAt(hour) });
const D = (m, d, h = 12) => new Date(2026, m, d, h, 0);
const mk = (hour, o = {}) => { const scene = new THREE.Scene(); const n = N.createNight({ scene, audio: null, weather: wx(hour), now: o.now ?? D(5, 10, 12), ...o }); return { scene, n }; };
const run = (n, from, to) => { for (let t = from; t < to; t += 1 / 15) n.step(1 / 15, t, { x: 0, y: 0, z: 30 }, null); };
const slot = (n, i = 0) => n.count - n.folk.count - n.tales.count - n.small.count - n.small17.count - n.small18.count - n.small19.count - n.small20.count - n.small21.count - n.small22.count - n.small23.count - n.small24.count - n.small25.count - n.small26.count + n.small26.offsets.all + i;
const A = (n, name, i) => n.points.geometry.attributes[name].array[i];
const snap = (n) => Array.from(n.points.geometry.attributes.color.array).concat(Array.from(n.points.geometry.attributes.aS.array), Array.from(n.points.geometry.attributes.position.array), Array.from(n.points.geometry.attributes.aK.array));
afterEach(() => { setBareGate(THREE.Points, false); });

describe('snowville beauty pass 26: the snowball roller', () => {
  it('the whole path is open snow, clear of cottages, lamps and the keep-out spots', () => {
    const K = S.SMALL26;
    for (let i = 0; i <= 10; i++) { const b = S.ballAt(i / 10); expect(P.clearOf(b.x, b.z, 0.5)).toBe(true); expect(b.y).toBeCloseTo(P.snowY(b.x, b.z), 5); for (const L of P.LAMPS) expect(Math.hypot(b.x - L.x, b.z - L.z)).toBeGreaterThan(1.5); }
    expect(S.ballAt(1).w).toBeGreaterThan(S.ballAt(0).w * 2); expect(K.ax).toBeLessThan(K.bx);
  });
  it('no new object; 8 slots (6 on lite) of the one night Points; three cells after pass 25', () => {
    for (const rung of ['high', 'lite']) { const { scene, n } = mk(12, { rung }); expect(scene.children.map((o) => o.name)).toEqual(['snowville:night']); expect(n.small26.count).toBe(S.small26Count(rung)); expect(S.small26Count(rung)).toBe(rung === 'lite' ? 2 + S.SMALL26.litePatches : 2 + S.SMALL26.patches); }
    expect(S.PUSHA).toBe(S25.CELLS); expect(S.CELLS).toBe(S.PATCH + 1);
    expect(() => { const g = new Proxy({}, { get: () => () => {}, set: () => true }); S.drawSmall26Cells(g); }).not.toThrow();
    const { n } = mk(12); run(n, 1, 2); expect(n.points.material.map.image.width).toBeGreaterThanOrEqual(64 * S.CELLS);
  });
  it('the ball grows as it rolls and the bare patches show one by one behind it, then everything fades and begins again', () => {
    const K = S.SMALL26; const { n } = mk(12); const shown = (t) => { n.step(0.25, t, { x: 0, y: 0, z: 30 }, null); return n.small26.state.shown.all; };
    expect(S.rollAt(0)).toBe(0); expect(S.rollAt(K.roll)).toBe(1); expect(S.rollAt(K.every - 1)).toBe(1);
    let last = 0; const sizes = []; const patchAt = (t) => { n.step(0.25, t, { x: 0, y: 0, z: 30 }, null); let c = 0; for (let j = 0; j < K.patches; j++) if (A(n, 'color', slot(n, 2 + j) * 4 + 3) > 0.3) c++; sizes.push(A(n, 'aS', slot(n, 0))); return c; };
    for (let t = 0; t < K.stand; t += 1) { const c = patchAt(t); expect(c).toBeGreaterThanOrEqual(last); last = c; }
    expect(last).toBe(K.patches); expect(sizes[Math.floor(K.roll)]).toBeGreaterThan(sizes[2] * 1.8);
    expect(shown(K.every - 0.5)).toBe(0); expect(shown(K.every + 0.5)).toBeGreaterThanOrEqual(1);
    const lite = mk(12, { rung: 'lite' }); run(lite.n, 1, 3); expect(lite.n.small26.count).toBe(2 + K.litePatches);
  });
  it('the child is orange against the snow and walks behind the ball, in two strides', () => {
    const K = S.SMALL26; const { n } = mk(12); const cells = new Set(); let bx = 0; let kx = 0;
    for (let t = 0; t < K.roll; t += 0.25) { n.step(0.25, t, { x: 0, y: 0, z: 30 }, null); if (t > 5) cells.add(Math.abs(A(n, 'aK', slot(n, 1)))); bx = A(n, 'position', slot(n, 0) * 3); kx = A(n, 'position', slot(n, 1) * 3); expect(kx).toBeLessThan(bx); }
    expect(cells.has(S.PUSHA)).toBe(true); expect(cells.has(S.PUSHB)).toBe(true);
    const c = slot(n, 1) * 4; const col = n.points.geometry.attributes.color.array; expect(col[c]).toBeGreaterThan(col[c + 2] * 3);
  });
  it('reduced motion is the child leaning on a half-grown ball, still, identical at every hour and date; bare draws nothing; dispose clears', () => {
    for (const now of [D(5, 10, 12), D(11, 24, 22)]) for (const h of [12, 22, 7.5]) { const { n } = mk(h, { now, motion: false }); run(n, 1, 2); const s = snap(n); run(n, 500, 560); expect(snap(n)).toEqual(s); expect(n.small26.state.vis[0]).toBe(1); expect(n.small26.state.vis[1]).toBe(1); }
    setBareGate(THREE.Points, true); const b = mk(12); run(b.n, 1, 14); expect(A(b.n, 'aS', slot(b.n, 0))).toBe(0); setBareGate(THREE.Points, false);
    const { n, scene } = mk(12); run(n, 1, 12); n.dispose(); expect(n.small26.state.vis.every((v) => v === 0)).toBe(true); expect(scene.children).toHaveLength(0);
  });
});
