// The Bamboo Mist contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout), design docs/superpowers/specs/2026-12-10-bamboo-mist-design.md: the world is built from src/world/bamboomistplan.js (its numbers are pinned in test/bamboomist.contract.test.js); here are the walk flood
// over the real ground (every free point reachable from the spawn), the boards a cat steps on and off freely (never a wall, never a drop), nothing standing on the boards, and the drawn place under its budget.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/bambooplan.js');
const { loadBambooStages } = await import('../src/world/bamboostages.js');
await loadBambooStages(); // stage b (the boards, the hut, the posts and the bamboo) is part of the place
const { build } = await import('../src/world/bamboo.js');
const { isWalkableAt } = await import('../src/player.js');
const { validateGround, STEP_MAX } = await import('../src/ground.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');

const scene = new THREE.Scene();
const area = build(scene);
const ground = area.ground;
const STEP = 0.5;
const B = P.BAMBOO_BOUNDS;
const standable = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z);

/** The four-neighbour flood on a 0.5 m grid from the spawn, across the ground's own step rule. */
function flood() {
  const nx = Math.round((B.maxX - B.minX) / STEP) + 1, nz = Math.round((B.maxZ - B.minZ) / STEP) + 1;
  const seen = new Uint8Array(nx * nz);
  const at = (/** @type {number} */ i, /** @type {number} */ j) => [B.minX + i * STEP, B.minZ + j * STEP];
  const si = Math.round((area.spawn.x - B.minX) / STEP), sj = Math.round((area.spawn.z - B.minZ) / STEP);
  expect(standable(...at(si, sj)), 'the spawn is free').toBe(true);
  const stack = [[si, sj]];
  seen[si * nz + sj] = 1;
  while (stack.length) {
    const [i, j] = /** @type {number[]} */ (stack.pop());
    const [x, z] = at(i, j);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q]) continue;
      const [px, pz] = at(p, q);
      if (!standable(px, pz) || !ground.canStep(x, z, px, pz)) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  const cells = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [x, z] = at(i, j); cells.push({ x, z, free: standable(x, z), reached: seen[i * nz + j] === 1 }); }
  const reachesWithin = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => cells.some((c) => c.reached && Math.hypot(c.x - x, c.z - z) <= r);
  return { cells, reachesWithin };
}
const F = flood();

describe('Bamboo Mist: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.BAMBOO_NAME).toBe('Bamboo Mist');
    expect(P.BAMBOO_SPAWN.x).toBeGreaterThan(B.minX);
    expect(P.BAMBOO_SPAWN.x).toBeLessThan(B.maxX);
    expect(P.BAMBOO_SPAWN.z).toBeGreaterThan(B.minZ);
    expect(P.BAMBOO_SPAWN.z).toBeLessThan(B.maxZ);
  });
});

describe('Bamboo Mist: the layout (slice 1)', () => {
  it('is a dev-switch place (?bamboo=1 only), built from the plan, with no story, no jobs, no catalogue row and no save key of its own', () => {
    expect(DEV_WORLD_IDS).toContain('bamboo');
    expect(area.name).toBe('Bamboo Mist');
    expect(area.bounds).toEqual(B);
    expect(area.spawn).toEqual(P.BAMBOOMIST_SPAWN);
    expect(area.ground).toBe(P.BAMBOOMIST_GROUND);
    expect(area.ground.flat).toBe(false);
    expect(area.colliders).toEqual(P.bambooMistColliders());
    expect(area.pois).toEqual(P.BAMBOOMIST_POIS);
    expect(area.waters).toEqual([]); // wadeable shallows: no swimming
    expect(area.perches).toEqual([]);
    expect(area.collectibles).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
    expect(typeof area.life).toBe('function'); // slice 2: the heron, frogs and tabby (the life rows below)
  });
  it('sets the cool fixed fog and a sky whose horizon stop is the fog colour', () => {
    const f = /** @type {THREE.Fog} */ (scene.fog);
    expect([f.near, f.far, f.color.getHex()]).toEqual([P.FOG.near, P.FOG.far, P.FOG.colour]);
  });
  it('stands on a finite ground: the boards 0.1 m up (a legal step, so never a wall) and the rest flat', () => {
    expect(validateGround(P.bambooMistGroundSpec())).toEqual([]);
    expect(P.BOARD_Y).toBeLessThanOrEqual(STEP_MAX);
    expect(ground.y(P.BAMBOO_SPAWN.x, P.BAMBOO_SPAWN.z)).toBe(P.BOARD_Y);
    for (const [x, z] of [[0, 0], [30, 25], [-38, -20], [40, -30]]) expect(ground.y(x, z)).toBe(0);
    for (const p of [P.LOOKOUT, P.FOG_PAD, P.HUT, ...P.BAMBOO_POIS.filter((q) => P.onPath(q.x, q.z))]) expect(ground.y(p.x, p.z), `${p.x}, ${p.z}`).toBe(P.BOARD_Y);
  });
  it('lets her reach every free point from the spawn (the walk flood over the real ground, colliders and cat width included)', () => {
    const free = F.cells.filter((c) => c.free);
    expect(free.length).toBeGreaterThan(18000);
    expect(free.filter((c) => !c.reached).map((c) => [c.x, c.z])).toEqual([]);
  });
  it('reaches every point of interest, the stream crossing, the lookout, the fog bank, the hut veranda, the pond bank and the three chime posts', () => {
    for (const p of [...P.BAMBOO_POIS, ...P.CHIME_POSTS, P.HERON_POST, P.LOOKOUT, P.FOG_PAD]) expect(F.reachesWithin(p.x, p.z, 0.75), `${p.x}, ${p.z}`).toBe(true);
    for (const z of P.ZONES) expect(F.reachesWithin(z.x, z.z, z.id === 'hut' ? 2.6 : 0.75), z.id).toBe(true); // the hut's centre is inside its room: its veranda is the point
  });
  it('lets her step onto and off the boards from either side anywhere along them (no wall, no drop: a rim under STEP_MAX)', () => {
    let tried = 0;
    for (const g of P.PATHS) for (const [x0, z0, x1, z1] of g.segs) {
      const len = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / len, nz = (x1 - x0) / len;
      for (let d = 0.5; d < len; d += 1) {
        const x = x0 + ((x1 - x0) * d) / len, z = z0 + ((z1 - z0) * d) / len;
        for (const s of [-1, 1]) {
          const ox = x + nx * s * (g.w / 2 + 0.6), oz = z + nz * s * (g.w / 2 + 0.6);
          if (!standable(ox, oz)) continue; // the hut's room, or the bounds
          tried++;
          expect(ground.canStep(x, z, ox, oz), `off ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
          expect(ground.canStep(ox, oz, x, z), `on ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
        }
      }
    }
    expect(tried).toBeGreaterThan(300);
  });
  it('crosses the stream on the boards (dry, 0.1 m up) and anywhere else by wading (shallow, never a barrier)', () => {
    expect(P.inWater(-30, 4.6)).toBe(true);
    expect(standable(-30, 4.6)).toBe(true);
    expect(F.reachesWithin(-30, 4.6, 0.5) && F.reachesWithin(30, 2.4, 0.5)).toBe(true);
    expect(ground.y(-30, 4.6)).toBe(0);
    expect(ground.y(-18, 4)).toBe(P.BOARD_Y); // on the bridge
  });
  it('stands nothing on the boards: no collider, chime post, heron post or bamboo stalk on the path, none on the lookout, the fog pad or the hut deck, and the stilt feet clear of the boards', () => {
    for (const c of area.colliders.slice(1)) expect(P.pathGap(c.x, c.z) - c.r, `foot ${c.x}, ${c.z}`).toBeGreaterThan(0);
    for (const c of [...P.CHIME_POSTS, P.HERON_POST]) {
      expect(P.pathGap(c.x, c.z), `post ${c.x}, ${c.z}`).toBeGreaterThan(0.3);
      expect(Math.abs(c.x - P.LOOKOUT.x) > P.LOOKOUT.platform.w / 2 + 0.3 || Math.abs(c.z - P.LOOKOUT.z) > P.LOOKOUT.platform.d / 2 + 0.3, `post ${c.x}, ${c.z} off the platform`).toBe(true);
    }
    for (const s of P.bambooStalks()) expect(P.pathGap(s.x, s.z)).toBeGreaterThan(0.5);
    expect(P.pathGap(area.colliders[0].x, area.colliders[0].z) - area.colliders[0].r, 'the hut room clear of the loop').toBeGreaterThan(0.5);
  });
  it('closes the loop: every boards segment starts where another ends (no gap in the walk), and the bamboo wall has no gap (an edge stalk every 1.3 m)', () => {
    const ends = P.PATHS[1].segs.flatMap(([a, b, c, d]) => [[a, b], [c, d]]);
    for (const [x, z] of ends) expect(ends.filter(([u, v]) => u === x && v === z).length, `${x}, ${z}`).toBe(2);
    const wall = /** @type {THREE.Mesh} */ (scene.getObjectByName('bamboo:culms'));
    expect(wall).toBeTruthy();
    const pos = wall.geometry.attributes.position;
    const rim = new Set();
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); if (Math.min(x - B.minX, B.maxX - x) < 2.4 || Math.min(z - B.minZ, B.maxZ - z) < 2.4) rim.add(`${Math.round(x * 4)},${Math.round(z * 4)}`); }
    expect(rim.size).toBeGreaterThan(400);
  });
  it('draws the boards, the bridge rails, the hut, the posts, the bamboo, the reeds, the pads and the water in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['bamboo-water:water', 'bamboo:planks', 'bamboo:beams', 'bamboo:rope', 'bamboo:posts', 'bamboo:walls', 'bamboo:roof', 'bamboo:culms', 'bamboo:leaves', 'bamboo:reeds', 'bamboo:pads']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris, `triangles ${tris}`).toBeLessThan(20000);
    expect(scene.children.length).toBeLessThan(20);
  });
});

// Slice 2 (the life): the heron on its post, two frogs that hop to a pad, the tabby asleep in her basket, a few mist wisps; all from src/world/bamboomistlifemove.js (a pure function of one clock) and drawn by bamboomistlife.js.
describe('Bamboo Mist: the life (slice 2)', async () => {
  const LP = await import('../src/world/bamboomistlifeplan.js');
  const LM = await import('../src/world/bamboomistlifemove.js');
  const { readSource } = await import('./helpers/readsrc.js');
  const at = (/** @type {number} */ x, /** @type {number} */ z) => ({ x, z });
  const mk = (/** @type {Record<string, unknown>} */ ctx = {}) => { const s = new THREE.Scene(); return { s, life: /** @type {any} */ (build(s).life)(ctx) }; };
  const hp = () => ({ x: 0, y: 0, z: 0, yaw: 0, neck: 0, head: 0, near: false });

  it('is part of the place, and disposes cleanly twice', () => {
    expect(typeof area.life).toBe('function');
    const { life } = mk();
    expect(() => { life.update(0.016, 0, at(0, 0)); life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
  });
  it('puts every creature at the plan spot and keeps the wisps inside sensible numbers', () => {
    const { life } = mk({ reducedMotion: true });
    life.update(0.1, 0, at(-34, 26));
    const names = life.group.children.map((/** @type {THREE.Object3D} */ c) => c.name);
    for (const n of ['bamboo:heron', 'bamboo:frog:0', 'bamboo:frog:1', 'bamboo:tabby', 'bamboo:basket', 'bamboo:wisps']) expect(names).toContain(n);
    const tabby = /** @type {THREE.Object3D} */ (life.group.getObjectByName('bamboo:tabby'));
    expect([tabby.position.x, tabby.position.z]).toEqual([LP.TABBY.x, LP.TABBY.z]);
    const heron = /** @type {THREE.Object3D} */ (life.group.getObjectByName('bamboo:heron'));
    expect([heron.position.x, heron.position.y, heron.position.z]).toEqual([LP.HERON.x, P.HERON_POST.h, LP.HERON.z]);
    for (const T of [0, 17.3, 91, 400]) for (let i = 0; i < 24; i++) { const w = LM.wispPose(i, T, { x: 0, y: 0, z: 0 }); expect(w.y).toBeGreaterThan(0); expect(Number.isFinite(w.x + w.z)).toBe(true); }
    life.dispose();
  });
  it('is a pure function of the clock: same T, same pose, whatever was asked before', () => {
    const a = LM.heronPose(33, at(-10, 5), hp());
    LM.heronPose(80, at(30, 30), hp());
    expect(LM.heronPose(33, at(-10, 5), hp())).toEqual(a);
    for (let t = 0; t < 400; t += 3.7) { const g = LM.windPush(t); expect(g >= 0 && g <= 1).toBe(true); }
  });
  it('lets the heron turn its head toward the cat and stretch a little, but never leave its post', () => {
    const far = LM.heronPose(5, at(30, 30), hp());
    const nearer = LM.heronPose(5, at(LP.HERON.x + 2, LP.HERON.z + 3), hp());
    expect(nearer.near).toBe(true);
    expect(nearer.yaw).not.toBe(far.yaw);
    expect(nearer.neck).toBeGreaterThan(far.neck);
    expect([nearer.x, nearer.z]).toEqual([LP.HERON.x, LP.HERON.z]);
  });
  it('hops each frog to a lily pad when she comes near, and ends every hop on the ground or the pad (never mid-air)', () => {
    const pads = P.lilyPads();
    LM.FROG_PADS.forEach((p) => expect(pads.some((q) => q.x === p.x && q.z === p.z)).toBe(true));
    const { life } = mk();
    life.update(0.1, 0, at(-30, 20));
    expect(life.state().frogs.every((/** @type {{ onPad: boolean, hopping: boolean }} */ f) => !f.onPad && !f.hopping)).toBe(true);
    const by = at(LP.FROGS[0].x - 1.5, LP.FROGS[0].z);
    life.update(0.1, 0, by);
    expect(life.state().frogs[0].hopping).toBe(true);
    let peak = 0;
    for (let i = 0; i < 20; i++) { life.update(0.1, 0, by); peak = Math.max(peak, life.state().frogs[0].y); }
    expect(peak).toBeGreaterThan(0);
    const f = life.state().frogs[0];
    expect([f.onPad, f.hopping, f.x, f.z]).toEqual([true, false, LM.FROG_PADS[0].x, LM.FROG_PADS[0].z]);
    expect(f.y).toBeLessThan(0.1);
    for (let i = 0; i < 20; i++) life.update(0.1, 0, at(-30, 20)); // she leaves: it hops home
    expect(life.state().frogs[0]).toMatchObject({ onPad: false, hopping: false, x: LP.FROGS[0].x, z: LP.FROGS[0].z });
    life.dispose();
  });
  it('keeps the tabby asleep: an ear turns when the cat is near, her place never changes', () => {
    const { life } = mk();
    life.update(0.1, 0, at(LP.TABBY.x - 2, LP.TABBY.z));
    expect(life.state().tabby.near).toBe(true);
    expect(life.state().tabby.ear).toBeGreaterThan(0);
    const t = /** @type {THREE.Object3D} */ (life.group.getObjectByName('bamboo:tabby'));
    expect([t.position.x, t.position.z]).toEqual([LP.TABBY.x, LP.TABBY.z]);
    life.dispose();
  });
  it('holds still under reduced motion: the clock does not run, nothing hops, no sound', () => {
    const calls = /** @type {string[]} */ ([]);
    const { life } = mk({ reducedMotion: true, audio: { peep: () => calls.push('peep'), creak: () => calls.push('creak') } });
    const first = JSON.stringify(life.state().frogs);
    for (let i = 0; i < 300; i++) life.update(0.1, i * 0.1, at(LP.FROGS[0].x - 1, LP.FROGS[0].z));
    expect(JSON.stringify(life.state().frogs)).toBe(first);
    expect(calls).toEqual([]);
    life.dispose();
  });
  it('wires the sound spots to the game\'s own calls only: a peep near the pond, a rare dry croak never when she is close', () => {
    const calls = /** @type {string[]} */ ([]);
    const audio = { peep: () => calls.push('peep'), creak: () => calls.push('creak') };
    const near = mk({ audio }); for (let i = 0; i < 700; i++) near.life.update(0.1, 0, at(LP.HERON.x + 2, LP.HERON.z + 1)); near.life.dispose();
    expect(calls).not.toContain('creak'); // she stands by the heron: it keeps quiet
    const pond = mk({ audio }); for (let i = 0; i < 700; i++) pond.life.update(0.1, 0, at(LP.FROGS[0].x + 3, LP.FROGS[0].z)); pond.life.dispose();
    expect(calls).toContain('peep');
    expect(LM.croakOk(at(LP.HERON.x + 10, LP.HERON.z))).toBe(true);
    expect(LM.croakOk(at(LP.HERON.x + 2, LP.HERON.z))).toBe(false);
    expect(() => { const q = mk({ audio: null }); for (let i = 0; i < 700; i++) q.life.update(0.1, 0, at(LP.FROGS[0].x, LP.FROGS[0].z)); q.life.dispose(); }).not.toThrow();
  });
  it('keeps the life light: few draws, the bare rung has fewer wisps, and the files draw no random number or clock', () => {
    const { life } = mk();
    let draws = 0;
    life.group.traverse((/** @type {any} */ o) => { if (o.isMesh || o.isPoints) draws++; });
    expect(draws).toBeLessThanOrEqual(12);
    const full = life.state().wisps;
    life.dispose();
    expect(mk({ tier: { bare: true } }).life.state().wisps).toBeLessThan(full);
    for (const f of ['src/world/bamboomistlifemove.js', 'src/world/bamboomistlife.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/bamboomistlifemove.js')).not.toMatch(/from 'three'/);
  });
});
