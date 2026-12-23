// The Sunset Savanna contract: every pass's guarantees in one file. Slice 1 (layout + trail): the plan's numbers, the cat's arrival,
// that the bounds are walkable, that nothing sticks, a scripted walk round the landmarks, and that the built place is what the plan says.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/savannaplan.js';
import { applyPlan } from '../src/world/lively/plan.js';
import { PLAN as LIVELY } from '../src/world/lively/plans/savanna.js';
const LIVELY_EXTRA = applyPlan({ colliders: [] }, LIVELY).colliders.length;

stubCanvasDocument();
const { loadSavannaStages } = await import('../src/world/savannastages.js');
await loadSavannaStages();
const { build } = await import('../src/world/savanna.js');
const K = await import('../src/world/savannakit.js');
const T = await import('../src/world/savannatrees.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { GOAL_POOL, goalFits } = await import('../src/goals.js');
const { isWalkableAt } = await import('../src/player.js');

const inside = (x, z, m = 0) => x >= P.SAVANNA_BOUNDS.minX + m && x <= P.SAVANNA_BOUNDS.maxX - m && z >= P.SAVANNA_BOUNDS.minZ + m && z <= P.SAVANNA_BOUNDS.maxZ - m;

describe('Sunset Savanna: the plan', () => {
  it('names the place and pins the numbers (110 x 110 m, the spawn on the arrival track, the kopje, hole, acacias)', () => {
    expect(P.SAVANNA_NAME).toBe('Sunset Savanna');
    expect(P.SAVANNA_BOUNDS).toEqual({ minX: -55, maxX: 55, minZ: -55, maxZ: 55 });
    expect(P.SAVANNA_SPAWN).toEqual({ x: -40, z: 45 });
    expect(P.HOLE).toMatchObject({ cx: 0, cz: 0, r: 9 });
    expect(P.KOPJE.tiers).toHaveLength(3);
    expect(P.ACACIAS).toHaveLength(28);
    expect(P.SAFARI_STOPS).toHaveLength(5);
  });

  it('puts the arrival in the bounds', () => {
    expect(inside(P.SAVANNA_SPAWN.x, P.SAVANNA_SPAWN.z, 2)).toBe(true);
  });

  it('places the kopje, hole, tall grass, ribbon line and every acacia and point of interest inside the bounds', () => {
    for (const t of P.KOPJE.tiers) expect(inside(t.x, t.z, 3), `tier ${t.x},${t.z}`).toBe(true);
    expect(inside(P.HOLE.cx, P.HOLE.cz, P.HOLE.mudR)).toBe(true);
    expect(inside(P.TALL_GRASS_PATCH.minX, P.TALL_GRASS_PATCH.minZ, 1) && inside(P.TALL_GRASS_PATCH.maxX, P.TALL_GRASS_PATCH.maxZ, 1)).toBe(true);
    expect(inside(P.RIBBON_LINE.x1, P.RIBBON_LINE.z1, 1) && inside(P.RIBBON_LINE.x2, P.RIBBON_LINE.z2, 1)).toBe(true);
    for (const acc of P.ACACIAS) expect(inside(acc.x, acc.z, 1), `acacia ${acc.x},${acc.z}`).toBe(true);
    for (const poi of P.SAVANNA_POIS) expect(inside(poi.x, poi.z, 1), `poi ${poi.x},${poi.z}`).toBe(true);
  });

  it('keeps colliders (kopje, acacias, den, poles) off the spawn', () => {
    for (const c of P.savannaColliders()) expect(Math.hypot(c.x - P.SAVANNA_SPAWN.x, c.z - P.SAVANNA_SPAWN.z) - c.r).toBeGreaterThan(2);
  });

  it('draws the trail as a closed loop clear of the pool and every collider, with its stops in order on the loop', () => {
    const loop = P.TRAIL_LOOP;
    expect(loop.length).toBeGreaterThan(24);
    let length = 0;
    loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length]; length += Math.hypot(q.x - p.x, q.z - p.z); });
    expect(length).toBeGreaterThan(190);
    expect(length).toBeLessThan(240);
    for (const p of loop) {
      expect(inside(p.x, p.z, 4), `loop ${p.x},${p.z}`).toBe(true);
      expect(Math.hypot(p.x - P.HOLE.cx, p.z - P.HOLE.cz), 'the trail keeps 8 m off the water').toBeGreaterThan(P.HOLE.r + 8);
      for (const c of P.savannaColliders()) expect(Math.hypot(p.x - c.x, p.z - c.z) - c.r, `collider ${c.x},${c.z}`).toBeGreaterThan(2.5);
    }
    const shares = P.SAFARI_STOPS.map((s) => s.s);
    expect(shares.every((s) => s >= 0 && s < 1)).toBe(true);
    expect(shares).toEqual([...shares].sort((x, y) => x - y));
    expect(P.trailDistance(P.SAVANNA_SPAWN.x, P.SAVANNA_SPAWN.z)).toBeLessThan(0.01);
  });

  it('is the same every time (seeded streams: the same acacias)', () => {
    expect(JSON.stringify(P.savannaColliders())).toBe(JSON.stringify(P.savannaColliders()));
    expect(JSON.stringify(P.ACACIAS)).toBe(JSON.stringify(P.ACACIAS));
  });

  it('is plain data: no THREE, no clock, no Math.random in the plan', () => {
    const src = readSource('src/world/savannaplan.js');
    expect(src).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Sunset Savanna: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);

  it('is the plan\'s place: name, bounds, spawn, colliders, the always-evening look, no weather and no strays', () => {
    expect(area.name).toBe('Sunset Savanna');
    expect(area.bounds).toEqual(P.SAVANNA_BOUNDS);
    expect(area.spawn).toEqual(P.SAVANNA_SPAWN);
    expect(area.colliders.slice(0, P.savannaColliders().length)).toEqual(P.savannaColliders()); // (the decoration's colliders follow the plan's)
    expect(area.evening).toBe(true);
    expect(area.strayCap).toBe(LIVELY.strayCap);
  });

  it('has the watering hole as a water footprint with a wading rim, and draws its water from that record', () => {
    expect(area.waters).toContainEqual(expect.objectContaining({ kind: 'circle', id: 'hole', x: P.HOLE.cx, z: P.HOLE.cz, r: P.HOLE.r, shallow: P.HOLE.shallow }));
    expect(area.waterFx).toHaveLength(1);
  });

  it('has the kopje as three perches, one hop each, the top a lookout for the photo job', () => {
    expect(area.perches.slice(0, 3).map((p) => p.y)).toEqual([0.8, 1.6, 2.4]);
    expect(area.perches[2]).toMatchObject({ x: P.KOPJE_TOP.x, z: P.KOPJE_TOP.z, vantage: true });
  });

  it('climbs the kopje: an ordinary cat (one hop at most 1.4 m up, no skill) reaches all three rocks, the top last', async () => {
    const { flood, reachablePerches } = await import('./helpers/errandflood.js');
    const got = reachablePerches(area, flood(area).cells(), 'savanna');
    expect(got.filter((p) => Math.hypot(p.x - P.KOPJE_TOP.x, p.z - P.KOPJE_TOP.z) < 6).map((p) => p.y).sort()).toEqual([0.8, 1.6, 2.4]);
    expect(got.find((p) => p.vantage)).toMatchObject({ x: P.KOPJE_TOP.x, z: P.KOPJE_TOP.z, y: 2.4 });
  });

  it('draws what the plan says, in a handful of merged meshes', () => {
    const names = scene.children.map((c) => c.name);
    expect(names).toEqual(expect.arrayContaining(['mud', 'savanna:leaf', 'savanna:bark', 'savanna:rock', 'savanna:tuft', 'savanna:pole', 'savanna:den']));
    expect(names.filter((n) => n.startsWith('savanna:') && !n.startsWith('savanna:corner')).length).toBeLessThan(10);
  });

  it('life is quiet in slice 1 (no animals, no jobs, no story yet) and disposes cleanly', () => {
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
  });

  it('never sticks the cat: every 0.5 m grid point is joined to the arrival (or is blocked by collider/water)', () => {
    const n = 220, at = (i) => P.SAVANNA_BOUNDS.minX + i * 0.5;
    const open = (i, j) => i >= 0 && j >= 0 && i <= n && j <= n && isWalkableAt(area, at(i), at(j));
    const start = [Math.round((P.SAVANNA_SPAWN.x - at(0)) * 2), Math.round((P.SAVANNA_SPAWN.z - at(0)) * 2)];
    const seen = new Set([String(start)]), stack = [start];
    while (stack.length) {
      const [i, j] = stack.pop() ?? start;
      for (const [p, q] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
        if (!seen.has(`${p},${q}`) && open(p, q)) {
          seen.add(`${p},${q}`);
          stack.push([p, q]);
        }
      }
    }
    const stranded = [];
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= n; j++) {
        if (open(i, j) && !seen.has(`${i},${j}`)) stranded.push([at(i), at(j)]);
      }
    }
    expect(stranded).toEqual([]);
  });
});

describe('Sunset Savanna: the walk simulation', () => {
  const area = build(new THREE.Scene());
  const step = 0.5, n = 220, at = (i) => P.SAVANNA_BOUNDS.minX + i * step;
  const cell = (v) => Math.round((v - P.SAVANNA_BOUNDS.minX) / step);
  const open = (i, j) => i >= 0 && j >= 0 && i <= n && j <= n && isWalkableAt(area, at(i), at(j));
  const key = (i, j) => i * 1000 + j;
  /** The shortest walkable run of grid points from one spot to another (null when there is none). */
  function route(a, b) {
    const from = new Map([[key(cell(a.x), cell(a.z)), -1]]);
    const queue = [[cell(a.x), cell(a.z)]];
    for (let h = 0; h < queue.length; h++) {
      const [i, j] = queue[h];
      if (i === cell(b.x) && j === cell(b.z)) {
        const out = [];
        for (let k = key(i, j); k !== -1; k = from.get(k) ?? -1) out.push({ x: at(Math.floor(k / 1000)), z: at(k % 1000) });
        return out.reverse();
      }
      for (const [p, q] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
        if (!from.has(key(p, q)) && open(p, q)) { from.set(key(p, q), key(i, j)); queue.push([p, q]); }
      }
    }
    return null;
  }
  /** The nearest open grid point to a spot (a landmark's own centre may be a rock or deep water). */
  function nearOpen(p) {
    for (let r = 0; r < 40; r++) {
      for (let di = -r; di <= r; di++) {
        for (let dj = -r; dj <= r; dj++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) === r && open(cell(p.x) + di, cell(p.z) + dj)) return { x: at(cell(p.x) + di), z: at(cell(p.z) + dj) };
        }
      }
    }
    return p;
  }

  it('walks spawn, the kopje, the hole\'s bank, the tall grass, the ribbon line and back to the spawn with no blocked step', () => {
    const stops = [P.SAVANNA_SPAWN, nearOpen({ x: P.KOPJE.tiers[0].x + 2.5, z: P.KOPJE.tiers[0].z + 2.5 }), nearOpen({ x: P.HOLE.cx, z: P.HOLE.cz + P.HOLE.r + 3 }),
      nearOpen({ x: 42, z: 34 }), nearOpen({ x: (P.RIBBON_LINE.x1 + P.RIBBON_LINE.x2) / 2, z: P.RIBBON_LINE.z1 - 1.5 }), P.SAVANNA_SPAWN];
    let blocked = 0, steps = 0;
    for (let k = 1; k < stops.length; k++) {
      const run = route(stops[k - 1], stops[k]);
      expect(run, `a way from stop ${k - 1} to stop ${k}`).not.toBeNull();
      for (const p of run ?? []) { steps++; if (!isWalkableAt(area, p.x, p.z)) blocked++; }
    }
    expect(steps).toBeGreaterThan(200);
    expect(blocked).toBe(0);
  });

  it('reaches the kopje\'s first rock, the den\'s mouth and the safari trail all round from the arrival', () => {
    const goals = [nearOpen(P.KOPJE.tiers[0]), nearOpen({ x: P.KOPJE_DEN.x + 1.6, z: P.KOPJE_DEN.z + 1.6 }), ...P.TRAIL_LOOP.filter((_, i) => i % 4 === 0)];
    for (const g of goals) expect(route(P.SAVANNA_SPAWN, g), `a way to ${g.x},${g.z}`).not.toBeNull();
  });
});

describe('Sunset Savanna: the seams', () => {
  it('is its own lazy download; ?savanna=1 still starts a solo walk there', async () => {
    expect(typeof AREA_LOADERS.savanna).toBe('function');
    expect(AREA_ENTRY_MODULES.savanna).toEqual(['src/world/savanna.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?savanna=1')).toBe('savanna');
      expect(search('')).toBeNull();
      expect(search('?savanna=0')).toBeNull();
      expect(search('?snowville=1')).toBeNull();
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });

  it('is a catalog row and a map place behind its flag (the map step); its walk count and its story record are reserved (src/reservedplaces.js), the story is walk-scoped', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds/savanna.json', import.meta.url), 'utf8')).row;
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: 'savanna', storyPlace: true, storyRecord: 'savanna', walksKey: 'savanna', map: { node: 'savanna', table: 'STREET_PLACES' }, region: 'other', jobs: 'src/jobs/places/savanna.js' });
  });
});

describe('Sunset Savanna: today\'s errands', () => {
  it('offers errands that can be finished here (the critter and photo ones among them)', () => {
    const area = build(new THREE.Scene());
    expect(GOAL_POOL.filter((g) => goalFits(g, area)).map((g) => g.type).sort()).toEqual(expect.arrayContaining(['critter', 'photo']));
  });
});

// ---- slice 2a: the herds ------------------------------------------------------------------------------------------------------------------------
const H = await import('../src/world/savannaherd.js');
const { createSavannaLife } = await import('../src/world/savannalife.js');
const { nearGeometry, midGeometry, LOOKS } = await import('../src/world/savannaanimals.js');
const walkers = H.ANIMALS.map((a, i) => (a.kind === 'walker' ? i : -1)).filter((i) => i >= 0);
const cycleSamples = [...Array.from({ length: 160 }, (_, k) => k * 4.5), H.STILL_T];
const headings = Array.from({ length: 36 }, (_, k) => k * 10 * (Math.PI / 180));

describe('Sunset Savanna: the herd plan (pure)', () => {
  it('has three species in three herds: 24 wildebeest, 20 zebra, 16 gazelle (60 in all), two of each kind drinking at the hole', () => {
    expect(H.SPECIES_NAMES).toEqual(['wildebeest', 'zebra', 'gazelle']);
    expect([0, 1, 2].map((sp) => H.ANIMALS.filter((a) => a.species === sp).length)).toEqual([24, 20, 16]);
    expect(H.HERD_TOTAL).toBe(60);
    expect(H.ANIMALS.filter((a) => a.kind === 'drinker')).toHaveLength(6);
    expect(H.DRINKERS.map((d) => d.species).sort()).toEqual([0, 0, 1, 1, 2, 2]);
  });

  it('keeps every walker inside the bounds, off every collider and the pool, and away from the safari trail, over the whole route cycle', () => {
    const o = { x: 0, z: 0, yaw: 0 }, cols = P.savannaColliders();
    for (const t of cycleSamples) {
      for (const i of walkers) {
        H.poseAt(i, t, o);
        expect(inside(o.x, o.z, 0.5), `animal ${i} at ${t}`).toBe(true);
        expect(Math.hypot(o.x - P.HOLE.cx, o.z - P.HOLE.cz) - P.HOLE.r, 'the water').toBeGreaterThan(3);
        expect(P.trailDistance(o.x, o.z), 'the trail').toBeGreaterThan(6);
        for (const c of cols) expect(Math.hypot(o.x - c.x, o.z - c.z) - c.r, `collider ${c.x},${c.z}`).toBeGreaterThan(0.4);
      }
    }
  });

  it('puts the drinkers on the wet bank, facing the water, well off the trail', () => {
    for (const d of H.DRINKERS) {
      const r = Math.hypot(d.x - P.HOLE.cx, d.z - P.HOLE.cz);
      expect(r).toBeGreaterThan(P.HOLE.r);
      expect(r).toBeLessThan(P.HOLE.mudR);
      expect(P.trailDistance(d.x, d.z)).toBeGreaterThan(8);
      expect(Math.sin(d.yaw) * (P.HOLE.cx - d.x) + Math.cos(d.yaw) * (P.HOLE.cz - d.z)).toBeGreaterThan(0); // the heading points at the pool
    }
  });

  it('moves along its route: the same pose for the same time, a different one a minute later, a seeded still frame for reduced motion', () => {
    const a = { x: 0, z: 0, yaw: 0 }, b = { x: 0, z: 0, yaw: 0 };
    for (const i of walkers.slice(0, 8)) {
      H.poseAt(i, 123.4, a); H.poseAt(i, 123.4, b);
      expect(a).toEqual(b);
      H.poseAt(i, 183.4, b);
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1);
    }
    expect(H.STILL_T).toBe(40);
  });

  it('fades by distance: all near under 22 m, all mid from 31 to 64 m, all far over 74 m, and each border is a 6 m cross-fade', () => {
    const w = { near: 0, mid: 0, far: 0 };
    expect(H.lodWeights(10, w)).toEqual({ near: 1, mid: 0, far: 0 });
    expect(H.lodWeights(40, w)).toEqual({ near: 0, mid: 1, far: 0 });
    expect(H.lodWeights(90, w)).toEqual({ near: 0, mid: 0, far: 1 });
    expect(H.lodWeights(25, w).near).toBeCloseTo(0.5, 5);
    expect(H.lodWeights(70, w).far).toBeCloseTo(0.5, 5);
  });

  it('is plain data: no THREE, no clock, no Math.random in the herd plan, and none in the drawings or the life', () => {
    expect(readSource('src/world/savannaherd.js')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
    for (const f of ['savannaanimals', 'savannalife']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|document\./);
  });

  it('lets each species be seen from the lookout: some view of the plain holds an animal of every species, at every moment of the cycle', () => {
    const top = { x: P.KOPJE_TOP.x, z: P.KOPJE_TOP.z };
    for (const t of cycleSamples.filter((_, k) => k % 8 === 0)) {
      expect(headings.some((yaw) => H.speciesInView(top, yaw, 100, 90, t).join() === '0,1,2'), `at ${t}`).toBe(true);
    }
  });
});

describe('Sunset Savanna: the drawn animals and the life', () => {
  const triangles = (/** @type {import('three').BufferGeometry} */ g) => g.attributes.position.count / 3;
  const lifeOf = (opts = {}) => { const scene = new THREE.Scene(); return { scene, life: createSavannaLife({ scene, ...opts }) }; };
  const cam = (/** @type {number} */ x, /** @type {number} */ z) => ({ position: { x, z: z + 9 } });

  it('draws a near body of about 90 to 125 triangles and a mid cut-out of 8 for each species', () => {
    for (const n of H.SPECIES_NAMES) {
      expect(triangles(nearGeometry(n)), n).toBeGreaterThanOrEqual(90);
      expect(triangles(nearGeometry(n)), n).toBeLessThanOrEqual(125);
      expect(triangles(midGeometry(n)), n).toBe(8);
      expect(LOOKS[n].h).toBeGreaterThan(0);
    }
  });

  it('keeps the herd inside the measured budget: 8 draws, at most 12 near bodies, 60 animals in all, under 2,000 triangles at the hole and under 1,000 in the open', () => {
    const { scene, life } = lifeOf();
    life.update(0.016, 0, { x: 4, z: 14 }, cam(4, 14)); // at the hole, among the drinkers
    expect(life.group.children).toHaveLength(8); // 3 near, 3 mid, the far dots, the butterflies
    expect(life.counts.near).toBeLessThanOrEqual(12);
    expect(life.counts.near).toBeGreaterThanOrEqual(5);
    expect(life.triangles()).toBeLessThan(2000);
    life.update(0.016, 0, { x: -40, z: 45 }, cam(-40, 45)); // at the arrival, far from the herds
    expect(life.counts.near).toBe(0);
    expect(life.counts.mid).toBeLessThanOrEqual(60);
    expect(life.counts.mid + life.counts.far).toBeGreaterThanOrEqual(50); // every animal is a cut-out or a far dot
    expect(life.triangles()).toBeLessThan(1000);
    life.dispose();
    expect(scene.children).toHaveLength(0);
  });

  it('changes only the picture with the distance, never an animal\'s place (the same positions from the hole and from far away)', () => {
    const a = lifeOf().life, b = lifeOf().life;
    a.update(0.5, 0, { x: 0, z: 14 }, cam(0, 14));
    b.update(0.5, 0, { x: -50, z: 50 }, cam(-50, 50));
    expect(a.spottable.map((s) => [s.pos.x, s.pos.z])).toEqual(b.spottable.map((s) => [s.pos.x, s.pos.z]));
    a.dispose(); b.dispose();
  });

  it('pins the far dots: the same count, colours and species order for a herd seen from far off (the cat at -40,45 and at 50,-50), before and after the per-frame change', () => {
    const farRuns = (/** @type {number} */ x, /** @type {number} */ z) => {
      const { scene, life } = lifeOf();
      life.update(0.5, 0, { x, z }, cam(x, z));
      const col = scene.getObjectByName('savanna:far')?.geometry.attributes.color.array;
      const dots = [];
      for (let i = 0; i < life.counts.far; i++) dots.push([col[i * 3], col[i * 3 + 1], col[i * 3 + 2]].map((v) => +v.toFixed(6)).join(','));
      const distinct = [...new Set(dots)], runs = [];
      for (const d of dots) { const s = distinct.indexOf(d); if (runs.length && runs[runs.length - 1][0] === s) runs[runs.length - 1][1]++; else runs.push([s, 1]); }
      const counted = { far: life.counts.far, mid: life.counts.mid };
      life.dispose();
      return { ...counted, distinct, runs };
    };
    expect(farRuns(-40, 45)).toEqual({ far: 28, mid: 36, distinct: ['0.435214,0.405851,0.343178', '0.321243,0.177729,0.058863'], runs: [[0, 18], [1, 10]] });
    expect(farRuns(50, -50)).toEqual({ far: 40, mid: 20, distinct: ['0.056233,0.040817,0.031793', '0.435214,0.405851,0.343178', '0.321243,0.177729,0.058863'], runs: [[0, 23], [1, 2], [2, 15]] });
  });

  it('turns every animal into a photo subject with a name', () => {
    const { life } = lifeOf();
    expect(life.spottable).toHaveLength(60);
    expect(new Set(life.spottable.map((s) => s.label))).toEqual(new Set(['a wildebeest', 'a zebra', 'a gazelle']));
    life.dispose();
  });

  it('holds the herds still under reduced motion (a seeded still frame) and moves them otherwise', () => {
    const still = lifeOf({ reducedMotion: true }).life, moving = lifeOf().life;
    const where = (l) => l.spottable.map((s) => [s.pos.x, s.pos.z]);
    const s0 = where(still), m0 = where(moving);
    for (let k = 0; k < 20; k++) { still.update(0.1, 0, { x: 0, z: 14 }, cam(0, 14)); moving.update(0.1, 0, { x: 0, z: 14 }, cam(0, 14)); }
    expect(where(still)).toEqual(s0);
    expect(where(moving)).not.toEqual(m0);
    still.dispose(); moving.dispose();
  });

  it('draws half the cut-outs on the bare rung (the iPad 7 reading is the owner\'s)', () => {
    const full = lifeOf().life, bare = lifeOf({ tier: { bare: true } }).life;
    full.update(0.016, 0, { x: -40, z: 45 }, cam(-40, 45)); bare.update(0.016, 0, { x: -40, z: 45 }, cam(-40, 45));
    expect(bare.counts.mid).toBeLessThan(full.counts.mid);
    full.dispose(); bare.dispose();
  });

  it('is what the built place runs as its life', () => {
    const scene = new THREE.Scene();
    const area = build(scene);
    const life = area.life({ reducedMotion: false });
    expect(typeof life.update).toBe('function');
    expect(scene.getObjectByName('savanna:herds')).toBeTruthy();
    life.dispose();
  });
});

// ---- slice 2a: the jobs ---------------------------------------------------------------------------------------------------------------------------
await import('./helpers/jobtools.js');
const { RECIPES_BY_PLACE, loadPlace } = await import('../src/jobs/places/registry.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { KINDS } = await import('../src/jobs/kinds.js');
const { leadMover, fleeMover } = await import('../src/jobs/movers.js');
const { ERRAND_SPOTS } = await import('../src/errands/spots.js');
const { JOB_PLACES, JOBS_KEY } = await import('../src/jobs/jobflag.js');
const { phrase } = await import('../src/clanphrases.js');
await loadPlace('savanna');

describe('Sunset Savanna: the jobs', () => {
  const recipes = RECIPES_BY_PLACE.savanna;
  const seeds = Array.from({ length: 9 }, (_, seed) => seed);
  const idle = { cat: { x: 0, y: 0, z: 0, speed: 0, stalking: false, running: false, high: false, water: 'dry', carrying: null }, secs: 0 };
  const at = (/** @type {{ x: number, z: number, y?: number }} */ p) => ({ ...idle, cat: { ...idle.cat, x: p.x, y: p.y ?? 0, z: p.z } });
  const done = (/** @type {any} */ step, /** @type {any} */ facts) => KINDS[step.kind].tick(KINDS[step.kind].init(step), facts, step).done;
  const standing = { speed: 1.8, running: false, stalking: false, pounced: false, interacted: false };

  /** A run of points a metre apart that goes round the pool at 16 m from its middle, from `a` to `b` (the cat's way round the water). */
  function walkAround(/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) {
    const ang = (/** @type {{ x: number, z: number }} */ p) => Math.atan2(p.z - P.HOLE.cz, p.x - P.HOLE.cx);
    const pts = [];
    let th = ang(a);
    const goal = ang(b), dir = Math.sin(goal - th) >= 0 ? 1 : -1;
    for (let r = Math.hypot(a.x - P.HOLE.cx, a.z - P.HOLE.cz); r > 16; r -= 1) pts.push({ x: P.HOLE.cx + Math.cos(th) * r, z: P.HOLE.cz + Math.sin(th) * r });
    while (Math.abs(Math.atan2(Math.sin(goal - th), Math.cos(goal - th))) > 0.06) { th += dir * 0.06; pts.push({ x: P.HOLE.cx + Math.cos(th) * 16, z: P.HOLE.cz + Math.sin(th) * 16 }); }
    for (let r = 16; r > Math.hypot(b.x - P.HOLE.cx, b.z - P.HOLE.cz); r -= 1) pts.push({ x: P.HOLE.cx + Math.cos(goal) * r, z: P.HOLE.cz + Math.sin(goal) * r });
    pts.push({ x: b.x, z: b.z });
    return pts;
  }

  it('is a job place with four recipes (count, calf, butterfly, race), the stalk errand of the day for the same butterfly, and the jobs key has moved on', () => {
    expect(JOB_PLACES).toContain('savanna');
    expect(recipes.map((r) => r.id).sort()).toEqual(['savanna-butterfly', 'savanna-calf', 'savanna-count', 'savanna-race']);
    expect(ERRAND_SPOTS.savanna.stalk).toMatchObject({ prey: 'butterfly' });
    expect(JOBS_KEY).not.toBe('j39');
  });

  it('passes the recipe checker for every seed, with 3 to 5 steps, and every spot it names is in the bounds', () => {
    for (const r of recipes) {
      for (const seed of seeds) {
        const job = r.resolve ? r.resolve(seed) : r;
        expect(validateJob(job), `${job.id} seed ${seed}`).toEqual([]);
        for (const s of job.steps) expect(inside(s.where.x, s.where.z, 0.5), `${job.id} where`).toBe(true);
      }
    }
  });

  it('turns the calf\'s place from walk to walk (one of three on the east plain), the same for the same seed', () => {
    const calf = recipes.find((r) => r.id === 'savanna-calf');
    const spot = (/** @type {number} */ seed) => JSON.stringify(calf.resolve(seed).steps[0].where);
    expect(new Set(seeds.map(spot)).size).toBe(3);
    expect(spot(5)).toBe(spot(5));
    for (const s of H.CALF_SPOTS) { expect(P.trailDistance(s.x, s.z)).toBeGreaterThan(6); expect(s.x).toBeGreaterThan(40); }
  });

  it('says its premise, finish and name in words (from its own rows file, savannajobs.js, so the shared chunks do not grow)', () => {
    for (const k of ['count', 'calf', 'butterfly']) for (const key of [`savanna.job.${k}.premise`, `savanna.job.${k}.finish`, `job.name.savanna.${k}`]) { expect(phrase(key), key).not.toBe(key); }
  });

  it('count: finishes after the foot of the rock, the top, and three seconds up there; the first rock is not the top', () => {
    const [foot, top, watch] = recipes.find((r) => r.id === 'savanna-count').steps;
    expect(done(foot, at(foot.where))).toBe(true);
    expect(done(foot, at({ x: 0, z: 40 }))).toBe(false);
    expect(done(top, at(top.where))).toBe(true);
    expect(done(top, at({ x: top.where.x, z: top.where.z, y: 0.8 }))).toBe(false);
    expect(done(watch, { ...at(top.where), secs: 1 })).toBe(false);
    expect(done(watch, { ...at(top.where), secs: 3.1 })).toBe(true);
    expect(P.savannaPerches()[2]).toMatchObject({ x: top.where.x, z: top.where.z, y: top.where.y });
  });

  it('count: from the top a view holds all three herds, so there is nothing to count, only to see', () => {
    const top = recipes.find((r) => r.id === 'savanna-count').steps[2].where;
    expect(headings.some((yaw) => H.speciesInView(top, yaw, 100, 90, H.STILL_T).join() === '0,1,2')).toBe(true);
  });

  it('calf: walking round the pool, the calf follows her all the way home and never steps into the water', () => {
    const calf = recipes.find((r) => r.id === 'savanna-calf');
    for (const seed of [0, 1, 2]) {
      const job = calf.resolve(seed), mover = leadMover(job.steps[1].mover);
      let s = mover.init();
      for (const p of walkAround(job.steps[0].where, H.CALF_HOME)) {
        for (let f = 0; f < 10; f++) { // the cat reaches p, then the calf gets a second of frames to catch up
          s = mover.step(s, { x: p.x, z: p.z, ...standing }, 0.1);
          expect(H.calfWet(s.x, s.z), `calf in the water at ${s.x},${s.z}`).toBe(false);
        }
        if (s.done) break;
      }
      expect(s.done, `seed ${seed}`).toBe(true);
      expect(done(job.steps[1], { ...idle, mover: s })).toBe(true);
    }
  });

  it('calf: a cat who wades straight across does not drag it in: it waits at the bank, and the water stays dry', () => {
    const mover = leadMover({ start: H.CALF_SPOTS[0], home: H.CALF_HOME, near: 1.8, far: 6, call: 11, speed: 1.4, trail: false, wet: H.calfWet });
    let s = mover.init();
    for (let k = 0; k < 600; k++) { // back and forth across the pool, through its middle
      const phase = (k % 300) / 300, x = k < 300 ? 14 - 28 * phase : -14 + 28 * phase;
      s = mover.step(s, { x, z: 0, ...standing }, 0.1);
      expect(H.calfWet(s.x, s.z)).toBe(false);
    }
  });

  it('butterfly: she creeps up and it is caught gently; she rushes it and it flits to the next stalk, never off the tall grass', () => {
    const job = recipes.find((r) => r.id === 'savanna-butterfly'), hunt = job.steps[1], T = P.TALL_GRASS_PATCH;
    expect(hunt.kind).toBe('hunt');
    const mover = fleeMover(hunt.mover);
    const near = (s, extra) => ({ x: s.x + 0.4, z: s.z, speed: 0.6, running: false, stalking: true, pounced: false, interacted: false, ...extra });
    let s = mover.init();
    for (let k = 0; k < 40; k++) s = mover.step(s, near(s), 0.1); // creeping close: it stays
    expect(s.mode).not.toBe('bolt');
    expect(s.caught).toBe(false);
    s = mover.step(s, near(s, { stalking: false, running: true }), 0.1); // a rush: it flits off to the next stalk
    for (let k = 0; k < 60; k++) { s = mover.step(s, { x: -30, z: 30, speed: 3, running: true, stalking: false, pounced: false, interacted: false }, 0.1); expect(s.x > T.minX && s.x < T.maxX && s.z > T.minZ && s.z < T.maxZ).toBe(true); }
    expect(s.i).toBe(1);
    s = mover.step(s, near(s, { pounced: true, stalking: true }), 0.1); // a pounce from close by: caught, and nothing is hurt
    expect(done(hunt, { ...idle, mover: s })).toBe(true);
  });

  it('the stalk errand\'s butterfly sits in the tall grass, clear of every collider, and the ambient butterflies flit over that patch', () => {
    const spot = ERRAND_SPOTS.savanna.stalk, T = P.TALL_GRASS_PATCH;
    expect(spot.to.x).toBeGreaterThan(T.minX); expect(spot.to.x).toBeLessThan(T.maxX);
    expect(spot.to.z).toBeGreaterThan(T.minZ); expect(spot.to.z).toBeLessThan(T.maxZ);
    for (const c of P.savannaColliders()) expect(Math.hypot(spot.to.x - c.x, spot.to.z - c.z) - c.r).toBeGreaterThan(2);
    for (const b of H.BUTTERFLY_SPOTS) expect(b.x > T.minX && b.x < T.maxX && b.z > T.minZ && b.z < T.maxZ).toBe(true);
  });
});

// ---- slice 3: the story (Zuri and the dust storm), job D (the gazelle race), the words ----------------------------------------------------------
const { setSavanna } = await import('../src/savannaflag.js');
const { storyRow } = await import('../src/placestory/hook.js');
const { cardsNow, placeStoryCard } = await import('../src/placestory/cards.js');
const { SAVANNA_LINES } = await import('../src/placestory/savanna/words.js');
const { withOffWords, withPublicWords, bannedIn } = await import('./helpers/offwords.js');
const { start: startStory } = await import('../src/placestory/savanna/index.js');
const SP = await import('../src/placestory/savanna/spots.js');
const SR = await import('../src/placestory/savanna/rules.js');
const { raceMover, racePace, RACE } = await import('../src/jobs/places/savannarace.js');
const { STORY_PLACE_IDS } = await import('../src/placestory/save.js');
const { RACE_START, RACE_FINISH, RACE_LANE } = await import('../src/jobs/places/savannadata.js');

/** A stand-in for the story host: records every way a story could write the save (there must be none) and every line it says. */
function fakeHost({ reducedMotion = true } = {}) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf3b36a, 45, 150);
  const sun = new THREE.DirectionalLight(0xffa24a, 1), hemi = new THREE.HemisphereLight(0xf0cfa0, 0x888888, 0.7);
  scene.add(sun, hemi);
  const cat = new THREE.Object3D();
  const writes = [], said = [];
  const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
  const host = {
    place: 'savanna', resumed: false, marks: false, reducedMotion, scene, cat, rng: () => 0.5,
    session: { fx: { burst() {} } },
    walk: { player: { speed: 0, stalking: false }, audio: { trill() {}, findChime() {} } },
    ground: { y: () => 0 },
    record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
    add: (o) => { scene.add(o); return o; },
    say: (t) => { said.push(t); },
    advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
  };
  return { host, scene, cat, sun, hemi, writes, said, walk: host.walk };
}
/** Walks the cat along `points` at `pace` m/s (y from the point), a frame of 0.1 s at a time; stops early when `until()` is true. */
function walkPath(story, rig, points, { pace = 2.5, stalking = false, until = () => false, maxSecs = 400 } = {}) {
  let t = 0;
  const frame = (speed) => { rig.walk.player.speed = speed; rig.walk.player.stalking = stalking; story.update(0.1, t, rig.cat.position); t += 0.1; };
  for (const p of points) {
    for (let guard = 0; guard < 4000 && t < maxSecs; guard++) {
      const dx = p.x - rig.cat.position.x, dz = p.z - rig.cat.position.z, d = Math.hypot(dx, dz);
      if (d <= pace * 0.1) { rig.cat.position.set(p.x, p.y ?? 0, p.z); break; }
      rig.cat.position.set(rig.cat.position.x + (dx / d) * pace * 0.1, p.y ?? 0, rig.cat.position.z + (dz / d) * pace * 0.1);
      frame(pace);
      if (until()) return t;
    }
  }
  return t;
}
const idleFor = (story, rig, secs, until = () => false) => { for (let i = 0; i < secs * 10 && !until(); i++) { rig.walk.player.speed = 0; story.update(0.1, i * 0.1, rig.cat.position); } };
/** Plays beats 1 and 2: creeps up on Zuri, climbs the three rocks and waits for her roar. */
function playToStorm(story, rig) {
  rig.cat.position.set(P.SAVANNA_SPAWN.x, 0, P.SAVANNA_SPAWN.z); // (she arrives, and walks up to the grass softly)
  walkPath(story, rig, [{ x: SP.ZURI_HIDES[0].x + 1.2, z: SP.ZURI_HIDES[0].z }], { pace: 1.5, stalking: true, until: () => story.beat !== SR.BEAT.SNEAK });
  const rocks = P.savannaPerches();
  walkPath(story, rig, [{ x: rocks[0].x + 2, z: rocks[0].z + 2 }, ...rocks.map((r) => ({ x: r.x, z: r.z, y: r.y }))], { pace: 2.2, until: () => story.beat === SR.BEAT.STORM });
  idleFor(story, rig, 30, () => story.beat === SR.BEAT.STORM);
}

describe('Sunset Savanna: the story (Zuri and the dust storm)', () => {
  it('is behind ?savanna=1 and needs no new saved key: the story record and the walk count are already accepted (reserved place id), and the story writes nothing', () => {
    setSavanna(false);
    expect(storyRow('savanna')).toBeNull();
    expect(Object.keys(cardsNow())).not.toContain('savanna');
    setSavanna(true);
    try {
      expect(storyRow('savanna')).toBeTruthy();
      expect(Object.keys(cardsNow())).toContain('savanna');
    } finally { setSavanna(null); }
    expect(STORY_PLACE_IDS).toContain('savanna');
    const src = ['index', 'beats', 'scene'].map((f) => readSource(`../src/placestory/savanna/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
  });

  it('puts every spot on open ground: Zuri\'s hides, the shelter and the home bank are inside the bounds, off every collider and dry', () => {
    for (const s of [...SP.ZURI_HIDES, ...SP.SHELTER, ...SP.HOME_SPOTS, SP.HOME, SP.RAMP_FOOT]) {
      expect(inside(s.x, s.z, 1), `${s.x},${s.z} in bounds`).toBe(true);
      expect(H.calfWet(s.x, s.z), `${s.x},${s.z} dry`).toBe(false);
    }
    for (const s of [...SP.ZURI_HIDES, ...SP.SHELTER, ...SP.HOME_SPOTS]) for (const c of P.savannaColliders()) expect(Math.hypot(s.x - c.x, s.z - c.z), `${s.x},${s.z} vs a collider`).toBeGreaterThan(c.r + 0.5);
    expect(SP.SHELTER).toHaveLength(6); expect(SP.HOME_SPOTS).toHaveLength(6);
  });

  it('says its lines in plain words that are the same in both word sets, with nothing from the series, in the card and the race too', () => {
    const ids = Object.keys(SAVANNA_LINES);
    expect(ids.length).toBeGreaterThanOrEqual(5);
    const family = ids.map((id) => phrase(id));
    expect(withOffWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    expect(withPublicWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    const jobKeys = ['race', 'count', 'calf', 'butterfly'].flatMap((k) => [`savanna.job.${k}.premise`, `savanna.job.${k}.finish`, `job.name.savanna.${k}`]);
    expect(withOffWords(() => jobKeys.map((k) => phrase(k)))).toEqual(jobKeys.map((k) => phrase(k)));
    setSavanna(true);
    let card;
    try { card = placeStoryCard('savanna', { placeStories: {} }, true); } finally { setSavanna(null); }
    expect(card.title).toBe('Zuri and the Golden Dust');
    expect(card.lines.length).toBeGreaterThanOrEqual(1); expect(card.lines.length).toBeLessThanOrEqual(4);
    for (const text of [...family, ...jobKeys.map((k) => phrase(k)), card.title, ...card.lines]) expect(bannedIn(text), text).toBeNull();
    for (const text of withOffWords(() => [...ids, ...jobKeys].map((id) => phrase(id)))) expect(bannedIn(text), text).toBeNull();
    for (const [id, text] of Object.entries(SAVANNA_LINES)) expect(text, id).toMatch(/^[A-Z]/);
    for (const text of family) expect(text.toLowerCase()).not.toMatch(/predator|prey|kill|blood|hurt|afraid|scared|danger/);
  });

  it('plays the hide-and-find: creeping finds her, rushing sends her tumbling to another hide, and she gives herself up in the end (it cannot stall)', () => {
    const s0 = { mode: 'hide', hide: 0, patience: 0, left: 0 };
    expect(SR.sneakStep(s0, { d: 2, speed: 1, stalking: false }, 0.1, 3).mode).toBe('found');
    expect(SR.sneakStep(s0, { d: 2, speed: 0.5, stalking: true }, 0.1, 3).mode).toBe('found');
    const rushed = SR.sneakStep(s0, { d: 5, speed: 5, stalking: false }, 0.1, 3);
    expect(rushed).toMatchObject({ mode: 'tumble', hide: 1 });
    expect(SR.sneakStep(rushed, { d: 5, speed: 5, stalking: false }, SR.TUMBLE_S + 0.1, 3).mode).toBe('hide');
    let s = s0;
    for (let i = 0; i < 4000 && s.mode !== 'found'; i++) s = SR.sneakStep(s, { d: 10, speed: i % 7 < 3 ? 0 : 4, stalking: false }, 0.1, 3); // (hovering near and rushing about: she still comes out)
    expect(s.mode).toBe('found');
    expect(SR.sneakStep(s0, { d: 40, speed: 6, stalking: false }, 99, 3).mode).toBe('hide'); // (far away: she waits, nothing happens)
  });

  it('can be played from the start to the end: sneak, climb, the dust, the herd home, then the golden hour; nothing is saved and the walk\'s fog, sun and sky are put back', () => {
    const rig = fakeHost();
    const fog = rig.scene.fog, base = { near: fog.near, far: fog.far, color: fog.color.getHex() };
    const story = startStory(rig.host);
    expect(story.beat).toBe(SR.BEAT.SNEAK);
    playToStorm(story, rig);
    expect(story.beat).toBe(SR.BEAT.STORM);
    story.update(0.1, 0, rig.cat.position);
    expect(rig.scene.fog.far).toBeLessThan(base.far); // (reduced motion: the dust is all there at once)
    // lead the six animals round the pool to the bank
    const home = [{ x: SP.SHELTER[0].x + 1, z: SP.SHELTER[0].z + 1 }, { x: -18, z: 0 }, { x: -12, z: 14 }, { x: SP.HOME.x, z: SP.HOME.z }];
    walkPath(story, rig, home, { pace: 2, until: () => story.stage.golden });
    idleFor(story, rig, 10, () => story.stage.golden);
    expect(story.stage.phase).toBe('golden');
    expect(story.stage.golden).toBe(true);
    // the golden hour: the plain's far end is back and glowing, the sun is warmer, the dust is gone
    expect(rig.scene.fog.far).toBeCloseTo(base.far, 3);
    expect(rig.scene.fog.color.getHex()).toBe(SR.GOLD);
    expect(rig.sun.color.r).toBeGreaterThan(rig.sun.color.b);
    expect(rig.writes).toEqual([]); // (walk-scoped: nothing was written, no step, no keepsake)
    expect(rig.said).toHaveLength(5); // (one short line a beat)
    story.dispose();
    expect(rig.scene.fog.near).toBe(base.near); expect(rig.scene.fog.far).toBe(base.far); expect(rig.scene.fog.color.getHex()).toBe(base.color);
    expect(rig.sun.intensity).toBe(1); expect(rig.sun.color.getHex()).toBe(0xffa24a);
  });

  it('storm: the way home is never a guess (play-test 2026-12-22): the cue first sends her to the herd resting by the rock, then home, and the story ends once she does both', () => {
    const rig = fakeHost();
    const story = startStory(rig.host);
    playToStorm(story, rig);
    story.update(0.1, 0, rig.cat.position);
    const first = story.cue();
    expect(first.key).toBe('savanna-herd');
    expect(first.cueText).toMatch(/^Walk down to the herd/);
    expect(Math.hypot(first.goal.x - SP.SHELTER[0].x, first.goal.z - SP.SHELTER[0].z)).toBeLessThan(2);
    walkPath(story, rig, [{ x: SP.SHELTER[0].x + 1, z: SP.SHELTER[0].z + 1 }, { x: SP.SHELTER[5].x + 1, z: SP.SHELTER[5].z + 1 }], { pace: 2 });
    expect(story.cue().key).toBe('savanna-home');
    expect(story.cue().cueText).toMatch(/^Walk home to/);
    walkPath(story, rig, [{ x: -18, z: 0 }, { x: -12, z: 14 }, { x: SP.HOME.x, z: SP.HOME.z }], { pace: 2, until: () => story.stage.golden });
    idleFor(story, rig, 10, () => story.stage.golden);
    expect(story.stage.golden).toBe(true);
    story.dispose();
  });

  it('never leaves the six animals or Zuri in the pool (they stop at the bank when the cat wades straight across)', () => {
    const rig = fakeHost();
    const story = startStory(rig.host);
    playToStorm(story, rig);
    expect(story.beat).toBe(SR.BEAT.STORM);
    const wet = [];
    const across = [{ x: SP.SHELTER[0].x, z: SP.SHELTER[0].z }];
    for (let k = 0; k < 4; k++) across.push({ x: -16, z: 0 }, { x: 16, z: 0 });
    let t = 0;
    for (const p of across) {
      for (let g = 0; g < 600; g++) {
        const dx = p.x - rig.cat.position.x, dz = p.z - rig.cat.position.z, d = Math.hypot(dx, dz);
        if (d < 0.3) break;
        rig.cat.position.set(rig.cat.position.x + (dx / d) * 0.3, 0, rig.cat.position.z + (dz / d) * 0.3);
        rig.walk.player.speed = 3; story.update(0.1, t += 0.1, rig.cat.position);
        for (const m of story.scene.herd) if (H.calfWet(m.position.x, m.position.z)) wet.push([m.position.x, m.position.z]);
        if (H.calfWet(story.scene.cub.at.x, story.scene.cub.at.z)) wet.push([story.scene.cub.at.x, story.scene.cub.at.z]);
      }
    }
    expect(wet).toEqual([]);
    story.dispose();
  });

  it('comes in over a few seconds with full motion, shows the glow over home, and ends the same way', () => {
    const rig = fakeHost({ reducedMotion: false });
    const story = startStory(rig.host);
    const base = rig.scene.fog.far, storm = SR.stormFog({ near: 45, far: base }, 1);
    playToStorm(story, rig);
    expect(story.beat).toBe(SR.BEAT.STORM);
    story.update(0.1, 0, rig.cat.position);
    expect(rig.scene.fog.far).toBeGreaterThan(storm.far + 1); // (a moment in: still clearing)
    idleFor(story, rig, 5, () => false);
    expect(rig.scene.fog.far).toBeCloseTo(storm.far, 0);
    const glow = story.scene.cub.group.parent.children.find((o) => o.geometry?.type === 'CylinderGeometry');
    expect(glow.visible).toBe(true); // (the glow over home is what always points the way)
    story.dispose();
  });

  it('keeps a ring of about 20 m clear round the camera in the storm, so the herd and Zuri stay readable on a phone', () => {
    const base = { near: 45, far: 150 };
    expect(SR.stormFog(base, 0)).toEqual(base);
    const full = SR.stormFog(base, 1);
    expect(full.far).toBeGreaterThanOrEqual(20); expect(full.far).toBeLessThanOrEqual(26);
    expect(full.near).toBeLessThanOrEqual(5);
    expect(SR.goldFog(base, 1)).toEqual(base); // (the golden hour gives the whole plain back)
    expect(SR.ramp(1, 4, true)).toBe(1); expect(SR.ramp(0, 4, true)).toBe(0); expect(SR.ramp(2, 4)).toBe(0.5);
  });

  it('moves on only forward: each beat follows its own fact and no other', () => {
    expect(SR.beatAfter(SR.BEAT.SNEAK, { found: false, roared: true, home: true })).toBe(SR.BEAT.SNEAK);
    expect(SR.beatAfter(SR.BEAT.SNEAK, { found: true, roared: false, home: false })).toBe(SR.BEAT.CLIMB);
    expect(SR.beatAfter(SR.BEAT.CLIMB, { found: true, roared: true, home: false })).toBe(SR.BEAT.STORM);
    expect(SR.beatAfter(SR.BEAT.STORM, { found: true, roared: true, home: true })).toBe(SR.BEAT.GOLDEN);
    expect(SR.beatAfter(SR.BEAT.GOLDEN, { found: false, roared: false, home: false })).toBe(SR.BEAT.GOLDEN);
  });
});

describe('Sunset Savanna: job D, the gazelle race (a sprint with a rubber band and no loss)', () => {
  const lane = { from: { x: RACE_LANE.from.x, z: RACE_LANE.from.z }, to: { x: RACE_LANE.to.x, z: RACE_LANE.to.z } };
  const len = Math.hypot(lane.to.x - lane.from.x, lane.to.z - lane.from.z);
  /** One race: `cat(t)` says where she is; returns the seconds it took, whether it ended, and the last state. */
  function race(cat, maxSecs = 120) {
    const mover = raceMover(lane);
    let s = mover.init(), t = 0;
    for (; t < maxSecs && !s.done; t += 0.1) s = mover.step(s, cat(t), 0.1);
    return { secs: t, done: s.done, s };
  }
  const atStart = { x: RACE_START.x, z: RACE_START.z };

  it('is one more recipe: three steps, a lead step with a race mover, valid, inside the bounds, with its words', () => {
    const job = RECIPES_BY_PLACE.savanna.find((r) => r.id === 'savanna-race');
    expect(validateJob(job)).toEqual([]);
    expect(job.steps.map((s) => s.kind)).toEqual(['listen', 'lead', 'listen']);
    expect(job.steps[1].mover.type).toBe('race');
    for (const s of job.steps) expect(inside(s.where.x, s.where.z, 0.5)).toBe(true);
    for (const k of ['premise', 'finish']) expect(phrase(`savanna.job.race.${k}`)).not.toBe(`savanna.job.race.${k}`);
    expect(phrase('job.name.savanna.race')).toBe('the gazelle race');
  });

  it('runs the line between the painted poles in its own lane, and the finish is inside the lead step\'s ring', () => {
    expect(len).toBeCloseTo(P.RIBBON_LINE.x2 - P.RIBBON_LINE.x1 - 5, 5);
    expect(Math.abs(lane.from.z - P.RIBBON_LINE.z1)).toBeGreaterThan(1.2); // (never into the pole or her lane)
    const step = RECIPES_BY_PLACE.savanna.find((r) => r.id === 'savanna-race').steps[1];
    expect(Math.hypot(RACE_LANE.to.x - step.where.x, RACE_LANE.to.z - step.where.z)).toBeLessThanOrEqual(step.where.r + 2);
    expect(RACE_FINISH.x).toBeGreaterThan(RACE_START.x);
  });

  it('cannot be lost: standing still, walking, sprinting or lagging far behind all end within a minute, with the gazelle at the ribbon', () => {
    const stand = race(() => atStart);
    const walk = race((t) => ({ x: RACE_START.x + Math.min(len, t * 1.6), z: RACE_START.z }));
    const sprint = race((t) => ({ x: RACE_START.x + Math.min(len, t * 7), z: RACE_START.z }));
    const lag = race((t) => ({ x: RACE_START.x + Math.min(len, t * 0.5), z: RACE_START.z })); // (a very slow cat)
    for (const r of [stand, walk, sprint, lag]) { expect(r.done).toBe(true); expect(r.secs).toBeLessThan(60); expect(Math.hypot(r.s.x - lane.to.x, r.s.z - lane.to.z)).toBeLessThan(1e-6); }
    expect(sprint.secs).toBeLessThan(stand.secs); // (the race is over sooner when she runs it: she is at the ribbon)
  });

  it('is a rubber band: faster when she is ahead, slower when she is behind, and never stopped or out of reach', () => {
    expect(racePace(20)).toBe(RACE.MAX); expect(racePace(-20)).toBe(RACE.MIN); expect(racePace(0)).toBe(RACE.BASE);
    for (let gap = -59; gap <= 60; gap += 1) { expect(racePace(gap)).toBeGreaterThanOrEqual(RACE.MIN); expect(racePace(gap)).toBeLessThanOrEqual(RACE.MAX); expect(racePace(gap)).toBeGreaterThanOrEqual(racePace(gap - 1)); }
    expect(len / RACE.MIN + RACE.WAIT).toBeLessThan(60); // (the slowest it can go still ends the race well inside a minute)
  });

  it('waits at the start pole until she comes, never runs off the line, and finishes the lead step', () => {
    const mover = raceMover(lane);
    let s = mover.init();
    for (let k = 0; k < 300; k++) s = mover.step(s, { x: -50, z: -50 }, 0.1); // (she is far away: nothing moves, nothing is lost)
    expect(s).toMatchObject({ x: lane.from.x, started: false, done: false });
    const xs = [];
    for (let k = 0; k < 800 && !s.done; k++) { s = mover.step(s, k < 5 ? atStart : { x: RACE_START.x + k * 0.05, z: RACE_START.z }, 0.1); xs.push(s.x); expect(s.z).toBeCloseTo(lane.from.z, 6); }
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(lane.from.x - 1e-6); expect(Math.max(...xs)).toBeLessThanOrEqual(lane.to.x + 1e-6);
    const lead = RECIPES_BY_PLACE.savanna.find((r) => r.id === 'savanna-race').steps[1];
    expect(KINDS.lead.tick(KINDS.lead.init(lead), { mover: s }, lead).done).toBe(true);
  });
});

describe('Sunset Savanna: the story on the real story host', () => {
  it('starts from the register through hook.js and the host, plays to the golden hour, and leaves the save and the walk as it found them', async () => {
    const { startPlaceStory, loadPlaceStory } = await import('../src/placestory/hook.js');
    setSavanna(true);
    try {
      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(0xf3b36a, 45, 150);
      scene.add(new THREE.DirectionalLight(0xffa24a, 1), new THREE.HemisphereLight(0xf0cfa0, 0x888888, 0.7));
      const cat = new THREE.Object3D();
      const toasts = [], saves = [];
      const state = { placeStories: {} };
      const walk = {
        scene, areaData: { colliders: [], perches: [] }, ground: { y: () => 0 }, reducedMotion: true, seed: 7,
        progression: { state, savePlaceStory: (apply) => { saves.push('save'); return apply(state); } },
        hud: { toast: (text, pts, opts) => { toasts.push(text); opts?.onShown?.(); }, setToastHold() {} },
        log: { awardOnce: () => 0 }, audio: { trill() {}, findChime() {} }, player: { speed: 0, stalking: false },
      };
      const session = { cat, carry: null, story: null };
      const got = loadPlaceStory('savanna', false);
      expect(got).toBeTruthy();
      await got;
      startPlaceStory(session, { sessionStore: { isCurrent: () => true }, areaId: 'savanna', note: (where, err) => { throw err; }, walk });
      expect(session.story).toBeTruthy();
      const rig = { cat, walk };
      const api = session.story;
      const before = { near: scene.fog.near, far: scene.fog.far };
      cat.position.set(P.SAVANNA_SPAWN.x, 0, P.SAVANNA_SPAWN.z);
      let t = 0;
      const go = (points, pace, stalking, until) => {
        for (const p of points) {
          for (let g = 0; g < 4000; g++) {
            const dx = p.x - cat.position.x, dz = p.z - cat.position.z, d = Math.hypot(dx, dz);
            if (d <= pace * 0.1) { cat.position.set(p.x, p.y ?? 0, p.z); break; }
            cat.position.set(cat.position.x + (dx / d) * pace * 0.1, p.y ?? 0, cat.position.z + (dz / d) * pace * 0.1);
            walk.player.speed = pace; walk.player.stalking = stalking;
            api.update(0.1, t += 0.1, cat.position);
            if (until()) return;
          }
        }
      };
      const { running } = await import('../src/placestory/savanna/index.js');
      expect(running.now).toBeTruthy();
      go([{ x: SP.ZURI_HIDES[0].x + 1.2, z: SP.ZURI_HIDES[0].z }], 1.5, true, () => running.now.beat !== SR.BEAT.SNEAK);
      const rocks = P.savannaPerches();
      go([{ x: rocks[0].x + 2, z: rocks[0].z + 2 }, ...rocks.map((r) => ({ x: r.x, z: r.z, y: r.y }))], 2.2, false, () => running.now.beat === SR.BEAT.STORM);
      for (let i = 0; i < 300 && running.now.beat !== SR.BEAT.STORM; i++) api.update(0.1, t += 0.1, cat.position);
      expect(running.now.beat).toBe(SR.BEAT.STORM);
      go([{ x: SP.SHELTER[0].x + 1, z: SP.SHELTER[0].z + 1 }, { x: -18, z: 0 }, { x: -12, z: 14 }, { x: SP.HOME.x, z: SP.HOME.z }], 2, false, () => running.now.stage.golden);
      for (let i = 0; i < 200 && !running.now.stage.golden; i++) api.update(0.1, t += 0.1, cat.position);
      expect(running.now.stage.golden).toBe(true);
      expect(toasts).toHaveLength(5);
      expect(saves).toEqual([]); // (walk-scoped: the host never wrote a record)
      expect(state.placeStories).toEqual({});
      api.dispose();
      expect(scene.fog.near).toBe(before.near); expect(scene.fog.far).toBe(before.far);
      expect(scene.getObjectByName('savanna-story')).toBeUndefined(); // (everything the story added went with it)
    } finally { setSavanna(null); }
  });
});

// ---- the map step: Sunset Savanna on both maps and a way in, on for everyone (?savanna=0 turns it off) ----------------------------------------------------------
describe('Sunset Savanna: on the maps and a way in, on for everyone; ?savanna=0 turns it off', () => {
  it('the switch: on in a browser address (no value, =1), off only with ?savanna=0, a forced value wins, off with no address bar', async () => {
    const { savannaOn } = await import('../src/savannaflag.js');
    const at = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return savannaOn(); };
    try {
      expect(at('')).toBe(true);
      expect(at('?savanna=1')).toBe(true);
      expect(at('?other=1')).toBe(true);
      expect(at('?savanna=0')).toBe(false);
      setSavanna(false); expect(at('')).toBe(false);
      setSavanna(true); expect(at('?savanna=0')).toBe(true);
    } finally { setSavanna(null); delete (/** @type {any} */ (globalThis)).location; }
    expect(savannaOn()).toBe(false); // (no address bar, as in node tests: off unless a test forces it)
  });

  const ids = async () => Object.keys((await import('../src/progression.js')).CATALOG.areas);
  const save = async () => ({ edition: 'canon', points: 5000, walks: Object.fromEntries([...(await ids()), 'den'].map((id) => [id, 9])), area: 'neighborhood', unlocked: { cats: ['tabby'], accessories: [], areas: await ids() }, equipped: { cat: 'tabby' } });

  it('with ?savanna=0: no stop, no road, no signpost, not a shown area; the catalog row stays (a reserved id with a flag)', async () => {
    const { CATALOG } = await import('../src/progression.js');
    const { walkMapModel } = await import('../src/worldwalk/model.js');
    const { liveEndsFor } = await import('../src/gateways.js');
    const { areaShown } = await import('../src/edition.js');
    expect(CATALOG.areas.savanna).toMatchObject({ name: 'Sunset Savanna', price: 0, flag: 'savanna', requires: { area: 'river', walks: 2 } });
    setSavanna(false);
    try {
      const m = walkMapModel(await save(), CATALOG);
      expect(m.stops.some((st) => st.id === 'savanna')).toBe(false);
      expect(m.links.some((l) => l.a === 'savanna' || l.b === 'savanna')).toBe(false);
      expect(liveEndsFor('river', CATALOG)).toEqual([]);
      expect(liveEndsFor('savanna', CATALOG)).toEqual([]);
      expect(areaShown(CATALOG.areas.savanna)).toBe(false);
    } finally { setSavanna(null); }
  });
  it('with the flag: a stop on the walkable map joined to the River by the road, a name, a landmark; both ends of the way in are live', async () => {
    const { CATALOG } = await import('../src/progression.js');
    const { walkMapModel } = await import('../src/worldwalk/model.js');
    const { buildGraph, reachable } = await import('../src/worldwalk/graph.js');
    const { BOARD_LANDMARKS } = await import('../src/worldwalk/landmarks2.js');
    const { liveEndsFor } = await import('../src/gateways.js');
    setSavanna(true);
    try {
      const m = walkMapModel(await save(), CATALOG);
      expect(m.stops.find((st) => st.id === 'savanna')).toMatchObject({ name: 'Sunset Savanna', open: true });
      expect(m.links.some((l) => (l.a === 'river' && l.b === 'savanna') || (l.a === 'savanna' && l.b === 'river'))).toBe(true);
      expect(reachable(buildGraph(m.stops, m.links, []), 'neighborhood').has('savanna')).toBe(true);
      expect(typeof BOARD_LANDMARKS.savanna).toBe('function');
      expect(liveEndsFor('river', CATALOG).map((e) => e.id)).toEqual(['river-savanna']);
      expect(liveEndsFor('savanna', CATALOG).map((e) => e.id)).toEqual(['savanna-river']);
    } finally { setSavanna(null); }
  });
  it('the way in lands on the dusty track; the picture and thumbnail are baked; the walks key is the reserved one (no save change)', async () => {
    const { existsSync } = await import('node:fs');
    const { GATEWAY_ENDS } = await import('../src/gateways.js');
    const e = GATEWAY_ENDS.savanna[0];
    expect(e.x).toBeLessThanOrEqual(P.SAVANNA_BOUNDS.minX + 1);
    expect(existsSync('public/places/savanna.jpg') && existsSync('public/places/thumb/savanna.webp')).toBe(true);
    const { defaultState } = await import('../src/progsanitize.js');
    expect(defaultState().walks.savanna).toBe(0);
  });
});

describe('Sunset Savanna: decoration (data from savannadecor2plan.js, drawn by savannadecor.js)', () => {
  it('has 76 items of the seven allowed kinds, in bounds, off the trail, the pool and every collider, spaced 2.5 m from its own kind', async () => {
    const { SAVANNA_DECOR } = await import('../src/world/savannadecor2plan.js');
    const kinds = new Set(['grass-tuft', 'dry-log', 'small-stone', 'termite-mound', 'bone', 'flower-patch', 'reed-clump']);
    expect(SAVANNA_DECOR).toHaveLength(76);
    for (const d of SAVANNA_DECOR) {
      expect(kinds.has(d.kind), d.kind).toBe(true);
      expect(inside(d.x, d.z, 2), `${d.kind} ${d.x},${d.z}`).toBe(true);
      expect(P.trailDistance(d.x, d.z), `trail ${d.x},${d.z}`).toBeGreaterThan(1.6);
      if (d.kind !== 'reed-clump') expect(Math.hypot(d.x - P.HOLE.cx, d.z - P.HOLE.cz), `water ${d.x},${d.z}`).toBeGreaterThan(P.HOLE.r);
      for (const c of P.savannaColliders()) expect(Math.hypot(d.x - c.x, d.z - c.z) - c.r, `collider ${d.x},${d.z}`).toBeGreaterThan(0);
    }
    for (const a of SAVANNA_DECOR) for (const b of SAVANNA_DECOR) if (a !== b && a.kind === b.kind) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(2.5);
  });

  it('draws it in two merged meshes; only the solid-looking litter (mounds, logs, stones) gets a collider', () => {
    const scene = new THREE.Scene();
    const w = build(scene);
    expect(scene.getObjectByName('savanna:decor')).toBeTruthy();
    expect(scene.getObjectByName('savanna:decorsoft')).toBeTruthy();
    expect(w.colliders.length - P.savannaColliders().length - 7 - LIVELY_EXTRA).toBe(27); // (and the nature corners' seven: a log in five circles, two lumps of granite)
  });
});

// ---- beauty pass: ground texture (savannaground.js: cracked mud, trail-edge gravel, soft patches) -------------------------------------------------
const G = await import('../src/world/savannaground.js');
const { decorColliders: decorCols } = await import('../src/world/savannadecor.js');

describe('Sunset Savanna: the ground skin (beauty pass: ground texture)', () => {
  const solids = [...P.savannaColliders(), ...decorCols()];
  const tris = (/** @type {{ plates: any[], pebbles: any[], patches: any[] }} */ p) => (G.solidGeometry(p.plates, p.pebbles).attributes.position.count + G.softGeometry(p.patches).attributes.position.count) / 3;
  const all = G.groundPlan('high');

  it('is the same every time (seeded: the same plan twice, the same triangles)', () => {
    expect(JSON.stringify(G.groundPlan('high'))).toBe(JSON.stringify(all));
    expect(tris(G.groundPlan('high'))).toBe(tris(all));
  });

  it('keeps every piece inside the bounds, off the trail, off every collider and out of the pool', () => {
    const pieces = [...all.plates, ...all.pebbles, ...all.patches];
    expect(pieces.length).toBeGreaterThan(150);
    for (const p of pieces) {
      expect(inside(p.x, p.z, 1), `${p.x},${p.z}`).toBe(true);
      expect(G.offTrail(p.x, p.z), `trail ${p.x},${p.z}`).toBeGreaterThan(0);
      const litter = P.ACACIAS.some((t) => t.x === p.x && t.z === p.z); // (the dark pool of litter is centred on its acacia's trunk, a flat soft patch)
      if (!litter) for (const c of solids) expect(Math.hypot(p.x - c.x, p.z - c.z), `collider ${p.x},${p.z}`).toBeGreaterThan(c.r);
    }
    for (const p of [...all.pebbles, ...all.patches]) expect(Math.hypot(p.x - P.HOLE.cx, p.z - P.HOLE.cz), `pool ${p.x},${p.z}`).toBeGreaterThan(P.HOLE.r);
    for (const p of all.plates) expect(Math.hypot(p.x - P.HOLE.cx, p.z - P.HOLE.cz), `bank ${p.x},${p.z}`).toBeGreaterThan(P.HOLE.r + 0.5); // (the mud plates start on the bank, dry of the water)
    for (const p of [...all.plates, ...all.pebbles]) expect(P.trailDistance(p.x, p.z)).toBeGreaterThan(1.6); // (plates and stones never lie on the trail itself)
  });

  it('keeps its counts capped and its cost inside the budget: at most 2,500 triangles and two draws, one see-through layer', () => {
    expect(all.plates.length).toBeLessThanOrEqual(130);
    expect(all.pebbles.length).toBeLessThanOrEqual(48);
    expect(all.patches.length).toBeLessThanOrEqual(96);
    expect(tris(all)).toBeLessThanOrEqual(2500);
    const scene = new THREE.Scene();
    const life = build(scene).life({ reducedMotion: false, tier: { name: 'high' } });
    const ground = scene.getObjectByName('savanna:ground');
    expect(ground?.children.length).toBe(2);
    expect(ground?.children.filter((m) => /** @type {any} */ (m).material.transparent).length).toBe(1);
    for (const m of ground?.children ?? []) expect(m.castShadow).toBe(false);
    life.dispose();
    expect(scene.getObjectByName('savanna:ground')).toBeFalsy();
  });

  it('draws at most half on LOW and nothing on LITE', () => {
    expect(tris(G.groundPlan('low'))).toBeLessThanOrEqual(tris(all) / 2);
    expect(tris(G.groundPlan('low'))).toBeGreaterThan(0);
    expect(G.groundPlan('lite')).toEqual({ plates: [], pebbles: [], patches: [] });
    expect([G.groundLevel(null), G.groundLevel({ name: 'low' }), G.groundLevel({ rung: 3 }), G.groundLevel({ bare: true }), G.groundLevel({ rung: 7 })]).toEqual(['high', 'low', 'low', 'lite', 'lite']);
    const scene = new THREE.Scene();
    const life = build(scene).life({ reducedMotion: false, tier: { bare: true } });
    expect(scene.getObjectByName('savanna:ground')).toBeFalsy();
    life.dispose();
  });

  it('holds still: reduced motion and full motion draw the same ground, and the geometry never changes with time', () => {
    const grab = (/** @type {boolean} */ reducedMotion) => {
      const scene = new THREE.Scene();
      const life = build(scene).life({ reducedMotion, tier: { name: 'high' } });
      const m = /** @type {import('three').Mesh} */ (scene.getObjectByName('savanna:ground-solid'));
      const before = Array.from(m.geometry.attributes.position.array.slice(0, 60));
      life.update(1.5, 0, { x: 0, y: 0, z: 20 }, undefined);
      expect(Array.from(m.geometry.attributes.position.array.slice(0, 60))).toEqual(before);
      life.dispose();
      return before;
    };
    expect(grab(true)).toEqual(grab(false));
  });

  it('is plain look: no random draw, no clock, no light in the ground file', () => {
    const src = readSource('src/world/savannaground.js');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    expect(src).not.toMatch(/PointLight|SpotLight|DirectionalLight/);
  });

  it('round two: the lawn gets the shared kit\'s painted grass (no new triangle, no new draw), on every tier, and dispose gives the old lawn back', () => {
    for (const tier of [{ name: 'high' }, { bare: true }]) {
      const scene = new THREE.Scene();
      const area = build(scene);
      const lawn = /** @type {import('three').Mesh} */ (scene.children.find((c) => c.userData.ground && !c.userData.trail));
      const old = lawn.material, before = scene.children.length;
      const life = area.life({ reducedMotion: false, tier });
      expect(lawn.material).not.toBe(old);
      life.dispose();
      expect(scene.children.length).toBe(before); // (nothing added to the scene by the kit; the ground skin is in the life group)
      expect(lawn.material).toBe(old);
    }
  });
});

describe('Sunset Savanna beauty pass: the landmark (the kopje) and the termite mounds', () => {
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const area = (/** @type {string} */ q) => { const sc = new THREE.Scene(); const w = build(sc, { water: { quality: q } }); return { sc, w }; };
  const rockTris = (/** @type {string} */ q) => { const { sc } = area(q); let n = 0; for (const name of ['savanna:rock', 'savanna:den', 'savanna:decor']) { const m = /** @type {THREE.Mesh | undefined} */ (sc.getObjectByName(name)); if (m) n += tris(m.geometry); } return n; };
  const meshCount = (/** @type {string} */ q) => { const { sc } = area(q); let n = 0; sc.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh && o.name !== 'savanna-shade' && !o.name.startsWith('savanna:corner') && !o.parent?.name.startsWith('savanna:corner')) n++; }); return n; }; // (the nature corners' two draws are another pass's and LITE has none)
  const rockPos = (/** @type {THREE.Scene} */ sc) => /** @type {THREE.Mesh} */ (sc.getObjectByName('savanna:rock')).geometry.attributes.position;

  it('is the same every time (same seed, same triangles, same vertices)', async () => {
    const K = await import('../src/world/savannakopje.js');
    const a = K.tor(-30, -25, 1.4, 2.5, { salt: 11 }), b = K.tor(-30, -25, 1.4, 2.5, { salt: 11 });
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array));
    expect(Array.from(a.attributes.color.array)).toEqual(Array.from(b.attributes.color.array));
    expect(rockTris('high')).toBe(rockTris('high'));
  });

  it('reads the walk quality as a name or a tier record', async () => {
    const K = await import('../src/world/savannakopje.js');
    expect(K.kopjeRung('low')).toBe('low');
    expect(K.kopjeRung({ name: 'lite', shadows: false })).toBe('lite');
    expect(K.kopjeRung({ name: 'high' })).toBe('high');
    expect(K.kopjeRung(undefined)).toBe('high');
  });

  it('keeps every rock on its footprint: no collider or perch moves, each tier reaches its perch height, nothing sunk or towering', () => {
    expect(JSON.stringify(area('high').w.colliders)).toBe(JSON.stringify(area('low').w.colliders));
    const p = rockPos(area('high').sc);
    let minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < p.count; i++) { minY = Math.min(minY, p.getY(i)); maxY = Math.max(maxY, p.getY(i)); }
    expect(minY).toBeGreaterThanOrEqual(-0.2);
    expect(maxY).toBeLessThan(P.KOPJE.back.h + 1.9); // the boulder and its capstone
    for (const t of P.KOPJE.tiers) {
      let top = -Infinity;
      for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i) - t.x, p.getZ(i) - t.z) < 0.35) top = Math.max(top, p.getY(i));
      expect(top, `tier ${t.x}`).toBeGreaterThan(t.y - 0.1);
      expect(top, `tier ${t.x}`).toBeLessThan(t.y + 0.5);
    }
  });

  it('adds under 1,500 net triangles and no draw call; LOW adds at most half; LITE adds none and keeps every rock', () => {
    const old = 14 * 80 + 80 + 980; // the 14 blobs and the den of the old kopje, and the old decor bucket
    const hi = rockTris('high'), lo = rockTris('low'), lite = rockTris('lite');
    expect(hi - old).toBeLessThan(1500);
    expect(lo - lite).toBeLessThanOrEqual((hi - lite) / 2);
    expect(meshCount('high')).toBe(meshCount('lite'));
    const p = rockPos(area('lite').sc);
    for (const t of P.KOPJE.tiers) {
      let found = false;
      for (let i = 0; i < p.count && !found; i++) found = Math.hypot(p.getX(i) - t.x, p.getZ(i) - t.z) < t.r && p.getY(i) > t.y - 0.1;
      expect(found, `lite tier ${t.x}`).toBe(true);
    }
  });

  it('puts its fallen blocks paw-high, off the trail and water and clear of every collider; no clock, no random number', () => {
    const src = readSource('src/world/savannakopje.js');
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now/);
    const rows = /SCREE = Object\.freeze\(\[\[(.*?)\]\]\);/s.exec(src)?.[1].split('], [').map((r) => r.split(',').map(Number)) ?? [];
    expect(rows.length).toBeGreaterThan(2);
    for (const [x, z, , h] of rows) {
      expect(h).toBeLessThan(0.3);
      expect(P.trailDistance(x, z), `trail ${x},${z}`).toBeGreaterThan(4);
      expect(Math.hypot(x - P.HOLE.cx, z - P.HOLE.cz)).toBeGreaterThan(P.HOLE.mudR);
      for (const c of P.savannaColliders()) expect(Math.hypot(x - c.x, z - c.z) - c.r, `collider ${x},${z}`).toBeGreaterThan(0.1);
    }
  });

  it('is still: reduced motion draws the same rocks', () => {
    const sc2 = new THREE.Scene();
    build(sc2, { reducedMotion: true });
    expect(Array.from(rockPos(sc2).array.slice(0, 60))).toEqual(Array.from(rockPos(area('high').sc).array.slice(0, 60)));
  });
});

describe('Sunset Savanna: wind and motion (savannawind.js)', () => {
  const lifeFor = async (opts = {}) => {
    const scene = new THREE.Scene();
    const area = build(scene, {});
    const life = area.life({ reducedMotion: false, ...opts });
    return { scene, area, life };
  };
  const matrixSum = (/** @type {any} */ m) => m.instanceMatrix.array.reduce((/** @type {number} */ a, /** @type {number} */ v) => a + v, 0);

  it('gives the crowns, tufts, reeds and cloth a vertex sway and nothing else (no collider, perch or point moves)', async () => {
    const W = await import('../src/world/savannawind.js');
    const scene = new THREE.Scene();
    const area = build(scene, {});
    for (const n of ['leaf', 'tuft', 'decorsoft', 'pole']) {
      const m = /** @type {import('three').Mesh} */ (scene.getObjectByName(`savanna:${n}`));
      expect(m.geometry.attributes.aSway, n).toBeTruthy();
      expect(m.userData.wind, n).toBeTruthy();
    }
    for (const n of ['bark', 'rock', 'den', 'decor']) expect(scene.getObjectByName(`savanna:${n}`)?.userData.wind, n).toBeUndefined();
    const again = build(new THREE.Scene(), {});
    expect(area.colliders).toEqual(again.colliders);
    expect(area.colliders.length).toBe(P.savannaColliders().length + 27 + 7 + LIVELY_EXTRA); // as before the pass (and the nature corners' seven)
    expect(area.perches.slice(0, P.savannaPerches().length)).toEqual(P.savannaPerches());
    // a trunk, the ground and a pole's band are fixed; a crown's rim and a tuft's tip are free
    const a = P.ACACIAS[0];
    expect(W.swayWeight('savanna:bark', a.x, 1, a.z)).toBe(0);
    expect(W.swayWeight('savanna:tuft', 3, 0.05, 3)).toBe(0);
    expect(W.swayWeight('savanna:pole', P.RIBBON_LINE.x1, 1, P.RIBBON_LINE.z1)).toBe(0);
    expect(W.swayWeight('savanna:leaf', a.x + 2.4 * a.s, 4, a.z)).toBeGreaterThan(0.7);
    expect(W.swayWeight('savanna:leaf', a.x, 4, a.z)).toBeLessThan(0.4);
    expect(W.swayWeight('savanna:tuft', 3, 0.9, 3)).toBeGreaterThan(0.5);
    expect(W.swayWeight('savanna:pole', (P.RIBBON_LINE.x1 + P.RIBBON_LINE.x2) / 2, 1.6, P.RIBBON_LINE.z1)).toBeGreaterThan(0.3);
    expect(W.swayWeight('savanna:pole', P.RIBBON_LINE.x1 + 1.5, 2, P.RIBBON_LINE.z1)).toBeGreaterThan(0.8); // the pennant's tip
  });

  it('draws the cloth cut finely enough to ripple: a 40-piece ribbon seen from both sides', () => {
    const scene = new THREE.Scene();
    build(scene, {});
    const pole = /** @type {import('three').Mesh} */ (scene.getObjectByName('savanna:pole'));
    const p = pole.geometry.attributes.position;
    let ribbonVerts = 0;
    for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - 1.7) < 0.01 && p.getX(i) > P.RIBBON_LINE.x1 + 0.5 && p.getX(i) < P.RIBBON_LINE.x2 - 0.5) ribbonVerts++;
    expect(ribbonVerts).toBeGreaterThanOrEqual(2 * 2 * 39 - 4); // two faces, each a line of top points per cut (two triangles' corners each)
  });

  it('is the same place from the same seed (same drift, same weights)', async () => {
    const W = await import('../src/world/savannawind.js');
    const o = { x: 0, y: 0, z: 0, spin: 0 }, q = { x: 0, y: 0, z: 0, spin: 0 };
    for (const t of [0, 3.7, 41]) for (let i = 0; i < W.DRIFT.high; i++) { W.driftPos(i, t, 10, -4, o); W.driftPos(i, t, 10, -4, q); expect(q).toEqual(o); }
    const a = /** @type {any} */ ((await lifeFor()).scene.getObjectByName('savanna:leaf'));
    const b = /** @type {any} */ ((await lifeFor()).scene.getObjectByName('savanna:leaf'));
    expect(Array.from(a.geometry.attributes.aSway.array)).toEqual(Array.from(b.geometry.attributes.aSway.array));
  });

  it('keeps every drifting bit inside the box round the cat and in the air, and out of every collider', async () => {
    const W = await import('../src/world/savannawind.js');
    const o = { x: 0, y: 0, z: 0, spin: 0 };
    let clear = 0;
    for (const t of [0, 5, 19.3, 120]) for (let i = 0; i < W.DRIFT.high; i++) {
      W.driftPos(i, t, -12, 20, o);
      expect(Math.abs(o.x + 12)).toBeLessThanOrEqual(W.DRIFT.box / 2 + 1e-6);
      expect(Math.abs(o.z - 20)).toBeLessThanOrEqual(W.DRIFT.box / 2 + 1e-6);
      expect(o.y).toBeGreaterThan(0.4);
      expect(o.y).toBeLessThan(3.2);
      if (W.driftClear(o.x, o.z)) clear++;
    }
    expect(clear).toBeGreaterThan(0);
    for (const c of P.savannaColliders()) expect(W.driftClear(c.x, c.z), `collider ${c.x},${c.z}`).toBe(false);
  });

  it('counts: at most 64 bits in one extra draw on the full setting, half on LOW, none on LITE; under 500 new triangles in all', async () => {
    const W = await import('../src/world/savannawind.js');
    expect(W.DRIFT.high).toBeLessThanOrEqual(64);
    expect(W.DRIFT.low * 2).toBeLessThanOrEqual(W.DRIFT.high);
    expect(W.DRIFT.lite).toBe(0);
    const high = await lifeFor({ tier: { name: 'high' } }), low = await lifeFor({ tier: { name: 'low' } }), lite = await lifeFor({ tier: { name: 'lite' } });
    expect(high.life.wind.state().drift).toBe(64);
    expect(low.life.wind.state().drift).toBe(32);
    expect(lite.life.wind.state().drift).toBe(0);
    expect(lite.scene.getObjectByName('savanna:drift')).toBeUndefined();
    expect(high.scene.getObjectByName('savanna:drift')).toBeTruthy();
    expect(high.life.wind.triangles()).toBeLessThanOrEqual(256);
    const cloth = 2 * (40 * 2) + 2 * (2 * 6 * 2); // the ribbon's two faces, then two pennants' two faces
    expect(high.life.wind.triangles() + cloth - 2).toBeLessThanOrEqual(500);
    lite.life.update(0.016, 7, { x: 0, z: 0 }, { position: { x: 0, z: 3 } });
    expect(lite.life.wind.state().amp).toBe(0); // LITE: no sway either
    high.life.dispose();
    expect(high.scene.getObjectByName('savanna:drift')).toBeUndefined();
  });

  it('moves with the walk\'s clock (the gust, the drift) and holds one still frame under reduced motion', async () => {
    const W = await import('../src/world/savannawind.js');
    const calm = await lifeFor({ reducedMotion: true }), live = await lifeFor();
    const catPos = { x: -12, z: 20 }, camera = { position: { x: -12, z: 23 } };
    const still0 = matrixSum(calm.life.wind.mesh), amp0 = calm.life.wind.state();
    for (const t of [2, 9, 30]) calm.life.update(0.016, t, catPos, camera);
    expect(matrixSum(calm.life.wind.mesh)).toBe(still0);
    expect(calm.life.wind.state()).toEqual(amp0);
    expect(amp0.amp).toBeGreaterThan(0); // a gentle lean is held, not a rigid plain
    const a = matrixSum(live.life.wind.mesh);
    live.life.update(0.016, 4, catPos, camera);
    const b = matrixSum(live.life.wind.mesh);
    live.life.update(0.016, 4, catPos, camera);
    expect(matrixSum(live.life.wind.mesh)).toBe(b); // the same second gives the same frame
    expect(b).not.toBe(a);
    for (let t = 0; t < 200; t += 3.1) { const g = W.windAt(t); expect(g).toBeGreaterThanOrEqual(0); expect(g).toBeLessThanOrEqual(1); }
    expect(live.life.wind.state().amp).toBeLessThanOrEqual(1); // a breeze, never a storm
  });

  it('reduced motion hides the drifting leaves (nothing hangs in mid-air); the ribbon is a shallow pleated cloth in light and dark folds', async () => {
    const calm = await lifeFor({ reducedMotion: true }), live = await lifeFor();
    expect(calm.life.wind.mesh.visible).toBe(false);
    expect(live.life.wind.mesh.visible).toBe(true);
    expect(calm.life.wind.state().meshes).toBeGreaterThan(0); // the sway itself stays
    const pole = /** @type {import('three').Mesh} */ (calm.scene.getObjectByName('savanna:pole'));
    const P = pole.geometry.attributes.position, C = pole.geometry.attributes.color, R = (await import('../src/world/savannaplan.js')).RIBBON_LINE;
    let top = -9, bottom = 9, lum = new Set(), n = 0;
    for (let i = 0; i < P.count; i++) {
      if (Math.abs(P.getZ(i) - R.z1) > 0.1 || P.getX(i) < R.x1 + 1 || P.getX(i) > R.x2 - 1 || P.getY(i) < 1.4 || P.getY(i) > 1.8) continue;
      top = Math.max(top, P.getY(i)); bottom = Math.min(bottom, P.getY(i)); lum.add(Math.round(C.getX(i) * 20)); n++;
    }
    expect(n).toBeGreaterThan(100);
    expect(top - bottom).toBeLessThan(0.17); // half the old 30 cm
    expect(lum.size).toBeGreaterThan(2); // light and dark folds
  });
});

describe('Sunset Savanna: the acacias, whole trees (big plants pass, savannatrees.js)', () => {
  const M = K.savannaMaterials();
  const sized = (/** @type {(kit: any) => void} */ draw) => {
    const kit = K.createKit('t');
    draw(kit);
    return Object.fromEntries(kit.meshes().map((m) => [m.name.slice(2), m.geometry]));
  };
  const tris = (/** @type {Record<string, any>} */ parts) => Object.values(parts).reduce((n, g) => n + g.attributes.position.count / 3, 0);
  const all = (/** @type {boolean} */ low) => P.ACACIAS.map((a) => sized((kit) => T.drawAcacia(kit, M, a.x, a.z, a.s, low)));
  const oldOnes = P.ACACIAS.map((a) => sized((kit) => K.acacia(kit, M, a.x, a.z, a.s)));
  const high = all(false), low = all(true);

  it('draws the same tree every time (same place, same triangles)', () => {
    const a = P.ACACIAS[3];
    const two = sized((kit) => T.drawAcacia(kit, M, a.x, a.z, a.s));
    expect(Array.from(high[3].leaf.attributes.position.array)).toEqual(Array.from(two.leaf.attributes.position.array));
    expect(Array.from(high[3].bark.attributes.position.array)).toEqual(Array.from(two.bark.attributes.position.array));
  });

  it('adds at most 5,000 triangles net over the old acacias', () => {
    const hi = high.reduce((n, p) => n + tris(p), 0), old = oldOnes.reduce((n, p) => n + tris(p), 0);
    expect(hi - old).toBeLessThanOrEqual(5000);
  });

  it('LOW draws about half (a lighter tree on every one, never a bare post) and LITE keeps the old acacia', () => {
    const hi = high.reduce((n, p) => n + tris(p), 0);
    expect(low.reduce((n, p) => n + tris(p), 0)).toBeLessThanOrEqual(hi * 0.56);
    for (const p of low) { expect(p.leaf.attributes.position.count).toBeGreaterThan(0); expect(p.bark.attributes.position.count).toBeGreaterThan(0); }
    const kit = K.createKit('t'), olds = /** @type {unknown[]} */ ([]);
    T.drawAcacias(kit, M, 'lite', (a) => olds.push(a));
    expect(olds).toHaveLength(P.ACACIAS.length);
    expect(kit.meshes()).toHaveLength(0);
  });

  it('keeps every crown inside its zone (within 4.6 m of the trunk, its underside above the cat, over ground) and the trunk foot inside its collider', () => {
    P.ACACIAS.forEach((a, i) => {
      for (const parts of [high[i], low[i]]) {
        for (const [name, g] of Object.entries(parts)) {
          const p = g.attributes.position;
          let minY = Infinity;
          for (let j = 0; j < p.count; j++) {
            expect(Math.hypot(p.getX(j) - a.x, p.getZ(j) - a.z), `${name} reach`).toBeLessThan(4.6 * a.s);
            expect(p.getY(j)).toBeGreaterThan(-0.4);
            if (name === 'leaf') minY = Math.min(minY, p.getY(j));
          }
          if (name === 'leaf') expect(minY, 'leaf underside clears the cat').toBeGreaterThan(1.5);
        }
      }
      const foot = P.savannaColliders().find((c) => c.x === a.x && c.z === a.z);
      expect(foot).toBeTruthy();
      expect(0.36 * a.s * 1.06, 'trunk foot vs collider').toBeLessThan(/** @type {{ r: number }} */ (foot).r + 0.06 * a.s + 0.05);
    });
  });

  it('puts the trunk top inside the crown (every fork ends in a leaf pad, nothing pokes up through it) and no triangle is turned inside out', () => {
    for (const a of P.ACACIAS) {
      const plan = T.acaciaPlan(a.x, a.z, a.s);
      for (const arm of plan.arms) {
        const owner = plan.pads.find((p) => Math.hypot(p.c[0] - arm.tip[0], p.c[2] - arm.tip[2]) < p.R * 0.5 && arm.tip[1] > p.c[1] - p.h && arm.tip[1] < p.c[1] + p.h);
        expect(owner, 'fork tip in a pad').toBeTruthy();
      }
      expect(plan.fork[1]).toBeLessThan(plan.pads[0].c[1]);
    }
    const parts = sized((kit) => T.drawAcacia(kit, M, 10, 10, 1)), p = parts.leaf.attributes.position, n = parts.leaf.attributes.normal;
    let up = 0, down = 0;
    for (let j = 0; j < p.count; j++) { if (n.getY(j) > 0.2) up++; if (n.getY(j) < -0.2) down++; }
    expect(up).toBeGreaterThan(p.count * 0.3); // domes face up and undersides face down: both are there, neither flipped to the inside
    expect(down).toBeGreaterThan(p.count * 0.15);
  });

  it('is plain code: no Math.random, no clock, no new collider (the plan\'s trunk circle stays)', () => {
    expect(readSource('src/world/savannatrees.js')).not.toMatch(/Math\.random|performance\.now|Date\.now/);
    expect(P.savannaColliders().filter((c) => P.ACACIAS.some((a) => a.x === c.x && a.z === c.z))).toHaveLength(28);
  });
});

describe('Sunset Savanna beauty pass: nature corners (savannacorners.js)', () => {
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const grassTris = (/** @type {THREE.Object3D | undefined} */ o) => { let n = 0; o?.traverse((c) => { const m = /** @type {THREE.InstancedMesh} */ (c); if (m.isMesh) n += tris(m.geometry) * (m.isInstancedMesh ? m.count : 1); }); return n; };
  const corners = (/** @type {string} */ q, reduced = false) => {
    const sc = new THREE.Scene();
    build(sc, { water: { quality: q }, reducedMotion: reduced });
    const mesh = /** @type {THREE.Mesh | undefined} */ (sc.getObjectByName('savanna:corners'));
    return { sc, mesh, pos: mesh ? Array.from(mesh.geometry.attributes.position.array) : [], own: mesh ? tris(mesh.geometry) : 0, grass: grassTris(sc.getObjectByName('savanna:corner-grass')) };
  };
  const spots = async () => (await import('../src/world/savannacorners.js'));

  it('is the same every time (same seed, same vertices)', () => {
    expect(corners('high').pos).toEqual(corners('high').pos);
  });

  it('keeps every group beside the arrival track: inside the map, off the trail and water, clear of every collider', async () => {
    const C = await spots();
    for (const [name, c] of Object.entries(C.CORNERS)) {
      const r = /** @type {{ r?: number }} */ (c).r ?? 0.4, half = /** @type {{ length?: number }} */ (c).length ? /** @type {number} */ (/** @type {{ length?: number }} */ (c).length) / 2 : r;
      expect(inside(c.x, c.z, 2), name).toBe(true);
      expect(P.trailDistance(c.x, c.z) - half, `trail ${name}`).toBeGreaterThan(0.9);
      expect(Math.hypot(c.x - P.HOLE.cx, c.z - P.HOLE.cz), `water ${name}`).toBeGreaterThan(P.HOLE.mudR);
      for (const k of P.savannaColliders()) expect(Math.hypot(c.x - k.x, c.z - k.z) - k.r - half, `collider ${name}`).toBeGreaterThan(0);
    }
    for (const [x, z] of C.CLUMPS) {
      expect(inside(x, z, 2)).toBe(true);
      expect(P.trailDistance(x, z), `clump ${x},${z}`).toBeGreaterThan(1.6);
      for (const k of P.savannaColliders()) expect(Math.hypot(x - k.x, z - k.z) - k.r, `clump collider ${x},${z}`).toBeGreaterThan(0);
    }
  });

  it('adds at most 2,500 net triangles in two draw calls and no light or collider; every mesh sits in the ground', () => {
    const hi = corners('high');
    expect(hi.own + hi.grass, `own ${hi.own} grass ${hi.grass}`).toBeLessThanOrEqual(2500);
    expect(hi.mesh?.castShadow).toBe(true);
    let lights = 0, meshes = 0; hi.sc.traverse((o) => { if (/** @type {THREE.Light} */ (o).isLight) lights++; if (o.name === 'savanna:corners' || o.name === 'savanna:corner-grass') meshes++; });
    expect(lights).toBe(0);
    expect(meshes).toBe(2);
    expect(readSource('src/world/savannacorners.js')).not.toMatch(/new THREE\.\w*Light\b|savannaColliders/); // (no collider, no light: the groups sit on the plan's own free ground)
    let minY = Infinity; for (let i = 1; i < hi.pos.length; i += 3) minY = Math.min(minY, hi.pos[i]);
    expect(minY).toBeGreaterThanOrEqual(-0.2);
  });

  it('LOW draws at most half of what HIGH adds, LITE none', () => {
    const hi = corners('high'), lo = corners('low'), lite = corners('lite');
    expect(lite.mesh).toBeUndefined();
    expect(lite.sc.getObjectByName('savanna:corner-grass')).toBeUndefined();
    expect(lo.own + lo.grass).toBeLessThanOrEqual((hi.own + hi.grass) / 2);
    expect(lo.mesh).toBeTruthy(); // the three scenes are still there in a plainer shape, never a hole
  });

  it('is still under reduced motion (the same shapes) and plain code: no Math.random, no clock', () => {
    expect(corners('high', true).pos).toEqual(corners('high').pos);
    expect(readSource('src/world/savannacorners.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

describe('Sunset Savanna: the first view (savannafirst.js: rebuilt fallen logs; main keeps its grass tufts)', () => {
  const first = async () => import('../src/world/savannafirst.js');
  const drawn = async (/** @type {string} */ tier) => {
    const { drawFirstView } = await first();
    const kit = K.createKit('f');
    const tris = drawFirstView(kit, K.savannaMaterials(), tier);
    return { tris, meshes: kit.meshes() };
  };

  it('draws the same logs every time, only into the kit\'s own decor bucket (no new draw call), each sunk no more than a hand into the ground', async () => {
    const a = await drawn('high'), b = await drawn('high');
    expect(a.tris).toBe(b.tris);
    expect(a.tris).toBeGreaterThan(0);
    expect(a.tris).toBeLessThan(1500);
    expect(a.meshes.map((m) => m.name)).toEqual(['f:decor']);
    expect(a.meshes.map((m) => Array.from(m.geometry.attributes.position.array.slice(0, 60)))).toEqual(b.meshes.map((m) => Array.from(m.geometry.attributes.position.array.slice(0, 60))));
    for (const m of a.meshes) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) { expect(p.getY(i)).toBeLessThan(1.15); expect(p.getY(i)).toBeGreaterThan(-0.25); }
    }
  });

  it('LOW draws plainer logs (at most 0.6 of HIGH), LITE none and leaves main\'s logs', async () => {
    const hi = await drawn('high'), low = await drawn('low'), lite = await drawn('lite');
    const { skipDecor } = await first();
    expect(low.tris).toBeLessThanOrEqual(hi.tris * 0.6);
    expect(low.tris).toBeGreaterThan(0);
    expect(lite.tris).toBe(0);
    expect(lite.meshes).toHaveLength(0);
    expect(skipDecor('small-stone')).toBe(false);
    expect(skipDecor('grass-tuft')).toBe(false); // main's tufts stay
  });

  it('is plain code with nothing moving: no random number, no clock, no animation hook', () => {
    expect(readSource('src/world/savannafirst.js')).not.toMatch(/Math\.random|performance\.now|Date\.now|requestAnimationFrame/);
  });

  it('rebuilds every log (never a hole) and leaves the collider list as it was', async () => {
    const { skipDecor } = await first();
    const { SAVANNA_DECOR } = await import('../src/world/savannadecor2plan.js');
    const logs = SAVANNA_DECOR.filter((d) => d.kind === 'dry-log');
    expect(logs.length).toBeGreaterThan(0);
    for (const tier of ['high', 'low']) expect((await drawn(tier)).meshes.map((m) => m.name)).toContain('f:decor');
    for (const d of logs) expect(skipDecor(d.kind)).toBe(true);
    const w = build(new THREE.Scene());
    expect(w.colliders.length - P.savannaColliders().length - 7 - LIVELY_EXTRA).toBe(27); // (and the nature corners' seven: a log in five circles, two lumps of granite)
  });
});

describe('Sunset Savanna: light and color (soft ground shade, savannalight.js)', async () => {
  const L = await import('../src/world/savannalight.js');
  const tris = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
  const high = L.lightPads('high'), low = L.lightPads('low');

  it('is seeded: the same pads and the same geometry every time', () => {
    expect(L.lightPads('high')).toEqual(high);
    expect(Array.from(L.lightGeometry(high).attributes.position.array)).toEqual(Array.from(L.lightGeometry(L.lightPads('high')).attributes.position.array));
  });

  it('adds at most 500 triangles, round (12 sides), as one mesh that casts nothing, and adds no collider', () => {
    expect(high.length).toBeLessThanOrEqual(L.MAX_PADS);
    expect(tris(L.lightGeometry(high))).toBeLessThanOrEqual(500);
    expect(tris(L.lightGeometry(high))).toBe(high.length * 12);
    const scene = new THREE.Scene();
    L.drawLight(scene, 'high');
    expect(scene.children).toHaveLength(1);
    expect(/** @type {THREE.Mesh} */ (scene.children[0]).castShadow).toBe(false);
    expect(readSource('src/world/savannalight.js')).not.toMatch(/new THREE\.\w*Light|colliders:/);
  });

  it('keeps every pad inside the bounds and off the trail and the water (shade under trees and things, never a path mark)', () => {
    for (const p of high) {
      expect(inside(p.x, p.z, 1), `pad ${p.x},${p.z}`).toBe(true);
      expect(P.trailDistance(p.x, p.z), `pad ${p.x},${p.z} off the trail`).toBeGreaterThan(1.6);
      expect(Math.hypot(p.x - P.HOLE.cx, p.z - P.HOLE.cz), 'off the water').toBeGreaterThan(P.HOLE.r);
      expect(p.a).toBeLessThanOrEqual(0.65);
    }
  });

  it('LOW draws at most about half of the pads and LITE none', () => {
    expect(low.length).toBeGreaterThan(0);
    expect(low.length).toBeLessThanOrEqual(Math.ceil(high.length * 0.6));
    expect(L.lightPads('lite')).toHaveLength(0);
    const scene = new THREE.Scene();
    expect(L.drawLight(scene, 'lite')).toBeNull();
    expect(scene.children).toHaveLength(0);
  });

  it('is plain code: no Math.random, no clock, nothing moves (reduced motion is the same still frame)', () => {
    expect(readSource('src/world/savannalight.js')).not.toMatch(/Math\.random|performance\.now|Date\.now|requestAnimationFrame/);
  });
});

// ---- beauty pass: the small wild animals (the nature kit; savannawild.js, stage c) ----------------------------------------------------------------
describe('Sunset Savanna: the small wild animals', async () => {
  const W = await import('../src/world/savannawild.js');
  const wildOf = (/** @type {any} */ tier, still = false) => { const scene = new THREE.Scene(); const area = build(scene); const life = /** @type {any} */ (area.life({ reducedMotion: still, tier })); return { scene, area, life }; };
  const state = (/** @type {any} */ life) => JSON.stringify(life.wild.animals.map((/** @type {any} */ a) => [a.x, a.z, a.yaw].map((v) => +Number(v).toFixed(4))));

  it('puts two hyraxes by the kopje and a frog at the hole: one draw call, at most 2,500 triangles, same every time', () => {
    const a = wildOf({ rung: 0 }), b = wildOf({ rung: 0 });
    expect(a.life.wild.info.count).toBe(3);
    expect(a.life.wild.info.drawCalls).toBe(1);
    expect(a.life.wild.info.triangles).toBeLessThanOrEqual(2500);
    expect(a.life.wild.info.triangles).toBe(b.life.wild.info.triangles);
    expect(state(a.life)).toBe(state(b.life));
    expect(a.scene.getObjectByName('savanna:wild')).toBeTruthy();
    a.life.dispose(); b.life.dispose();
  });

  it('keeps every one inside the rim, off the trail, out of every solid and off the water', () => {
    const solids = wildOf({ rung: 0 }).area.colliders;
    for (const w of W.WILD) {
      expect(P.trailDistance(w.x, w.z), w.kind).toBeGreaterThan(2.2);
      expect(Math.hypot(w.x - P.HOLE.cx, w.z - P.HOLE.cz), w.kind).toBeGreaterThan(P.HOLE.r + 0.6);
      for (const c of solids) expect(Math.hypot(w.x - c.x, w.z - c.z), `${w.kind} vs ${c.x},${c.z}`).toBeGreaterThan(c.r + 0.5);
      expect(W.wildFree(w.x, w.z), w.kind).toBe(true);
    }
  });

  it('adds no light, draws about half on LOW, none on LITE, and holds one still frame under reduced motion', () => {
    const hi = wildOf({ rung: 0 }), lo = wildOf({ name: 'low', rung: 0 }), lite = wildOf({ rung: 7 }), bare = wildOf({ bare: true });
    expect(lo.life.wild.info.count).toBe(2);
    expect(lo.life.wild.info.triangles).toBeLessThanOrEqual(hi.life.wild.info.triangles / 2 + 1);
    expect(lite.life.wild.info.count).toBe(0);
    expect(bare.life.wild.info.count).toBe(0);
    let lights = 0; hi.scene.traverse((o) => { if (/** @type {any} */ (o).isLight && o.parent?.name === 'savanna:wild') lights++; });
    expect(lights).toBe(0);
    const still = wildOf({ rung: 0 }, true), first = state(still.life);
    for (let i = 0; i < 40; i++) still.life.update(0.25, i * 0.25, { x: -27, z: -20 }, { position: { x: -27, z: -18 } });
    expect(state(still.life)).toBe(first);
    const live = wildOf({ rung: 0 }), before = state(live.life);
    for (let i = 0; i < 80; i++) live.life.update(0.25, i * 0.25, { x: -27.5, z: -21 }, { position: { x: -27, z: -18 } });
    expect(state(live.life)).not.toBe(before); // the hyraxes move a little way off the cat
    for (const l of [hi, lo, lite, bare, still, live]) l.life.dispose();
  });
});

describe('Sunset Savanna beauty pass: water and weather (savannawater.js, the shared nature kit)', async () => {
  const { createSavannaWater, WATER_Y } = await import('../src/world/savannawater.js');
  const make = (/** @type {Record<string, unknown>} */ o = {}) => { const scene = new THREE.Scene(); const w = createSavannaWater({ scene, ...o }); return { scene, w }; };
  const tris = (/** @type {THREE.Scene} */ scene) => { let n = 0; scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * ((/** @type {THREE.InstancedMesh} */ (o).isInstancedMesh ? /** @type {THREE.InstancedMesh} */ (o).count : 1)); }); return n; };
  const drawsOf = (/** @type {THREE.Scene} */ scene) => { let n = 0; scene.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) n++; }); return n; };
  const sum = (/** @type {THREE.Scene} */ scene) => { let s = 0; scene.traverse((o) => { const g = /** @type {THREE.Mesh} */ (o).geometry; if (g) s += g.attributes.position.array.reduce((a, v) => a + v, 0); const im = /** @type {THREE.InstancedMesh} */ (o); if (im.isInstancedMesh) s += im.instanceMatrix.array.reduce((a, v) => a + v, 0); }); return s; };

  it('is the same every time (same seed, same picture)', () => {
    const a = make({ tier: 'high' }), b = make({ tier: 'high' });
    expect(sum(a.scene)).toBe(sum(b.scene));
    expect(tris(a.scene)).toBe(tris(b.scene));
  });

  it('adds at most 2,500 triangles in at most 2 draws on the full setting; LOW at most half; LITE nothing', () => {
    const high = make({ tier: 'high' }), low = make({ tier: 'low' }), lite = make({ tier: 'lite' });
    expect(drawsOf(high.scene)).toBeLessThanOrEqual(2);
    expect(tris(high.scene)).toBeGreaterThan(0);
    expect(tris(high.scene)).toBeLessThanOrEqual(2500);
    expect(tris(low.scene)).toBeLessThanOrEqual(tris(high.scene) / 2 + 8);
    expect(drawsOf(lite.scene)).toBe(0);
    expect(tris(lite.scene)).toBe(0);
  });

  it('keeps the stones in the hole\'s shallows, clear of the trail and every collider; the file draws no light, point or random number', () => {
    const { w } = make({ tier: 'high' });
    const stones = /** @type {THREE.InstancedMesh} */ (w.pieces[1].object), m = new THREE.Matrix4(), p = new THREE.Vector3();
    expect(stones.count).toBeGreaterThan(0);
    for (let i = 0; i < stones.count; i++) {
      stones.getMatrixAt(i, m); p.setFromMatrixPosition(m);
      const d = Math.hypot(p.x - P.HOLE.cx, p.z - P.HOLE.cz);
      expect(d, `stone ${i}`).toBeGreaterThan(P.HOLE.r - 2.2);
      expect(d, `stone ${i}`).toBeLessThan(P.HOLE.r + 0.2);
      expect(p.y).toBeLessThan(WATER_Y + 0.4);
      expect(P.trailDistance(p.x, p.z), `stone ${i}`).toBeGreaterThan(3);
      for (const c of P.savannaColliders()) expect(Math.hypot(p.x - c.x, p.z - c.z), `stone ${i} on a collider`).toBeGreaterThan(c.r ?? 0);
    }
    expect(readSource('src/world/savannawater.js')).not.toMatch(/Math\.random|performance\.now|Date\.now|new THREE\.(Point|Light)/);
  });

  it('moves with the walk\'s clock and holds one still frame under reduced motion', () => {
    const calm = make({ reducedMotion: true, tier: 'high' }), live = make({ tier: 'high' });
    const still = sum(calm.scene);
    for (const t of [2, 9, 30]) calm.w.update(t, { x: 0, z: 12 });
    expect(sum(calm.scene)).toBe(still);
    const a = sum(live.scene);
    live.w.update(3.3, { x: 0, z: 12 });
    const b = sum(live.scene);
    live.w.update(3.3, { x: 0, z: 12 });
    expect(sum(live.scene)).toBe(b); // the same second, the same frame
    expect(b).not.toBe(a);
  });

  it('is wired into the stage\'s life and left out with nature: false', () => {
    const withIt = new THREE.Scene(), without = new THREE.Scene();
    build(withIt).life({ scene: withIt, tier: { name: 'high' } });
    build(without).life({ scene: without, tier: { name: 'high' }, nature: false });
    expect(tris(withIt)).toBeGreaterThan(tris(without));
  });
});
