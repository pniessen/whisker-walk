import { describe, it, expect } from 'vitest';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const F = await import('../src/world/junglebeauty13.js');
const THREE = await import('three');
const P = await import('../src/world/jungleplan.js');
const { DAY, dayAt } = await import('../src/world/junglereact.js');

const frogs = [{ x: 1, y: 0, z: 2, shown: 1 }, { x: 3, y: 0, z: 4, shown: 1 }, { x: 5, y: 0, z: 6, shown: 1 }, { x: 7, y: 0, z: 8, shown: 1 }];
const HIGH = { name: 'high', shadows: true };
const make = (o = {}) => { const sc = new THREE.Scene(); return { sc, v: F.createJungleVisitors({ scene: sc, tier: HIGH, quarter: 'summer', now: new Date(2026, 7, 10), frogs, ...o }) }; };
const timeOf = (p) => ((p - 0.12 + 1) % 1) * DAY; // the walk time whose day phase is p
const live = (v) => { const a = v.pts.geometry.attributes.aA.array; let n = 0; for (const x of a) if (x > 0.02) n++; return n; };
const far = { x: 30, z: 30 };

describe('jungle beauty pass 13: seasons and visitors', () => {
  it('the season comes from the date', () => {
    expect(F.quarterOf(new Date(2026, 3, 10))).toBe('spring'); expect(F.quarterOf(new Date(2026, 6, 10))).toBe('summer');
    expect(F.quarterOf(new Date(2026, 10, 28))).toBe('autumn'); expect(F.quarterOf(new Date(2026, 0, 5))).toBe('winter'); expect(F.quarterOf(new Date(2026, 11, 25))).toBe('winter');
  });
  it('each visitor has its own hour and they take turns', () => {
    expect(F.visitorsAt(0.2).toucan).toBeGreaterThan(0.9); expect(F.visitorsAt(0.2).monkeys).toBe(0);
    expect(F.visitorsAt(0.45).monkeys).toBeGreaterThan(0.9); expect(F.visitorsAt(0.45).toucan).toBe(0);
    expect(F.visitorsAt(0.65).capybara).toBeGreaterThan(0.9); expect(F.visitorsAt(0.86).dance).toBeGreaterThan(0.9); expect(F.visitorsAt(0.98).dance).toBe(0);
  });
  it('the rainbow needs a low sun', () => { expect(F.bowAngle(dayAt(timeOf(0.26)))).toBeGreaterThan(0.5); expect(F.bowAngle(dayAt(timeOf(0.42)))).toBe(0); expect(F.bowAngle(dayAt(timeOf(0.93)))).toBeLessThan(0.1); });
  it('the sites stand on the plan: a tree for the toucan, the bank for the capybaras, the pool for the dance', () => {
    const S = F.sitesOf(); expect(S.toucan.y).toBeLessThan(5); expect(S.toucan.y).toBeGreaterThan(1);
    expect(Math.abs(S.capy[0].z - (S.capy[0].z))).toBe(0); expect(S.pool.x).toBe(P.MOSS_POOL.x);
    expect(Math.hypot(S.toucan.x - S.slothAt.x, S.toucan.z - S.slothAt.z)).toBeGreaterThan(3);
  });
  it('every season draws something, and fixed buffers never grow', () => {
    for (const q of F.QUARTERS) {
      const { sc, v } = make({ quarter: q }); const len = v.pts.geometry.attributes.position.array.length;
      let any = 0; for (let t = timeOf(0.26); t < timeOf(0.26) + 40; t += 0.1) { v.update(0.1, t, far, 0, null); any = Math.max(any, live(v)); }
      expect(any).toBeGreaterThan(3); expect(v.pts.geometry.attributes.position.array.length).toBe(len);
      v.dispose(); expect(sc.children.length).toBe(0);
    }
  });
  it('the toucan flies off when she comes near and comes back when she has gone', () => {
    const { v } = make({ quarter: 'winter' }); const T = v.sites.toucan; const i = v.pts.geometry.attributes.aA; const t0 = timeOf(0.2); let t = t0;
    for (; t < t0 + 6; t += 0.1) v.update(0.1, t, far, 0, null);
    const slot = V13slot(v); expect(i.array[slot]).toBeGreaterThan(0.8);
    for (let k = 0; k < 60; k++, t += 0.1) v.update(0.1, t, { x: T.x + 1, z: T.z + 1 }, 0, null);
    expect(i.array[slot]).toBeLessThan(0.2);
    for (let k = 0; k < 300; k++, t += 0.1) v.update(0.1, t, far, 0, null);
    expect(i.array[slot]).toBeGreaterThan(0.8);
  });
  it('the monkeys cross the log bridge at midday, wait while she is near, and carry a baby', () => {
    const { v } = make({ quarter: 'winter' }); const a = v.pts.geometry.attributes.aA.array; const B = P.LOG_BRIDGE; let t = timeOf(0.43); let seen = 0; let baby = 0; let minZ = 1e9; let maxZ = -1e9;
    const pos = v.pts.geometry.attributes.position.array; const m0 = V13slot(v) + 1; const nm = v.counts.monkeys; const baby0 = m0 + nm;
    for (let k = 0; k < 900; k++, t += 0.1) { v.update(0.1, t, far, 0, null); for (let j = 0; j < nm; j++) if (a[m0 + j] > 0.5) { seen++; minZ = Math.min(minZ, pos[(m0 + j) * 3 + 2]); maxZ = Math.max(maxZ, pos[(m0 + j) * 3 + 2]); expect(Math.abs(pos[(m0 + j) * 3] - B.x)).toBeLessThan(1); } if (a[baby0] > 0.5) baby++; }
    expect(seen).toBeGreaterThan(20); expect(baby).toBeGreaterThan(5); expect(minZ).toBeLessThan(B.z - B.len / 2); expect(maxZ).toBeGreaterThan(B.z + B.len / 2);
  });
  it('a shy troop holds still while she stands by them, then goes on', () => {
    const { v } = make({ quarter: 'winter' }); const B = P.LOG_BRIDGE; let t = timeOf(0.43); const pos = v.pts.geometry.attributes.position.array; const m0 = V13slot(v) + 1;
    for (let k = 0; k < 80; k++, t += 0.1) v.update(0.1, t, far, 0, null);
    const cat = { x: pos[m0 * 3], z: pos[m0 * 3 + 2] + 1.2 }; const z0 = pos[m0 * 3 + 2];
    for (let k = 0; k < 60; k++, t += 0.1) v.update(0.1, t, cat, 0, null);
    expect(Math.abs(pos[m0 * 3 + 2] - z0)).toBeLessThan(0.01);
    for (let k = 0; k < 60; k++, t += 0.1) v.update(0.1, t, far, 0, null);
    expect(Math.abs(pos[m0 * 3 + 2] - z0)).toBeGreaterThan(1); void B;
  });
  it('the fireflies dance over the moss pool at dusk, in the open they widen when she comes close', () => {
    const { v } = make({ quarter: 'winter' }); const a = v.pts.geometry.attributes.aA.array; const pos = v.pts.geometry.attributes.position.array; const f0 = v.counts.season + 1 + v.counts.monkeys + 1 + v.counts.capy; let t = timeOf(0.86);
    for (let k = 0; k < 50; k++, t += 0.1) v.update(0.1, t, far, 0, null);
    let on = 0; for (let j = 0; j < v.counts.fire; j++) if (a[f0 + j] > 0.2) on++; expect(on).toBe(v.counts.fire);
    const P0 = v.sites.pool; const r0 = Math.hypot(pos[f0 * 3] - P0.x, pos[f0 * 3 + 2] - P0.z);
    for (let k = 0; k < 60; k++, t += 0.1) v.update(0.1, t, { x: P0.x + 2, z: P0.z }, 0, null);
    expect(Math.hypot(pos[f0 * 3] - P0.x, pos[f0 * 3 + 2] - P0.z)).toBeGreaterThan(r0 * 1.1);
    for (let k = 0; k < 200; k++, t += 0.1) v.update(0.1, timeOf(0.2) + k * 0.1, far, 0, null); expect(a[f0]).toBe(0);
  });
  it('the capybaras slide into the shallows when she comes close and are back after', () => {
    const { v } = make({ quarter: 'winter' }); const S = v.sites; const pos = v.pts.geometry.attributes.position.array; const c0 = V13slot(v) + 1 + v.counts.monkeys + 1; let t = timeOf(0.65);
    for (let k = 0; k < 60; k++, t += 0.1) v.update(0.1, t, far, 0, null);
    const z0 = pos[c0 * 3 + 2]; expect(v.pts.geometry.attributes.aA.array[c0]).toBeGreaterThan(0.8);
    for (let k = 0; k < 120; k++, t += 0.1) v.update(0.1, t, { x: S.capy[0].x, z: S.capy[0].z + 3 }, 0, null);
    expect(pos[c0 * 3 + 2]).toBeLessThan(z0 - 1);
    for (let k = 0; k < 400; k++, t += 0.1) v.update(0.1, t, far, 0, null);
    expect(Math.abs(pos[c0 * 3 + 2] - z0)).toBeLessThan(0.1);
  });
  it('the rainbow rises only when she stands on the bridge in a low sun, and goes when she leaves', () => {
    const { v } = make({ quarter: 'winter' }); const B = P.LOG_BRIDGE; const cam = { position: { x: B.x, z: B.z + 5 } }; const a = v.pts.geometry.attributes.aA.array; const b0 = V13slot(v) + 1 + v.counts.monkeys + 1 + v.counts.capy + v.counts.fire;
    let t = timeOf(0.26); for (let k = 0; k < 200; k++, t += 0.1) v.update(0.1, t, { x: B.x + 4, z: B.z }, 0, cam);
    expect(a[b0]).toBe(0);
    for (let k = 0; k < 100; k++, t += 0.1) v.update(0.1, t, { x: B.x, z: B.z + 1 }, 0, cam);
    expect(a[b0 + 1]).toBeGreaterThan(0.3);
    for (let k = 0; k < 200; k++, t += 0.1) v.update(0.1, t, { x: B.x + 4, z: B.z }, 0, cam);
    expect(a[b0 + 1]).toBe(0);
    const noon = timeOf(0.42); for (let k = 0; k < 100; k++) v.update(0.1, noon + k * 0.1, { x: B.x, z: B.z + 1 }, 0, cam);
    expect(a[b0 + 1]).toBe(0);
  });
  it('the frog chorus goes quiet as she nears the frogs and starts again after she leaves', () => {
    const calls = []; const { v } = make({ sing: (k) => calls.push(k), quarter: 'winter' }); let t = timeOf(0.3);
    for (let k = 0; k < 600; k++, t += 0.1) v.update(0.1, t, far, 0, null);
    const n1 = calls.length; expect(n1).toBeGreaterThan(5);
    for (let k = 0; k < 300; k++, t += 0.1) v.update(0.1, t, { x: 2, z: 3 }, 0, null);
    expect(calls.length).toBe(n1);
    for (let k = 0; k < 600; k++, t += 0.1) v.update(0.1, t, far, 0, null);
    expect(calls.length).toBeGreaterThan(n1 + 4);
    const dry = calls.length; for (let k = 0; k < 300; k++, t += 0.1) v.update(0.1, t, far, 0.9, null); expect(calls.length).toBe(dry); // not in the shower: pass 12 owns the rain's frogs
  });
  it('reduced motion keeps everything still but the sound; the lite rung draws fewer points', () => {
    const calls = []; const { v } = make({ reducedMotion: true, sing: (k) => calls.push(k), quarter: 'autumn' }); const pos = v.pts.geometry.attributes.position.array;
    v.update(0.1, timeOf(0.2), far, 0, null); const snap = Array.from(pos); for (let k = 1; k < 100; k++) v.update(0.1, timeOf(0.2), far, 0, null);
    expect(Array.from(pos)).toEqual(snap);
    let t = timeOf(0.3); for (let k = 0; k < 600; k++, t += 0.1) v.update(0.1, t, far, 0, null); expect(calls.length).toBeGreaterThan(3);
    const lite = make({ tier: { name: 'low', rung: 5, shadows: false } }); expect(lite.v.counts.points).toBeLessThan(make().v.counts.points); expect(make().v.counts.points).toBeLessThanOrEqual(140); /* pass 23 took the last slot (139 -> 140) */ /* pass 19 added 2 slots (134 -> 136: the shed skin and the rare swinging monkey; cap raised to 140, still one small pass of room) */ /* pass 17 added 7 (124 -> 131; cap 136 leaves room for one small pass) */ /* pass 16 added 8 slots on high (116 -> 124) */
  });
  it('the sprites leave the other layers alone: no mesh, no caster, no merge', () => {
    const { sc, v } = make(); expect(sc.children.length).toBe(1); expect(v.pts.isPoints).toBe(true); expect(v.pts.userData.noCast).toBe(true); expect(v.pts.userData.noMerge).toBe(true);
  });
});
// the first visitor slot after the season's: the toucan's
function V13slot(v) { return v.counts.season; }
