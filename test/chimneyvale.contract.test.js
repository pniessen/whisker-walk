// The Chimney Valley (Cappadocia Valley) contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the builder uses the plan (cappadociavalleyplan.js, whose own numbers test/cappadocia.contract.test.js pins), every open spot and every point of interest is joined to the
// arrival, the field's ramps never drop her, nothing solid stands on the lane, and the built place is what the plan says.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/chimneyvaleplan.js';
import * as G from '../src/ground.js';

stubCanvasDocument();
const { loadChimneyvaleStages } = await import('../src/world/chimneyvalestages.js');
await loadChimneyvaleStages();
const { build } = await import('../src/world/chimneyvale.js');
const { isWalkableAt } = await import('../src/player.js');

const B = P.CHIMNEYVALE_BOUNDS;
const SPAWN = P.CHIMNEYVALE_SPAWN;
const colliders = P.cappadociaValleyColliders();
const ground = P.createChimneyvaleGround();
const area = { bounds: B, colliders, waters: [] };

describe('Chimney Valley: the layout (slice 1)', () => {
  it('names the place from the plan and keeps its bounds, spawn and points of interest', () => {
    expect(P.CHIMNEYVALE_NAME).toBe(P.CAPPADOCIAVALLEY_NAME);
    expect(B).toBe(P.CAPPADOCIAVALLEY_BOUNDS);
    expect(SPAWN).toBe(P.CAPPADOCIAVALLEY_SPAWN);
    expect(P.CHIMNEYVALE_POIS).toHaveLength(8);
  });
  it('stands nothing solid on the lane, and every collider inside the bounds', () => {
    for (const c of colliders) {
      expect(P.pathGap(c.x, c.z) - c.r, `collider ${c.x},${c.z} r ${c.r}`).toBeGreaterThanOrEqual(0);
      expect(c.x - c.r >= B.minX && c.x + c.r <= B.maxX && c.z - c.r >= B.minZ && c.z + c.r <= B.maxZ, `collider ${c.x},${c.z}`).toBe(true);
    }
  });
  it('makes every drawn solid thing solid: the bakery, the well, the hut, the kiln, each chimney and house and orchard trunk', () => {
    const has = (x, z, r) => colliders.some((c) => c.x === x && c.z === z && c.r >= r);
    expect(has(P.BAKERY.x, P.BAKERY.z, 2.4)).toBe(true);
    expect(has(P.WELL.x, P.WELL.z, 0.8)).toBe(true);
    expect(has(P.LAUNCH_FIELD.hut.x, P.LAUNCH_FIELD.hut.z, 1.5)).toBe(true);
    for (const c of P.cones()) expect(has(c.x, c.z, c.baseR), `cone ${c.x},${c.z}`).toBe(true);
    for (const h of P.houses()) expect(has(h.x, h.z, 1.2 * h.s), `house ${h.x},${h.z}`).toBe(true);
    expect(P.orchardTrees().every((t) => colliders.some((c) => c.x === t.x && c.z === t.z))).toBe(true);
  });
  it('closes the pigeon wall along its whole drawn length: no gap a cat could slip through into it', () => {
    const zs = P.WALL_ZS;
    for (let i = 1; i < zs.length; i++) expect(zs[i] - zs[i - 1]).toBeLessThanOrEqual(2 * 1.3 + 0.7 - 0.01); // the circles overlap by more than a cat's width
    for (let z = zs[0] - 1.2; z <= zs[zs.length - 1] + 1.2; z += 0.25) expect(isWalkableAt(area, P.PIGEON_WALL.x, z), `z ${z}`).toBe(false);
  });
  it('never sticks her: every open spot (a quarter-metre grid) is joined to the arrival, and every point of interest, the field and its rings are among them', () => {
    const step = 0.25, w = Math.round((B.maxX - B.minX) / step), d = Math.round((B.maxZ - B.minZ) / step);
    const at = (i, j) => [B.minX + i * step, B.minZ + j * step];
    const open = (i, j) => i >= 0 && j >= 0 && i <= w && j <= d && isWalkableAt(area, ...at(i, j));
    const start = [Math.round((SPAWN.x - B.minX) / step), Math.round((SPAWN.z - B.minZ) / step)];
    expect(open(...start)).toBe(true);
    const seen = new Set([String(start)]), stack = [start];
    while (stack.length) {
      const [i, j] = stack.pop() ?? start;
      for (const [p, q] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1], [i + 1, j + 1], [i - 1, j - 1], [i + 1, j - 1], [i - 1, j + 1]]) {
        if (seen.has(`${p},${q}`) || !open(p, q)) continue;
        const [x0, z0] = at(i, j), [x1, z1] = at(p, q);
        if (!ground.canStep(x0, z0, x1, z1)) continue; // a rim of the field's flat is a wall
        seen.add(`${p},${q}`); stack.push([p, q]);
      }
    }
    const stranded = [];
    for (let i = 0; i <= w; i++) for (let j = 0; j <= d; j++) if (open(i, j) && !seen.has(`${i},${j}`)) { const [x, z] = at(i, j); if (ground.y(x, z) === 0 && !(x > 4 && x < 36 && z > -36 && z < -12)) stranded.push([x, z]); }
    expect(stranded.slice(0, 5)).toEqual([]);
    const reach = (x, z) => seen.has(`${Math.round((x - B.minX) / step)},${Math.round((z - B.minZ) / step)}`);
    for (const p of P.CHIMNEYVALE_POIS) expect(reach(p.x, p.z), `point of interest ${p.x},${p.z}`).toBe(true);
    for (const r of P.RINGS) expect(reach(r.x, r.z), `ring ${r.x},${r.z}`).toBe(true);
    expect(reach(P.LAUNCH_FIELD.x, P.LAUNCH_FIELD.z)).toBe(true);
    expect(seen.size).toBeGreaterThan(30000);
  });
  it('lets her up onto the field and down again with no drop: the ramps climb under a third, the flat is 1.2 m, the rest is level', () => {
    expect(ground.y(P.RIM.x, P.RIM.z)).toBeCloseTo(1.2, 5);
    expect(ground.y(SPAWN.x, SPAWN.z)).toBe(0);
    for (const r of P.RAMPS) {
      const len = Math.hypot(r.x1 - r.x0, r.z1 - r.z0);
      expect(r.y / len).toBeLessThan(G.MAX_PATH_GRADE);
      let last = 0;
      for (let t = 0; t <= 1.0001; t += 0.02) {
        const x = r.x0 + (r.x1 - r.x0) * t, z = r.z0 + (r.z1 - r.z0) * t, y = ground.y(x, z);
        expect(y, `ramp at ${x},${z}`).toBeGreaterThanOrEqual(last - 1e-9); // never a dip on the way up
        expect(y - last, `ramp at ${x},${z}`).toBeLessThan(0.1);
        last = y;
      }
      expect(last).toBeCloseTo(1.2, 5);
      const t2 = (t) => [r.x0 + (r.x1 - r.x0) * t, r.z0 + (r.z1 - r.z0) * t];
      expect(ground.canStep(...t2(0), ...t2(1)), 'up the ramp').toBe(true);
      expect(ground.canStep(...t2(1), ...t2(0)), 'down the ramp').toBe(true);
    }
    expect(ground.canStep(P.RIM.x - P.RIM.w / 2 - 1, P.RIM.z, P.RIM.x - P.RIM.w / 2 + 1, P.RIM.z), 'the west rim is a wall').toBe(false);
  });
  it('lands the lane at the south ramp, so the way to the field is one walk', () => {
    const [x, z] = P.PATHS[0].segs.at(-1).slice(2);
    expect(RAMP_HAS(x, z)).toBe(true);
    function RAMP_HAS(px, pz) { return P.RAMPS.some((r) => Math.abs(px - r.x0) <= P.RAMP_WIDTH / 2 && pz <= Math.max(r.z0, r.z1) && pz >= Math.min(r.z0, r.z1)); }
  });
  it('is plain data: no THREE, no clock, no Math.random in the plan files', () => {
    for (const f of ['src/world/chimneyvaleplan.js', 'src/world/cappadociavalleyplan.js']) expect(readSource(f), f).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Chimney Valley: the built place', () => {
  const scene = new THREE.Scene();
  const built = build(scene);
  it('is the plan\'s place: name, bounds, spawn, ground, colliders, the first-light look, no weather and no strays', () => {
    expect(built.name).toBe(P.CHIMNEYVALE_NAME);
    expect(built.bounds).toEqual(B);
    expect(built.spawn).toEqual(SPAWN);
    expect(built.colliders).toEqual(colliders);
    expect(built.ground.y(P.RIM.x, P.RIM.z)).toBeCloseTo(1.2, 5);
    expect(built.evening).toBe(true);
    expect(built.strayCap).toBe(0);
    expect(built.pois).toHaveLength(P.CHIMNEYVALE_POIS.length);
    expect(built.waters).toEqual([]);
    expect(built.life).toBeUndefined(); // nothing alive in slice 1
  });
  it('draws the ground, the horizon, the lane and the stage\'s pieces in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    expect(names).toContain('pathTrail');
    expect(names).toContain('chimneyvale:solid');
    expect(names).toContain('chimneyvale:flat');
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(30000);
    expect(scene.children.length).toBeLessThan(40);
  });
  it('reads the plan, never copies its numbers', () => {
    const src = readSource('src/world/chimneyvaleplan.js') + readSource('src/world/chimneyvale.js') + readSource('src/world/chimneyvalestageb.js');
    expect(src).toMatch(/cappadociavalleyplan\.js/);
    expect(src).not.toMatch(/-48|-42, maxZ/); // the bounds are the plan's
  });
});
