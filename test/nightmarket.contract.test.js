// The Night Market contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout) walks the plan's own ground with the walk's rules: the flood below asks the ground's canStep and the colliders for every 0.25 m step.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/nightmarketplan.js';
import * as LP from '../src/world/nightmarketlifeplan.js';
import { readSource } from './helpers/readsrc.js';

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js)
const B = P.NIGHTMARKET_BOUNDS;
const S = P.NIGHTMARKET_SPAWN;
const G = P.NIGHTMARKET_GROUND;
const STEP = 0.25;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;

/** Every cell a cat WALKING can stand on from the spawn: 0.25 m grid, eight neighbours, each step asked of the ground and the colliders. */
function flood() {
  const colliders = P.nightMarketColliders();
  const nx = Math.round((B.maxX - B.minX) / STEP) + 1, nz = Math.round((B.maxZ - B.minZ) / STEP) + 1;
  const at = (i, j) => [B.minX + i * STEP, B.minZ + j * STEP];
  const ok = (i, j) => { const [x, z] = at(i, j); return colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_R); };
  const seen = new Uint8Array(nx * nz);
  const stack = [[Math.round((S.x - B.minX) / STEP), Math.round((S.z - B.minZ) / STEP)]];
  seen[stack[0][0] * nz + stack[0][1]] = 1;
  const cells = [];
  while (stack.length) {
    const [i, j] = stack.pop(); const [x, z] = at(i, j);
    cells.push({ x, z, y: G.y(x, z) });
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q] || !ok(p, q)) continue;
      const [x2, z2] = at(p, q);
      if (!G.canStep(x, z, x2, z2)) continue;
      seen[p * nz + q] = 1; stack.push([p, q]);
    }
  }
  return { cells, colliders, near: (x, z, d = 0.6) => cells.some((c) => Math.hypot(c.x - x, c.z - z) <= d) };
}
let cached;
const walk = () => (cached ??= flood());
const inRect = (x, z, r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
const clear = (x, z, colliders) => colliders.find((c) => Math.hypot(x - c.x, z - c.z) < c.r + CAT_R);

describe('Night Market: the plan', () => {
  it('pins its name, bounds and spawn', () => {
    expect(P.NIGHTMARKET_NAME).toBe('The Lantern Night Market');
    expect(B).toEqual({ minX: -36, maxX: 36, minZ: -30, maxZ: 30 });
    expect(S).toEqual({ x: 0, z: 27 });
  });
  it('puts the arrival 1 m inside a path, inside the bounds, clear of every collider, on the ground', () => {
    expect(inside(S.x, S.z)).toBe(true);
    expect(P.pathGap(S.x, S.z)).toBeLessThanOrEqual(-1);
    expect(clear(S.x, S.z, P.nightMarketColliders())).toBeUndefined();
    expect(G.y(S.x, S.z)).toBe(0);
  });
  it('has no water at all', () => {
    expect(P.inWater(0, 0)).toBe(false);
    expect(P.inWater(S.x, S.z)).toBe(false);
  });
});

describe('Night Market: the layout (slice 1)', () => {
  it('keeps every point of interest inside the bounds and lets her reach each on foot from the spawn, with the ground and the colliders', () => {
    const { near } = walk();
    expect(P.NIGHTMARKET_POIS.length).toBeGreaterThanOrEqual(8);
    for (const p of P.NIGHTMARKET_POIS) { expect(inside(p.x, p.z)).toBe(true); expect(near(p.x, p.z), `${p.x},${p.z}`).toBe(true); }
  });

  it('reaches every free point of the plan: the zones, the stalls\' fronts, the tanks\' sides, the bench and the doors, none cut off', () => {
    const { cells, near } = walk();
    expect(cells.length).toBeGreaterThan(9000);
    for (const z of P.ZONES) expect(near(z.x, z.z, 1.2), z.id).toBe(true);
    for (const t of P.ROOF_TANKS) expect(near(t.x + 1.6, t.z, 0.5), `beside a tank ${t.x},${t.z}`).toBe(true);
    for (const s of P.STALLS) expect(near(s.x, s.side === 'N' ? s.z + 1.5 : s.side === 'S' ? s.z - 1.5 : s.z, 1.5), `in front of ${s.id}`).toBe(true);
    expect(near(25.5, -22.5, 0.3)).toBe(true); // the bench's front
    expect(near(30, -23.5, 0.3)).toBe(true); // the closed doors' front
  });

  it('keeps every lane\'s centreline open: nothing solid stands on a path, and every centreline point is reachable', () => {
    const { colliders, near } = walk();
    for (const g of P.PATHS) {
      for (const [ax, az, bx, bz] of g.segs) {
        const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
        for (let i = 0; i <= n; i++) {
          const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
          expect(clear(x, z, colliders), `${x},${z}`).toBeUndefined();
          expect(near(x, z, 0.3), `${x},${z}`).toBe(true);
        }
      }
    }
  });

  it('keeps every lane wide enough for two cats: no stall counter or wall leaves under 1.4 m for the cat\'s middle', () => {
    const { colliders } = walk();
    for (const g of P.PATHS) {
      for (const [ax, az, bx, bz] of g.segs) {
        const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 0.5);
        const ux = -(bz - az) / len, uz = (bx - ax) / len; // across the lane
        for (let i = 0; i <= n; i++) {
          const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
          let lo = g.w / 2, hi = g.w / 2; // how far each side is free of a collider
          for (let d = 0; d <= g.w / 2; d += 0.05) { if (clear(x + ux * d, z + uz * d, colliders)) { hi = d; break; } }
          for (let d = 0; d <= g.w / 2; d += 0.05) { if (clear(x - ux * d, z - uz * d, colliders)) { lo = d; break; } }
          expect(lo + hi, `${x},${z}`).toBeGreaterThanOrEqual(1.4);
        }
      }
    }
  });

  it('puts the stairs\' ramp in 1 in 3 or gentler, never a drop: climbed and descended step by step, every station at its height', () => {
    const R = P.STAIR_RUN;
    expect(R.upAtTurn / Math.abs(R.zTurn - R.z0)).toBeLessThanOrEqual(1 / 3);
    let prev = 0;
    for (let z = R.z0; z > R.zTurn; z -= 0.05) {
      const y = G.y(R.x, z);
      expect(y).toBeGreaterThanOrEqual(prev - 1e-9); // it never dips on the way up
      expect(G.canStep(R.x, z, R.x, z - 0.05)).toBe(true);
      expect(G.canStep(R.x, z - 0.05, R.x, z)).toBe(true); // and every climb has its drop
      prev = y;
    }
    prev = R.upAtTurn;
    for (let x = R.x; x > R.roofX; x -= 0.05) {
      const y = G.y(x, R.z1);
      expect(y).toBeGreaterThanOrEqual(prev - 1e-9);
      expect(G.canStep(x, R.z1, x - 0.05, R.z1)).toBe(true);
      expect(G.canStep(x - 0.05, R.z1, x, R.z1)).toBe(true);
      prev = y;
    }
    expect(G.y(R.x, R.z0)).toBe(0); // lane 0 at its foot
    expect(G.y(R.roofX, R.z1)).toBeCloseTo(P.ROOF.up, 6);
    const { near } = walk();
    for (const c of P.CLIMB) { expect(G.y(c.x, c.z)).toBeCloseTo(c.up, 1); expect(near(c.x, c.z, 0.3), c.id).toBe(true); }
    expect(P.CLIMB[0].up).toBe(P.STAIRS.mezz);
  });

  it('reaches the roof only by the stairs and the temple step only by its wide front: the edges are walls', () => {
    const { cells } = walk();
    const roof = cells.filter((c) => c.y > 5);
    expect(roof.length).toBeGreaterThan(300);
    for (const c of roof) expect(c.x <= P.STAIR_RUN.x + 0.1 && c.z <= P.ROOF.zMax + 0.1 && c.z >= P.STAIR_RUN.z1 - 1.3, `${c.x},${c.z}`).toBe(true);
    const step = cells.filter((c) => c.x > 15 && c.y > 1.1 && c.y < 1.3); // (the stairs pass 1.2 m too, far to the west)
    expect(step.length).toBeGreaterThan(200);
    for (const c of step) expect(inRect(c.x, c.z, { x0: P.TEMPLE_RAMP.x0 - 0.1, x1: P.TEMPLE.xMax + 0.1, z0: P.TEMPLE.zMin - 0.1, z1: P.TEMPLE.zMax + 0.1 }), `${c.x},${c.z}`).toBe(true);
    expect(G.canStep(30, P.TEMPLE.zMin + 0.3, 30, P.TEMPLE.zMin - 0.3)).toBe(false); // the step's back edge
    expect(G.canStep(P.ROOF.xMax - 0.3, -15, P.ROOF.xMax + 0.3, -15)).toBe(false); // the roof's east edge
    expect(G.canStep(P.TEMPLE_RAMP.x1 - 0.3, -21.5, P.TEMPLE_RAMP.x1 + 0.3, -21.5)).toBe(true); // the wide steps are open
  });

  it('keeps her in the place: nothing reachable at ground level stands inside a block, and no wall stands on a lane', () => {
    const { cells } = walk();
    const ground = cells.filter((c) => c.y < 0.3);
    for (const b of P.BLOCKS) expect(ground.filter((c) => inRect(c.x, c.z, { x0: b.x0 + 0.01, x1: b.x1 - 0.01, z0: b.z0 + 0.01, z1: b.z1 - 0.01 })).slice(0, 3), b.id).toEqual([]);
    expect(P.wallCircles().length).toBeGreaterThan(300);
    for (const c of P.wallCircles()) expect(P.pathGap(c.x, c.z), `${c.x},${c.z}`).toBeGreaterThan(-1); // (a lane's rounded end may reach into the wall it ends at)
  });

  it('puts the scatters where they read: lantern strings across the lanes, steam over every stall, washing on the roof', () => {
    const strings = P.lanternStrings();
    expect(strings.length).toBeGreaterThanOrEqual(20);
    for (const s of strings) { expect(P.onPath(s.x, s.z), `${s.x},${s.z}`).toBe(true); expect(Math.hypot(s.ax, s.az)).toBeCloseTo(1, 1); }
    expect(P.steamPuffs().length).toBe(P.STALLS.length);
    const wash = P.washingLines();
    expect(wash.length).toBe(6);
    for (const w of wash) expect(w.x > P.ROOF.xMin && w.x < P.ROOF.xMax && w.z > P.ROOF.zMin && w.z < P.ROOF.zMax).toBe(true);
    for (const t of P.ROOF_TANKS) for (const w of wash) expect(Math.hypot(t.x - w.x, t.z - w.z)).toBeGreaterThan(t.r + 0.8);
  });

  it('keeps the menu to plant food and craft: no meat, fish, egg, milk or cheese', () => {
    const allowed = /^(noodles with greens|bean buns|sweet potato|fruit on sticks|shaved ice with fruit|tea|paper lanterns)$/;
    for (const s of P.STALLS) expect(s.goods, s.id).toMatch(allowed);
  });
});

describe('Night Market: the built place', () => {
  it('builds a walkable place behind the switch: its ground is the plan\'s, and it has nothing alive', async () => {
    const { loadNightmarketStages } = await import('../src/world/nightmarketstages.js');
    await loadNightmarketStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/nightmarket.js');
    const scene = new THREE.Scene();
    const area = build(scene);
    expect(area.name).toBe('The Lantern Night Market');
    expect(area.ground).toBe(P.NIGHTMARKET_GROUND);
    expect(area.colliders.length).toBe(P.nightMarketColliders().length);
    expect(area.pois.length).toBe(P.NIGHTMARKET_POIS.length);
    expect(area.collectibles).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
    expect(area.waters).toEqual([]);
    expect(area.ground.y(area.spawn.x, area.spawn.z)).toBe(0);
    expect(scene.children.length).toBeGreaterThan(5);
  });
});

describe('Night Market: the life (slice 2)', () => {
  const at = (x, z) => ({ x, z });
  const pose0 = () => ({ x: 0, z: 0, yaw: 0, walking: false, u: 0 });
  it('puts every creature and person on a spot inside the bounds, off every collider, out of water and reachable on foot', () => {
    const w = walk();
    const pts = LP.lifePoints();
    expect(pts.length).toBeGreaterThan(40);
    for (const p of pts) {
      expect(inside(p.x, p.z), p.id).toBe(true);
      expect(clear(p.x, p.z, w.colliders) ?? null, `${p.id} ${p.x},${p.z}`).toBeNull();
      expect(w.colliders.every((c) => Math.hypot(p.x - c.x, p.z - c.z) >= c.r + 0.1), p.id).toBe(true);
      expect(P.inWater(p.x, p.z), p.id).toBe(false);
      expect(w.near(p.x, p.z, 0.4), `${p.id} ${p.x},${p.z} is reachable`).toBe(true);
    }
  });
  it('moves along its routes as a pure function of the clock, and holds still at the still frame', () => {
    for (const r of [LP.KUMQUAT.route, ...LP.LANE_PIGEONS.map((p) => p.route), ...LP.STROLLERS.map((s) => s.route)]) {
      for (const T of [0, 7.5, 33, 190.2]) { expect(LP.routePose(r, T, pose0())).toEqual(LP.routePose(r, T, { ...pose0(), x: 9 })); }
      const a = LP.routePose(r, 0, pose0()), b = LP.routePose(r, (LP.routeLength(r) / r.speed) * 0.5 + 0.0, pose0());
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.01); // it does move
      let prev = LP.routePose(r, 0, pose0());
      for (let T = 0.1; T < 120; T += 0.1) { const c = LP.routePose(r, T, pose0()); expect(Math.hypot(c.x - prev.x, c.z - prev.z)).toBeLessThan(r.speed * 0.1 + 1e-6); prev = { ...c }; } // never a jump, never faster than its pace
    }
    expect(LP.STILL_T).toBeGreaterThan(0);
  });
  it('reacts gently to the cat inside the data\'s radius and not outside it, and never runs away', () => {
    const k = { ...pose0(), look: 0, head: 0, tail: 0, sit: true };
    LP.kumquatPose(10, at(0, 25), k); expect(k.look).toBe(0);
    LP.kumquatPose(10, at(-15.2, 3.6 + 3), k); expect(k.look).toBeGreaterThan(0.9);
    const o = { x: 0, z: 0, yaw: 0, peck: 0, step: 0 };
    LP.roofPigeonPose(0, 5, at(-24.8, -5), o); expect(o.step).toBe(0);
    LP.roofPigeonPose(0, 5, at(-24.8, -16.4 + 1), o); expect(o.step).toBeGreaterThan(0.9);
    const home = LP.ROOF_PIGEONS[0].home; expect(Math.hypot(o.x - home.x, o.z - home.z)).toBeLessThan(1.2); // one short step, never a flight
    const f = { x: 0, z: 0, yaw: 0, sway: 0, walking: false, look: 0 };
    LP.stallholderPose(0, 5, at(30, -20), f); expect(f.look).toBe(0);
    LP.stallholderPose(0, 5, at(LP.STALLHOLDERS[0].at.x, LP.STALLHOLDERS[0].at.z + 2), f); expect(f.look).toBeGreaterThan(0.9);
  });
  it('uses only the game\'s existing sounds, at a low volume, and never the bell or the chime (the story\'s)', () => {
    for (const s of LP.SOUND_SPOTS) { expect(['peep', 'creak']).toContain(s.call); expect(s.volume).toBeLessThanOrEqual(0.5); expect(inside(s.x, s.z)).toBe(true); }
    const src = readSource('src/world/nightmarketlife.js') + readSource('src/world/nightmarketlifeplan.js');
    expect(src).not.toMatch(/\.(bell|chime)\(/);
    expect(src).not.toMatch(/new Audio|\.mp3|\.ogg|\.wav/);
  });
  it('is pure and stays behind the stage: no clock, no random number, no THREE in the plan, no words, loaded only by the lazy stage', () => {
    for (const f of ['src/world/nightmarketlifeplan.js', 'src/world/nightmarketlife.js']) expect(readSource(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/world/nightmarketlifeplan.js')).not.toMatch(/from 'three'/);
    expect(readSource('src/world/nightmarketlife.js')).not.toMatch(/fillText|textContent|innerHTML/);
    expect(readSource('src/world/nightmarketstageb.js')).toMatch(/nightmarketlife\.js/);
    expect(readSource('src/world/nightmarket.js')).not.toMatch(/nightmarketlife\.js/);
    for (const s of LP.STALLHOLDERS) expect(P.STALLS.some((st) => st.id === s.stall), s.id).toBe(true);
    for (const s of LP.STALLHOLDERS) expect(P.zoneAt(s.at.x, s.at.z)).not.toBe('temple'); // nobody stands at the temple step: no ritual, no one at prayer
  });
  it('builds a life that draws a handful of meshes, holds still under reduced motion, and disposes twice', async () => {
    const { loadNightmarketStages } = await import('../src/world/nightmarketstages.js');
    await loadNightmarketStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/nightmarket.js');
    const run = (reducedMotion) => {
      const s = new THREE.Scene(), area = build(s), before = s.children.length;
      const calls = [];
      const life = area.life({ reducedMotion, audio: { peep: (v) => calls.push(['peep', v]), creak: (v) => calls.push(['creak', v]) } });
      expect(s.children.length).toBe(before + 1);
      let draws = 0;
      life.group.traverse((o) => { if (o.isMesh || o.isPoints || o.isSprite) draws++; });
      const sig = () => life.group.children.map((c) => c.name + ':' + c.position.toArray().join()).join('|') + life.group.getObjectByName('nightmarket:steam').geometry.attributes.position.array.join() + life.group.getObjectByName('nightmarket:people').instanceMatrix.array.join();
      const first = sig();
      for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, at(-24.5, -16.8));
      const out = { draws, moved: sig() !== first, calls: calls.length, kinds: [...new Set(calls.map((c) => c[0]))] };
      life.dispose(); life.dispose();
      expect(() => life.update(0.1, 0, undefined)).not.toThrow();
      expect(s.children.length).toBe(before);
      return out;
    };
    const live = run(false), still = run(true);
    expect(live.draws).toBeLessThanOrEqual(8);
    expect(live.moved).toBe(true);
    expect(live.calls).toBeGreaterThan(0);
    for (const k of live.kinds) expect(['peep', 'creak']).toContain(k);
    expect(still.moved).toBe(false);
    expect(still.calls).toBe(0);
  });
});
