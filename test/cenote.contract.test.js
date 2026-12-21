// The Cenote Pueblo contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// The numbers of the place are Codex's plan (test/cenotepueblo.contract.test.js reads the plan on its own); these rows read the world's layer on top of it (src/world/cenoteplan.js).
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/cenoteplan.js';
import * as Q from '../src/world/cenotepuebloplan.js';
import { MAX_PATH_GRADE, STEP_MAX } from '../src/ground.js';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as LP from '../src/world/cenotelifeplan.js';

stubCanvasDocument();
const { loadCenoteStages } = await import('../src/world/cenotestages.js');
await loadCenoteStages();
const { build } = await import('../src/world/cenote.js');

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js)
const B = P.CENOTE_BOUNDS;
const S = P.CENOTE_SPAWN;
const colliders = P.cenoteColliders();
const ground = P.createCenoteGround();
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
const hit = (x, z, pad = CAT_R) => colliders.find((c) => Math.hypot(x - c.x, z - c.z) < c.r + pad);
const inPool = (x, z) => !P.onPath(x, z) && Math.hypot(x - Q.CENOTE.x, z - Q.CENOTE.z) <= Q.CENOTE.r;
const walkable = (x, z) => inside(x, z) && !inPool(x, z) && !hit(x, z);
/** Every 0.5 m cell a child without Sea Legs can reach from the spawn: dry, clear of solids, and each step allowed by the ground's own edge rule. */
function flood() {
  const step = 0.5, seen = new Set(), q = [[Math.round(S.x / step), Math.round(S.z / step)]];
  while (q.length) {
    const [i, j] = q.pop(), key = i + ',' + j;
    if (seen.has(key) || !walkable(i * step, j * step)) continue;
    seen.add(key);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (ground.canStep(i * step, j * step, (i + di) * step, (j + dj) * step)) q.push([i + di, j + dj]);
  }
  const near = (x, z, d) => { for (let a = -d; a <= d; a += step) for (let c = -d; c <= d; c += step) if (Math.hypot(a, c) <= d && seen.has(Math.round((x + a) / step) + ',' + Math.round((z + c) / step))) return true; return false; };
  return { seen, near, step };
}

describe('Cenote Pueblo: the layout', () => {
  it('takes its name, bounds, spawn and points of interest from the plan', () => {
    expect(P.CENOTE_NAME).toBe(Q.CENOTEPUEBLO_NAME);
    expect(P.CENOTE_BOUNDS).toBe(Q.CENOTEPUEBLO_BOUNDS);
    expect(P.CENOTE_SPAWN).toBe(Q.CENOTEPUEBLO_SPAWN);
    expect(P.CENOTE_POIS).toBe(Q.CENOTEPUEBLO_POIS);
    expect(P.CENOTE_WATER).toEqual({ id: 'cenote', kind: 'circle', x: 0, z: 40, r: 8, shallow: 3 });
  });
  it('puts the spawn on dry ground, on the lane side of the water, clear of every solid', () => {
    expect(inside(S.x, S.z)).toBe(true);
    expect(inPool(S.x, S.z)).toBe(false);
    expect(hit(S.x, S.z)).toBeUndefined();
    expect(ground.y(S.x, S.z)).toBe(0);
  });
  it('reaches every free point of interest from the spawn on foot, ground edges included', () => {
    const { seen, near } = flood();
    expect(seen.size).toBeGreaterThan(8000);
    for (const p of P.CENOTE_POIS) { if (inPool(p.x, p.z)) continue; const c = hit(p.x, p.z, 0); expect(near(p.x, p.z, c ? c.r + CAT_R + 2 : 0.5), `${p.x},${p.z}`).toBe(true); }
  });
  it('reaches the whole lane, the landings and the plaza (nothing walls her out of any part of the hill)', () => {
    const { seen } = flood();
    for (let z = 30; z >= -44; z -= 1) expect(seen.has('0,' + Math.round(z / 0.5)), `lane z ${z}`).toBe(true);
    for (const [x, z] of [[-6, -38], [6, -38], [-8, -33], [8, -33]]) expect(seen.has(Math.round(x / 0.5) + ',' + Math.round(z / 0.5)), `plaza ${x},${z}`).toBe(true);
  });
  it('never lets her walk into the water band by land, and keeps the apron a clear ring all round', () => {
    const { seen, step } = flood();
    for (const key of seen) { const [i, j] = key.split(',').map(Number); expect(inPool(i * step, j * step)).toBe(false); }
    for (let a = 0; a < 360; a += 5) { // the ring r 8..9.2: a collider never closer than 0.5 m outside it, walkable at its middle where it is inside the box
      const x = Q.CENOTE.x + Math.cos((a * Math.PI) / 180) * 8.6, z = Q.CENOTE.z + Math.sin((a * Math.PI) / 180) * 8.6;
      if (inside(x, z)) expect(hit(x, z), `apron ${a}`).toBeUndefined();
    }
    for (const c of colliders) expect(Math.hypot(c.x - Q.CENOTE.x, c.z - Q.CENOTE.z) - c.r, `${c.x},${c.z}`).toBeGreaterThanOrEqual(Q.APRON.rMax + 0.5 - 1e-9);
  });
  it('stands nothing on the lane or the plaza strip (its middle 3 m wide), the landings or the terraces paths', () => {
    for (const c of colliders) expect(Q.pathGap(c.x, c.z) - c.r, `${c.x},${c.z} r${c.r}`).toBeGreaterThanOrEqual(-0.05);
  });
  it('climbs the hill by ramps under 10 degrees and three flat landings, and never drops her going uphill', () => {
    expect(P.hillY(30)).toBe(0);
    let prev = 0, flat = 0;
    for (let z = 30; z >= -50; z -= 0.5) {
      const y = ground.y(0, z);
      expect(y).toBeGreaterThanOrEqual(prev - 1e-9);
      expect((y - prev) / 0.5).toBeLessThanOrEqual(Math.tan((10 * Math.PI) / 180) + 1e-9);
      if (z < 30 && Math.abs(y - prev) < 1e-9) flat += 0.5;
      prev = y;
    }
    expect(prev).toBeCloseTo(Q.LANE.rise, 5);
    expect(flat).toBeGreaterThanOrEqual(30); // the two landings and the plaza
    expect(Q.LANE.maxSlope).toBeLessThan(MAX_PATH_GRADE);
    for (const x of [-40, -9, 0, 9, 40]) expect(ground.y(x, -10)).toBe(ground.y(0, -10)); // the same height across the hillside: a house's door and the lane agree
  });
  it('puts the doorway and the iguana wall on flat landings and the plaza on the top', () => {
    expect(P.hillY(Q.DOORWAY.z)).toBe(P.hillY(Q.DOORWAY.z - 4));
    expect(P.hillY(Q.DOORWAY.z)).toBe(P.hillY(Q.DOORWAY.z + 4));
    expect(P.hillY(Q.IGUANA_WALL.z - 4)).toBe(P.hillY(Q.IGUANA_WALL.z + 4));
    expect(P.hillY(Q.PLAZA.z)).toBeCloseTo(Q.LANE.rise, 5);
  });
  it('lets every root stair and the apron stand on the flat (no step of the ground there is a wall or a drop)', () => {
    for (const s of Q.ROOT_STAIRS) {
      expect(ground.y(s.x, s.z)).toBe(0);
      for (let a = 0; a < 360; a += 30) expect(ground.canStep(s.x, s.z, s.x + Math.cos(a) * 1.5, s.z + Math.sin(a) * 1.5)).toBe(true);
    }
    expect(STEP_MAX).toBeGreaterThan(0);
  });
  it('keeps the rim clear of the apron and open to the north (the lane arrives), 2 to 3.5 m of limestone round the rest', () => {
    const angles = P.rimAngles();
    expect(angles.length).toBeGreaterThan(10);
    expect(Math.min(...angles)).toBeGreaterThan(0);
    expect(Math.max(...angles)).toBeLessThan(180);
    expect(P.RIM.inner).toBeGreaterThanOrEqual(Q.APRON.rMax + 0.5);
  });
});

// ---- Slice 2: the life (the dog, the iguanas, the motmot, the swallows, the fish; no people: the spec's care rule C1) ----
describe('Cenote Pueblo: the life (slice 2)', () => {
  const at = (x, z) => ({ x, z });
  const out = () => ({ x: 0, y: 0, z: 0, yaw: 0, lift: 0, shuffle: 0, breath: 0, head: 0, tail: 0, flying: false, bank: 0 });
  const Ts = [0, 3.3, 14.9, 15.7, 23.7, 31.9, 120, 999.5];
  const sources = ['src/world/cenotelifeplan.js', 'src/world/cenotelife.js'];

  it('keeps the plan plain: no THREE, no clock, no Math.random; a pure function of T and the cat', () => {
    for (const f of sources) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource(sources[0])).not.toMatch(/from 'three'/);
    for (const T of Ts) expect(LP.dogPose(T, at(-22, -3), out())).toEqual(LP.dogPose(T, at(-22, -3), { ...out(), x: 9 }));
  });
  it('shows only the care rules\' cast (real animals), and no people kit, signs or writing in the life', () => {
    expect(LP.CAST).toEqual(['dog', 'iguana', 'motmot', 'swallow', 'fish']);
    for (const f of sources) {
      const src = readSource(f);
      expect(src, f).not.toMatch(/src\/people|people\/|CanvasTexture|emissive|createElement|fillText/);
    }
    const life = build(new THREE.Scene()).life({});
    const names = [];
    life.group.traverse((o) => names.push(o.name));
    for (const n of names.filter((x) => x.startsWith('cenote:') && x !== 'cenote:life')) expect(LP.CAST.some((c) => n.includes(c)), n).toBe(true);
    life.dispose();
  });
  it('stands the dog on her step and the sound spots on dry, clear, reachable ground', () => {
    const { near } = flood();
    const dog = LP.dogPose(0, undefined, out());
    expect(inside(dog.x, dog.z) && !inPool(dog.x, dog.z)).toBe(true);
    expect(near(dog.x, dog.z, 1.5)).toBe(true); // the lane side of her step is walkable
    expect(dog.y).toBeCloseTo(P.hillY(dog.z) + 0.15, 5);
    for (const s of LP.SOUND_SPOTS) {
      expect(walkable(s.x, s.z), `${s.kind} ${s.x},${s.z}`).toBe(true);
      expect(near(s.x, s.z, 0.5), `${s.kind} reachable`).toBe(true);
    }
  });
  it('keeps the iguanas on the wall\'s coping, five of them, never two on one spot, over every moment', () => {
    const I = Q.IGUANA_WALL, a = out(), b = out();
    expect(LP.IGUANAS).toHaveLength(5);
    for (let T = 0; T < 400; T += 0.7) {
      for (let i = 0; i < 5; i++) {
        LP.iguanaPose(i, T, undefined, a);
        expect(Math.abs(a.x - I.x)).toBeLessThanOrEqual(I.len / 2 - 0.3);
        expect(a.z).toBe(I.z);
        expect(a.y).toBeCloseTo(P.hillY(I.z) + I.h + 0.12, 5);
        for (let j = i + 1; j < 5; j++) { LP.iguanaPose(j, T, undefined, b); expect(Math.abs(a.x - b.x), `${i}/${j} at ${T}`).toBeGreaterThan(0.5); }
      }
    }
    expect(walkable(I.x, I.z + 2)).toBe(true); // the wall's foot, where she looks up from
  });
  it('sits the motmot on the plaza trees\' sunny edges and flits it across, inside the box, above the ground', () => {
    const m = out(), seen = new Set();
    for (let T = 0; T < 70; T += 0.25) {
      LP.motmotPose(T, undefined, m);
      expect(inside(m.x, m.z)).toBe(true);
      expect(m.y).toBeGreaterThan(P.hillY(m.z) + 2);
      seen.add(m.flying ? 'flying' : Math.round(m.x));
    }
    expect(seen.has('flying')).toBe(true);
    expect(seen.size).toBe(3); // both perches and the flight between
  });
  it('keeps the swallows over the pool and the lane\'s foot, and the fish inside the clear water, at every moment, cat or no cat', () => {
    const s = out();
    for (let T = 0; T < 300; T += 0.9) {
      for (let i = 0; i < LP.SWALLOWS.length; i++) { LP.swallowPose(i, T, s); expect(inside(s.x, s.z)).toBe(true); expect(s.y).toBeGreaterThan(P.hillY(s.z) + 2); }
      for (const cat of [undefined, at(0, 36), at(3, 40), at(-6, 44)]) for (let i = 0; i < LP.FISH.length; i++) {
        LP.fishPose(i, T, cat, s);
        expect(Math.hypot(s.x - Q.CENOTE.x, s.z - Q.CENOTE.z), `fish ${i} at ${T}`).toBeLessThanOrEqual(LP.FISH_LIMIT + 1e-9);
        expect(s.y).toBeLessThanOrEqual(0.06); // the back at the surface (the water's top is 0.02; the fish is 0.2 tall)
      }
    }
  });
  it('reacts gently: the dog lifts her head, the iguanas and the fish notice within their radius, none beyond it, nothing moves toward the cat', () => {
    const d = out(), far = at(0, 0), nearDog = at(LP.DOG.x + 3, LP.DOG.z);
    expect(LP.dogPose(5, far, d).head).toBe(0);
    expect(LP.dogPose(5, nearDog, d).head).toBeGreaterThan(0.9);
    expect(LP.NOTICE.dog).toBeLessThanOrEqual(6);
    const ig = out();
    LP.iguanaPose(2, 20, at(0, 0), ig); const quiet = ig.lift;
    LP.iguanaPose(2, 20, at(ig.x, ig.z + 2), ig);
    expect(ig.lift).toBeGreaterThan(quiet);
    const f = out(), p = LP.fishPose(0, 7, undefined, f), x0 = p.x, z0 = p.z;
    const cat = at(x0 + 1, z0);
    LP.fishPose(0, 7, cat, f);
    expect(Math.hypot(f.x - cat.x, f.z - cat.z)).toBeGreaterThan(Math.hypot(x0 - cat.x, z0 - cat.z)); // eased away, never toward
    expect(LP.notice(0, 0, at(40, 40), 6)).toBe(0);
  });
  it('plays only existing sounds, only near a spot, and holds still under reduced motion', () => {
    const src = readSource('src/audiosounds.js');
    for (const s of LP.SOUND_SPOTS) expect(src, s.call).toMatch(new RegExp(`\\b${s.call}\\(volume`));
    expect(new Set(LP.SOUND_SPOTS.map((s) => s.call))).toEqual(new Set(['peep', 'tick']));
    const heard = [], audio = { peep: (v) => heard.push(['peep', v]), tick: (v) => heard.push(['tick', v]) };
    const spot = LP.SOUND_SPOTS[2], life = build(new THREE.Scene()).life({ audio });
    for (let i = 0; i < 300; i++) life.update(0.1, i * 0.1, at(0, 0));
    expect(heard).toHaveLength(0); // far from every spot: silence
    for (let i = 0; i < 300; i++) life.update(0.1, i * 0.1, at(spot.x, spot.z));
    expect(heard.length).toBeGreaterThan(0);
    life.dispose();
    const run = (reducedMotion) => {
      const l = build(new THREE.Scene()).life({ reducedMotion }), mesh = () => l.group.getObjectByName('cenote:fish').instanceMatrix.array.join();
      const first = mesh();
      for (let i = 0; i < 40; i++) l.update(0.1, i * 0.1, at(0, 30));
      const r = { first, last: mesh() };
      l.dispose();
      return r;
    };
    const still = run(true), moving = run(false);
    expect(still.last).toBe(still.first);
    expect(moving.last).not.toBe(moving.first);
  });
  it('draws the life in at most eight meshes, disposes cleanly twice, and leaves nothing in the scene after', () => {
    const s = new THREE.Scene(), a = build(s), before = s.children.length, life = a.life({});
    let draws = 0;
    life.group.traverse((o) => { if (o.isMesh) draws++; });
    expect(draws).toBeLessThanOrEqual(8);
    expect(s.children.length).toBe(before + 1);
    expect(() => { life.update(0.016, 0, at(0, 36)); life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.children.length).toBe(before);
  });
});
