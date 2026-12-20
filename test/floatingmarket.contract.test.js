// The Floating Market contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place, plan data only): the numbers, the spawn on the plank lane, a canal the cat cannot enter (closed rails, one bridge), and that both banks can be walked.
import { describe, it, expect } from 'vitest';
import * as P from '../src/world/floatingmarketplan.js';
import { MAX_PATH_GRADE } from '../src/ground.js';

const CAT_R = 0.35; // CAT_RADIUS (src/playermove.js): the walk keeps the cat's centre this far outside every collider
const B = P.FLOATINGMARKET_BOUNDS;
const inside = (x, z) => x >= B.minX && x <= B.maxX && z >= B.minZ && z <= B.maxZ;
// built once: rebuilding the lists for each cell of the flood would be slow on CI
let cached;
const colliders = () => (cached ??= P.floatingMarketColliders());
const inCollider = (x, z, pad) => colliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + pad);
const onBridgeDeck = (x) => Math.abs(x - P.BRIDGE.x) <= P.BRIDGE.w / 2;
// the canal is water except under the bridge deck; the boats are slice 2's hop, so the walk never counts them as ground
const walkable = (x, z) => inside(x, z) && (!P.inWater(x, z) || (onBridgeDeck(x) && P.onPath(x, z))) && !inCollider(x, z, CAT_R);
function flood() {
  const step = 0.25;
  const seen = new Set();
  const q = [[Math.round(P.FLOATINGMARKET_SPAWN.x / step), Math.round(P.FLOATINGMARKET_SPAWN.z / step)]];
  while (q.length) {
    const [i, j] = q.pop();
    const k = `${i},${j}`;
    if (seen.has(k) || !walkable(i * step, j * step)) continue;
    seen.add(k);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
  }
  const reach = (x, z) => seen.has(`${Math.round(x / step)},${Math.round(z / step)}`);
  return { reach, seen, step, size: seen.size };
}

describe('Floating Market: the plan', () => {
  it('names the place (a working name) and pins the numbers', () => {
    expect(P.FLOATINGMARKET_NAME).toBe('Floating Market');
    expect(B).toEqual({ minX: -36, maxX: 36, minZ: -24, maxZ: 24 });
    expect(P.FLOATINGMARKET_SPAWN).toEqual({ x: -24, z: 10.5 });
    expect(P.ROUTE_BOATS).toBe(14);
    expect(P.palms()).toEqual(P.palms()); // seeded: the same every time
  });
  it('puts the arrival on the plank lane, 1 m inside its edge, on dry ground', () => {
    expect(P.pathGap(P.FLOATINGMARKET_SPAWN.x, P.FLOATINGMARKET_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(P.inWater(P.FLOATINGMARKET_SPAWN.x, P.FLOATINGMARKET_SPAWN.z)).toBe(false);
  });
  it('keeps the rails closed: with the water ignored, only the bridge deck leads from a bank to the canal', () => {
    const step = 0.25;
    const seen = new Set();
    const q = [[Math.round(P.FLOATINGMARKET_SPAWN.x / step), Math.round(P.FLOATINGMARKET_SPAWN.z / step)]];
    while (q.length) {
      const [i, j] = q.pop();
      const k = `${i},${j}`;
      const x = i * step, z = j * step;
      if (seen.has(k) || !inside(x, z) || inCollider(x, z, CAT_R)) continue;
      seen.add(k);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([i + a, j + b]);
    }
    let canalCells = 0;
    for (const k of seen) {
      const [i, j] = k.split(',').map(Number);
      if (P.inWater(i * step, j * step)) { canalCells++; expect(onBridgeDeck(i * step)).toBe(true); }
    }
    expect(canalCells).toBeGreaterThan(0); // the bridge deck itself is reached
  });
  it('keeps palms, far trees and stilt houses inside the bounds and off the paths and the canal', () => {
    for (const t of [...P.palms(), ...P.farTrees(), ...P.stiltHouses()]) { expect(inside(t.x, t.z)).toBe(true); expect(P.inWater(t.x, t.z)).toBe(false); }
    for (const p of P.FLOATINGMARKET_POIS) expect(inside(p.x, p.z)).toBe(true);
  });
  it('lets the cat walk both banks over the bridge: the steps, the bridge, the far walk and the stilt houses (the boats are slice 2)', () => {
    const { reach, size } = flood();
    expect(size).toBeGreaterThan(8000);
    expect(reach(P.BRIDGE.x, 0)).toBe(true);
    expect(reach(P.BRIDGE.x, -11)).toBe(true); // the far end of the bridge
    expect(reach(-36 + 1, -11)).toBe(true); // the far walk, west end
    for (const p of P.FLOATINGMARKET_POIS) if (!P.inWater(p.x, p.z)) expect(reach(p.x, p.z) || inCollider(p.x, p.z, CAT_R)).toBe(true);
  });
});

// ---- Slice 1, the world builder: the layout rows (the walk's own ground and colliders, 8 neighbours, canStep) ----------------------------------------------------------------------------------
let walked;
/** Every cell a cat WALKING can stand on from the spawn (0.25 m grid, eight neighbours, each step asked of the ground's own canStep and of the colliders). */
function walkFlood() {
  if (walked) return walked;
  const step = 0.25, G = P.FLOATINGMARKET_GROUND;
  const nx = Math.round((B.maxX - B.minX) / step) + 1, nz = Math.round((B.maxZ - B.minZ) / step) + 1;
  const blocked = new Uint8Array(nx * nz);
  for (const c of colliders()) {
    const lo = Math.floor((c.x - c.r - CAT_R - B.minX) / step), hi = Math.ceil((c.x + c.r + CAT_R - B.minX) / step), lz = Math.floor((c.z - c.r - CAT_R - B.minZ) / step), hz = Math.ceil((c.z + c.r + CAT_R - B.minZ) / step);
    for (let i = Math.max(0, lo); i <= Math.min(nx - 1, hi); i++) for (let j = Math.max(0, lz); j <= Math.min(nz - 1, hz); j++) if (Math.hypot(B.minX + i * step - c.x, B.minZ + j * step - c.z) < c.r + CAT_R) blocked[i * nz + j] = 1;
  }
  const seen = new Uint8Array(nx * nz), out = [];
  const si = Math.round((P.FLOATINGMARKET_SPAWN.x - B.minX) / step), sj = Math.round((P.FLOATINGMARKET_SPAWN.z - B.minZ) / step);
  const stack = [[si, sj]];
  seen[si * nz + sj] = 1;
  while (stack.length) {
    const [i, j] = stack.pop();
    const x = B.minX + i * step, z = B.minZ + j * step;
    out.push({ x, z, y: G.y(x, z) });
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q] || blocked[p * nz + q]) continue;
      if (!G.canStep(x, z, B.minX + p * step, B.minZ + q * step)) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  const key = (x, z) => `${Math.round(x / step)},${Math.round(z / step)}`;
  const set = new Set(out.map((c) => key(c.x, c.z)));
  return (walked = { cells: out, reach: (x, z) => set.has(key(x, z)) });
}

describe('Floating Market: the layout (slice 1, the world builder)', () => {
  it('reaches every place of interest and both walkways from the spawn on foot, over the bridge', () => {
    const { reach, cells } = walkFlood();
    for (const p of P.FLOATINGMARKET_POIS) expect(reach(p.x, p.z), `${p.x},${p.z}`).toBe(true);
    for (const x of [-35, -20, 0, 20, 35]) { expect(reach(x, 10.5)).toBe(true); expect(reach(x, -11)).toBe(true); } // the plank lane and the far walk, end to end
    expect(reach(P.BRIDGE.x, 0)).toBe(true); // the crown
    expect(cells.length).toBeGreaterThan(20000);
  });
  it('never lets her stand in the canal except on the bridge deck (the rails are colliders, so Sea Legs change nothing)', () => {
    for (const c of walkFlood().cells) if (P.inWater(c.x, c.z)) { expect(Math.abs(c.x - P.BRIDGE.x)).toBeLessThanOrEqual(P.BRIDGE.w / 2); expect(c.y).toBeGreaterThanOrEqual(P.bridgeY(c.z) - 1e-9); }
  });
  it('makes the bridge a continuous ramp: the deck matches the plan, every step is legal both ways, no grade is over 1 in 3', () => {
    const G = P.FLOATINGMARKET_GROUND;
    expect(P.BRIDGE.archPeak / P.CANAL.maxZ).toBeLessThanOrEqual(MAX_PATH_GRADE + 1e-9);
    for (let z = -9; z < 9; z += 0.25) {
      expect(G.y(P.BRIDGE.x, z)).toBeCloseTo(P.bridgeY(z), 6);
      expect(G.canStep(P.BRIDGE.x, z, P.BRIDGE.x, z + 0.25)).toBe(true);
      expect(G.canStep(P.BRIDGE.x, z + 0.25, P.BRIDGE.x, z)).toBe(true);
    }
    expect(G.y(P.BRIDGE.x, 0)).toBeCloseTo(P.BRIDGE.archPeak, 6);
    expect(G.y(P.BRIDGE.x, 9)).toBe(0);
    expect(G.y(P.BRIDGE.x + 5, 0)).toBe(0); // the rest of the place is flat ground
  });
  it('stands nothing solid on a path: the big colliders are clear of every path, the rail posts at most on its edge', () => {
    for (const c of colliders()) expect(P.pathGap(c.x, c.z), `${c.x},${c.z}`).toBeGreaterThanOrEqual(c.r > 0.2 ? c.r - 1e-6 : -1e-6);
  });
  it('lays the boats as the spec says: 14 pads in a line, 4 m apart, at most 1.4 m across and 0.6 m between decks per hop; nothing overlaps a pad', () => {
    const pads = [{ x: P.ROUTE_START.x, z: P.ROUTE_START.z }, ...P.routeBoats()];
    expect(pads).toHaveLength(P.ROUTE_BOATS);
    expect(pads[pads.length - 1]).toEqual(P.FLOWER_BOAT);
    for (let i = 1; i < pads.length; i++) {
      expect(pads[i].x - pads[i - 1].x).toBeCloseTo(4, 6);
      expect(Math.abs(pads[i].z - pads[i - 1].z)).toBeLessThanOrEqual(1.4);
      expect(pads[i].x - pads[i - 1].x - P.BOAT.w).toBeLessThanOrEqual(0.6);
    }
    const clear = (a, aw, ad, b, bw, bd) => Math.abs(a.x - b.x) >= (aw + bw) / 2 || Math.abs(a.z - b.z) >= (ad + bd) / 2;
    const all = P.allPads();
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(clear(all[i], P.BOAT.w, P.BOAT.d, all[j], P.BOAT.w, P.BOAT.d), `pads ${i} ${j}`).toBe(true);
    for (const s of P.sceneryBoats()) for (const p of all) expect(clear(s, s.w, s.d, p, P.BOAT.w, P.BOAT.d)).toBe(true);
    expect(P.sceneryBoats()).toHaveLength(P.SCENERY_BOATS.count);
    for (const s of P.SIDE_BOATS) expect(Math.abs(s.z - P.routeZ(s.x))).toBeLessThanOrEqual(P.BOAT.d + 0.6); // beside a route boat: a hop of at most 0.6 m
    for (const p of [...all, ...P.sceneryBoats()]) { expect(p.z).toBeGreaterThan(P.CANAL.minZ + 1); expect(p.z).toBeLessThan(P.CANAL.maxZ - 1); }
  });
  it('keeps the palms and far trees clear of the walks and the stilt houses at their count', () => {
    expect(P.stiltHouses()).toHaveLength(P.STILT_HOUSES.count);
    for (const t of [...P.palms(), ...P.farTrees()]) expect(P.pathGap(t.x, t.z)).toBeGreaterThan(0.8);
  });
});
