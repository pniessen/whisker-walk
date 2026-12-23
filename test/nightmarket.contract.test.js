// The Night Market contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout) walks the plan's own ground with the walk's rules: the flood below asks the ground's canStep and the colliders for every 0.25 m step.
import { describe, it, expect, beforeAll } from 'vitest';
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
    expect(area.colliders.length).toBeGreaterThanOrEqual(P.nightMarketColliders().length); // the lively plan adds its own colliders
    expect(area.pois.length).toBe(P.NIGHTMARKET_POIS.length);
    expect(area.collectibles.length).toBeGreaterThan(0); // the lively plan adds the finds
    expect(area.critterSpawns.length).toBeGreaterThan(0); // the lively plan adds the animals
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
    expect(live.draws).toBeLessThanOrEqual(33); // 33 with the shared proper-cat Kumquat (a multi-mesh cat, was 3 meshes); 12 with the nature corners (+1). 8 before the undergrowth pass (two more draws: the meadow and the ferns) and the moths, 8 before the birds-and-insects pass, which adds one draw (the moths) inside the life's group
    expect(live.moved).toBe(true);
    expect(live.calls).toBeGreaterThan(0);
    for (const k of live.kinds) expect(['peep', 'creak']).toContain(k);
    expect(still.moved).toBe(false);
    expect(still.calls).toBe(0);
  });
  it('the roof washing sways from its tops: pieces only, deterministic, LOW half, LITE none, reduced motion one frame, no new draw, light or collider', async () => {
    const W = await import('../src/world/nightmarketwash.js');
    const { loadNightmarketStages } = await import('../src/world/nightmarketstages.js');
    await loadNightmarketStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/nightmarket.js');
    const up = P.ROOF.up, pieces = P.washingLines();
    expect(pieces.length).toBe(6);
    expect(P.washingLines()).toEqual(pieces); // same seed, same result
    for (const p of pieces) { // inside the roof, clear of the colliders, and weighted 0 at the top edge and more below
      expect(p.x >= P.ROOF.xMin && p.x <= P.ROOF.xMax && p.z >= P.ROOF.zMin && p.z <= P.ROOF.zMax).toBe(true);
      expect(clear(p.x, p.z, P.nightMarketColliders()), `${p.x},${p.z}`).toBeUndefined();
      const hh = (0.45 + p.s) / 2, top = up + 1.65 + hh, hem = up + 1.65 - hh;
      expect(W.washWeight(p.x, top, p.z)).toBe(0);
      expect(W.washWeight(p.x, hem, p.z)).toBeGreaterThan(0.5);
      expect(W.washWeight(p.x, hem, p.z)).toBeLessThanOrEqual(1);
    }
    for (const l of P.WASH_LINES) { // posts and cords hold still
      expect(W.washWeight(l.x, up + 1.1, l.z0)).toBe(0);
      expect(W.washWeight(l.x, up + 2.1, (l.z0 + l.z1) / 2)).toBe(0);
    }
    expect(W.WASH_REACH).toBeLessThanOrEqual(0.15); // small
    expect([W.washStrength(null), W.washStrength({ rung: 0 }), W.washStrength({ name: 'low' }), W.washStrength({ rung: 3 }), W.washStrength({ bare: true }), W.washStrength({ rung: 7 })]).toEqual([1, 1, 0.5, 0.5, 0, 0]);
    expect(W.washPose(5, true, 1)).toEqual(W.washPose(99, true, 1)); // reduced motion: one frame
    const amp = (/** @type {object} */ opts) => {
      const s = new THREE.Scene(), area = build(s);
      const wash = s.getObjectByName('nightmarket:wash');
      expect(wash.geometry.attributes.aSway).toBeDefined();
      const life = area.life(opts);
      for (let i = 0; i < 5; i++) life.update(0.1, i * 0.1, undefined);
      const u = wash.userData.wash, out = [u.uWashT.value, u.uWashAmp.value];
      let lights = 0; s.traverse((o) => { if (o.isLight) lights++; });
      life.dispose();
      return { out, lights, colliders: area.colliders.length, meshes: s.children.length };
    };
    const full = amp({}), low = amp({ tier: { rung: 3 } }), lite = amp({ tier: { bare: true } }), still = amp({ reducedMotion: true }), still2 = amp({ reducedMotion: true });
    expect(low.out[1]).toBeCloseTo(full.out[1] / 2, 6);
    expect(lite.out[1]).toBe(0);
    expect(still.out).toEqual(still2.out);
    expect(full.out[1]).toBeGreaterThan(0);
    expect(full.lights).toBe(0);
    expect(full.colliders).toBe(amp({ tier: { bare: true } }).colliders);
    expect(full.meshes).toBe(lite.meshes); // no extra mesh by tier: the sway is a shader, no new draw
    expect(readSource('src/world/nightmarketwash.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('rock and bark (texture pass): seeded, inside the place, off the paths and colliders, capped, one draw, LOW half, LITE none, reduced motion steady', async () => {
    const R = await import('../src/world/nightmarketrock.js');
    const { loadNightmarketStages } = await import('../src/world/nightmarketstages.js');
    await loadNightmarketStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/nightmarket.js');
    const a = R.rockBarkPieces(), b = R.rockBarkPieces();
    expect(a.length).toBeGreaterThan(300);
    expect(a.map((p) => [p.kind, p.x, p.y, p.z, p.pos.length])).toEqual(b.map((p) => [p.kind, p.x, p.y, p.z, p.pos.length])); // same seed, same result
    expect(R.triCount(a)).toBeLessThanOrEqual(R.ROCKBARK_MAX_TRIS); // counts capped
    expect(R.triCount(a)).toBeGreaterThan(1500); // rich, not one dot
    const kinds = new Set(a.map((p) => p.kind));
    for (const k of ['stone', 'moss', 'chip', 'tone', 'frame', 'sill', 'streak', 'patch', 'seam', 'bed', 'slab', 'nosing']) expect(kinds.has(k), k).toBe(true);
    const solids = P.nightMarketColliders().filter((c) => !P.BLOCKS.some((bl) => c.x > bl.x0 - 0.5 && c.x < bl.x1 + 0.5 && c.z > bl.z0 - 0.5 && c.z < bl.z1 + 0.5)); // the freestanding solids (the walls are circles beside the block faces)
    for (const p of a) {
      expect(p.x >= B.minX - 0.5 && p.x <= B.maxX + 0.5 && p.z >= B.minZ - 0.5 && p.z <= B.maxZ + 0.5, `${p.kind} ${p.x},${p.z}`).toBe(true); // inside the place
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThan(6);
      const flat = ['nosing', 'worn', 'chip', 'lichen'].includes(p.kind) || (p.kind === 'moss' && p.y > 1);
      if (flat && p.y > 0.5 && p.kind !== 'chip') expect(P.onPath(p.x, p.z), `${p.kind} on a path ${p.x},${p.z}`).toBe(false); // the floor's lines stay off the lanes (the temple's floor beside the alley's end)
      if (p.kind === 'stone' || p.kind === 'moss' || p.kind === 'tone') expect(P.onPath(p.x, p.z), `${p.kind} ${p.x},${p.z}`).toBe(false); // wall wear is on the wall faces, never the lane
      if (p.kind === 'bed') for (const c of solids) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.kind} under a solid`).toBeGreaterThan(c.r * 0.5);
    }
    const draw = (/** @type {any} */ tier, /** @type {boolean} */ reducedMotion = false) => {
      const s = new THREE.Scene();
      const area = build(s, {});
      const life = area.life({ reducedMotion, tier });
      const m = s.getObjectByName('nightmarket:rockbark');
      const out = { visible: m.visible, range: m.geometry.drawRange.count, all: m.userData.rockBark.all, meshes: s.children.length, lights: 0, colliders: area.colliders.length, sig: m.geometry.attributes.position.array.join(), draws: 0, casts: m.castShadow };
      s.traverse((o) => { if (o.isLight) out.lights++; });
      life.update(1 / 30, 1, undefined);
      out.after = m.geometry.attributes.position.array.join() === out.sig;
      life.dispose();
      return out;
    };
    const full = draw(null), low = draw({ name: 'low' }), lite = draw({ bare: true }), still = draw(null, true), still2 = draw(null, true);
    expect(full.visible).toBe(true);
    expect(low.visible).toBe(true);
    expect(low.range).toBeLessThanOrEqual(full.all / 2 + 3 * 3 * 40); // LOW draws about half (cut at a piece's edge)
    expect(low.range).toBeGreaterThan(full.all / 4);
    expect(lite.visible).toBe(false); // LITE draws none
    expect(still.sig).toBe(still2.sig); // reduced motion: the same still frame
    expect(full.after).toBe(true); // nothing moves with the clock
    expect(full.lights).toBe(0);
    expect(full.casts).toBe(false);
    expect(full.colliders).toBe(lite.colliders); // no collider added
    expect(full.meshes).toBe(lite.meshes); // one merged mesh whatever the tier
    const src = readSource('src/world/nightmarketrock.js');
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(src).not.toMatch(/new THREE\.(?:Point|Spot|Directional|Ambient)Light/);
  });
  it('light and colour (beauty pass): shade where things meet the ground, warm walls; seeded, inside the place, off the paths, capped, one draw, LOW half, LITE none, reduced motion steady', async () => {
    const S = await import('../src/world/nightmarketshade.js');
    const { loadNightmarketStages } = await import('../src/world/nightmarketstages.js');
    await loadNightmarketStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/nightmarket.js');
    const a = S.shadePieces(), b = S.shadePieces();
    expect(a.map((p) => [p.kind, p.x, p.y, p.z, p.pos.length])).toEqual(b.map((p) => [p.kind, p.x, p.y, p.z, p.pos.length])); // same seed, same result
    expect(S.triCount(a)).toBeLessThanOrEqual(S.SHADE_MAX_TRIS); // counts capped (500 net new triangles)
    expect(S.triCount(a)).toBeGreaterThan(300); // rich, not one dot
    const kinds = new Set(a.map((p) => p.kind));
    for (const k of ['wallfoot', 'stall', 'tree', 'gate']) expect(kinds.has(k), k).toBe(true);
    expect(a.filter((p) => p.kind === 'stall').length).toBe(P.STALLS.length); // a round shade under every stall
    for (const p of a) {
      expect(p.x >= B.minX - 0.5 && p.x <= B.maxX + 0.5 && p.z >= B.minZ - 0.5 && p.z <= B.maxZ + 0.5, `${p.kind} ${p.x},${p.z}`).toBe(true); // inside the place
      if (p.kind === 'wallfoot') expect(P.onPath(p.x, p.z), `wall shade on a path ${p.x},${p.z}`).toBe(false); // never a lane's middle
      for (let i = 3; i < p.rgba.length; i += 4) { expect(p.rgba[i]).toBeGreaterThanOrEqual(0); expect(p.rgba[i]).toBeLessThanOrEqual(0.5); } // faint everywhere
      if (p.kind !== 'wallfoot') expect(p.pos.length / 9, p.kind).toBe(12); // every disc is round: 12 sides
    }
    const draw = (/** @type {any} */ tier, /** @type {boolean} */ reducedMotion = false) => {
      const s = new THREE.Scene();
      const area = build(s, {});
      const life = area.life({ reducedMotion, tier });
      const m = s.getObjectByName('nightmarket:shade');
      const out = { visible: m.visible, range: m.geometry.drawRange.count, all: m.userData.shade.all, meshes: s.children.length, lights: 0, colliders: area.colliders.length, sig: m.geometry.attributes.position.array.join(), casts: m.castShadow, order: m.material.transparent && !m.material.depthWrite };
      s.traverse((o) => { if (o.isLight) out.lights++; });
      life.update(1 / 30, 1, undefined);
      out.after = m.geometry.attributes.position.array.join() === out.sig;
      life.dispose();
      return out;
    };
    const full = draw(null), low = draw({ name: 'low' }), lite = draw({ bare: true }), still = draw(null, true), still2 = draw(null, true);
    expect(full.visible).toBe(true);
    expect(low.range).toBeLessThanOrEqual(full.all / 2 + 3 * 3 * 4); // LOW draws about half (cut at a piece's edge)
    expect(low.range).toBeGreaterThan(full.all / 4);
    expect(lite.visible).toBe(false); // LITE draws none
    expect(still.sig).toBe(still2.sig); // reduced motion: the same still frame
    expect(full.after).toBe(true); // nothing moves with the clock
    expect(full.order).toBe(true); // see-through, writes no depth
    expect(full.lights).toBe(0);
    expect(full.casts).toBe(false);
    expect(full.colliders).toBe(lite.colliders); // no collider added
    expect(full.meshes).toBe(lite.meshes); // one merged mesh whatever the tier
    const src = readSource('src/world/nightmarketshade.js');
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(src).not.toMatch(/new THREE\.(?:Point|Spot|Directional|Ambient)Light/);
  });
});

// ---- slice 3: the story (Kumquat's Bell, src/placestory/nightmarket/) -------------------------------------------------------------------------------------------------------------
describe('Night Market: the story (Kumquat\'s Bell, slice 3)', () => {
  let THREE, SR, lines, startStory, build, phraseOf, hook, saveMod;
  beforeAll(async () => {
    const { loadNightmarketStages } = await import('../src/world/nightmarketstages.js');
    await loadNightmarketStages();
    THREE = await import('three');
    ({ build } = await import('../src/world/nightmarket.js'));
    SR = await import('../src/placestory/nightmarket/beats.js');
    ({ NIGHTMARKET_LINES: lines } = await import('../src/placestory/nightmarket/words.js'));
    ({ start: startStory } = await import('../src/placestory/nightmarket/index.js'));
    ({ phrase: phraseOf } = await import('../src/clanphrases.js'));
    hook = await import('../src/placestory/hook.js');
    saveMod = await import('../src/placestory/save.js');
  });

  /** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says, and what lies in the world. */
  function storyRig({ reducedMotion = true } = {}) {
    const sc = new THREE.Scene();
    const a = build(sc);
    const life = a.life({ reducedMotion });
    const cat = new THREE.Object3D();
    const writes = [], said = [], items = new Map(), held = { id: null }, heard = [];
    const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
    const host = {
      place: 'nightmarket', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => 0.5, session: { fx: { burst() {} }, areaLife: life },
      walk: { audio: { chime() { heard.push('chime'); }, findChime() { heard.push('findChime'); }, creak() {} } },
      ground: a.ground,
      record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
      add: (o) => { sc.add(o); return o; },
      say: (t) => { said.push(t); },
      addCollider: () => {},
      addItem: (it) => { items.set(it.id, { x: it.x, z: it.z }); return true; },
      removeItem: (id) => { items.delete(id); if (held.id === id) held.id = null; },
      holding: () => held.id,
      advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
    };
    let t = 0;
    const story = startStory(host);
    const frame = (dt = 0.1) => { story.update(dt, t, cat.position); life.update(dt, t, { x: cat.position.x, z: cat.position.z }); t += dt; };
    const rig = {
      sc, life, cat, writes, said, items, held, heard, story, frame,
      frames: (secs, dt = 0.1) => { for (let i = 0; i < secs / dt; i++) frame(dt); },
      at: (p) => { cat.position.set(p.x, a.ground.y(p.x, p.z), p.z); frame(); },
      atKumquat() { const k = life.state().kumquat; this.at({ x: k.x + 0.8, z: k.z + 0.8 }); },
      pick(id) { const it = items.get(id); cat.position.set(it.x, 0, it.z); held.id = id; frame(); },
      press() { const line = story.prompt(cat.position); if (line) { story.interact(); frame(); } return line; }, // (a press is seen by the next frame)
      /** the whole story, by the player's own steps */
      play() {
        this.at(SR.CRATE); this.press();
        this.at(SR.BASKET);
        this.at(SR.BELL_HID); this.press(); this.frames(SR.ROLL_S + 0.5);
        this.pick('bell'); this.atKumquat(); this.press(); this.frames(2);
      },
    };
    return rig;
  }

  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', () => {
    expect(hook.storyRow('nightmarket')).toBeTruthy();
    expect(saveMod.STORY_PLACE_IDS).toContain('nightmarket');
    expect(Object.keys(saveMod.cleanPlaceStories({ nightmarket: { step: 2, flags: 1 } }))).toEqual(['nightmarket']);
    const src = ['index', 'beats', 'props', 'cue', 'words'].map((f) => readSource(`src/placestory/nightmarket/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/nightmarket/beats.js')).not.toMatch(/from 'three'/);
  });
  it('has every spot on ground she can reach, clear of every collider, and the roof spots up on the roof', () => {
    const w = walk();
    const spots = { crate: SR.CRATE, basket: SR.BASKET, bell: SR.BELL_HID, grate: SR.GRATE, pipe: SR.PIPE };
    for (const [name, p] of Object.entries(spots)) {
      expect(inside(p.x, p.z), `${name} inside`).toBe(true);
      if (name !== 'pipe') expect(w.near(p.x, p.z, 0.75), `${name} is reached`).toBe(true);
      expect(w.colliders.every((c) => Math.hypot(p.x - c.x, p.z - c.z) - c.r > 0.3), `${name} clear of a collider`).toBe(true);
    }
    for (const p of [SR.BASKET, SR.BELL_HID, SR.PIPE]) expect(G.y(p.x, p.z), 'on the roof').toBe(P.ROOF.up);
    expect(G.y(SR.CRATE.x, SR.CRATE.z)).toBe(0);
    expect(G.y(SR.GRATE.x, SR.GRATE.z)).toBe(0);
    expect(Math.hypot(SR.BELL_HID.x - SR.MIDDLE_TANK.x, SR.BELL_HID.z - SR.MIDDLE_TANK.z)).toBeLessThan(2.2); // (behind the middle tank)
    expect(SR.TREE).toEqual({ x: P.LANTERN_TREE.x, z: P.LANTERN_TREE.z });
  });
  it('plays whole, in the story\'s order, with no save write and a chime for each find', async () => {
    const { getLedger } = await import('../src/answers/index.js');
    const rig = storyRig();
    const before = getLedger()?.count ?? 0;
    expect(rig.said[0]).toBe(lines['nightmarket.story.look']);
    expect(rig.story.beat).toBe(SR.BEAT.CRATE);
    rig.at(SR.BELL_HID);
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (the crate comes first)
    rig.play();
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.story.state).toMatchObject({ ribbon: true, roof: true, rolled: true, rung: true });
    expect(rig.writes).toEqual([]);
    expect(rig.said).toEqual(expect.arrayContaining(['look', 'roof', 'told'].map((k) => lines[`nightmarket.story.${k}`])));
    expect(getLedger().count - before).toBeGreaterThanOrEqual(4); // (the crate, the nudge, the landing and the ring each answered in the world)
    expect(rig.heard).toContain('findChime');
    expect(rig.items.size).toBe(0); // (the bell is on her collar, nothing left lying)
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    expect(rig.story.cue()).toBeNull();
  });
  it('says what to press at each thing, and never before the thing is ready', () => {
    const rig = storyRig();
    rig.at(SR.GRATE);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    rig.at(SR.CRATE);
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['nightmarket.prompt.crate']);
    rig.press();
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (looked once)
    rig.at(SR.BASKET); rig.at(SR.BELL_HID);
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['nightmarket.prompt.bell']);
    rig.press(); rig.frames(SR.ROLL_S + 0.5);
    expect(rig.items.has('bell')).toBe(true);
    rig.atKumquat();
    expect(rig.story.prompt(rig.cat.position)).toBeNull(); // (the bell is not in her mouth yet)
    rig.pick('bell'); rig.atKumquat();
    expect(rig.story.prompt(rig.cat.position)).toBe(lines['nightmarket.prompt.ring']);
    for (const [id, line] of Object.entries(lines)) { if (id.includes('prompt')) expect(line, id).toMatch(/^E — /); }
  });
  it('only climbs when she is up on the roof, and the bell rolls toward the pipe, then lands at the grate', () => {
    const rig = storyRig({ reducedMotion: false });
    rig.at(SR.CRATE); rig.press();
    rig.at({ x: SR.BASKET.x, z: -11 }); // (the lane below the roof, 13 m off: not up)
    rig.frames(1);
    expect(rig.story.state.roof).toBe(false);
    rig.at(SR.BASKET);
    expect(rig.story.beat).toBe(SR.BEAT.TANK);
    rig.at(SR.BELL_HID); rig.press();
    const bell = rig.sc.getObjectByName('nightmarket-story:bell');
    rig.frames(SR.ROLL_S * 0.3);
    expect(rig.story.state.rolled).toBe(false);
    expect(bell.position.x).toBeLessThan(SR.BELL_HID.x); // (rolling toward the pipe)
    rig.frames(SR.ROLL_S);
    expect(rig.story.state.rolled).toBe(true);
    expect(rig.items.get('bell')).toEqual({ x: SR.GRATE.x, z: SR.GRATE.z });
  });
  it('cannot stall: 90 s of doing nothing takes each next step, to the lanterns glowing', () => {
    const rig = storyRig();
    rig.at(SR.CRATE);
    rig.frames(SR.NUDGE_S * 8 + SR.ROLL_S, 0.25);
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(rig.writes).toEqual([]);
  });
  it('gives the cue marks a goal at every beat, Kumquat as the caller, and none once it is told', () => {
    const rig = storyRig();
    expect(rig.story.cue().goal).toEqual(SR.CRATE);
    rig.at(SR.CRATE); rig.press(); rig.frame();
    expect(rig.story.cue().goal).toEqual(SR.BASKET);
    rig.at(SR.BASKET);
    expect(rig.story.cue().goal).toEqual(SR.BELL_HID);
    rig.at(SR.BELL_HID); rig.press(); rig.frames(SR.ROLL_S + 0.5);
    expect(rig.story.cue().goal).toEqual(SR.GRATE);
    rig.pick('bell');
    expect(rig.story.cue().goal).toEqual({ x: rig.life.state().kumquat.x, z: rig.life.state().kumquat.z });
    rig.atKumquat(); rig.press(); rig.frames(1);
    expect(rig.story.cue()).toBeNull();
  });
  it('lights the lanterns by a slow pure wave from the tree: dark first, a soft pulse, then a settled glow; reduced motion shows the end state', () => {
    for (const l of SR.LAMPS) {
      expect(SR.showAt(0, l.d)).toBe(0);
      expect(SR.showAt(1e6, l.d)).toBeCloseTo(SR.SETTLE, 6);
      let prev = 0;
      for (let t = 0; t < SR.WAVE_END_S + 2; t += 0.05) {
        const v = SR.showAt(t, l.d);
        expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1);
        expect(Math.abs(v - prev), 'no flicker: no jump faster than the pulse allows').toBeLessThan(0.1);
        prev = v;
      }
    }
    expect(SR.WAVE_END_S).toBeLessThan(15);
    for (const c of SR.COUNTERS) { expect(SR.puffAt(0, c.d)).toBeNull(); expect(SR.puffAt(1e6, c.d)).toBeNull(); }
    expect(SR.puffAt(SR.COUNTERS[0].d / SR.WAVE_SPEED + SR.PUFF_S / 2, SR.COUNTERS[0].d).fade).toBeCloseTo(1, 6);
    const rig = storyRig({ reducedMotion: true });
    rig.play();
    const lights = rig.sc.getObjectByName('nightmarket-story:lights');
    expect(lights.visible).toBe(true);
    const col = lights.children[0].geometry.attributes.color.array;
    expect(Math.min(...col.filter((_v, i) => i % 3 === 0))).toBeCloseTo(SR.SETTLE, 4); // (all settled at once)
    expect(Math.max(...lights.children[1].geometry.attributes.color.array)).toBe(0); // (no puff)
  });
  it('has every line in the phrase table (no series words, no foreign word) and disposes twice', () => {
    for (const id of Object.keys(lines)) expect(phraseOf(id), id).toBe(lines[id]);
    const all = Object.values(lines).join(' ');
    expect(all).not.toMatch(/\b(clan|warrior|StarClan|leader|apprentice)\b/i);
    expect(all.replace(/—/g, '-')).toMatch(/^[\x20-\x7e]+$/); // (plain English: no borrowed word, no real script)
    const rig = storyRig();
    expect(() => { rig.story.dispose(); rig.story.dispose(); rig.story.update(0.1, 0, rig.cat.position); }).not.toThrow();
  });
});

describe('Night Market: the ground texture (beauty pass)', () => {
  const GP = () => import('../src/world/nightmarketgroundplan.js');
  const GD = () => import('../src/world/nightmarketground.js');
  const bounds = (x, z) => x > B.minX && x < B.maxX && z > B.minZ && z < B.maxZ;
  it('lays the same ground every time (a pure plan, hash01 only, no random number, no clock)', async () => {
    const g = await GP();
    expect(JSON.stringify([g.slabPlan(), g.puddlePlan(), g.gutterPlan(), g.litterPlan()])).toBe(JSON.stringify([g.slabPlan(), g.puddlePlan(), g.gutterPlan(), g.litterPlan()]));
    expect(readSource('src/world/nightmarketgroundplan.js') + readSource('src/world/nightmarketground.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    const d = await GD();
    expect(Array.from(d.createNightmarketGround().group.children[0].geometry.attributes.position.array)).toEqual(Array.from(d.createNightmarketGround().group.children[0].geometry.attributes.position.array));
  });
  it('keeps every stone, puddle, gutter and leaf inside the place, on level ground, clear of every collider; stones lie on a lane, puddles by its margin', async () => {
    const g = await GP(), solids = P.nightMarketColliders();
    const clearOf = (x, z, pad = 0) => !solids.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + pad);
    for (const s of g.slabPlan()) { expect(bounds(s.x, s.z)).toBe(true); expect(G.y(s.x, s.z)).toBeLessThan(0.02); expect(P.pathGap(s.x, s.z)).toBeLessThanOrEqual(-0.3); expect(clearOf(s.x, s.z)).toBe(true); }
    for (const p of g.puddlePlan()) { expect(bounds(p.x, p.z)).toBe(true); expect(G.y(p.x, p.z)).toBeLessThan(0.02); expect(clearOf(p.x, p.z, 0.3)).toBe(true); expect(P.pathGap(p.x, p.z)).toBeGreaterThan(-1); expect(P.pathGap(p.x, p.z)).toBeLessThanOrEqual(1.4); }
    for (const l of g.litterPlan()) { expect(bounds(l.x, l.z)).toBe(true); expect(G.y(l.x, l.z)).toBeLessThan(0.02); expect(clearOf(l.x, l.z)).toBe(true); }
    for (const t of g.gutterPlan()) { expect(bounds(t.x, t.z)).toBe(true); expect(G.y(t.x, t.z)).toBeLessThan(0.02); expect(P.pathGap(t.x, t.z)).toBeGreaterThanOrEqual(0.3); }
  });
  it('never lets two stones overlap (a running bond of disjoint cells)', async () => {
    const slabs = (await GP()).slabPlan();
    for (let i = 0; i < slabs.length; i++) for (let j = i + 1; j < slabs.length; j++) {
      const a = slabs[i], b = slabs[j];
      if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 0.01 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 0.01) throw new Error(`stones ${i} and ${j} overlap`);
    }
  });
  it('caps the counts and the cost: two meshes, 2,500 triangles at most, the low rung about half, the bare rung none', async () => {
    const g = await GP(), d = await GD();
    expect(g.slabPlan().length).toBeLessThanOrEqual(g.GROUND.maxSlabs); expect(g.litterPlan().length).toBeLessThanOrEqual(g.GROUND.maxLeaves);
    expect(g.puddlePlan().length).toBeLessThanOrEqual(g.GROUND.maxPuddles); expect(g.gutterPlan().length).toBeLessThanOrEqual(g.GROUND.maxGutters);
    const full = d.createNightmarketGround();
    expect(full.group.children.length).toBe(2);
    expect(full.counts.triangles).toBeGreaterThan(1500); expect(full.counts.triangles).toBeLessThanOrEqual(2500);
    const drawn = (tier) => { d.trimGround(full.group, tier); return full.group.visible ? full.group.children.reduce((n, m) => n + (m.geometry.drawRange.count === Infinity ? m.geometry.attributes.position.count : m.geometry.drawRange.count) / 3, 0) : 0; };
    const all = drawn(null), low = drawn({ name: 'low' }), lowRung = drawn({ rung: 3 }), bare = drawn({ bare: true }), top = drawn({ rung: 7 });
    expect(all).toBe(full.counts.triangles);
    expect(low).toBeLessThanOrEqual(all / 2 + 24); expect(low).toBeGreaterThan(all / 2 - 24); expect(lowRung).toBe(low);
    expect(bare).toBe(0); expect(top).toBe(0);
    d.trimGround(undefined, null); // (a world without it: nothing to trim)
    full.dispose();
  });
  it('is a still frame: the same under reduced motion, casting nothing, and the life trims what the stage drew', async () => {
    const THREE = await import('three');
    const { loadNightmarketStages } = await import('../src/world/nightmarketstages.js');
    await loadNightmarketStages();
    const { build } = await import('../src/world/nightmarket.js');
    const grab = (reduced, tier) => {
      const scene = new THREE.Scene(), area = build(scene), life = area.life({ reducedMotion: reduced, tier });
      life.update(0.5, 0.5, undefined);
      const gr = scene.getObjectByName('nightmarket:ground');
      const out = { t: gr.children.map((m) => Array.from(m.geometry.attributes.position.array).join()).join('|'), kids: gr.children.map((m) => [m.name, m.castShadow, m.userData.noCast]), visible: gr.visible, range: gr.children[0].geometry.drawRange.count };
      life.dispose();
      return out;
    };
    const a = grab(true, null), b = grab(false, null);
    expect(a.t).toBe(b.t);
    expect(a.kids).toEqual([['nightmarket:paving', false, true], ['nightmarket:wet', false, true]]);
    expect(grab(false, { bare: true }).visible).toBe(false);
    expect(grab(false, { name: 'low' }).range).toBeLessThan(a.range);
  });
});

describe('Night Market: the landmark and walls (beauty pass)', () => {
  const LM = () => import('../src/world/nightmarketlandmark.js');
  it('builds the same gate, tree, roofs and timber every time, inside the place, off the paths and beside the plan solids', async () => {
    const m = await LM(), a = m.landmarkPieces(), b = m.landmarkPieces();
    expect(a.map((p) => [p.kind, p.x, p.y, p.z, p.pos.length])).toEqual(b.map((p) => [p.kind, p.x, p.y, p.z, p.pos.length])); // same seed, same result
    const kinds = new Set(a.map((p) => p.kind));
    for (const k of ['foot', 'sleeve', 'voussoir', 'plank', 'boss', 'roof', 'base', 'limb', 'panel', 'beam']) expect(kinds.has(k), k).toBe(true);
    const solids = P.nightMarketColliders();
    for (const p of a) {
      expect(p.x >= B.minX - 0.5 && p.x <= B.maxX + 0.5 && p.z >= B.minZ - 0.5 && p.z <= B.maxZ + 0.5, `${p.kind} ${p.x},${p.z}`).toBe(true); // inside the place
      expect(p.y).toBeGreaterThanOrEqual(0);
      if (['panel', 'beam', 'pilaster'].includes(p.kind)) expect(P.onPath(p.x, p.z), `${p.kind} on a path ${p.x},${p.z}`).toBe(false); // wall timber is on the wall faces, never the lane
    }
    // the freestanding stone stands where the plan's own solids stand (the gate's posts, the lantern tree's pole): nothing new to walk into
    for (const p of a.filter((q) => ['foot', 'sleeve', 'base'].includes(q.kind))) expect(solids.some((c) => Math.hypot(p.x - c.x, p.z - c.z) <= c.r + 0.5), `${p.kind} ${p.x},${p.z} beside a plan solid`).toBe(true);
  });
  it('caps the cost: 1,500 triangles at most, one mesh, no collider, no light, no shadow, no clock', async () => {
    const m = await LM();
    const tris = m.triCount(m.landmarkPieces());
    expect(tris).toBeLessThanOrEqual(m.LANDMARK_MAX_TRIS);
    expect(m.LANDMARK_MAX_TRIS).toBeLessThanOrEqual(1500);
    expect(tris).toBeGreaterThan(1000); // rich, not one dot
    const { loadNightmarketStages } = await import('../src/world/nightmarketstages.js');
    await loadNightmarketStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/nightmarket.js');
    const s = new THREE.Scene(), area = build(s, {});
    const meshes = s.children.filter((o) => o.name === 'nightmarket:landmark');
    expect(meshes.length).toBe(1);
    expect(meshes[0].castShadow).toBe(false);
    expect(meshes[0].geometry.attributes.position.count / 3).toBe(tris);
    let lights = 0;
    s.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(area.colliders.length).toBeGreaterThanOrEqual(P.nightMarketColliders().length); // the lively plan adds its own colliders
    expect(readSource('src/world/nightmarketlandmark.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|new THREE\.(?:Point|Spot|Directional|Ambient)Light/);
  });
  it('LOW draws whole features that fit in half, LITE none, reduced motion is the same still frame', async () => {
    const { loadNightmarketStages } = await import('../src/world/nightmarketstages.js');
    await loadNightmarketStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/nightmarket.js');
    const draw = (tier, reducedMotion = false) => {
      const s = new THREE.Scene(), area = build(s, {}), life = area.life({ reducedMotion, tier }), mesh = s.getObjectByName('nightmarket:landmark');
      const out = { visible: mesh.visible, range: mesh.geometry.drawRange.count, all: mesh.userData.landmark.all, sig: mesh.geometry.attributes.position.array.join(), meshes: s.children.length };
      life.update(1 / 30, 1, undefined);
      out.after = mesh.geometry.attributes.position.array.join() === out.sig; // nothing moves with the clock
      life.dispose();
      return out;
    };
    const full = draw(null), low = draw({ name: 'low' }), lowRung = draw({ rung: 3 }), lite = draw({ bare: true }), still = draw(null, true), still2 = draw(null, true);
    expect(full.visible).toBe(true);
    expect(full.range).toBe(full.all);
    expect(low.visible).toBe(true);
    expect(low.range).toBeLessThanOrEqual(full.all / 2); // LOW draws at most half of what this pass adds
    expect(low.range).toBeGreaterThan(full.all / 5); // ...and the gate at least stays whole
    expect(lowRung.range).toBe(low.range);
    expect(lite.visible).toBe(false); // LITE draws none
    expect(full.meshes).toBe(lite.meshes); // no extra mesh by tier
    expect(still.sig).toBe(still2.sig);
    expect(full.after).toBe(true);
  });
});

describe('Night Market: birds and insects (beauty pass, the nature kit)', () => {
  const BP = () => import('../src/world/nightmarketbirds.js');
  const rig = async (tier, reducedMotion = false) => {
    const THREE = await import('three');
    const { createNightmarketBirds } = await BP();
    const scene = new THREE.Scene();
    return { scene, wings: createNightmarketBirds({ scene, reducedMotion, tier }) };
  };
  it('plans the same moths every time, over the main lane, at lantern height, with their lantern sites',async()=>{
    const { birdPlan, BIRDS } = await BP();
    const a = birdPlan(), b = birdPlan();
    expect(a).toEqual(b); // same seed, same result
    expect(a.sparrows).toBeUndefined(); // the first round's sparrows are gone
    expect(a.moths.length).toBe(BIRDS.moths);
    for (const m of a.moths) { expect(inside(m.x, m.z)).toBe(true); expect(Math.abs(m.z - 6)).toBeLessThan(2.5); expect(P.pathGap(m.x, m.z)).toBeLessThanOrEqual(0); expect(m.y).toBeGreaterThan(2.0); expect(m.y).toBeLessThan(2.6); expect(m.scale).toBeGreaterThanOrEqual(3.5); expect(m.scale).toBeLessThanOrEqual(4); }
    for (const [x, y, z] of a.sites) { expect(inside(x, z)).toBe(true); expect(y).toBeLessThan(2.6); expect(y).toBeGreaterThan(2.0); }
  });
  it('caps the cost: one draw call, 2,500 triangles at most, LOW about half, LITE none', async () => {
    const full = await rig(null), low = await rig({ name: 'low' }), lowRung = await rig({ rung: 3 }), lite = await rig({ bare: true }), top = await rig({ rung: 7 });
    const f = full.wings.info(), l = low.wings.info();
    expect(f.drawCalls).toBe(1); expect(f.triangles).toBeGreaterThan(1500); expect(f.triangles).toBeLessThanOrEqual(2500);
    expect(l.triangles).toBeLessThanOrEqual(f.triangles / 2 + 40); expect(lowRung.wings.info().triangles).toBe(l.triangles);
    expect(lite.wings.info().triangles).toBe(0); expect(top.wings.info().triangles).toBe(0);
    for (const r of [full, low, lowRung, lite, top]) r.wings.dispose();
  });
  it('holds one still frame under reduced motion, moves with the clock otherwise, casts nothing and disposes twice', async () => {
    const still = await rig(null, true), live = await rig(null, false);
    const snap = (r) => r.scene.children.map((o) => o.children.map((m) => Array.from(m.geometry.attributes.position.array).slice(0, 60).join()).join('|')).join('#');
    const s0 = snap(still); still.wings.update(3, { x: 0, z: 20 }); still.wings.update(9, { x: 0, z: 20 });
    expect(snap(still)).toBe(s0); // steady
    const l0 = snap(live); live.wings.update(0, undefined); live.wings.update(2.5, undefined);
    expect(snap(live)).not.toBe(l0); // clock-driven
    for (const r of [still, live]) { r.scene.traverse((o) => { if (o.isMesh) expect(o.castShadow).toBe(false); }); r.wings.dispose(); expect(() => r.wings.dispose()).not.toThrow(); }
    expect(readSource('src/world/nightmarketbirds.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Night Market: the first view (beauty pass: second storeys, shutters, banners, gate footings)', () => {
  const load = async () => {
    const F = await import('../src/world/nightmarketfront.js');
    const { loadNightmarketStages } = await import('../src/world/nightmarketstages.js');
    await loadNightmarketStages();
    const THREE = await import('three');
    const { build } = await import('../src/world/nightmarket.js');
    return { F, THREE, build };
  };
  it('is seeded, inside the place, off the lanes and the freestanding solids, capped and rich', async () => {
    const { F } = await load();
    const a = F.frontPieces(), b = F.frontPieces();
    expect(a.map((p) => [p.set, p.glow, p.x, p.y, p.z, p.pos.join()])).toEqual(b.map((p) => [p.set, p.glow, p.x, p.y, p.z, p.pos.join()])); // same seed, same result
    expect(F.triCount(a)).toBeLessThanOrEqual(F.FRONT_MAX_TRIS);
    expect(F.triCount(a)).toBeGreaterThan(800);
    const solids = P.nightMarketColliders().filter((c) => !P.BLOCKS.some((bl) => c.x > bl.x0 - 0.5 && c.x < bl.x1 + 0.5 && c.z > bl.z0 - 0.5 && c.z < bl.z1 + 0.5));
    for (const p of a) {
      expect(p.x >= B.minX && p.x <= B.maxX && p.z >= B.minZ && p.z <= B.maxZ, `${p.x},${p.z}`).toBe(true); // inside the place
      if (p.y < 2.0) { // what stands near the cat's height is the gate's footings only: on the gate's own posts, which already have colliders
        expect(Math.hypot(p.x - P.GATE.x, p.z - P.GATE.z), `low piece at ${p.x},${p.y},${p.z}`).toBeLessThan(2);
      }
      for (let i = 0; i < p.pos.length; i += 3) if (p.pos[i + 1] < 1.5) expect(p.pos[i + 1]).toBeGreaterThanOrEqual(0);
      if (p.y >= 2.0 && p.y < 3.0 && Math.hypot(p.x - P.GATE.x, p.z - P.GATE.z) > 2) for (const c of solids) if (c.r > 0.2) expect(Math.hypot(p.x - c.x, p.z - c.z), 'banner or shutter inside a solid').toBeGreaterThan(0.2);
    }
  });
  it('draws two meshes, casts nothing, adds no light or collider; LOW draws half, LITE none, reduced motion is one still frame', async () => {
    const { F, THREE, build } = await load();
    const draw = (tier, reducedMotion = false) => {
      const s = new THREE.Scene();
      const area = build(s, {});
      const before = area.colliders.length;
      const life = area.life({ reducedMotion, tier });
      const ms = ['nightmarket:front', 'nightmarket:frontglow'].map((n) => s.getObjectByName(n));
      const out = { n: ms.filter(Boolean).length, vis: ms.map((m) => m.visible), range: ms.map((m) => m.geometry.drawRange.count), all: ms.map((m) => m.userData.front.all), casts: ms.map((m) => m.castShadow), noCast: ms.map((m) => m.userData.noCast), lights: 0, colliders: before, sig: ms.map((m) => m.geometry.attributes.position.array.join()).join('|') };
      s.traverse((o) => { if (o.isLight) out.lights++; });
      life.update(1 / 30, 1, undefined); life.update(1 / 30, 5, undefined);
      out.after = ms.map((m) => m.geometry.attributes.position.array.join()).join('|');
      life.dispose();
      return out;
    };
    const full = draw(null), low = draw({ name: 'low' }), rung = draw({ rung: 3 }), lite = draw({ bare: true }), still = draw(null, true), still2 = draw(null, true);
    expect(full.n).toBe(2); // at most two new draw calls
    expect(full.vis).toEqual([true, true]);
    expect(full.casts).toEqual([false, false]); expect(full.noCast).toEqual([true, true]);
    expect(full.lights).toBe(0);
    expect(full.colliders).toBe(lite.colliders); // no collider added
    expect(full.range[0]).toBe(full.all[0]);
    expect(low.range[0]).toBeLessThanOrEqual(full.all[0] / 2 + 3 * 3 * 40); expect(low.range[0]).toBeGreaterThan(full.all[0] / 4); // about half, cut at a piece's edge
    expect(rung.range).toEqual(low.range);
    expect(lite.vis).toEqual([false, false]); // LITE draws none
    expect(still.sig).toBe(still2.sig); expect(still.after).toBe(still.sig); expect(full.after).toBe(full.sig); // reduced motion, and the clock, change nothing
    expect(readSource('src/world/nightmarketfront.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(F.FRONT_MAX_TRIS).toBeLessThanOrEqual(1500);
  });
});

describe('Night Market: undergrowth (beauty pass, the nature kit)', () => {
  const UG = () => import('../src/world/nightmarketundergrowth.js');
  const rig = async (tier, reducedMotion = false) => {
    const THREE = await import('three');
    const { createNightmarketUndergrowth } = await UG();
    const scene = new THREE.Scene();
    return { scene, green: createNightmarketUndergrowth({ scene, reducedMotion, tier }) };
  };
  it('plants the same spots every time, inside the place, off every lane, collider, stall and story point', async () => {
    const { meadowTufts, fernPlan, UNDERGROWTH } = await UG();
    expect(meadowTufts()).toEqual(meadowTufts()); expect(fernPlan()).toEqual(fernPlan()); // same seed, same result
    const spots = [...meadowTufts(), ...fernPlan()];
    expect(spots.length).toBeGreaterThan(30);
    const solids = P.nightMarketColliders();
    for (const s of spots) {
      expect(inside(s.x, s.z)).toBe(true);
      expect(P.pathGap(s.x, s.z), `${s.x},${s.z}`).toBeGreaterThan(0.2); // nothing in a lane
      for (const c of solids) expect(Math.hypot(s.x - c.x, s.z - c.z), `${s.x},${s.z}`).toBeGreaterThan(c.r);
      for (const st of P.STALLS) expect(Math.hypot(s.x - st.x, s.z - st.z)).toBeGreaterThan(UNDERGROWTH.stallClear - 0.1);
      expect(Math.hypot(s.x - S.x, s.z - S.z)).toBeGreaterThan(3); // nothing between the arrival and the lane ahead
      expect(G.y(s.x, s.z)).toBe(0); // on the floor, never on the stairs, roof or step
    }
  });
  it('roots every meadow tuft at a wall foot: a wall block within 0.9 m', async () => {
    const { meadowTufts } = await UG();
    for (const s of meadowTufts()) {
      const d = Math.min(...P.BLOCKS.filter((b) => b.h === undefined || b.h >= 2).map((b) => Math.hypot(Math.max(b.x0 - s.x, 0, s.x - b.x1), Math.max(b.z0 - s.z, 0, s.z - b.z1))));
      expect(d, `${s.x},${s.z}`).toBeLessThanOrEqual(0.9);
    }
  });
  it('caps the cost: two draw calls, 2,500 triangles at most, LOW about half, LITE none', async () => {
    const full = await rig(null), low = await rig({ name: 'low' }), lowRung = await rig({ rung: 3 }), lite = await rig({ bare: true });
    const f = full.green.info(), l = low.green.info();
    expect(f.drawCalls).toBe(2); expect(f.triangles).toBeGreaterThan(1500); expect(f.triangles).toBeLessThanOrEqual(2500);
    expect(l.triangles).toBeLessThanOrEqual(f.triangles / 2 + 40); expect(lowRung.green.info().triangles).toBe(l.triangles);
    expect(lite.green.info().drawCalls).toBe(0); expect(lite.scene.children.length).toBe(0);
    for (const r of [full, low, lowRung, lite]) r.green.dispose();
  });
  it('holds one still frame under reduced motion, casts nothing, adds no light and disposes twice', async () => {
    const still = await rig(null, true), live = await rig(null, false);
    const snap = (r) => r.scene.children.map((o) => o.children.map((m) => Array.from(m.geometry.attributes.position.array).slice(0, 60).join()).join('|')).join('#');
    const s0 = snap(still); still.green.update(3, { x: 0, z: 20 }); still.green.update(9, { x: 0, z: 20 });
    expect(snap(still)).toBe(s0); // steady
    for (const r of [still, live]) { let lights = 0; r.scene.traverse((o) => { if (o.isLight) lights++; if (o.isMesh) expect(o.castShadow).toBe(false); }); expect(lights).toBe(0); r.green.dispose(); expect(() => r.green.dispose()).not.toThrow(); }
    expect(readSource('src/world/nightmarketundergrowth.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Night Market: nature corners (beauty pass, the nature kit)', () => {
  const NC = () => import('../src/world/nightmarketcorners.js');
  const rig = async (tier, reducedMotion = false) => {
    const THREE = await import('three');
    const { createNightmarketCorners } = await NC();
    const scene = new THREE.Scene();
    return { scene, corners: createNightmarketCorners({ scene, reducedMotion, tier }) };
  };
  it('plans the same corners every time, inside the place, off every lane, clear of the spawn and the points of interest, clear of every collider', async () => {
    const { CORNERS, fernSpots } = await NC();
    expect(fernSpots()).toEqual(fernSpots()); // same seed, same result
    expect(CORNERS.length).toBe(5);
    const solids = P.nightMarketColliders();
    for (const c of CORNERS) {
      expect(inside(c.x, c.z)).toBe(true);
      expect(P.pathGap(c.x, c.z), c.id).toBeGreaterThan(0.8); // beside the lane, never on it
      expect(P.pathGap(c.x, c.z), c.id).toBeLessThan(3.2); // close beside it
      expect(Math.hypot(c.x - S.x, c.z - S.z)).toBeGreaterThan(1.5);
      for (const p of P.NIGHTMARKET_POIS) expect(Math.hypot(c.x - p.x, c.z - p.z), c.id).toBeGreaterThan(1.5);
      if (c.id !== 'bed') expect(solids.every((s) => Math.hypot(c.x - s.x, c.z - s.z) >= 0.55), `${c.id} sits inside a collider`).toBe(true); // beside the walls, never inside a stall or the pole
    }
    for (const f of fernSpots()) { expect(inside(f.x, f.z)).toBe(true); expect(P.pathGap(f.x, f.z)).toBeGreaterThan(0.5); expect(f.scale ?? 1).toBeLessThanOrEqual(1); } // no kit plant enlarged
  });
  it('caps the cost: two draw calls, 2,500 triangles at most with the ferns, LOW about half, LITE none', async () => {
    const full = await rig(null), low = await rig({ name: 'low' }), lowRung = await rig({ rung: 3 }), lite = await rig({ bare: true }), top = await rig({ rung: 7 });
    const f = full.corners.info(), l = low.corners.info();
    expect(f.drawCalls).toBeLessThanOrEqual(2); expect(f.triangles).toBeGreaterThan(1500); expect(f.triangles).toBeLessThanOrEqual(2500);
    expect(l.triangles).toBeLessThanOrEqual(f.triangles / 2 + 120); expect(l.triangles).toBeGreaterThan(0); expect(lowRung.corners.info().triangles).toBe(l.triangles);
    expect(lite.corners.info().triangles).toBe(0); expect(top.corners.info().triangles).toBe(0); expect(lite.corners.info().drawCalls).toBe(0);
    for (const r of [full, low, lowRung, lite, top]) r.corners.dispose();
  });
  it('holds one still frame under reduced motion, casts nothing, adds no light, reads no clock or random number, disposes twice', async () => {
    const still = await rig(null, true), live = await rig(null, false);
    const sig = (r) => r.scene.children[0].children.map((o) => (o.isMesh ? Array.from(o.geometry.attributes.position.array).slice(0, 90).join() : o.children.map((m) => Array.from(m.matrixWorld.elements).join()).join('|'))).join('#');
    const s0 = sig(still); still.corners.update(3, { x: 0, z: 20 }); still.corners.update(9, { x: -2.9, z: 26 });
    expect(sig(still)).toBe(s0); // steady
    live.corners.update(2.5, { x: 0, z: 20 }); live.corners.update(5, undefined); // clock-driven: runs without throwing
    for (const r of [still, live]) {
      r.scene.traverse((o) => { if (o.isMesh) expect(o.castShadow).toBe(false); expect(o.isLight).not.toBe(true); });
      r.corners.dispose(); expect(() => r.corners.dispose()).not.toThrow(); expect(r.scene.children.length).toBe(0);
    }
    const src = readSource('src/world/nightmarketcorners.js');
    expect(src).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(src).not.toMatch(/makeShrub|makeVine/); // HQ: the shared kit's shrub and vine are not for worlds yet
  });
  it('cues: the roof goal leads by the foot of the iron stairs (play-test batch 5)', async () => {
    const { nightmarketCue } = await import('../src/placestory/nightmarket/cue.js');
    const base = { kumquat: { x: 0, z: 0 }, holding: null, bellOut: false };
    const cues = [0, 1, 2, 3, 4].map((beat) => nightmarketCue({ ...base, beat })).filter(Boolean);
    const roof = cues.find((c) => c && c.key === '2.roof');
    expect(roof && roof.via).toEqual({ x: P.STAIRS.x, z: P.STAIRS.z });
    expect(roof && roof.cueText).toMatch(/iron stairs/);
    for (const c of cues) expect(c && c.cueText).toMatch(/^(Look|Walk|Find|Carry|Pick)/);
  });
});

describe('Night Market: the three jobs (the light kit, docs/light-jobs.md)', async () => {
  const { validateJob } = await import('../src/jobs/recipe.js');
  const { checkRecipeHooks } = await import('./helpers/recipehooks.js');
  await import('./helpers/jobtools.js');
  const { loadPlace, RECIPES_BY_PLACE } = await import('../src/jobs/places/registry.js');
  const jobflag = await import('../src/jobs/jobflag.js');
  const jobset = await import('../src/jobs/jobset.js');
  const SB = await import('../src/placestory/nightmarket/beats.js');
  const { phrase } = await import('../src/clanphrases.js');
  await loadPlace('nightmarket');
  const recipes = RECIPES_BY_PLACE.nightmarket;
  const pts = (r) => [...r.steps.flatMap((s) => [s.where, s.itemAt, s.retry, ...(s.items ?? []), ...(s.points ?? [])]), ...(r.cast ?? []).map((c) => c.at)].filter(Boolean);

  it('are a dev-switch job place with three light recipes and a row each', () => {
    expect(jobflag.DEV_JOB_PLACES).toContain('nightmarket');
    expect(jobflag.JOB_PLACES).not.toContain('nightmarket'); // (a world joins the save's list with its save step)
    expect(recipes.map((r) => r.id)).toEqual(['nightmarket-parcel', 'nightmarket-beads', 'nightmarket-pads']);
    expect(jobset.jobsFor('nightmarket').map((r) => r.id).sort()).toEqual(recipes.map((r) => r.id).sort());
    for (const r of recipes) {
      expect(validateJob(r), r.id).toEqual([]);
      expect(checkRecipeHooks(r), r.id).toEqual([]);
      for (const k of [r.premise, r.finish]) {
        expect(phrase(k).length, k).toBeLessThanOrEqual(90);
        expect(phrase(k), k).not.toMatch(/bell|crate|basket|roof|pipe|lantern|kumquat|collar|tank|wave|danger|chase|hurry|lost/i);
      }
    }
  });

  it('puts every step on the ground she can walk to, clear of the story\'s spots, the stallholders and the arrival', () => {
    const { near, colliders } = walk();
    const goals = [SB.CRATE, SB.BASKET, SB.BELL_HID, SB.PIPE, SB.GRATE, SB.TREE, ...LP.KUMQUAT.route.pts, ...LP.STALLHOLDERS.map((s) => s.at)];
    for (const r of recipes) for (const p of pts(r)) {
      expect([r.id, p.x, p.z, inside(p.x, p.z), clear(p.x, p.z, colliders) ?? null, near(p.x, p.z)]).toEqual([r.id, p.x, p.z, true, null, true]);
    }
    for (const r of recipes) for (const s of r.steps) {
      for (const g of goals) expect(Math.hypot(s.where.x - g.x, s.where.z - g.z), `${r.id} vs ${g.x},${g.z}`).toBeGreaterThan(s.where.r + 2.5 + 1.5);
      expect(Math.hypot(s.where.x - S.x, s.where.z - S.z), `${r.id} starts on arrival`).toBeGreaterThan(s.where.r + 8);
    }
  });
});

describe('nightmarket: the parcel lies big enough to see (the look pass, 2026-12-23)', () => {
  it('draws the carried parcel larger than the usual size, so it shows from 8 m', async () => {
    const { BIG } = await import('../src/jobs/showcues.js');
    const { loadPlace, RECIPES_BY_PLACE } = await import('../src/jobs/places/registry.js');
    await loadPlace('nightmarket');
    const job = RECIPES_BY_PLACE.nightmarket.find((/** @type {{ id: string }} */ r) => r.id === 'nightmarket-parcel');
    const carry = job.steps.find((/** @type {{ grab?: boolean }} */ st) => st.grab);
    expect(carry.big).toBeGreaterThanOrEqual(4);
    expect(carry.big).toBeGreaterThan(BIG);
  });
});
