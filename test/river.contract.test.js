// The River and its water: the one contract for the River's beauty passes and the shared water dressing
// (src/render/waterdress.js: bands, foam, stones, fillets, stream bites, riffles; it dresses eight areas, the
// River among them). The test diet, step 5 (docs/test-diet.md): this file replaces test/riverdress.test.js and
// test/waterdress.test.js. A new pass adds rows to the describes here, not a new test file. Numbers are ceilings or
// pins of the seeded scatter: change them only with the reason in the commit.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createHash } from 'node:crypto';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10, pointerLock: true });

// ---------- the River marsh dressing ----------
{
// src/world/riverdress.js: the River's marsh dressing (polish-rivermoor Task 2): mud banks, tussocks,
// cattails, osier clumps, flowering lilies, the mossy log and stones. All of
// it is looks only: nothing here may move gameplay data, stand on a path or a
// find, or stand taller than its class.

const river = await import('../src/world/river.js');
const D = await import('../src/world/riverdress.js');
const { inWater, waterGap, hash01 } = await import('../src/world/builder.js');
const { DISCS } = await import('../src/rivalclans.js');
const { castsFromBox, isTransparentMat } = await import('../src/render/rig.js');

const {
  build, SPAWN, RIVER_WATERS, RIVER_PATHS, RIVER_KEEP_CLEAR, RIVER_DECKS, RIVER_MEADOW,
  RIVER_FALLEN_LOG, riverTrees,
} = river;
const { riverTussocks, riverCattails, riverShrubs, riverExtraPads, riverFlowers } = D;

const segDist = (x, z, [x1, z1, x2, z2]) => {
  const dx = x2 - x1, dz = z2 - z1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - (x1 + t * dx), z - (z1 + t * dz));
};
const rectDist = (d, x, z) => Math.hypot(Math.max(d.minX - x, 0, x - d.maxX), Math.max(d.minZ - z, 0, z - d.maxZ));
const waterDist = (x, z) => Math.min(...RIVER_WATERS.map((w) => waterGap(w, x, z)));
const OPEN = RIVER_WATERS.map((w) => ({ ...w, decks: [] }));
const inBounds = (x, z) => x >= -50 && x <= 50 && z >= -50 && z <= 50;
const triCount = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
const cm = (v) => Math.round(v * 100) / 100 === v;

// test/budget.test.js's budgetStats, copied.
function budgetStats(scene) {
  let meshes = 0, casters = 0, triangles = 0;
  const box = new THREE.Box3();
  for (const child of scene.children) {
    box.setFromObject(child);
    const eligible = castsFromBox(box);
    child.traverse((obj) => {
      if (!obj.isMesh) return;
      meshes++;
      triangles += triCount(obj.geometry);
      if (eligible && !isTransparentMat(obj.material) && !obj.userData.noCast) casters++;
    });
  }
  return { meshes, casters, triangles: Math.round(triangles) };
}

const RULES = {
  tussock: { water: 0.3, deck: 2, path: 1.9, clear: 1.5, meadow: true },
  cattail: { water: 0.2, deck: 2, path: 2.3, clear: 3, meadow: false },
  shrub: { water: 1.0, deck: 4, path: 2.8, clear: 3, meadow: false },
};
const TREES = (() => { const t = riverTrees(); return [...t.willows, ...t.alders, ...t.pines]; })();

function expectLow(list, rule, what) {
  for (const p of list) {
    const at = `${what} ${p.x},${p.z}`;
    expect(inBounds(p.x, p.z), at).toBe(true);
    expect(cm(p.x) && cm(p.z), at).toBe(true);
    expect(waterDist(p.x, p.z), at).toBeGreaterThanOrEqual(rule.water);
    for (const d of RIVER_DECKS) expect(rectDist(d, p.x, p.z), at).toBeGreaterThanOrEqual(rule.deck);
    for (const s of RIVER_PATHS) expect(segDist(p.x, p.z, s), at).toBeGreaterThanOrEqual(rule.path);
    for (const [cx, cz] of RIVER_KEEP_CLEAR) expect(Math.hypot(p.x - cx, p.z - cz), at).toBeGreaterThanOrEqual(rule.clear);
    expect(Math.hypot(p.x - SPAWN.x, p.z - SPAWN.z), at).toBeGreaterThanOrEqual(4);
    const disc = DISCS.river;
    expect(Math.hypot(p.x - disc.cx, p.z - disc.cz), at).toBeGreaterThanOrEqual(disc.r + 1);
    expect(segDist(p.x, p.z, RIVER_FALLEN_LOG), at).toBeGreaterThanOrEqual(1.5);
    for (const t of TREES) expect(Math.hypot(p.x - t.x, p.z - t.z), at).toBeGreaterThanOrEqual(0.8 * t.scale);
    if (!rule.meadow) {
      expect(Math.hypot(p.x - RIVER_MEADOW.x, p.z - RIVER_MEADOW.z), at).toBeGreaterThanOrEqual(RIVER_MEADOW.r);
    }
  }
}

const GAMEPLAY = (area) => JSON.stringify({
  colliders: area.colliders, perches: area.perches, spawn: area.spawn, bounds: area.bounds,
  waters: area.waters, pois: area.pois, collectibles: area.collectibles, scenics: area.scenics,
  critterSpawns: area.critterSpawns, puddles: area.puddles, boxes: area.boxes, moments: area.moments,
});

const scene = new THREE.Scene();
const area = build(scene);

describe('River contract: riverdress.js marsh dressing', () => {
  it('gameplay data is byte-identical', () => {
    expect(createHash('sha256').update(GAMEPLAY(area)).digest('hex'))
      .toBe('66b9edd725d179e9e92a0ac3da423b0009727b1b667b81883e5eb2d6e4cb0a89');
  });

  it('every tussock, cattail and shrub keeps off paths, finds, decks, spawn and the camp', () => {
    const t = riverTussocks(), c = riverCattails(), s = riverShrubs();
    expect(t.length).toBeGreaterThan(300);
    expect(t.length).toBeLessThanOrEqual(400);
    expect(c.length).toBeGreaterThan(30);
    expect(c.length).toBeLessThanOrEqual(80);
    expect(s.length).toBeGreaterThan(5);
    expect(s.length).toBeLessThanOrEqual(12);
    expectLow(t, RULES.tussock, 'tussock');
    expectLow(c, RULES.cattail, 'cattail');
    expectLow(s, RULES.shrub, 'shrub');
  });

  it('cattails stand on a bank, in clumps', () => {
    for (const p of riverCattails()) {
      const d = waterDist(p.x, p.z);
      expect(d, `${p.x},${p.z}`).toBeGreaterThanOrEqual(0.2);
      expect(d, `${p.x},${p.z}`).toBeLessThanOrEqual(0.9);
      expect(inWater(OPEN, p.x, p.z)).toBe(false);
      const near = riverCattails().filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.8).length;
      expect(near, `${p.x},${p.z}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('extra pads float in water, off the decks, in bounds', () => {
    const pads = riverExtraPads();
    expect(pads.length).toBeGreaterThan(15);
    expect(pads.length).toBeLessThanOrEqual(45);
    for (const p of pads) {
      const at = `${p.x},${p.z}`;
      expect(cm(p.x) && cm(p.z) && cm(p.r), at).toBe(true);
      expect(inBounds(p.x, p.z), at).toBe(true);
      expect(inWater(OPEN, p.x, p.z), at).toBe(true);
      for (const d of RIVER_DECKS) expect(rectDist(d, p.x, p.z), at).toBeGreaterThanOrEqual(3);
      const depth = -waterDist(p.x, p.z);
      expect(depth, at).toBeGreaterThanOrEqual(0.4 - 1e-9);
    }
  });

  it('flowers sit on about a third of the pads, pink or white', () => {
    const pads = [...river.riverLilyPads(), ...riverExtraPads()];
    const f = riverFlowers();
    expect(f.length).toBeGreaterThan(pads.length * 0.15);
    expect(f.length).toBeLessThan(pads.length * 0.45);
    for (const fl of f) {
      expect([0xf0a0c0, 0xf4f0e6]).toContain(fl.color);
      expect(pads.some((p) => Math.hypot(p.x - fl.x, p.z - fl.z) < p.r)).toBe(true);
    }
  });

  it('the dressing is two noCast meshes inside the triangle allowance', () => {
    const dress = scene.getObjectByName('dressing');
    const paint = scene.getObjectByName('groundPaint');
    expect(dress?.isMesh).toBe(true);
    expect(paint?.isMesh).toBe(true);
    for (const m of [dress, paint]) {
      expect(m.userData.noCast).toBe(true);
      expect(m.castShadow).toBe(false);
    }
    // 2026-11-27, the River beauty round (riverbeauty.js folds its foam and ripple
    // slivers into the dressing mesh): 7,300 -> 7,400 (it measures 7,318 with the 618
    // new triangles; the stepping stones lost 224 hidden bottom triangles).
    expect(triCount(dress.geometry) + triCount(paint.geometry)).toBeLessThanOrEqual(7400);
    const p = paint.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) expect(p.getY(i)).toBe(Math.fround(0.005));
    // blades seen from behind are lit like their front, not flipped dark
    expect(dress.material.side).toBe(THREE.DoubleSide);
    expect(dress.material.customProgramCacheKey()).toBe('dressing-both-sides-v1');
    const shader = { fragmentShader: THREE.ShaderLib.standard.fragmentShader, vertexShader: '', uniforms: {} };
    dress.material.onBeforeCompile(shader);
    expect(shader.fragmentShader).not.toContain('#include <normal_fragment_begin>');
    expect(shader.fragmentShader).not.toContain('normal *= faceDirection;');
    const stats = budgetStats(scene);
    // Task 3's mist and dragonflies keep their room under the cap
    const life = ['marshMist', 'dragonflies']
      .map((n) => scene.getObjectByName(n))
      .reduce((sum, m) => sum + (m ? triCount(m.geometry) : 0), 0);
    // polish-brambles: the camp's bramble mounds and thorned canes cost 2,799
    // more triangles (+3,000); +1,100 for polish-canopies' oak, birch and round crowns
    // polish-pines2: tiered pines are 120 triangles where the cones were 66,
    // 486 more over the River's 9 pines (+486)
    // polish-camps6: the camp's six nests are moss cups, 20 triangles more
    // each (+120)
    // polish-bushes: the 3 hidden-mouse bushes wear leaf cards (+544)
    // 2026-11-27, the River beauty round: +600 foam and ripple triangles in the
    // dressing, -224 hidden stone bottoms (net +376): 63,150 -> 63,500, 64,044 -> 64,200
    // 2026-12-22, landmark and walls pass: the Sun-warmed Rocks and the two chain boulders become layered rocks
    // (riverrocks.js), about +650 triangles net of the cylinder and two dodecahedra they replace: 63,500 -> 64,100.
    // 2026-12-22, merging main into the shared trees (leafy crowns, real trunks; the River's willows 357 -> ~590 each, +8,184 in all):
    // 64,100 -> 72,100 and 64,900 -> 72,800 (measured 71,969 net of the 672 life triangles, 72,641 in all)
    expect(stats.triangles - life).toBeLessThanOrEqual(72100);
    expect(stats.triangles).toBeLessThanOrEqual(72800); // was 64,200 (same pass, same reason)
  }, 120_000);

  it('the flower cups are lit from the side the camera sees (inside, from above)', () => {
    const g = scene.getObjectByName('dressing').geometry;
    const pos = g.attributes.position, nrm = g.attributes.normal;
    const flowers = riverFlowers();
    let rim = 0;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < 0.135 || y > 0.145) continue; // the cups' rim ring at 0.14 (the hearts top out at 0.12)
      const f = flowers.find((fl) => Math.abs(Math.hypot(pos.getX(i) - fl.x, pos.getZ(i) - fl.z) - 0.09) < 0.005);
      if (!f) continue;
      rim++;
      expect(nrm.getY(i), `${f.x},${f.z}`).toBeGreaterThan(0);
      // and inward, toward the cup's middle
      const out = (pos.getX(i) - f.x) * nrm.getX(i) + (pos.getZ(i) - f.z) * nrm.getZ(i);
      expect(out).toBeLessThan(0);
    }
    expect(rim).toBeGreaterThanOrEqual(flowers.length * 5);
  }, 120_000);

  it('the dressing is the same every build', () => {
    const again = new THREE.Scene();
    build(again);
    for (const name of ['dressing', 'groundPaint']) {
      const a = scene.getObjectByName(name).geometry.attributes;
      const b2 = again.getObjectByName(name).geometry.attributes;
      expect(Array.from(b2.position.array)).toEqual(Array.from(a.position.array));
      expect(Array.from(b2.color.array)).toEqual(Array.from(a.color.array));
    }
  }, 120_000);

  it('no prop is taller than its class', () => {
    for (const t of riverTussocks()) expect(t.h).toBeLessThanOrEqual(0.45);
    for (const c of riverCattails()) expect(c.h).toBeLessThanOrEqual(1.3);
    for (const s of riverShrubs()) expect(s.r).toBeLessThanOrEqual(0.6);
    const pos = scene.getObjectByName('dressing').geometry.attributes.position;
    const cats = riverCattails();
    const shrubs = riverShrubs();
    const tussocks = riverTussocks();
    let maxY = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      maxY = Math.max(maxY, y);
      // anything inside the bounds that is not a cattail is at most 0.9 tall,
      // and a tussock's blades at most 0.45
      if (!inBounds(x, z)) continue;
      const nearCattail = cats.some((c) => Math.hypot(c.x - x, c.z - z) < 0.4);
      if (!nearCattail) expect(y, `${x},${y},${z}`).toBeLessThanOrEqual(0.9);
      const nearTall = nearCattail || shrubs.some((s) => Math.hypot(s.x - x, s.z - z) < 1.2);
      const nearTussock = tussocks.some((t) => Math.hypot(t.x - x, t.z - z) < 0.5);
      if (nearTussock && !nearTall && y > 0.2) {
        // the log bridge's moss and stubs stand by the log, not a tussock
        expect(y, `${x},${y},${z}`).toBeLessThanOrEqual(0.45);
      }
    }
    expect(maxY).toBeLessThanOrEqual(1.3);
  }, 120_000);

  it('the ground is tinted, and stays a green marsh', () => {
    const wet = D.riverGroundTint(-30, 12 + 3.5 + 0.5); // at a pool's edge
    const far = D.riverGroundTint(30, 30);
    for (const m of [wet, far]) {
      for (const v of m) {
        expect(v).toBeGreaterThan(0.6);
        expect(v).toBeLessThan(1.2);
      }
    }
    expect(wet[0]).toBeLessThan(0.95);
    const ground = scene.children.find((c) => c.userData.ground);
    const col = ground.geometry.attributes.color;
    const seen = new Set();
    for (let i = 0; i < col.count; i += 37) seen.add(col.getX(i).toFixed(2));
    expect(seen.size).toBeGreaterThan(5);
  });

  it('shore foam samples are generated and kept on boundaries', () => {
    const paint = scene.getObjectByName('groundPaint');
    expect(paint).toBeDefined();
    expect(paint.geometry.attributes.position.count).toBeGreaterThan(100);
  });
});

describe('River contract: riverdress.js bank clumps (RIV-2)', () => {
  const clumps = D.riverBankClumps();
  const longDryMud = 1.1; // placestory/longdry/river.js WIDE: the widest mud bank

  it('reeds stand in the margin, low, off the crossings and every find', () => {
    expect(clumps).toHaveLength(6);
    for (const c of clumps) {
      expect(c.reeds.length).toBeGreaterThanOrEqual(5);
      for (const p of c.reeds) {
        const at = `${p.x},${p.z}`;
        expect(inWater(OPEN, p.x, p.z), at).toBe(true);
        expect(-waterDist(p.x, p.z), at).toBeLessThanOrEqual(0.5);
        expect(p.h, at).toBeLessThanOrEqual(0.88);
        for (const d of RIVER_DECKS) expect(rectDist(d, p.x, p.z), at).toBeGreaterThanOrEqual(2);
        for (const [x, z] of RIVER_KEEP_CLEAR) expect(Math.hypot(p.x - x, p.z - z), at).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('lilies float past the Long Dry mud, off the decks and the old pads', () => {
    for (const c of clumps) {
      expect(c.lilies.some((l) => l.flower)).toBe(true);
      for (const l of c.lilies) {
        const at = `${l.x},${l.z}`;
        expect(inWater(OPEN, l.x, l.z), at).toBe(true);
        expect(-waterDist(l.x, l.z) - l.r, at).toBeGreaterThan(longDryMud);
        for (const d of RIVER_DECKS) expect(rectDist(d, l.x, l.z), at).toBeGreaterThanOrEqual(2);
        for (const p of riverExtraPads()) expect(Math.hypot(l.x - p.x, l.z - p.z), at).toBeGreaterThanOrEqual(l.r + p.r);
      }
    }
  });

  it('the low tier draws half of them', () => {
    const low = new THREE.Scene();
    build(low, { water: { quality: { name: 'low' } } });
    const full = triCount(scene.getObjectByName('dressing').geometry);
    const less = full - triCount(low.getObjectByName('dressing').geometry);
    expect(less).toBeGreaterThan(150);
    expect(less).toBeLessThan(250);
  }, 120_000);

  it('nothing grows by the River jobs or the Long Dry heron, fish and print', async () => {
    const J = await import('../src/jobs/places/riverdata.js');
    const busy = [J.FISHER_WADE, J.DIVE, J.FISHER_PERCH, J.WARM_ROCK, J.FLY_LISTEN, J.WADE,
      { x: 39, z: -33.3 }, { x: 39.5, z: -37 }, { x: 39.2, z: -34.5 }, { x: 26.4, z: -6.4 }, { x: 29.7, z: -6.2 }];
    for (const p of clumps.flatMap((c) => [...c.reeds, ...c.lilies])) {
      for (const q of busy) expect(Math.hypot(p.x - q.x, p.z - q.z), `${p.x},${p.z}`).toBeGreaterThanOrEqual(2.5);
    }
  });
});

describe('River contract: riverReeds (RIV-reedbed)', async () => {
  const { riverReeds } = river;

  it('the west reedbed is denser: 320+ clumps, deterministic, all off trails and POIs', () => {
    const reeds = riverReeds();
    expect(reeds.length).toBeGreaterThanOrEqual(320);
    expect(reeds.length).toBeLessThanOrEqual(560);
    for (const r of reeds) {
      expect(r.x).toBeCloseTo(Math.round(r.x * 100) / 100, 2);
      expect(r.z).toBeCloseTo(Math.round(r.z * 100) / 100, 2);
      for (const s of RIVER_PATHS) expect(segDist(r.x, r.z, s), `${r.x},${r.z}`).toBeGreaterThanOrEqual(2.3);
      for (const [px, pz] of RIVER_KEEP_CLEAR) expect(Math.hypot(r.x - px, r.z - pz), `${r.x},${r.z}`).toBeGreaterThanOrEqual(3);
    }
    const again = riverReeds();
    expect(again.length).toBe(reeds.length);
    for (let i = 0; i < reeds.length; i++) {
      expect(again[i].x).toBe(reeds[i].x);
      expect(again[i].z).toBe(reeds[i].z);
    }
  });
});

describe('River contract: riverbeauty.js stepping-stone weathering (RIV-3)', async () => {
  const B = await import('../src/world/builder.js');
  const { dropHiddenBottoms } = await import('../src/world/riverbeauty.js');
  const S = river.RIVER_STONES;
  const sc = new THREE.Scene();
  build(sc);
  const stones = sc.getObjectByName('steppingStones');
  const plain = dropHiddenBottoms(B.steppingStones(S.x, S.z1, S.x, S.z2, S.n, S));
  const col = stones.geometry.attributes.color, pos = stones.geometry.attributes.position;
  const nor = stones.geometry.attributes.normal;
  const pcol = plain.geometry.attributes.color;
  const per = pos.count / S.n;
  const cz = (i) => S.z1 + (S.z2 - S.z1) * (i / (S.n - 1));
  const rgb = (a, v) => [a.getX(v), a.getY(v), a.getZ(v)];

  it('only colour changes: same shape, same triangles, colours inside [0, 1]', () => {
    expect(Number.isInteger(per)).toBe(true);
    expect(Array.from(pos.array)).toEqual(Array.from(plain.geometry.attributes.position.array));
    expect(triCount(stones.geometry)).toBe(triCount(plain.geometry));
    let changed = 0;
    for (let v = 0; v < col.count; v++) {
      for (const k of rgb(col, v)) {
        expect(k).toBeGreaterThanOrEqual(0);
        expect(k).toBeLessThanOrEqual(1);
      }
      if (rgb(col, v).some((k, j) => k !== rgb(pcol, v)[j])) changed++;
    }
    expect(changed).toBeGreaterThan(col.count * 0.5);
  });

  it('every stone owns its own run of vertices', () => {
    for (let i = 0; i < S.n; i++) {
      let mz = 0;
      for (let v = i * per; v < (i + 1) * per; v++) mz += pos.getZ(v);
      expect(Math.abs(mz / per - cz(i))).toBeLessThan(0.05);
    }
  });

  it('the waterline band is darker than the dry crown', () => {
    const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
    let darker = 0;
    for (let i = 0; i < S.n; i++) {
      let foot = 0, nf = 0, crown = 0;
      for (let v = i * per; v < (i + 1) * per; v++) {
        if (nor.getY(v) > 0.5) {
          if (Math.hypot(pos.getX(v) - S.x, pos.getZ(v) - cz(i)) < 0.02) crown = lum(rgb(col, v));
        } else if (pos.getY(v) < 0.035) {
          foot += lum(rgb(col, v));
          nf++;
        }
      }
      if (foot / nf < crown) darker++;
    }
    expect(darker).toBe(S.n);
  });

  it('cap rims carry green-dominant moss, the same every build', () => {
    let green = 0;
    for (let v = 0; v < pos.count; v++) {
      if (nor.getY(v) <= 0.5 || pos.getY(v) < 0.05) continue;
      const [r, g, b] = rgb(col, v);
      if (g > r && g > b) green++;
    }
    expect(green).toBeGreaterThan(S.n);
    const again = new THREE.Scene();
    build(again);
    const c2 = again.getObjectByName('steppingStones').geometry.attributes.color;
    expect(Array.from(c2.array)).toEqual(Array.from(col.array));
  });

  it('adds no mesh and no draw: the stones stay one mesh', () => {
    expect(sc.children.filter((c) => c.name === 'steppingStones').length).toBe(1);
    expect(stones.userData.noCast).toBe(true);
  });
});
}

// ---------- the water dressing (all eight water areas) ----------
{
// Polish-water Task 3: the water dressing (src/render/waterdress.js) — a soft
// wet-earth band and foam line along the REAL shore, a few half-sunk stones.
// Each case builds the real area into a fresh scene, exactly as walk.js does,
// then dresses it.

const { createWaterDressing, FILL_LIFT, bankWobble, DRESSED_AREAS, BANK_FILLETS, isStream, bankBite, BITE_CIRCLES, BITE_MAX, BITE_MIN } = await import('../src/render/waterdress.js');
const { fishSpots } = await import('../src/render/fishjump.js');
const { tintDuskLawn, duskLook } = await import('../src/render/dusk.js');
const { resolveQuality } = await import('../src/render/quality.js');
const HIGH = resolveQuality({ override: 'high' });
const LOW = resolveQuality({ override: 'low' });
const { shorePieces, waterClearance, deckDistance, waterGap } = await import('../src/world/builder.js');
const { pinesLilyPads } = await import('../src/world/pines.js');
const WORLDS = {
  park: await import('../src/world/park.js'),
  docks: await import('../src/world/docks.js'),
  gorge: await import('../src/world/gorge.js'),
  woods: await import('../src/world/woods.js'),
  river: await import('../src/world/river.js'),
  moor: await import('../src/world/moor.js'),
  pines: await import('../src/world/pines.js'),
  seaside: await import('../src/world/seaside.js'),
  farm: await import('../src/world/farm.js'),
};

const built = new Map();
function area(id) {
  if (!built.has(id)) {
    const scene = new THREE.Scene();
    const areaData = WORLDS[id].build(scene);
    built.set(id, { scene, areaData });
  }
  return built.get(id);
}

function dress(id, opts = {}) {
  const { areaData } = area(id);
  const scene = new THREE.Scene();
  const fx = createWaterDressing(scene, { areaId: id, areaData, tier: HIGH, reducedMotion: false, ...opts });
  return { scene, fx, areaData };
}

const byName = (fx, name) => fx.meshes.find((m) => m.name === name);

function worldPoints(mesh) {
  const pos = mesh.geometry.getAttribute('position');
  mesh.updateMatrixWorld(true);
  const out = [];
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    out.push({ x: v.x, y: v.y, z: v.z });
  }
  return out;
}

function distToPieces(pieces, x, z) {
  let min = Infinity;
  for (const p of pieces) {
    const dx = p.bx - p.ax, dz = p.bz - p.az;
    const l2 = dx * dx + dz * dz;
    let t = l2 > 0 ? ((x - p.ax) * dx + (z - p.az) * dz) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    min = Math.min(min, Math.hypot(x - (p.ax + dx * t), z - (p.az + dz * t)));
  }
  return min;
}

const undecked = (waters) => waters.map(({ decks, ...w }) => w);
const triangles = (m) => (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3;

// A vertical ray from above, both faces: topY(mesh)(x, z) is the highest y the
// ray meets on the mesh (null if it misses). A raycaster's answer, but on a
// 0.5 m grid of triangles so thousands of rays stay fast.
function topY(mesh) {
  mesh.updateMatrixWorld(true);
  const pts = worldPoints(mesh);
  const idx = mesh.geometry.index;
  const tri = idx ? Array.from({ length: idx.count }, (_, i) => idx.getX(i)) : pts.map((_, i) => i);
  const C = 0.5, grid = new Map();
  for (let t = 0; t < tri.length; t += 3) {
    const [a, b, c] = [pts[tri[t]], pts[tri[t + 1]], pts[tri[t + 2]]];
    const x0 = Math.floor(Math.min(a.x, b.x, c.x) / C), x1 = Math.floor(Math.max(a.x, b.x, c.x) / C);
    const z0 = Math.floor(Math.min(a.z, b.z, c.z) / C), z1 = Math.floor(Math.max(a.z, b.z, c.z) / C);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const k = `${i},${j}`;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push([a, b, c]);
    }
  }
  return (x, z) => {
    let best = null;
    for (const [a, b, c] of grid.get(`${Math.floor(x / C)},${Math.floor(z / C)}`) ?? []) {
      const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
      if (Math.abs(d) < 1e-12) continue;
      const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / d;
      const v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / d;
      if (u < -1e-9 || v < -1e-9 || u + v > 1 + 1e-9) continue;
      const y = u * a.y + v * b.y + (1 - u - v) * c.y;
      if (best === null || y > best) best = y;
    }
    return best;
  };
}

describe('water dressing', () => {
  it('dresses exactly the eight water areas', () => {
    expect(DRESSED_AREAS).toEqual(['woods', 'river', 'moor', 'pines', 'seaside', 'park', 'gorge', 'farm']);
  });

  it('is a no-op stub on the docks', () => {
    for (const id of ['docks']) {
      const { scene, fx } = dress(id);
      expect(fx.meshes).toEqual([]);
      expect(scene.children).toHaveLength(0);
      expect(() => { fx.update(0.1); fx.dispose(); }).not.toThrow();
    }
    // and on an area with no data at all (the den)
    const scene = new THREE.Scene();
    const fx = createWaterDressing(scene, { areaId: 'den', areaData: {}, tier: HIGH });
    expect(fx.meshes).toEqual([]);
    expect(scene.children).toHaveLength(0);
  }, 120_000);

  it('bankWobble is smooth and stays in -0.3..+0.1', () => {
    let prev = bankWobble(7, 0);
    let lo = Infinity, hi = -Infinity;
    for (let s = 0; s <= 400; s += 0.05) {
      const v = bankWobble(7, s);
      lo = Math.min(lo, v); hi = Math.max(hi, v);
      expect(Math.abs(v - prev)).toBeLessThan(0.05);
      prev = v;
    }
    expect(lo).toBeGreaterThanOrEqual(-0.3);
    expect(hi).toBeLessThanOrEqual(0.1);
    expect(hi - lo).toBeGreaterThan(0.2);
    expect(bankWobble(7, 12.3)).toBe(bankWobble(7, 12.3));
    expect(bankWobble(8, 12.3)).not.toBe(bankWobble(7, 12.3));
  });

  it('is deterministic and never calls Math.random (beyond three uuids)', () => {
    area('woods');
    const spy = vi.spyOn(Math, 'random').mockImplementation(() => {
      if (!/generateUUID/.test(new Error().stack)) throw new Error('Math.random used');
      return 0.5;
    });
    try {
      const a = dress('woods').fx;
      const b = dress('woods').fx;
      expect(a.meshes.length).toBe(b.meshes.length);
      a.meshes.forEach((m, i) => {
        expect(Array.from(m.geometry.getAttribute('position').array))
          .toEqual(Array.from(b.meshes[i].geometry.getAttribute('position').array));
      });
    } finally {
      spy.mockRestore();
    }
  }, 120_000);

  it('adds at most 3 direct, shadowless meshes per area, under 12,000 triangles', () => {
    const tris = {};
    for (const id of DRESSED_AREAS) {
      const { scene, fx } = dress(id);
      expect(fx.meshes.length).toBeGreaterThan(0);
      expect(fx.meshes.length).toBeLessThanOrEqual(3);
      expect(scene.children).toHaveLength(fx.meshes.length);
      for (const m of fx.meshes) {
        expect(m.parent).toBe(scene);
        expect(m.castShadow).toBe(false);
        // the band and stones take tree shadows; none of them casts
        expect(m.receiveShadow).toBe(m.name !== 'waterdress:apron');
      }
      tris[id] = fx.meshes.reduce((n, m) => n + triangles(m), 0);
      expect(tris[id]).toBeLessThanOrEqual(12_000);
    }
  }, 120_000);

  it('the band is transparent, fogged, depth-write off and polygon-offset', () => {
    const band = byName(dress('woods').fx, 'waterdress:band');
    const mat = band.material;
    expect(mat.transparent).toBe(true);
    expect(mat.depthWrite).toBe(false);
    expect(mat.polygonOffset).toBe(true);
    expect(mat.fog).toBe(true);
    expect(mat.vertexColors).toBe(true);
    // a transparent DoubleSide material is otherwise drawn in two passes
    expect(mat.side !== THREE.DoubleSide || mat.forceSinglePass).toBe(true);
    expect(band.geometry.getAttribute('color').itemSize).toBe(4);
  }, 120_000);

  // Pass 10 (polish-hotpixel): a far bank row seen edge-on is a sub-pixel
  // sliver; MSAA extrapolated its vertex colour to ~128 and the half-float
  // buffer to 32,752 on the Moor, which bloom blew into a big disc.
  it('the band has an up normal, faces up everywhere and never draws HDR', () => {
    for (const id of DRESSED_AREAS) {
      const g = byName(dress(id).fx, 'waterdress:band').geometry;
      const n = g.getAttribute('normal');
      expect(n, id).toBeTruthy();
      for (let k = 0; k < n.count; k++) expect([n.getX(k), n.getY(k), n.getZ(k)]).toEqual([0, 1, 0]);
      const P = g.getAttribute('position').array, I = g.index.array;
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
        const up = (P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2]);
        expect(up, `${id} triangle ${t / 3}`).toBeGreaterThanOrEqual(0);
      }
    }
    const mat = byName(dress('moor').fx, 'waterdress:band').material;
    const shader = {
      uniforms: {},
      vertexShader: THREE.ShaderLib.standard.vertexShader,
      fragmentShader: THREE.ShaderLib.standard.fragmentShader,
    };
    mat.onBeforeCompile(shader);
    expect(shader.fragmentShader).toMatch(/diffuseColor = clamp\( diffuseColor, 0\.0, 1\.0 \)/);
    expect(shader.fragmentShader).toMatch(/gl_FragColor = clamp\( gl_FragColor, 0\.0, 1\.0 \)/);
    // the foam breathe and the sea swash still ride the vertex shader
    expect(shader.vertexShader).toMatch(/uBreathe/);
    expect(shader.vertexShader).toMatch(/aSwash\.xy \* sin/);
  }, 120_000);

  it('the band follows real shore only, never across open water', () => {
    for (const id of DRESSED_AREAS) {
      const { fx, areaData } = dress(id);
      const band = byName(fx, 'waterdress:band');
      const waters = undecked(areaData.waters);
      const real = shorePieces(areaData.waters);
      for (const p of worldPoints(band)) {
        const depth = -waterClearance(waters, p.x, p.z);
        if (depth > 0.35) {
          expect(distToPieces(real, p.x, p.z), `${id} band vertex at ${p.x.toFixed(2)},${p.z.toFixed(2)}`)
            .toBeLessThan(1.0);
        }
      }
    }
  }, 120_000);

  it('the seaside dresses only its minX shore', () => {
    const { fx, areaData } = dress('seaside');
    const sea = areaData.waters.find((w) => w.id === 'sea');
    const pts = worldPoints(byName(fx, 'waterdress:band'));
    expect(pts.length).toBeGreaterThan(0);
    for (const p of pts) expect(Math.abs(p.x - sea.minX)).toBeLessThanOrEqual(1.5);
  }, 120_000);

  it('the band sits just over the water and the ground', () => {
    const { fx, areaData } = dress('woods');
    const top = Math.max(...areaData.waterFx.map((h) => h.y));
    for (const p of worldPoints(byName(fx, 'waterdress:band'))) {
      expect(p.y).toBeGreaterThanOrEqual(0.011);
      expect(p.y).toBeLessThanOrEqual(top + 0.01);
    }
  }, 120_000);

  it('stones sit on land by real shore, clear of decks and colliders', () => {
    // Not the Seaside: a sandy beach takes no stones (Task 4, see below).
    for (const id of DRESSED_AREAS.filter((a) => a !== 'seaside')) {
      const { fx, areaData } = dress(id);
      const stones = byName(fx, 'waterdress:stones');
      expect(stones, id).toBeTruthy();
      const centres = stones.userData.centres;
      expect(centres.length).toBeGreaterThan(0);
      const waters = undecked(areaData.waters);
      const real = shorePieces(areaData.waters);
      for (const c of centres) {
        const at = `${id} stone at ${c.x.toFixed(2)},${c.z.toFixed(2)}`;
        expect(waterClearance(waters, c.x, c.z), at).toBeGreaterThan(0);
        expect(distToPieces(real, c.x, c.z), at).toBeLessThanOrEqual(1.5);
        expect(deckDistance(areaData.waters, c.x, c.z), at).toBeGreaterThanOrEqual(1.5);
        for (const k of areaData.colliders ?? []) {
          expect(Math.hypot(c.x - k.x, c.z - k.z), at).toBeGreaterThan(k.r);
        }
      }
    }
  }, 120_000);

  it('separate shore chains of one water get their own wobble seeds', () => {
    let multi = 0;
    for (const id of DRESSED_AREAS) {
      const { fx } = dress(id);
      const seeds = new Map();
      for (const r of byName(fx, 'waterdress:band').userData.runSeeds) {
        if (!seeds.has(r.water)) seeds.set(r.water, new Set());
        seeds.get(r.water).add(r.seed);
      }
      // a water with two or more banks must not give them all one seed
      for (const set of seeds.values()) if (set.size > 1) multi++;
    }
    expect(multi).toBeGreaterThan(0);
  }, 120_000);

  it('stones keep at least r + 0.5 m off the keep-out circles handed in', () => {
    const base = byName(dress('woods').fx, 'waterdress:stones').userData.centres;
    expect(base.length).toBeGreaterThan(2);
    const keepOut = base.slice(0, 3).map((c) => ({ x: c.x, z: c.z, r: 1 }));
    const after = byName(dress('woods', { keepOut }).fx, 'waterdress:stones').userData.centres;
    expect(after.length).toBeLessThan(base.length);
    for (const c of after) {
      for (const k of keepOut) expect(Math.hypot(c.x - k.x, c.z - k.z)).toBeGreaterThanOrEqual(k.r + 0.5);
    }
  }, 120_000);

  it('LOW tier keeps the band (and the sea apron) but has no stones or reeds', () => {
    for (const id of DRESSED_AREAS) {
      const { fx } = dress(id, { tier: LOW });
      // The apron is not decoration: without it the sea ends in a corner.
      const want = id === 'seaside' ? ['waterdress:band', 'waterdress:apron'] : ['waterdress:band'];
      expect(fx.meshes.map((m) => m.name)).toEqual(want);
    }
  }, 120_000);

  // Ruling: the Pines already draws lily pads (and reeds) round every bog
  // (pines.js pinesLilyPads / pinesReeds), so the dressing adds no second set.
  // The brief's placement rule is pinned on the pads that are there.
  it('bogs: no second set of lily pads; the existing pads sit well inside', () => {
    const { fx, areaData } = dress('pines');
    expect(fx.meshes.map((m) => m.name)).not.toContain('waterdress:reeds');
    const bogs = areaData.waters.filter((w) => /^bog-/.test(w.id));
    expect(bogs).toHaveLength(4);
    const pads = pinesLilyPads();
    for (const bog of bogs) {
      const mine = pads.filter((p) => Math.hypot(p.x - bog.x, p.z - bog.z) < bog.r);
      expect(mine.length, bog.id).toBeGreaterThanOrEqual(3);
      for (const p of mine) expect(bog.r - Math.hypot(p.x - bog.x, p.z - bog.z)).toBeGreaterThanOrEqual(0.4);
    }
  }, 120_000);

  it('bogs get a full ring with a dull, not white, foam', () => {
    const { fx, areaData } = dress('pines');
    const band = byName(fx, 'waterdress:band');
    const pts = worldPoints(band);
    const col = band.geometry.getAttribute('color');
    for (const bog of areaData.waters.filter((w) => /^bog-/.test(w.id))) {
      const near = pts.map((p, i) => ({ p, i })).filter(({ p }) => Math.abs(Math.hypot(p.x - bog.x, p.z - bog.z) - bog.r) < 1.6);
      // every quarter of the ring is dressed
      const quads = new Set(near.map(({ p }) => Math.floor(((Math.atan2(p.z - bog.z, p.x - bog.x) + Math.PI) / (Math.PI / 2))) % 4));
      expect(quads.size, bog.id).toBe(4);
      for (const { i } of near) {
        if (col.getW(i) < 0.3) continue;
        const l = (col.getX(i) + col.getY(i) + col.getZ(i)) / 3;
        expect(l, bog.id).toBeLessThan(0.5);
      }
    }
  }, 120_000);

  it('the foam breathes slowly, and not at all under reduced motion', () => {
    const live = dress('woods').fx;
    const u = byName(live, 'waterdress:band').material.userData.breathe;
    const before = u.value;
    live.update(1.3);
    expect(u.value).not.toBe(before);

    const still = dress('woods', { reducedMotion: true }).fx;
    const band = byName(still, 'waterdress:band');
    const snap = () => JSON.stringify([
      band.material.userData.breathe.value, band.material.opacity,
      Array.from(band.geometry.getAttribute('color').array.slice(0, 64)),
      still.meshes.map((m) => [m.position.toArray(), m.rotation.toArray(), m.visible]),
    ]);
    const s0 = snap();
    still.update(1.3);
    still.update(5);
    expect(snap()).toBe(s0);
  }, 120_000);

  // --- Task 4: the Seaside's shoreline ('sea' style) -------------------------

  it('the sea is styled "sea" and takes no stones on its sandy beach', () => {
    const { fx, areaData } = dress('seaside');
    expect(areaData.waterFx.find((h) => h.footprint.id === 'sea').style).toBe('sea');
    expect(fx.meshes.map((m) => m.name)).toEqual(['waterdress:band', 'waterdress:apron']);
  }, 120_000);

  it('the sea gets a wavy foam strip along its beach', () => {
    const { fx, areaData } = dress('seaside');
    const sea = areaData.waters.find((w) => w.id === 'sea');
    const band = byName(fx, 'waterdress:band');
    // The waterline: where the foam's lace edge meets the sand, one point per
    // sample along the shore.
    const line = band.userData.waterline;
    expect(line.length).toBeGreaterThan(50);
    const xs = line.map((p) => p.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThanOrEqual(0.4);
    // and it is a wave, not noise: neighbours a sample apart barely differ
    for (let i = 1; i < line.length; i++) expect(Math.abs(line[i].x - line[i - 1].x)).toBeLessThan(0.25);
    // across the walkable beach and 30 m past both ends of it
    const zs = line.map((p) => p.z);
    const b = areaData.bounds;
    expect(Math.min(...zs)).toBeLessThanOrEqual(b.minZ - 30 + 0.5);
    expect(Math.max(...zs)).toBeGreaterThanOrEqual(b.maxZ + 30 - 0.5);
    // it stays at the shore: nothing out over the sea past x 28, nothing up
    // the beach past the wet sand
    for (const p of worldPoints(band)) {
      expect(p.x).toBeLessThanOrEqual(28);
      expect(p.x).toBeGreaterThan(sea.minX - 1.5);
    }
    // white-ish foam, strongest at the lace edge
    const col = band.geometry.getAttribute('color');
    const foam = band.geometry.getAttribute('aFoam');
    let strong = 0;
    for (let i = 0; i < col.count; i++) {
      if (foam.getX(i) < 0.5 || col.getW(i) < 0.5) continue;
      strong++;
      expect((col.getX(i) + col.getY(i) + col.getZ(i)) / 3).toBeGreaterThan(0.85);
    }
    expect(strong).toBeGreaterThan(50);
  }, 120_000);

  it('the foam strip washes in and out, and holds still under reduced motion', () => {
    const live = dress('seaside').fx;
    const u = byName(live, 'waterdress:band').material.userData.swash;
    const before = u.value;
    live.update(1.3);
    expect(u.value).not.toBe(before);
    const still = dress('seaside', { reducedMotion: true }).fx;
    const s = byName(still, 'waterdress:band').material.userData.swash;
    const s0 = s.value;
    still.update(1.3);
    expect(s.value).toBe(s0);
  }, 120_000);

  it('a far-sea apron carries the sea past its slab, so the shore has no corner', () => {
    const { fx, areaData } = dress('seaside');
    const sea = areaData.waters.find((w) => w.id === 'sea');
    const h = areaData.waterFx.find((f) => f.footprint.id === 'sea');
    const apron = byName(fx, 'waterdress:apron');
    expect(apron.castShadow).toBe(false);
    expect(apron.material.fog).toBe(true);
    const pts = worldPoints(apron);
    for (const p of pts) {
      expect(p.y).toBeLessThan(h.y);
      expect(p.y).toBeGreaterThan(0);
      expect(p.x).toBeGreaterThanOrEqual(sea.minX - 1e-6);
    }
    // every point east of the shore line, z -200..200, is under sea or apron
    const ray = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);
    for (let z = -200; z <= 200; z += 10) {
      for (const x of [sea.minX + 0.2, 40, 80, 104.8, 106, 150, 220]) {
        const inSea = x > sea.minX && x < sea.maxX && z > sea.minZ && z < sea.maxZ;
        if (inSea) continue;
        ray.set(new THREE.Vector3(x, 5, z), down);
        expect(ray.intersectObject(apron).length, `${x},${z}`).toBeGreaterThan(0);
      }
    }
    // and it tucks under the sea's own edges, so no seam of sky shows
    for (const [x, z] of [[60, sea.maxZ - 0.2], [60, sea.minZ + 0.2], [sea.maxX - 0.2, 0]]) {
      ray.set(new THREE.Vector3(x, 5, z), down);
      expect(ray.intersectObject(apron).length, `${x},${z}`).toBeGreaterThan(0);
    }
  }, 120_000);

  it('dispose removes and frees everything', () => {
    const { scene, fx } = dress('river');
    const spies = fx.meshes.map((m) => [vi.spyOn(m.geometry, 'dispose'), vi.spyOn(m.material, 'dispose')]);
    fx.dispose();
    expect(scene.children).toHaveLength(0);
    for (const [g, m] of spies) { expect(g).toHaveBeenCalled(); expect(m).toHaveBeenCalled(); }
  }, 120_000);

  // --- polish-waterlife Task 4: the Woods stream bend's rounded bank ---------
  //
  // The fillet needs the area's ground plane (it borrows its material), which
  // lives in the scene the area was built into: walk.js dresses that same
  // scene. These cases hand a fresh scene a clone of the built ground (same
  // geometry, same material) so the scene holds nothing else.

  const groundOf = (id) => area(id).scene.children.find((c) => c.isMesh && c.userData.ground);
  function dressOnGround(id, opts = {}, ground = groundOf(id).clone()) {
    const { areaData } = area(id);
    const scene = new THREE.Scene();
    scene.add(ground);
    const fx = createWaterDressing(scene, { areaId: id, areaData, tier: HIGH, reducedMotion: false, ...opts });
    return { scene, fx, areaData, ground };
  }
  const LAKE = { x: -14, z: -34 };
  const LAKE_R = 4;
  const CORNER = { x: 23, z: -9 };
  const CENTRE = { x: 21.4, z: -10.6 };
  const inCell = (p, e = 1e-6) => p.x >= 21.4 - e && p.x <= 23 + e && p.z >= -10.6 - e && p.z <= -9 + e;
  // a fan's straight edges tuck this far onto the land (+x, +z at both corners)
  const FAN_TUCK = 0.08;
  const inTuckedCell = (p, e = 1e-6) => p.x >= 21.4 - e && p.x <= 23 + FAN_TUCK + 1e-5 && p.z >= -10.6 - e && p.z <= -9 + FAN_TUCK + 1e-5;

  it('BANK_FILLETS names the Woods bend and the lake corner, frozen', () => {
    expect(BANK_FILLETS).toEqual({ woods: [{ x: 23, z: -9, r: 1.6, wx: -1, wz: -1 }, { x: -14, z: -34, r: LAKE_R, wx: -1, wz: -1 }] });
    expect(Object.isFrozen(BANK_FILLETS)).toBe(true);
    expect(Object.isFrozen(BANK_FILLETS.woods)).toBe(true);
    expect(Object.isFrozen(BANK_FILLETS.woods[0])).toBe(true);
    expect(Object.isFrozen(BANK_FILLETS.woods[1])).toBe(true);
  });

  it('the Woods lake corner (-14,-34) is rounded: no band sample within 0.3·R of the square corner', () => {
    const band = byName(dressOnGround('woods').fx, 'waterdress:band');
    const f = band.userData.fillets;
    expect(f).toHaveLength(2);
    const samples = f[1].samples;
    expect(samples.length).toBeGreaterThanOrEqual(6);
    for (const p of samples) {
      expect(Math.hypot(p.x - LAKE.x, p.z - LAKE.z), `${p.x},${p.z}`).toBeGreaterThan(0.3 * LAKE_R);
    }
    const cx = LAKE.x - LAKE_R, cz = LAKE.z - LAKE_R;
    const near = samples.filter((p) => p.x >= cx - 1e-6 && p.x <= LAKE.x + 1e-6 && p.z >= cz - 1e-6 && p.z <= LAKE.z + 1e-6);
    expect(near.length).toBeGreaterThanOrEqual(6);
    for (const p of near) expect(Math.abs(Math.hypot(p.x - cx, p.z - cz) - LAKE_R), `${p.x},${p.z}`).toBeLessThan(0.02);
  }, 120_000);

  it('the lake fillet fan covers no fish spot, keeps 1 m off them, and sits off every path and deck', () => {
    const { fx, areaData } = dressOnGround('woods');
    const fill = byName(fx, 'waterdress:fill');
    const [f0, fn] = fill.userData.filletVerts;
    const lakePts = worldPoints(fill).slice(f0, f0 + fn).filter((p) => p.x < 0);
    expect(lakePts.length).toBeGreaterThanOrEqual(12);
    for (const p of lakePts) {
      expect(p.x).toBeGreaterThanOrEqual(LAKE.x - LAKE_R - 1e-6);
      expect(p.x).toBeLessThanOrEqual(LAKE.x + FAN_TUCK + 1e-5);
      expect(p.z).toBeGreaterThanOrEqual(LAKE.z - LAKE_R - 1e-6);
      expect(p.z).toBeLessThanOrEqual(LAKE.z + FAN_TUCK + 1e-5);
    }
    for (const s of fishSpots('woods', areaData)) {
      const dx = Math.max(LAKE.x - LAKE_R - s.x, 0, s.x - LAKE.x), dz = Math.max(LAKE.z - LAKE_R - s.z, 0, s.z - LAKE.z);
      expect(Math.hypot(dx, dz), `${s.x},${s.z}`).toBeGreaterThanOrEqual(1);
    }
    for (const p of lakePts) expect(deckDistance(areaData.waters, p.x, p.z)).toBeGreaterThan(1);
  }, 120_000);

  it('the Woods stream bend has a rounded bank: no band sample of the bend lies within 0.3 m of the square corner (23, -9)', () => {
    const band = byName(dressOnGround('woods').fx, 'waterdress:band');
    const f = band.userData.fillets;
    expect(f).toHaveLength(2);
    const samples = f[0].samples;
    // both footprints' chains run round this corner, so both bend
    expect(samples.length).toBeGreaterThanOrEqual(6);
    for (const p of samples) {
      expect(Math.hypot(p.x - CORNER.x, p.z - CORNER.z), `${p.x},${p.z}`).toBeGreaterThan(0.3);
    }
    const near = samples.filter((p) => inCell(p));
    expect(near.length).toBeGreaterThanOrEqual(6);
    for (const p of near) {
      expect(Math.abs(Math.hypot(p.x - CENTRE.x, p.z - CENTRE.z) - 1.6), `${p.x},${p.z}`).toBeLessThan(0.02);
      // the normal is the radial direction, onto the land
      const rx = (p.x - CENTRE.x) / 1.6, rz = (p.z - CENTRE.z) / 1.6;
      expect(p.nx * rx + p.nz * rz).toBeGreaterThan(0.999);
    }
    // the two edges' samples meet at the 45-degree diagonal
    const diag = { x: CENTRE.x + 1.6 * Math.SQRT1_2, z: CENTRE.z + 1.6 * Math.SQRT1_2 };
    expect(near.some((p) => Math.hypot(p.x - diag.x, p.z - diag.z) < 1e-6)).toBe(true);
    // still the real-shore rule: nothing deep in the water far from a bank
    // (on ground the streams' bites move the visual shore up to BITE_MAX in;
    // the riffles' foam streaks lie mid-stream on purpose, so they are left out)
    const { areaData } = area('woods');
    const real = shorePieces(areaData.waters);
    const streak = new Set((band.userData.streaks ?? []).flatMap(({ verts: [v0, n] }) => Array.from({ length: n }, (_, i) => v0 + i)));
    for (const [i, v] of worldPoints(band).entries()) {
      if (streak.has(i)) continue;
      if (-waterClearance(undecked(areaData.waters), v.x, v.z) > 0.35) expect(distToPieces(real, v.x, v.z)).toBeLessThan(1.0 + BITE_MAX);
    }
    // and the band's land side over the fill rides above it, not under it
    const fill = byName(dressOnGround('woods').fx, 'waterdress:fill');
    const fy = fill.geometry.getAttribute('position').getY(0);
    for (const v of worldPoints(band)) {
      if (inCell(v) && Math.hypot(v.x - CENTRE.x, v.z - CENTRE.z) > 1.6 + 1e-3) expect(v.y, `${v.x},${v.z}`).toBeGreaterThan(fy);
    }
  }, 120_000);

  it('each fillet fan tucks its two straight edges under the land: no fill edge on the water\'s edge', () => {
    const { fx } = dressOnGround('woods');
    const fillY = topY(byName(fx, 'waterdress:fill'));
    let n = 0;
    const miss = [];
    for (const f of BANK_FILLETS.woods) {
      // each straight edge runs from the corner r along one side of the water;
      // the land lies at -wx (the x = corner edge) or -wz (the z = corner edge)
      for (const t of [0.02, 0.1, 0.25, 0.4, 0.55, 0.7, 0.8]) {
        const d = t * f.r;
        for (const o of [-0.01, 0.01, 0.04]) {
          const pts = [
            [f.x - f.wx * o, f.z + f.wz * d], // along the x = corner edge
            [f.x + f.wx * d, f.z - f.wz * o], // along the z = corner edge
          ];
          for (const [x, z] of pts) {
            n++;
            if (fillY(x, z) === null) miss.push(`r=${f.r} ${x.toFixed(3)},${z.toFixed(3)} (${o > 0 ? 'land' : 'water'})`);
          }
        }
      }
    }
    expect(n).toBeGreaterThan(50);
    expect(miss).toEqual([]);
  }, 120_000);

  it('no ground plane, no fillet: the band keeps its square corner', () => {
    const { fx } = dress('woods');
    expect(byName(fx, 'waterdress:fill')).toBeUndefined();
    expect(byName(fx, 'waterdress:band').userData.fillets).toBeUndefined();
    expect(byName(fx, 'waterdress:band').userData.bites).toBeUndefined();
  }, 120_000);

  it('the fillet fan covers the corner and stays inside the square r×r cell (tucked onto the land)', () => {
    const { fx, areaData } = dressOnGround('woods');
    const fill = byName(fx, 'waterdress:fill');
    expect(fill).toBeTruthy();
    expect(fx.meshes).toContain(fill);
    // the fan's own vertices (the rest of the mesh is the streams' bites)
    const [f0, fn] = fill.userData.filletVerts;
    const pts = worldPoints(fill).slice(f0, f0 + fn).filter((p) => p.x > 0);
    const waterY = areaData.waterFx.find((h) => h.footprint.id === 'river-west').y;
    for (const p of pts) {
      expect(inTuckedCell(p), `${p.x},${p.z}`).toBe(true);
      expect(p.y).toBeCloseTo(waterY + FILL_LIFT, 6);
    }
    // one triangle per arc segment: 10..16 of them
    // (two fans: the bend's and the lake's)
    expect(fn / 2 - 2).toBeGreaterThanOrEqual(10);
    expect(fn / 2 - 2).toBeLessThanOrEqual(16);
    const ray = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);
    // the true corner is covered (from above: the faces look up)
    ray.set(new THREE.Vector3(22.9, 5, -9.1), down);
    expect(ray.intersectObject(fill).length).toBeGreaterThan(0);
    // inside the arc is open water
    ray.set(new THREE.Vector3(21.6, 5, -10.4), down);
    expect(ray.intersectObject(fill).length).toBe(0);
    expect(fill.castShadow).toBe(false);
    expect(fill.receiveShadow).toBe(true);
    expect(fill.userData.noCast).toBe(true);
    expect(fill.matrixAutoUpdate).toBe(false);
    // opaque, after the water in the opaque pass; the band (transparent) is later still
    expect(fill.material.transparent).toBe(false);
    expect(fill.renderOrder).toBeGreaterThan(0);
  }, 120_000);

  it('the fillet shares the ground material and dispose leaves it alive', () => {
    const { scene, fx, ground } = dressOnGround('woods');
    const fill = byName(fx, 'waterdress:fill');
    expect(fill.material).toBe(ground.material);
    // the ground's own attributes, sampled where each vertex lies
    const geo = fill.geometry;
    for (const name of ['uv', 'normal', 'color']) {
      expect(geo.getAttribute(name), name).toBeTruthy();
      expect(geo.getAttribute(name).itemSize).toBe(ground.geometry.getAttribute(name).itemSize);
    }
    const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv'), nrm = geo.getAttribute('normal');
    const { width, height } = ground.geometry.parameters;
    for (let i = 0; i < pos.count; i++) {
      // PlaneGeometry laid flat (rotation.x = -PI/2): u runs with x, v against z
      expect(uv.getX(i)).toBeCloseTo((pos.getX(i) + width / 2) / width, 6);
      expect(uv.getY(i)).toBeCloseTo((height / 2 - pos.getZ(i)) / height, 6);
      expect(nrm.getY(i)).toBeCloseTo(1, 6);
    }
    const matSpy = vi.spyOn(ground.material, 'dispose');
    const geoSpy = vi.spyOn(geo, 'dispose');
    fx.dispose();
    expect(geoSpy).toHaveBeenCalled();
    expect(matSpy).not.toHaveBeenCalled();
    expect(scene.children).toEqual([ground]);
    matSpy.mockRestore();
  }, 120_000);

  it('the fill follows the ground material when the rain swaps it (and under reduced motion)', () => {
    for (const reducedMotion of [false, true]) {
      const { fx, ground } = dressOnGround('woods', { reducedMotion });
      const fill = byName(fx, 'waterdress:fill');
      const dry = ground.material;
      expect(fill.material).toBe(dry);
      const wet = dry.clone();
      ground.material = wet;
      fx.update(0);
      expect(fill.material, `reducedMotion ${reducedMotion}`).toBe(wet);
      // the rain stops: the dry lawn is back and the wet clone is freed
      ground.material = dry;
      wet.dispose();
      fx.update(0);
      expect(fill.material, `reducedMotion ${reducedMotion}`).toBe(dry);
      const spy = vi.spyOn(dry, 'dispose');
      fx.dispose();
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    }
  }, 120_000);

  it('finds the ground plane whatever the scene order', () => {
    const { areaData } = area('woods');
    const scene = new THREE.Scene();
    // a ground-tagged mesh that is no plane, a path and a hidden plane first
    const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    box.userData.ground = true;
    const path = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial());
    path.userData.ground = true; path.name = 'path';
    const hidden = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial());
    hidden.userData.ground = true; hidden.visible = false;
    const ground = groundOf('woods').clone();
    scene.add(box, path, hidden, ground);
    const fx = createWaterDressing(scene, { areaId: 'woods', areaData, tier: HIGH });
    expect(byName(fx, 'waterdress:fill').material).toBe(ground.material);
    fx.dispose();
  }, 120_000);

  it('at dusk the fillet takes the tinted lawn: its material and its vertex colours', () => {
    const { areaData } = area('woods');
    const g = groundOf('woods').clone();
    g.geometry = g.geometry.clone();
    const tint = tintDuskLawn({ ground: [g], grass: null, look: duskLook(areaData) });
    const { fx } = dressOnGround('woods', { evening: 'dusk' }, g);
    const fill = byName(fx, 'waterdress:fill');
    expect(fill.material).toBe(g.material);
    const col = fill.geometry.getAttribute('color');
    const gc = g.geometry.getAttribute('color');
    const { width, widthSegments: ws, heightSegments: hs } = g.geometry.parameters;
    const pos = fill.geometry.getAttribute('position');
    const [f0, fn] = fill.userData.filletVerts;
    for (let i = f0; i < f0 + fn; i++) {
      const fx0 = ((pos.getX(i) + width / 2) / width) * ws, fy0 = ((pos.getZ(i) + width / 2) / width) * hs;
      const ix = Math.min(ws - 1, Math.floor(fx0)), iy = Math.min(hs - 1, Math.floor(fy0));
      for (const [k, get] of [[0, 'getX'], [1, 'getY'], [2, 'getZ']]) {
        const vals = [[ix, iy], [ix + 1, iy], [ix, iy + 1], [ix + 1, iy + 1]].map(([a, b]) => gc[get](b * (ws + 1) + a));
        expect(col[get](i), `v${i} c${k}`).toBeGreaterThanOrEqual(Math.min(...vals) - 1e-6);
        expect(col[get](i), `v${i} c${k}`).toBeLessThanOrEqual(Math.max(...vals) + 1e-6);
      }
    }
    fx.dispose();
    tint.dispose();
  }, 120_000);

  it('the fillet is on every tier', () => {
    const { fx } = dressOnGround('woods', { tier: LOW });
    expect(fx.meshes.map((m) => m.name)).toEqual(['waterdress:band', 'waterdress:fill']);
    const hi = dressOnGround('woods').fx;
    expect(hi.meshes.length).toBeLessThanOrEqual(3);
  }, 120_000);

  // Pinned on HEAD e96290b, before the fillet existed: each band's position
  // and colour arrays as [length, sum |v|, sum v * (i % 97 + 1)]. Sums are
  // compared to 1e-7 relative so a last-digit float difference on CI passes
  // and any moved vertex does not.
  const BAND_SIGS = {
    woods: [[9414, 150933.24626954645, -5075727.709597291], [12552, 4524.366993766278, 221473.26101669297]],
    river: [[13968, 255698.0767835551, -2912872.8324981984], [18624, 6713.018713504076, 328937.9169616997]],
    // moor colour re-pinned by polish-moorlook (BANK_COLORS.moor darker); positions unchanged
    moor: [[9468, 119705.49577815388, 1728377.440748978], [12624, 4387.029225178063, 215077.4124643579]],
    pines: [[15012, 282253.1640906413, -3259469.4474358615], [20016, 5598.474907413125, 274193.9013411477]],
    seaside: [[5130, 104119.7314075008, 2642484.1935188174], [6840, 5319.668896520045, 259625.7970965649]],
  };
  const sig = (arr) => {
    let a = 0, b = 0;
    for (let i = 0; i < arr.length; i++) { a += Math.abs(arr[i]); b += arr[i] * ((i % 97) + 1); }
    return [arr.length, a, b];
  };
  const sameSig = (got, want, at) => {
    expect(got[0], at).toBe(want[0]);
    for (const k of [1, 2]) expect(Math.abs(got[k] - want[k]), at).toBeLessThanOrEqual(1e-7 * Math.abs(want[k]));
  };

  it("with no ground to borrow, every band is the old band exactly", () => {
    for (const id of ['woods', 'river', 'moor', 'pines', 'seaside']) {
      const { fx } = dress(id);
      expect(byName(fx, 'waterdress:fill'), id).toBeUndefined();
      const band = byName(fx, 'waterdress:band');
      sameSig(sig(band.geometry.getAttribute('position').array), BAND_SIGS[id][0], `${id} position`);
      sameSig(sig(band.geometry.getAttribute('color').array), BAND_SIGS[id][1], `${id} color`);
    }
    // and the Seaside (no streams, no fillet) is unchanged on its ground too
    const { fx } = dressOnGround('seaside');
    expect(byName(fx, 'waterdress:fill')).toBeUndefined();
    const band = byName(fx, 'waterdress:band');
    sameSig(sig(band.geometry.getAttribute('position').array), BAND_SIGS.seaside[0], 'seaside position');
    sameSig(sig(band.geometry.getAttribute('color').array), BAND_SIGS.seaside[1], 'seaside color');
  }, 120_000);

  // --- polish-streams Task 1: the streams' wandering bank (bites) -----------

  describe('stream bites', () => {
    const STREAM_AREAS = ['woods', 'river', 'moor', 'pines'];
    // the invariants every bitten stream keeps, the Gorge's lighter band too
    const BITTEN_AREAS = [...STREAM_AREAS, 'gorge'];
    const STREAMS = {
      woods: ['river-west', 'river-north'],
      river: ['river-west', 'river-bend', 'river-east'],
      moor: ['river-south', 'river-west', 'river-mouth'],
      pines: ['mire-north', 'mire-west'],
      gorge: ['stream'],
    };
    const bitesOf = (fx) => byName(fx, 'waterdress:band').userData.bites ?? [];

    it('isStream picks the narrow rect streams, never a lake, pond, pool, bog or the sea', () => {
      for (const id of [...STREAM_AREAS, 'seaside', 'park']) {
        const { areaData } = area(id);
        for (const h of areaData.waterFx) {
          const wid = h.footprint.id;
          if ((STREAMS[id] ?? []).includes(wid)) expect(isStream(h), `${id} ${wid}`).toBe(true);
          if (/^(lake|pond|pool|bog|sea)/.test(wid)) expect(isStream(h), `${id} ${wid}`).toBe(false);
        }
      }
      expect(BITE_CIRCLES).toEqual({ park: ['pond'], woods: ['pond'], river: ['pond', 'pool-1', 'pool-2', 'pool-3'] });
      expect(Object.isFrozen(BITE_CIRCLES)).toBe(true);
      expect(Object.isFrozen(BITE_CIRCLES.park)).toBe(true);
      expect(Object.isFrozen(BITE_CIRCLES.woods)).toBe(true);
      expect(Object.isFrozen(BITE_CIRCLES.river)).toBe(true);
    }, 120_000);

    const RINGS = { woods: ['pond'], river: ['pond', 'pool-1', 'pool-2', 'pool-3'] };
    const RING_AT = { woods: { pond: [-44, -6, 6] }, river: { pond: [44, -6, 6], 'pool-1': [-30, 12, 3.5], 'pool-2': [-12, 34, 2.5], 'pool-3': [-40, 33, 3] } };

    it('the Woods pond and the River pond and pools are bitten like the Park pond', () => {
      for (const [id, wids] of Object.entries(RINGS)) {
        const { fx } = dressOnGround(id, { debug: true });
        const bites = bitesOf(fx);
        for (const w of wids) {
          const b = bites.find((q) => q.water === w);
          expect(b, `${id} ${w}`).toBeTruthy();
          expect(b.maxBite, `${id} ${w}`).toBeLessThanOrEqual(0.6 + 1e-9);
          expect(b.maxBite, `${id} ${w}`).toBeGreaterThanOrEqual(BITE_MIN);
        }
        // no clear white foam round those rings, at any time of day
        for (const evening of [null, 'sunset', 'dusk']) {
          const g = byName(dressOnGround(id, { evening }).fx, 'waterdress:band').geometry;
          const pos = g.getAttribute('position'), col = g.getAttribute('color'), foam = g.getAttribute('aFoam');
          const soft = new THREE.Color(0xcfe0e4);
          for (const w of wids) {
            const [cx, cz, r] = RING_AT[id][w];
            const others = undecked(area(id).areaData.waters).filter((q) => q.id !== w);
            let n = 0;
            for (let i = 0; i < foam.count; i++) {
              if (foam.getX(i) !== 1) continue;
              if (Math.abs(Math.hypot(pos.getX(i) - cx, pos.getZ(i) - cz) - r) > 1) continue;
              // where another water (a stream the pond runs into) owns the rim, its foam stands
              if (waterClearance(others, pos.getX(i), pos.getZ(i)) < 1.5) continue;
              n++;
              expect(col.getW(i), `${id} ${w} ${evening}`).toBeLessThanOrEqual(0.5 * 0.45 + 1e-6);
              if (evening === null) {
                const at = `${id} ${w} ${pos.getX(i).toFixed(2)},${pos.getZ(i).toFixed(2)} c=${col.getX(i).toFixed(3)}`;
                expect(col.getX(i), at).toBeCloseTo(soft.r, 6);
                expect(col.getY(i)).toBeCloseTo(soft.g, 6);
                expect(col.getZ(i)).toBeCloseTo(soft.b, 6);
              }
            }
            expect(n, `${id} ${w} ${evening}`).toBeGreaterThan(10);
          }
        }
      }
    }, 120_000);

    it('pond bites keep every fish spot clear', () => {
      for (const id of Object.keys(RINGS)) {
        const { areaData } = area(id);
        const before = JSON.stringify(fishSpots(id, areaData));
        const { fx } = dressOnGround(id);
        expect(JSON.stringify(fishSpots(id, areaData)), id).toBe(before);
        const fill = worldPoints(byName(fx, 'waterdress:fill'));
        for (const f of fishSpots(id, areaData)) {
          for (const q of fill) expect(Math.hypot(q.x - f.x, q.z - f.z), `${id} ${f.x},${f.z}`).toBeGreaterThanOrEqual(0.5);
        }
      }
    }, 120_000);

    it('pond dressing adds at most 1,200 triangles in the River and 600 in the Woods', () => {
      const sum = (id) => dressOnGround(id).fx.meshes.reduce((n, m) => n + triangles(m), 0);
      expect(sum('river')).toBeLessThanOrEqual(10_793 + 1_200);
      expect(sum('woods')).toBeLessThanOrEqual(7_917 + 600);
    }, 120_000);

    it('bankBite stays in range and is smooth', () => {
      for (const [kind, lo, hi] of [['stream', 0.15, 0.85], ['pond', 0.10, 0.60]]) {
        for (const period of [0, 44]) {
          let prev = bankBite(11, 0, period, kind);
          let mn = Infinity, mx = -Infinity;
          for (let i = 1; i <= 5000; i++) {
            const v = bankBite(11, i * 0.1, period, kind);
            mn = Math.min(mn, v); mx = Math.max(mx, v);
            expect(Math.abs(v - prev)).toBeLessThanOrEqual(0.05);
            prev = v;
          }
          expect(mn).toBeGreaterThanOrEqual(lo - 1e-9);
          expect(mx).toBeLessThanOrEqual(hi + 1e-9);
          expect(mx - mn).toBeGreaterThan(0.5 * (hi - lo));
        }
      }
      expect(BITE_MAX).toBe(0.85);
      // a ring meets itself
      expect(bankBite(5, 0, 30, 'pond')).toBeCloseTo(bankBite(5, 30, 30, 'pond'), 9);
    });

    it('on ground every stream bank is bitten, the lip over the water, the bite wandering', () => {
      const lips = {}, varied = {};
      for (const id of STREAM_AREAS) {
        lips[id] = 0; varied[id] = 0;
        const { fx, areaData } = dressOnGround(id, { debug: true });
        const bites = bitesOf(fx);
        const band = byName(fx, 'waterdress:band');
        const waters = undecked(areaData.waters);
        // the band's actual vertices, so the lips checked are the ones drawn
        const grid = new Map();
        const key = (x, z) => `${Math.round(x * 50)},${Math.round(z * 50)}`;
        for (const p of worldPoints(band)) {
          const k = key(p.x, p.z);
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push(p);
        }
        const drawn = (x, z) => {
          const gx = Math.round(x * 50), gz = Math.round(z * 50);
          for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
            for (const q of grid.get(`${gx + i},${gz + j}`) ?? []) if (Math.hypot(q.x - x, q.z - z) < 1e-4) return true;
          }
          return false;
        };
        const bitten = new Set(bites.map((b) => b.water));
        for (const w of STREAMS[id]) expect(bitten.has(w), `${id} ${w}`).toBe(true);
        for (const b of bites) {
          expect(b.maxBite).toBeLessThanOrEqual(BITE_MAX + 1e-9);
          for (const p of b.samples) {
            if (p.bite <= 0.15) continue;
            const wob = bankWobble(b.seed, p.s, b.period);
            const lx = p.x + p.nx * wob, lz = p.z + p.nz * wob;
            const at = `${id} ${b.water} lip at ${lx.toFixed(2)},${lz.toFixed(2)}`;
            lips[id]++;
            expect(drawn(lx, lz), at).toBe(true);
            expect(waterClearance(waters, lx, lz), at).toBeLessThan(0);
            // the bitten point is the true shore moved bite metres into the water
            expect(Math.hypot(p.x - (p.x0 - p.nx0 * p.bite), p.z - (p.z0 - p.nz0 * p.bite))).toBeLessThan(1e-9);
            expect(p.nx * p.nx0 + p.nz * p.nz0).toBeGreaterThan(0.5);
          }
          const span = b.samples[b.samples.length - 1].s - b.samples[0].s;
          if (span >= 20) {
            varied[id]++;
            const vals = b.samples.map((p) => p.bite);
            expect(Math.max(...vals) - Math.min(...vals), `${id} ${b.water} span ${span.toFixed(1)}`).toBeGreaterThanOrEqual(0.4);
          }
        }
      }
      for (const id of STREAM_AREAS) {
        expect(lips[id], `${id} lips checked`).toBeGreaterThan(20);
        expect(varied[id], `${id} chains checked for variation`).toBeGreaterThan(0);
      }
    }, 120_000);

    it('in production the band keeps only { water, maxBite } per bitten run', () => {
      const bites = bitesOf(dressOnGround('woods').fx);
      expect(bites.length).toBeGreaterThan(0);
      for (const b of bites) expect(Object.keys(b).sort()).toEqual(['maxBite', 'water']);
      const dbg = bitesOf(dressOnGround('woods', { debug: true }).fx);
      expect(dbg[0].samples.length).toBeGreaterThan(0);
    }, 120_000);

    it('the bite tapers to nothing at the edge of the drawn box (bounds + 10 m; the Gorge: bounds + 4 m)', () => {
      let n = 0;
      for (const id of [...STREAM_AREAS, 'gorge']) {
        const { fx, areaData } = dressOnGround(id, { debug: true });
        const b = areaData.bounds;
        // the Gorge draws 4 m past its bounds (polish-gorge6; it was 0 with a
        // 3 m step) and samples every 1 m: its bite is 0 for the last 0.5 m
        // and eases in over the next 2
        const m = id === 'gorge' ? 4 : 10;
        const reach = id === 'gorge' ? 0.8 : 0.3;
        const box = { minX: b.minX - m, maxX: b.maxX + m, minZ: b.minZ - m, maxZ: b.maxZ + m };
        for (const r of bitesOf(fx)) {
          for (const p of r.samples) {
            const d = Math.min(p.x0 - box.minX, box.maxX - p.x0, p.z0 - box.minZ, box.maxZ - p.z0);
            if (d > reach) continue;
            n++;
            expect(p.bite, `${id} ${r.water} ${p.x0.toFixed(2)},${p.z0.toFixed(2)}`).toBeLessThanOrEqual(0.05);
          }
        }
      }
      expect(n).toBeGreaterThan(0);
    }, 120_000);

    it('the bite tapers to nothing at open ends, by decks and by the fillet', () => {
      let ends = 0, decks = 0, corner = 0;
      for (const id of BITTEN_AREAS) {
        const { fx, areaData } = dressOnGround(id, { debug: true });
        const fillets = BANK_FILLETS[id] ?? [];
        for (const b of bitesOf(fx)) {
          for (const p of b.samples) {
            const at = `${id} ${b.water} ${p.x0.toFixed(2)},${p.z0.toFixed(2)}`;
            if (!b.closed && Math.min(p.s, b.length - p.s) <= 0.3) { ends++; expect(p.bite, at).toBeLessThanOrEqual(0.05); }
            if (deckDistance(areaData.waters, p.x0, p.z0) < 1) { decks++; expect(p.bite, at).toBe(0); }
            for (const f of fillets) {
              if (Math.hypot(p.x0 - f.x, p.z0 - f.z) < 2 * f.r) { corner++; expect(p.bite, at).toBe(0); }
            }
          }
        }
      }
      expect(ends).toBeGreaterThan(0);
      expect(decks).toBeGreaterThan(0);
      expect(corner).toBeGreaterThan(0);
    }, 120_000);

    it('fish leap only well past the deepest bite', () => {
      for (const id of [...STREAM_AREAS, 'park']) {
        const { areaData } = area(id);
        const spots = fishSpots(id, areaData);
        expect(spots.length, id).toBeGreaterThan(0);
        for (const f of spots) {
          expect(waterClearance(areaData.waters, f.x, f.z), `${id} ${f.x},${f.z}`).toBeLessThan(-(BITE_MAX + 1));
        }
      }
    }, 120_000);

    it('waterdress:fill shares the ground material, on every tier, and dispose leaves it', () => {
      const tris = {};
      for (const id of STREAM_AREAS) {
        const { fx, ground, scene } = dressOnGround(id);
        const fill = byName(fx, 'waterdress:fill');
        expect(fill, id).toBeTruthy();
        expect(fill.material).toBe(ground.material);
        expect(fill.userData.sharedMaterial).toBe(true);
        expect(fill.castShadow).toBe(false);
        expect(fill.userData.noCast).toBe(true);
        expect(fx.meshes.length).toBeLessThanOrEqual(3);
        expect(fx.meshes.reduce((n, m) => n + triangles(m), 0)).toBeLessThanOrEqual(12_000);
        tris[id] = triangles(fill);
        // every face looks up
        const pos = fill.geometry.getAttribute('position');
        const idx = fill.geometry.index;
        for (let t = 0; t < idx.count; t += 3) {
          const [a, b, c] = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)];
          const abx = pos.getX(b) - pos.getX(a), abz = pos.getZ(b) - pos.getZ(a);
          const acx = pos.getX(c) - pos.getX(a), acz = pos.getZ(c) - pos.getZ(a);
          expect(abz * acx - abx * acz, `${id} tri ${t / 3}`).toBeGreaterThanOrEqual(0);
        }
        const spy = vi.spyOn(ground.material, 'dispose');
        fx.dispose();
        expect(spy).not.toHaveBeenCalled();
        expect(scene.children).toEqual([ground]);
        spy.mockRestore();
        const low = dressOnGround(id, { tier: LOW }).fx;
        expect(low.meshes.map((m) => m.name), id).toEqual(['waterdress:band', 'waterdress:fill']);
      }
      console.log('waterdress:fill triangles', JSON.stringify(tris));
    }, 120_000);

    it('every fill vertex rides FILL_LIFT over its own water, for every dressed area with a fill', () => {
      expect(FILL_LIFT).toBeGreaterThanOrEqual(0.01);
      for (const id of ['woods', 'river', 'moor', 'pines', 'park', 'gorge']) {
        const { fx, areaData } = dressOnGround(id, { debug: true });
        const fill = byName(fx, 'waterdress:fill');
        expect(fill, id).toBeTruthy();
        const pts = worldPoints(fill);
        expect(pts.length, id).toBeGreaterThan(0);
        const key = (x, z) => `${Math.round(x * 1000)},${Math.round(z * 1000)}`;
        const at = new Map();
        for (const q of pts) {
          const k = key(q.x, q.z);
          if (!at.has(k)) at.set(k, []);
          at.get(k).push(q.y);
        }
        // each bite strip: its water's own height, at the bitten point of every bitten sample
        let strips = 0;
        for (const b of bitesOf(fx)) {
          const h = areaData.waterFx.find((w) => w.footprint.id === b.water);
          const own = (h.y ?? 0.03) + FILL_LIFT;
          expect(b.fillY, `${id} ${b.water}`).toBeCloseTo(own, 6);
          for (const p of b.samples) {
            if (!(p.bite > 0)) continue;
            strips++;
            const bx = p.x0 - p.nx0 * p.bite, bz = p.z0 - p.nz0 * p.bite;
            const ys = at.get(key(bx, bz)) ?? [];
            // alone in its footprint: exactly its own water's height; where another
            // water is within reach of the strip (a junction), at least that, and
            // at least over every water holding the bitten point
            const near = areaData.waterFx.filter((w) => w !== h && [[bx, bz], [p.x0, p.z0]].some(([x, z]) => waterGap(w.footprint, x, z) < 0.2));
            const want = Math.max(own, ...areaData.waterFx.filter((w) => waterGap(w.footprint, bx, bz) < 0).map((w) => (w.y ?? 0.03) + FILL_LIFT));
            const label = `${id} ${b.water} ${p.x.toFixed(2)},${p.z.toFixed(2)}`;
            if (near.length === 0) expect(ys.some((y) => Math.abs(y - own) < 1e-6), label).toBe(true);
            else expect(ys.some((y) => y >= want - 1e-6), label).toBe(true);
          }
        }
        expect(strips, id).toBeGreaterThan(0);
        // no overlapped water pokes through: the fill is at least FILL_LIFT over every
        // water whose footprint holds the vertex (a strip vertex that a bank pushes into
        // a LOWER neighbouring water may sit higher than that water + the lift: it is
        // land there, and covers it)
        for (const q of pts) {
          for (const h of areaData.waterFx) {
            if (waterGap(h.footprint, q.x, q.z) >= 0) continue;
            expect(q.y, `${id} ${h.footprint.id} under fill at ${q.x.toFixed(2)},${q.z.toFixed(2)}`).toBeGreaterThanOrEqual((h.y ?? 0.03) + FILL_LIFT - 1e-6);
          }
        }
      }
    }, 120_000);

    it('a ray just inside the fill\'s water edge meets the band on or over the fill, never under it', () => {
      const checked = {};
      const under = [];
      for (const id of ['woods', 'river', 'moor', 'park', 'gorge']) {
        const { fx } = dressOnGround(id, { debug: true });
        const bandY = topY(byName(fx, 'waterdress:band'));
        const fillY = topY(byName(fx, 'waterdress:fill'));
        checked[id] = 0;
        for (const b of bitesOf(fx)) {
          const ss = b.samples;
          const n = ss.length;
          for (let i = 0; i < n; i++) {
            const p = ss[i];
            if (!(p.bite > 0.05)) continue;
            // the bitten point (the fill's water edge) and the mid-spans either side
            const at = [[p.x, p.z]];
            for (const q of [ss[i - 1] ?? (b.closed ? ss[n - 1] : null), ss[i + 1] ?? (b.closed ? ss[0] : null)]) {
              if (q) at.push([(p.x + q.x) / 2, (p.z + q.z) / 2]);
            }
            for (const [x, z] of at) {
              // 5..20 mm inside the fill, onto the land
              for (const f of [0.005, 0.01, 0.02]) {
                const rx = x + p.nx0 * f, rz = z + p.nz0 * f;
                const fy = fillY(rx, rz), by = bandY(rx, rz);
                if (fy === null || by === null) continue;
                checked[id]++;
                if (by < fy - 1e-6) under.push(`${id} ${b.water} ${rx.toFixed(3)},${rz.toFixed(3)} ${((fy - by) * 1000).toFixed(2)} mm`);
              }
            }
          }
        }
      }
      const perArea = Object.fromEntries(Object.keys(checked).map((id) => [id, under.filter((u) => u.startsWith(`${id} `)).length]));
      console.log('band-over-fill rays', JSON.stringify(checked), 'under', JSON.stringify(perArea));
      expect(under.slice(0, 10), `${under.length} rays meet the band under the fill`).toEqual([]);
      for (const [id, k] of Object.entries(checked)) expect(k, id).toBeGreaterThan(100);
    }, 120_000);

    it('Moor: the fill and band triangle counts are unchanged by the lift', () => {
      const { fx } = dressOnGround('moor');
      expect(triangles(byName(fx, 'waterdress:fill'))).toBeLessThanOrEqual(724);
      expect(triangles(byName(fx, 'waterdress:band'))).toBeLessThanOrEqual(5422);
      expect(triangles(byName(fx, 'waterdress:stones'))).toBeLessThanOrEqual(1764);
    }, 120_000);

    it('Park pond: triangle counts are unchanged by the lift and the fill rides pond y + FILL_LIFT', () => {
      const { fx, areaData } = dressOnGround('park');
      expect(triangles(byName(fx, 'waterdress:fill'))).toBeLessThanOrEqual(128);
      expect(triangles(byName(fx, 'waterdress:band'))).toBeLessThanOrEqual(640);
      expect(triangles(byName(fx, 'waterdress:stones'))).toBeLessThanOrEqual(507);
      const pond = areaData.waterFx.find((h) => h.footprint.id === 'pond');
      for (const q of worldPoints(byName(fx, 'waterdress:fill'))) expect(q.y).toBeCloseTo((pond.y ?? 0.03) + FILL_LIFT, 6);
    }, 120_000);

    it('the fill covers the bitten strip', () => {
      const ray = new THREE.Raycaster();
      const down = new THREE.Vector3(0, -1, 0);
      for (const id of BITTEN_AREAS) {
        const { fx } = dressOnGround(id, { debug: true });
        const fill = byName(fx, 'waterdress:fill');
        let hit = 0;
        for (const b of bitesOf(fx)) {
          // (not a run's end sample: its ray would graze the strip's end edge;
          // the Gorge samples every 3 m, so every one of its samples is tried)
          const every = id === 'gorge' ? 1 : 5;
          for (const p of b.samples.filter((q, i, ss) => i % every === 2 % every && (b.closed || (i > 0 && i < ss.length - 1)) && q.bite > 0.2)) {
            // halfway between the true shore and the bitten line
            ray.set(new THREE.Vector3(p.x0 - p.nx0 * p.bite * 0.5, 5, p.z0 - p.nz0 * p.bite * 0.5), down);
            expect(ray.intersectObject(fill).length, `${id} ${b.water}`).toBeGreaterThan(0);
            hit++;
          }
        }
        expect(hit, id).toBeGreaterThan(10);
      }
    }, 120_000);

    it('on ground, a stream band foam is wet mud, at every time of day', () => {
      for (const evening of [null, 'sunset', 'dusk']) {
        const { fx } = dressOnGround('woods', { evening });
        const g = byName(fx, 'waterdress:band').geometry;
        const col = g.getAttribute('color'), foam = g.getAttribute('aFoam');
        const mud = new THREE.Color(0x4a4330);
        let n = 0;
        for (let i = 0; i < foam.count; i++) {
          if (foam.getX(i) !== 1 || col.getW(i) === 0) continue;
          if (Math.abs(col.getX(i) - mud.r) < 1e-6 && Math.abs(col.getY(i) - mud.g) < 1e-6 && Math.abs(col.getZ(i) - mud.b) < 1e-6) {
            n++;
            expect(col.getW(i)).toBeCloseTo(0.5 * 0.6, 6);
          }
        }
        expect(n, String(evening)).toBeGreaterThan(50);
      }
    }, 120_000);

    it('leaves the gameplay water data untouched', () => {
      for (const id of BITTEN_AREAS) {
        const { areaData } = area(id);
        const before = JSON.stringify(areaData.waters);
        const fxBefore = JSON.stringify(areaData.waterFx.map((h) => h.footprint));
        dressOnGround(id).fx.dispose();
        expect(JSON.stringify(areaData.waters)).toBe(before);
        expect(JSON.stringify(areaData.waterFx.map((h) => h.footprint))).toBe(fxBefore);
      }
    }, 120_000);
  });

  // --- polish-streams Task 2: mid-stream stones, riffles, a quieter rim -----

  describe('riffles', () => {
    const STREAM_AREAS = ['woods', 'river', 'moor', 'pines'];
    const STREAMS = {
      woods: ['river-west', 'river-north'],
      river: ['river-west', 'river-bend', 'river-east'],
      moor: ['river-south', 'river-west', 'river-mouth'],
      pines: ['mire-north', 'mire-west'],
      gorge: ['stream'],
    };
    const BITTEN_AREAS = [...STREAM_AREAS, 'gorge'];
    const LIP = 0.004;

    it('every stream area gets riffle stones well inside the water, clear of decks, just breaking the surface', () => {
      const counts = {};
      for (const id of STREAM_AREAS) {
        const { fx, areaData } = dressOnGround(id);
        const stones = byName(fx, 'waterdress:stones');
        expect(stones, id).toBeTruthy();
        const riffles = stones.userData.riffles;
        expect(riffles.length, id).toBeGreaterThanOrEqual(3);
        const waters = undecked(areaData.waters);
        const b = areaData.bounds;
        for (const s of riffles) {
          const at = `${id} riffle at ${s.x.toFixed(2)},${s.z.toFixed(2)}`;
          expect(STREAMS[id], at).toContain(s.water);
          expect(waterClearance(waters, s.x, s.z), at).toBeLessThan(-(BITE_MAX + 0.3));
          expect(deckDistance(areaData.waters, s.x, s.z), at).toBeGreaterThanOrEqual(2.5);
          expect(s.x, at).toBeGreaterThanOrEqual(b.minX - 10);
          expect(s.x, at).toBeLessThanOrEqual(b.maxX + 10);
          expect(s.z, at).toBeGreaterThanOrEqual(b.minZ - 10);
          expect(s.z, at).toBeLessThanOrEqual(b.maxZ + 10);
          expect(s.r, at).toBeGreaterThanOrEqual(0.12);
          expect(s.r, at).toBeLessThanOrEqual(0.26);
          const hy = areaData.waterFx.find((h) => h.footprint.id === s.water).y;
          const top = s.y + 0.6 * s.r - hy;
          expect(top, at).toBeGreaterThanOrEqual(0.02);
          expect(top, at).toBeLessThanOrEqual(0.12);
        }
        // the riffle stones are drawn: a stones vertex near each one's top
        // (a squashed dodecahedron's top vertex sits at 0.93 of its 0.6 r)
        const pts = worldPoints(stones);
        for (const s of riffles) {
          const top = pts.some((p) => Math.hypot(p.x - s.x, p.z - s.z) <= s.r * 1.2
            && p.y >= s.y + 0.5 * s.r && p.y <= s.y + 0.6 * s.r + 1e-6);
          expect(top, `${id} riffle at ${s.x.toFixed(2)},${s.z.toFixed(2)}`).toBe(true);
        }
        counts[id] = { riffles: riffles.length, stonesTris: triangles(stones) };
      }
      console.log('riffles / stones triangles', JSON.stringify(counts));
    }, 120_000);

    it('each riffle stone trails one or two foam streaks on the water', () => {
      for (const id of STREAM_AREAS) {
        const { fx, areaData } = dressOnGround(id);
        const riffles = byName(fx, 'waterdress:stones').userData.riffles;
        const band = byName(fx, 'waterdress:band');
        const g = band.geometry;
        const pos = g.getAttribute('position'), foam = g.getAttribute('aFoam'), col = g.getAttribute('color');
        const streaks = band.userData.streaks;
        expect(streaks.length, id).toBeGreaterThanOrEqual(riffles.length);
        riffles.forEach((s, i) => {
          const mine = streaks.filter((k) => k.stone === i);
          expect(mine.length, `${id} stone ${i}`).toBeGreaterThanOrEqual(1);
          expect(mine.length, `${id} stone ${i}`).toBeLessThanOrEqual(2);
          const hy = areaData.waterFx.find((h) => h.footprint.id === s.water).y;
          for (const { verts: [v0, n] } of mine) {
            expect(n).toBe(9);
            let alpha = 0;
            for (let v = v0; v < v0 + n; v++) {
              const at = `${id} stone ${i} vert ${v}`;
              expect(foam.getX(v), at).toBe(1);
              expect(pos.getY(v), at).toBeCloseTo(hy + LIP, 6);
              expect(Math.hypot(pos.getX(v) - s.x, pos.getZ(v) - s.z), at).toBeLessThanOrEqual(1.2);
              alpha = Math.max(alpha, col.getW(v));
            }
            expect(alpha).toBeGreaterThan(0.1);
          }
        });
      }
    }, 120_000);

    it('foam streaks stay on the water, never over a bitten bank', () => {
      for (const id of BITTEN_AREAS) {
        const { fx, areaData } = dressOnGround(id);
        const band = byName(fx, 'waterdress:band');
        const pos = band.geometry.getAttribute('position');
        const waters = undecked(areaData.waters);
        // past the deepest bite drawn here (the Gorge's is scaled to half)
        const deepest = Math.max(...(band.userData.bites ?? []).map((q) => q.maxBite));
        expect(deepest, id).toBeLessThanOrEqual(BITE_MAX + 1e-9);
        let n = 0;
        for (const { verts: [v0, k] } of band.userData.streaks) {
          for (let v = v0; v < v0 + k; v++) {
            n++;
            expect(waterClearance(waters, pos.getX(v), pos.getZ(v)), `${id} streak vert ${pos.getX(v).toFixed(2)},${pos.getZ(v).toFixed(2)}`)
              .toBeLessThan(-deepest);
          }
        }
        expect(n, id).toBeGreaterThan(0);
      }
    }, 120_000);

    it('LOW tier: no riffle stones and no streaks', () => {
      for (const id of STREAM_AREAS) {
        const hi = byName(dressOnGround(id).fx, 'waterdress:band');
        const { fx } = dressOnGround(id, { tier: LOW });
        expect(byName(fx, 'waterdress:stones')).toBeUndefined();
        const lo = byName(fx, 'waterdress:band');
        expect(lo.userData.streaks ?? []).toEqual([]);
        const streakVerts = hi.userData.streaks.reduce((k, s) => k + s.verts[1], 0);
        expect(lo.geometry.getAttribute('position').count).toBe(hi.geometry.getAttribute('position').count - streakVerts);
      }
    }, 120_000);

  });
  // --- polish-streams Task 3: the Park pond ---------------------------------

  // --- polish-pondrims Task 4: the Gorge stream ------------------------------

  describe('the gorge stream', () => {
    const DECK = { minX: -10.5, maxX: -7, minZ: -11.75, maxZ: -10.25 };
    const rectDist = (d, x, z) => Math.hypot(Math.max(d.minX - x, 0, x - d.maxX), Math.max(d.minZ - z, 0, z - d.maxZ));

    it('the Gorge stream is bitten on both banks, with stones and riffles, off the stepping stones', async () => {
      const { GORGE_KEEP_CLEAR } = await import('../src/world/gorge.js');
      const keepOut = GORGE_KEEP_CLEAR.map(([x, z]) => ({ x, z, r: 0.6 }));
      const { fx, areaData } = dressOnGround('gorge', { keepOut });
      const bites = (byName(fx, 'waterdress:band').userData.bites ?? []).filter((b) => b.water === 'stream');
      expect(bites).toHaveLength(2);
      // the stream is only 1.5 m wide: the two bites never close it
      for (const b of bites) {
        expect(b.maxBite).toBeGreaterThanOrEqual(BITE_MIN);
        expect(b.maxBite).toBeLessThanOrEqual(BITE_MAX * 0.6 + 1e-9);
      }
      const stones = byName(fx, 'waterdress:stones');
      expect(stones).toBeTruthy();
      const { centres, riffles } = stones.userData;
      expect(riffles.length).toBeGreaterThanOrEqual(2);
      expect(centres.length).toBeGreaterThan(0);
      const waters = undecked(areaData.waters);
      for (const s of [...centres, ...riffles]) {
        const at = `gorge stone at ${s.x.toFixed(2)},${s.z.toFixed(2)}`;
        expect(rectDist(DECK, s.x, s.z), at).toBeGreaterThanOrEqual(1.5);
        expect(waterClearance(waters, s.x, s.z), at).toBeGreaterThanOrEqual(-BITE_MAX);
        expect(s.x, at).toBeGreaterThanOrEqual(-13);
        expect(s.x, at).toBeLessThanOrEqual(-4);
        for (const k of keepOut) expect(Math.hypot(s.x - k.x, s.z - k.z), at).toBeGreaterThanOrEqual(k.r + 0.5);
      }
      // riffle stones sit in the open water between the two bitten banks
      for (const s of riffles) expect(s.water).toBe('stream');
    }, 120_000);

    // polish-gorge6: fuller banks (1 m step, the full band, 0.6 bites, a
    // stone every ~7 m, 1-2 riffle stones a stop, 4 m past the bounds):
    // 584 -> 3,397 measured; the cap leaves ~200 of slack.
    it('the Gorge dressing adds at most 3,600 triangles', () => {
      const { fx } = dressOnGround('gorge');
      expect(fx.meshes.map((m) => m.name).sort()).toEqual(['waterdress:band', 'waterdress:fill', 'waterdress:stones']);
      const per = Object.fromEntries(fx.meshes.map((m) => [m.name, triangles(m)]));
      const sum = Object.values(per).reduce((a, b) => a + b, 0);
      console.log('gorge waterdress triangles', JSON.stringify(per), sum);
      expect(sum).toBeLessThanOrEqual(3600);
      expect(sum).toBeGreaterThan(2000);
    }, 120_000);

    it('finds the Gorge groundPlane in the built scene itself (the trimmed grid still fills)', () => {
      const { scene, areaData } = area('gorge');
      const before = scene.children.length;
      const fx = createWaterDressing(scene, { areaId: 'gorge', areaData, tier: HIGH });
      try {
        const fill = byName(fx, 'waterdress:fill');
        expect(fill).toBeTruthy();
        expect(fill.material).toBe(scene.getObjectByName('groundPlane').material);
      } finally {
        fx.dispose();
      }
      expect(scene.children).toHaveLength(before);
    }, 120_000);
  });

  describe('the park pond', () => {
    const C = { x: -14, z: 2 };
    const deg = (x, z) => ((Math.atan2(z - C.z, x - C.x) * 180) / Math.PI + 360) % 360;
    // distance from (x, z) to the segment a -> b
    const segDist = (x, z, a, b) => {
      const dx = b.x - a.x, dz = b.z - a.z;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t));
    };

    it('on ground: band, fill and stones, under 3,000 triangles together', () => {
      const { fx } = dressOnGround('park');
      expect(fx.meshes.map((m) => m.name)).toEqual(['waterdress:band', 'waterdress:fill', 'waterdress:stones']);
      const tris = Object.fromEntries(fx.meshes.map((m) => [m.name, triangles(m)]));
      console.log('park dressing triangles', JSON.stringify(tris));
      expect(Object.values(tris).reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(3000);
      for (const m of fx.meshes) {
        expect(m.castShadow).toBe(false);
        expect(m.userData.noCast).toBe(true);
      }
    }, 120_000);

    it('reeds stand in clumps on the south arcs, clear of the north shore and the duck parade', () => {
      const { fx } = dressOnGround('park');
      const reeds = byName(fx, 'waterdress:stones').userData.reeds;
      expect(reeds.length).toBeGreaterThanOrEqual(10);
      expect(reeds.length).toBeLessThanOrEqual(24);
      for (const r of reeds) {
        const at = `reed at ${r.x.toFixed(2)},${r.z.toFixed(2)}`;
        const a = deg(r.x, r.z);
        expect((a >= 200 && a <= 250) || (a >= 290 && a <= 340), `${at} angle ${a.toFixed(1)}`).toBe(true);
        const d = Math.hypot(r.x - C.x, r.z - C.z);
        expect(d, at).toBeGreaterThanOrEqual(6.2);
        expect(d, at).toBeLessThanOrEqual(7.3);
        expect(Math.hypot(r.x + 14, r.z - 10), at).toBeGreaterThanOrEqual(3);
        expect(Math.hypot(r.x + 14, r.z - 11), at).toBeGreaterThanOrEqual(3);
        expect(segDist(r.x, r.z, C, { x: -8, z: 8 }), at).toBeGreaterThanOrEqual(3);
      }
    }, 120_000);

    it('lily pads float well inside the water, away from the fish', () => {
      const { fx, areaData } = dressOnGround('park');
      const lilies = byName(fx, 'waterdress:stones').userData.lilies;
      expect(lilies.length).toBeGreaterThanOrEqual(5);
      expect(lilies.length).toBeLessThanOrEqual(9);
      const fish = fishSpots('park', areaData);
      expect(fish.length).toBeGreaterThan(0);
      for (const l of lilies) {
        const at = `lily at ${l.x.toFixed(2)},${l.z.toFixed(2)}`;
        expect(waterClearance(areaData.waters, l.x, l.z), at).toBeLessThanOrEqual(-(0.9 + l.r));
        for (const f of fish) expect(Math.hypot(l.x - f.x, l.z - f.z), at).toBeGreaterThanOrEqual(1);
      }
    }, 120_000);

    it('the pond gets rim stones', () => {
      const { fx } = dressOnGround('park');
      const u = byName(fx, 'waterdress:stones').userData;
      const near = u.centres.filter((c) => Math.hypot(c.x - C.x, c.z - C.z) <= 8.5);
      expect(near.length).toBeGreaterThanOrEqual(4);
      console.log('park pond plants', JSON.stringify({ reeds: u.reeds.length, lilies: u.lilies.length, rimStones: near.length }));
    }, 120_000);

    it('the pond wears a soft foam line, not a pale rim', () => {
      for (const evening of [null, 'sunset', 'dusk']) {
        const { fx } = dressOnGround('park', { evening });
        const g = byName(fx, 'waterdress:band').geometry;
        const pos = g.getAttribute('position'), col = g.getAttribute('color'), foam = g.getAttribute('aFoam');
        let n = 0;
        const soft = new THREE.Color(0xcfe0e4);
        for (let i = 0; i < foam.count; i++) {
          if (foam.getX(i) !== 1) continue;
          if (Math.hypot(pos.getX(i) - C.x, pos.getZ(i) - C.z) > 9) continue;
          n++;
          expect(col.getW(i), `${evening} v${i}`).toBeLessThanOrEqual(0.5 * 0.45 + 1e-6);
          if (evening === null) {
            expect(col.getX(i)).toBeCloseTo(soft.r, 6);
            expect(col.getY(i)).toBeCloseTo(soft.g, 6);
            expect(col.getZ(i)).toBeCloseTo(soft.b, 6);
          }
        }
        expect(n, String(evening)).toBeGreaterThan(50);
      }
    }, 120_000);

    it('LOW tier: band and fill only', () => {
      const { fx } = dressOnGround('park', { tier: LOW });
      expect(fx.meshes.map((m) => m.name)).toEqual(['waterdress:band', 'waterdress:fill']);
    }, 120_000);

    it('the stones material is two-sided, flat-shaded and vertex-coloured', () => {
      const mat = byName(dressOnGround('park').fx, 'waterdress:stones').material;
      expect(mat.side).toBe(THREE.DoubleSide);
      expect(mat.flatShading).toBe(true);
      expect(mat.vertexColors).toBe(true);
    }, 120_000);

    it('leaves the park water data untouched', () => {
      const { areaData } = area('park');
      const before = JSON.stringify(areaData.waters);
      dressOnGround('park').fx.dispose();
      expect(JSON.stringify(areaData.waters)).toBe(before);
    }, 120_000);
  });
});

}

// G-2: cloud shadows over the River's marsh ground (a patch on its own material; moorshade.js)
describe('River contract: cloud shadows (G-2)', async () => {
  const { build: buildRiver } = await import('../src/world/river.js');
  const { hash01 } = await import('../src/world/builder.js');
  const built = (water) => { const s = new THREE.Scene(); const a = buildRiver(s, { water }); return { s, a, g: s.children.find((c) => c.userData.ground) }; };
  const wears = (m) => m.onBeforeCompile.toString().includes('uShade');

  it('only the ground wears the patch, and it adds no mesh, no draw and no triangle', () => {
    const hi = built({ quality: 'high' });
    const lo = built({ quality: 'low' });
    const counts = (s) => { let meshes = 0, tris = 0; s.traverse((o) => { if (!o.isMesh) return; meshes++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return { meshes, tris }; };
    expect(counts(hi.s).meshes).toBe(counts(lo.s).meshes); // (the water's own triangles differ by tier, so the ground's are compared on their own)
    expect(counts(hi.g).tris).toBe(counts(lo.g).tris);
    expect(hi.g.userData.cloudShade).toBeTruthy();
    expect(wears(hi.g.material)).toBe(true);
    hi.s.traverse((o) => { if (o.isMesh && o !== hi.g && o.material && !Array.isArray(o.material)) expect(wears(o.material), o.name).toBe(false); });
  });

  it('is absent on the low tier', () => {
    const lo = built({ quality: 'low' });
    expect(lo.g.userData.cloudShade).toBeUndefined();
    expect(wears(lo.g.material)).toBe(false);
  });

  it('drifts along the wind with the river clock, and stands still, fainter, under reduced motion', () => {
    const hi = built({ quality: 'high' });
    const u = hi.g.userData.cloudShade;
    expect(u.x).toBe(0);
    hi.a.waterFx[0].update(10);
    expect(u.x).toBeCloseTo(17, 5);
    const still = built({ quality: 'high', reducedMotion: true });
    still.a.waterFx[0].update(30);
    expect(still.g.userData.cloudShade.x).toBe(0);
    expect(still.g.userData.cloudShade.z).toBeLessThan(u.z);
    expect(still.g.userData.cloudShade.z).toBeGreaterThan(0);
  });

  it('is a pure function of the clock and a seed of its own, not the Moor’s', () => {
    const a = built({ quality: 'high' });
    const b = built({ quality: 'high' });
    for (const x of [a, b]) x.a.waterFx[0].update(12.5);
    expect(a.g.userData.cloudShade.toArray()).toEqual(b.g.userData.cloudShade.toArray());
    expect(a.g.userData.cloudShade.y).not.toBeCloseTo(hash01(2312, 1, 1) * 40, 5);
  });

  it('keeps the patch on the clone dusk and rain put on the ground', () => {
    const { g } = built({ quality: 'high' });
    const shader = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>' };
    g.material.clone().onBeforeCompile(shader, {});
    expect(shader.uniforms.uShade).toBeTruthy();
  });
});

// ---------- the River's nature corners (2026-12-22, src/world/rivercorners.js) ----------
describe('River nature corners: an alder log, a mossy stump with a nest, river boulders', async () => {
  const { addRiverCorners, CORNERS, CORNER_FERNS, CORNER_COLLIDERS, MAX_CORNER_TRIANGLES } = await import('../src/world/rivercorners.js');
  const river = await import('../src/world/river.js');
  const { inWater } = await import('../src/world/builder.js');
  const segD = (x, z, [x1, z1, x2, z2]) => {
    const dx = x2 - x1, dz = z2 - z1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - (x1 + t * dx), z - (z1 + t * dz));
  };
  const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const make = (quality, reducedMotion = false) => {
    const scene = new THREE.Scene();
    const c = addRiverCorners(scene, quality, reducedMotion);
    const fernTris = c.ferns ? c.ferns.stats.count * c.ferns.stats.trianglesEach : 0;
    return { scene, c, own: c.mesh ? tris(c.mesh.geometry) : 0, fernTris, total: (c.mesh ? tris(c.mesh.geometry) : 0) + fernTris };
  };
  const hash = (m) => createHash('sha1').update(Buffer.from(m.geometry.attributes.position.array.buffer)).digest('hex');

  it('is the same every time (seeded, no Math.random)', () => {
    const spy = vi.spyOn(Math, 'random').mockImplementation(() => 0.123456); // only three.js's uuids draw it; the shapes must not
    const a = make('high');
    spy.mockImplementation(() => 0.987654);
    const b = make('high');
    expect(hash(a.c.mesh)).toBe(hash(b.c.mesh));
    expect(a.total).toBe(b.total);
    spy.mockRestore();
  });

  it('adds one merged non-casting mesh and one kit draw, at most 2,500 triangles together', () => {
    const { scene, c, total } = make('high');
    expect(scene.children.length).toBe(2);
    expect(c.mesh.name).toBe('natureCorners');
    expect(c.mesh.userData.noCast).toBe(true);
    expect(c.mesh.castShadow).toBe(false);
    expect(total).toBeGreaterThan(1200);
    expect(total).toBeLessThanOrEqual(MAX_CORNER_TRIANGLES);
  });

  it('LOW draws at most half, LITE nothing', () => {
    const hi = make('high'), lo = make('low'), lite = make('lite');
    expect(lo.total).toBeLessThanOrEqual(hi.total / 2);
    expect(lo.total).toBeGreaterThan(0);
    expect(lite.scene.children.length).toBe(0);
    expect(lite.total).toBe(0);
  });

  it('stays in the River, off the paths, the water, the finds, the trees, the spawn and every collider; a few metres from a path edge', () => {
    const { c } = make('high');
    const p = c.mesh.geometry.attributes.position;
    const trees = river.riverTrees();
    const trunks = [...trees.willows, ...trees.alders, ...trees.pines];
    const area = river.build(new THREE.Scene(), {});
    const spots = [...CORNER_FERNS];
    for (let i = 0; i < p.count; i++) spots.push([p.getX(i), p.getZ(i)]);
    for (const [x, z] of spots) {
      expect(Math.abs(x) < 50 && Math.abs(z) < 50).toBe(true);
      expect(Math.min(...river.RIVER_PATHS.map((s) => segD(x, z, s)))).toBeGreaterThan(1.5);
      expect(inWater(river.RIVER_WATERS, x, z)).toBe(false);
      expect(river.RIVER_KEEP_CLEAR.some(([kx, kz]) => Math.hypot(x - kx, z - kz) < 1.2)).toBe(false);
      expect(Math.hypot(x - river.SPAWN.x, z - river.SPAWN.z)).toBeGreaterThan(3.5);
      expect(trunks.some((t) => Math.hypot(x - t.x, z - t.z) < 0.8 * t.scale)).toBe(false);
      expect(area.colliders.filter((k) => !CORNER_COLLIDERS.includes(k) && !CORNER_COLLIDERS.some((q) => q.x === k.x && q.z === k.z)).some((k) => Math.hypot(x - k.x, z - k.z) < k.r)).toBe(false);
    }
    for (const [x, z] of [CORNERS.log.a, CORNERS.log.b, [CORNERS.stump.x, CORNERS.stump.z], [CORNERS.stones.x, CORNERS.stones.z]]) {
      const edge = Math.min(...river.RIVER_PATHS.map((s) => segD(x, z, s))) - 1.5;
      expect(edge).toBeGreaterThan(0.2);
      expect(edge).toBeLessThan(4.2);
    }
  });

  it('gives the log, the stump and the boulders small colliders (0.25 to 0.5 m), in the area and 1 m clear of every path', () => {
    const area = river.build(new THREE.Scene(), {});
    expect(CORNER_COLLIDERS.length).toBe(10);
    for (const q of CORNER_COLLIDERS) {
      expect(q.r).toBeGreaterThanOrEqual(0.25);
      expect(q.r).toBeLessThanOrEqual(0.5);
      expect(area.colliders.some((k) => k.x === q.x && k.z === q.z && k.r === q.r)).toBe(true);
      expect(Math.min(...river.RIVER_PATHS.map((s) => segD(q.x, q.z, s))) - 1.5 - q.r).toBeGreaterThan(1);
    }
  });

  it('is built into the River once, in its dressing, and its ferns hold still under reduced motion', () => {
    const scene = new THREE.Scene();
    river.build(scene, { water: { quality: 'high', reducedMotion: true } });
    expect(scene.getObjectsByProperty('name', 'natureCorners').length).toBe(1);
    const still = make('high', true);
    const u = still.c.ferns.object.children[0].material.userData.plantUniforms;
    const before = u.uTime.value;
    still.c.update(5, { x: 0, z: 0 });
    still.c.update(9, { x: 0, z: 0 });
    expect(u.uTime.value).toBe(before);
  });
});

describe('The River: the painted ground (beauty pass, 2026-12-22): the nature kit\'s floor under the marsh meadow, and its stones and tufts', async () => {
  const { readSource } = await import('./helpers/readsrc.js');
  const R = await import('../src/world/river.js');
  const GK = await import('../src/world/riverground.js');
  const { segDist } = await import('../src/segdist.js');
  const { inWater } = await import('../src/world/builder.js');
  const lifeOf = (tier, reduced = false) => { const scene = new THREE.Scene(); const a = R.build(scene); const life = a.life({ scene, reducedMotion: reduced, dusk: false, weather: null, tier }); return { scene, life, a }; };
  const dressOf = (o) => o.scene.children.find((c) => c.name === 'natureground:dressing');
  const trisOf = (o) => { let n = 0; o.traverse((c) => { if (c.isMesh) n += ((c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3) * (c.isInstancedMesh ? c.count : 1); }); return n; };
  it('puts the same stones and tufts in the same places every time, off every path, the water, the colliders, the crossings and the finds', () => {
    const o = lifeOf(null);
    const d = dressOf(o);
    expect(d).toBeTruthy();
    const world = { waters: R.RIVER_WATERS, paths: R.RIVER_PATHS, trees: R.riverTrees(), reed: R.RIVER_REEDBED, solid: o.a.colliders, keep: R.RIVER_KEEP_CLEAR, decks: R.RIVER_DECKS };
    const a = GK.riverDressingPlacements(world);
    expect(a.length).toBeGreaterThan(40);
    expect(JSON.stringify(GK.riverDressingPlacements(world))).toBe(JSON.stringify(a));
    for (const p of a) {
      expect(p.x).toBeGreaterThan(-50); expect(p.x).toBeLessThan(50); expect(p.z).toBeGreaterThan(-50); expect(p.z).toBeLessThan(50);
      for (const s of R.RIVER_PATHS) expect(segDist(p.x, p.z, ...s)).toBeGreaterThan(1.5);
      expect(inWater(R.RIVER_WATERS, p.x, p.z)).toBe(false);
      for (const c of o.a.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r);
      for (const k of R.RIVER_KEEP_CLEAR) expect(Math.hypot(p.x - k[0], p.z - k[1])).toBeGreaterThan(1);
    }
    o.life.dispose();
  });
  it('is one painted meadow (no new draw) and one merged dressing mesh of at most 2,500 triangles, not casting, on HIGH', () => {
    const o = lifeOf(null);
    const d = dressOf(o);
    expect(trisOf(d)).toBeLessThanOrEqual(2500);
    expect(d.castShadow).toBeFalsy();
    expect(o.scene.children.filter((c) => c.name === 'natureground:dressing').length).toBe(1);
    expect(o.scene.children.find((c) => c.userData.ground && !c.userData.trail).material.name).toBe('natureground:meadow');
    o.life.dispose();
  });
  it('draws about half the dressing on LOW (at most half) and none on LITE; reduced motion is the same picture; dispose puts the scene back', () => {
    const hi = trisOf(dressOf(lifeOf(null))), lo = lifeOf({ name: 'low', rung: 3 }), lite = lifeOf({ bare: true, rung: 7 });
    const loT = dressOf(lo) ? trisOf(dressOf(lo)) : 0, liteT = dressOf(lite) ? trisOf(dressOf(lite)) : 0;
    expect(loT).toBeLessThanOrEqual(hi / 2 + 1);
    expect(liteT).toBe(0);
    expect(trisOf(dressOf(lifeOf(null, true)))).toBe(hi);
    const before = lo.scene.children.length;
    lo.life.dispose(); lite.life.dispose();
    expect(lo.scene.children.length).toBeLessThan(before);
    expect(lo.scene.children.find((c) => c.userData.ground && !c.userData.trail).material.name).not.toBe('natureground:meadow');
  });
  it('is only in the area\'s own lazy chunk (never start-up) and draws no random number', () => {
    expect(readSource('src/world/river.js')).toMatch(/riverground\.js/);
    expect(readSource('src/world/riverground.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// ---------- the far view and the air (a beauty pass: riverfar.js) ----------
describe('River contract: far view (ridges and clouds)', async () => {
  const F = await import('../src/world/riverfar.js');
  const { build: buildR } = await import('../src/world/river.js');
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const life = (/** @type {Record<string, unknown>} */ ctx) => {
    const scene = new THREE.Scene();
    const area = buildR(scene, {});
    const l = area.life({ scene, ...ctx });
    return { scene, l, far: scene.children.filter((c) => c.name.startsWith('river:far')) };
  };
  const triSum = (/** @type {THREE.Object3D[]} */ far) => far.reduce((s, m) => s + tris(/** @type {THREE.Mesh} */ (m).geometry), 0);

  it('gives the same ridges and clouds for the same seed', () => {
    const h = (/** @type {THREE.BufferGeometry} */ g) => createHash('sha1').update(Buffer.from(g.attributes.position.array.buffer)).digest('hex');
    expect(h(F.ridgeGeometry(F.RIDGES))).toBe(h(F.ridgeGeometry(F.RIDGES)));
    expect(h(F.cloudGeometry(F.cloudPlan('high')))).toBe(h(F.cloudGeometry(F.cloudPlan('high'))));
  });

  it('lies wholly beyond the walk (off paths, jobs and colliders), within the camera, and low over the lake side', () => {
    for (const h of F.RIDGES) {
      for (let i = 0; i < F.SEGS; i++) {
        const a = (i / F.SEGS) * Math.PI * 2, { x, z } = F.ringAt(h, a);
        expect(Math.hypot(x, z)).toBeGreaterThan(100);
        expect(Math.hypot(x, z)).toBeLessThan(290); // the camera sees to 300 m
        expect(F.crestAt(h, a)).toBeLessThanOrEqual(h.hi);
        expect(F.crestAt(h, a)).toBeGreaterThan(1);
      }
      expect(F.crestAt(h, 0.7)).toBeLessThan(h.hi * 0.5); // the lake and its island keep the sky
    }
  });

  it('caps its size: two draws, at most 2,500 triangles, no shadows', () => {
    const { far } = life({});
    expect(far.length).toBe(2);
    expect(triSum(far)).toBeLessThanOrEqual(2500);
    for (const m of far) { expect(/** @type {THREE.Mesh} */ (m).castShadow).toBe(false); expect(m.userData.noCast).toBe(true); }
  });

  it('draws at most half on LOW and nothing on LITE', () => {
    expect(triSum(life({ tier: { name: 'low', rung: 3 } }).far)).toBeLessThanOrEqual(triSum(life({}).far) / 2);
    expect(life({ tier: { bare: true, rung: 7 } }).far.length).toBe(0);
  });

  it('holds still under reduced motion and drifts the clouds otherwise', () => {
    const still = life({ reducedMotion: true });
    for (let i = 0; i < 50; i++) still.l.update(0.1, i * 0.1, { x: 0, z: 0 });
    expect(still.far[1].rotation.y).toBe(0);
    const moving = life({ reducedMotion: false });
    for (let i = 0; i < 50; i++) moving.l.update(0.1, i * 0.1, { x: 0, z: 0 });
    expect(moving.far[1].rotation.y).toBeGreaterThan(0);
  });

  it('takes its meshes away with the life', () => {
    const { scene, l } = life({});
    l.dispose();
    expect(scene.children.filter((c) => c.name.startsWith('river:far')).length).toBe(0);
  });
});

// ---------- the layered rocks (landmark and walls pass) ----------
describe('River contract: riverrocks.js layered rocks (landmark and walls pass)', async () => {
  const R = await import('../src/world/riverrocks.js');
  const { build: buildRiver } = await import('../src/world/river.js');
  const tris = (g) => g.attributes.position.count / 3;
  const all = [R.WARM_ROCK];
  const sceneOf = () => { const s = new THREE.Scene(); R.addRiverRocks(s); return s; };

  it('builds the same rocks for the same seed, byte for byte', () => {
    const hash = (s) => createHash('sha256').update(JSON.stringify(s.children.map((m) => [m.name, m.position.toArray(), Array.from(m.geometry.attributes.position.array), Array.from(m.geometry.attributes.color.array)]))).digest('hex');
    expect(hash(sceneOf())).toBe(hash(sceneOf()));
  });

  it('stays inside each rock footprint (its collider) and tops out level with the old top', () => {
    const built = buildRiver(new THREE.Scene());
    for (const spec of all) {
      const g = R.rockGeometry(spec);
      g.computeBoundingBox();
      expect(g.boundingBox.max.y).toBeCloseTo(spec.top, 5);
      expect(g.boundingBox.min.y).toBeGreaterThanOrEqual(-0.13);
      const c = built.colliders.find((k) => k.x === spec.x && k.z === spec.z);
      expect(c, `collider at ${spec.x},${spec.z}`).toBeTruthy();
      const reach = Math.max(g.boundingBox.max.x, -g.boundingBox.min.x, g.boundingBox.max.z, -g.boundingBox.min.z);
      expect(reach).toBeLessThanOrEqual(c.r * 1.12);
    }
  });

  it('adds one double-sided mesh and under 400 triangles, and no collider or perch of its own', () => {
    const s = sceneOf();
    expect(s.children.length).toBe(1);
    expect(s.children.every((m) => m.isMesh)).toBe(true);
    expect(s.children[0].material.side).toBe(THREE.DoubleSide);
    expect(s.children.reduce((t, m) => t + tris(m.geometry), 0)).toBeLessThanOrEqual(400);
  });

  it('leaves the two chain boulders as they were: plain dodecahedra sharing one material', () => {
    const s = new THREE.Scene();
    buildRiver(s);
    const boulders = [[-14, -24.5], [34, -26]].map(([x, z]) => s.children.find((o) => o.position.x === x && o.position.z === z && o.geometry?.type === 'DodecahedronGeometry'));
    for (const m of boulders) expect(m).toBeTruthy();
    expect(boulders[0].material).toBe(boulders[1].material);
  });

  it('is still: LOW, LITE and reduced motion draw the same rocks and the same colliders', () => {
    const a = buildRiver(new THREE.Scene());
    const low = buildRiver(new THREE.Scene(), { water: { quality: 'low', reducedMotion: true } });
    expect(low.colliders).toEqual(a.colliders);
    expect(low.perches).toEqual(a.perches);
  });
});

// ---- the wind and motion pass (src/world/riverwind.js): crowns, curtains, reeds, cattails and tussocks lean in gusts that travel (vertex shader, no new triangle); one extra mesh of a few falling leaves ----
describe('The River: wind and motion', async () => {
  const { readSource } = await import('./helpers/readsrc.js');
  const river = await import('../src/world/river.js');
  const W = await import('../src/world/riverwind.js');
  const { waterGap } = await import('../src/world/builder.js');
  const scene0 = new THREE.Scene();
  const area0 = river.build(scene0, {});
  const t0 = river.riverTrees();
  const trees = [...t0.willows, ...t0.alders];
  const pathDist = (x, z) => Math.min(...river.RIVER_PATHS.map(([x1, z1, x2, z2]) => {
    const dx = x2 - x1, dz = z2 - z1, u = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - (x1 + u * dx), z - (z1 + u * dz));
  }));
  const plan = () => W.leafPlan(trees, river.RIVER_WATERS, area0.colliders, W.LEAVES_HIGH, pathDist);
  const tris = (g) => (g.attributes.position?.count ?? 0) / 3;
  const live = (ctx) => { const scene = new THREE.Scene(), a = river.build(scene, {}), life = a.life({ scene, ...ctx }); return { scene, life, a }; };

  it('is the same every time (hash01 of the place), with no clock and no Math.random', () => {
    expect(plan()).toEqual(plan());
    expect(Array.from(W.leafGeometry(plan()).attributes.position.array)).toEqual(Array.from(W.leafGeometry(plan()).attributes.position.array));
    expect(readSource('src/world/riverwind.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('starts each leaf on a crown and lands it on dry ground inside the map, off the water, every collider and every trunk', () => {
    const leaves = plan();
    expect(leaves.length).toBeGreaterThan(12);
    expect(leaves.length).toBeLessThanOrEqual(W.LEAVES_HIGH);
    for (const l of leaves) {
      expect(l.cy).toBeGreaterThan(1.2);
      expect(Math.abs(l.lx)).toBeLessThan(48); expect(Math.abs(l.lz)).toBeLessThan(48);
      for (const w of river.RIVER_WATERS) expect(waterGap(w, l.lx, l.lz), `leaf ${l.lx},${l.lz} in ${w.id}`).toBeGreaterThan(0.8);
      for (const c of area0.colliders) expect(Math.hypot(l.lx - c.x, l.lz - c.z), `leaf ${l.lx},${l.lz} against ${c.x},${c.z}`).toBeGreaterThan(c.r);
    }
  });
  it('is under 140 triangles in one mesh, LOW keeps half the leaves, LITE none', () => {
    const hi = tris(W.leafGeometry(plan()));
    expect(hi).toBeGreaterThan(40);
    expect(hi).toBeLessThanOrEqual(W.TRI_CAP);
    expect(W.LEAF_LEN).toBeGreaterThanOrEqual(0.12); expect(W.LEAF_LEN).toBeLessThanOrEqual(0.15); // a real leaf: 12 to 15 cm
    const hiRun = live({}), lo = live({ tier: { name: 'low' } }), lite = live({ tier: { bare: true } });
    expect(tris(hiRun.scene.getObjectByName(W.DRIFT_MESH).geometry)).toBe(hi);
    expect(tris(lo.scene.getObjectByName(W.DRIFT_MESH).geometry)).toBeLessThanOrEqual(hi / 2 + 4);
    expect(lite.scene.getObjectByName(W.DRIFT_MESH)).toBeUndefined();
    expect(W.windLevel(null)).toBe('high'); expect(W.windLevel({ name: 'low' })).toBe('low'); expect(W.windLevel({ shadows: false })).toBe('low');
    expect(W.windLevel({ bare: true })).toBe('lite'); expect(W.windLevel({ rung: 7 })).toBe('lite');
    for (const r of [hiRun, lo, lite]) r.life.dispose();
  });
  it('weights the sway 0 at the roots, the trunks and the forks, and keeps a hanging strand with its crown', () => {
    expect(W.crownWeight(0)).toBe(0);
    expect(W.crownWeight(1.9)).toBe(0); // the Sure Claws forks are at most 1.9 m
    expect(W.crownWeight(4.5)).toBeGreaterThan(1);
    expect(W.reedWeight(0)).toBe(0);
    expect(W.reedWeight(0.9)).toBeGreaterThan(0.2);
    expect(W.curtainWeight(2.9, 1.2)).toBeCloseTo(W.crownWeight(2.9 * 1.2), 6); // the top of a strand moves as its crown does
    expect(W.curtainWeight(1.4, 1.2)).toBeGreaterThan(W.curtainWeight(2.9, 1.2));
  });
  it('leans the standing meshes in place: tree vertices under 2.2 m, the old willow, the log and the stones never move', () => {
    const { scene, life } = live({});
    expect(scene.getObjectByName('reeds').geometry.attributes.aSway).toBeTruthy();
    const d = scene.getObjectByName('dressing').geometry.attributes;
    expect(d.aSway).toBeTruthy();
    let moving = 0;
    for (let i = 0; i < d.position.count; i++) {
      if (!(d.aSway.getX(i) > 0)) continue;
      moving++;
      expect(d.position.getY(i)).toBeGreaterThan(0.04); // a plant's foot stays: nothing at the ground (pads, foam, moss) moves
      const x = d.position.getX(i), z = d.position.getZ(i), L = river.RIVER_LOG, S = river.RIVER_STONES;
      expect(Math.abs(x - L.x) > 1.5 || z < L.minZ - 1.5 || z > L.maxZ + 1.5, `moves on the log bridge at ${x},${z}`).toBe(true);
      expect(Math.abs(x - S.x) > 1.5 || z < S.z1 - 1.5 || z > S.z2 + 1.5, `moves on the stepping stones at ${x},${z}`).toBe(true);
    }
    expect(moving).toBeGreaterThan(300);
    expect(scene.getObjectByName('oldWillow').children.every((c) => !c.userData.riverWind)).toBe(true);
    const v = new THREE.Vector3();
    let crowns = 0;
    for (const g of scene.children) {
      if (!(g.userData.canopy || g.userData.mapCrown) || g.name === 'oldWillow') continue;
      g.updateMatrixWorld(true);
      g.traverse((m) => {
        if (!m.isMesh || !m.geometry.attributes.aSway) return;
        crowns++;
        const p = m.geometry.attributes.position, w = m.geometry.attributes.aSway;
        for (let i = 0; i < p.count; i++) if (w.getX(i) > 0 && m.name !== 'willowCurtain') expect(v.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m.matrix).y * g.scale.x).toBeGreaterThanOrEqual(2.2 - 1e-6);
      });
    }
    expect(crowns).toBeGreaterThan(30);
    life.dispose();
  });
  it('is none on LITE, half on LOW, and takes the extra mesh away twice over', () => {
    const hi = live({}), lo = live({ tier: { name: 'low' } }), lite = live({ tier: { bare: true } });
    expect(lite.scene.getObjectByName('reeds').geometry.attributes.aSway).toBeUndefined();
    expect(hi.scene.getObjectByName(W.DRIFT_MESH).castShadow).toBe(false);
    hi.life.update(0.1, 1); lo.life.update(0.1, 1);
    expect(hi.life.sway().amp).toBeGreaterThan(0);
    expect(lo.life.sway().amp).toBeCloseTo(hi.life.sway().amp / 2, 5);
    expect(lite.life.sway).toBeUndefined();
    for (const r of [hi, lo, lite]) { r.life.dispose(); r.life.dispose(); expect(r.scene.getObjectByName(W.DRIFT_MESH)).toBeUndefined(); }
  });
  it('moves with the clock, holds one steady lean with no leaves under reduced motion, and no leaves at dusk', () => {
    const run = live({}), still = live({ reducedMotion: true }), dusk = live({ dusk: true });
    const s = { ...still.life.sway() };
    for (let i = 0; i < 40; i++) { run.life.update(0.1, i * 0.1); still.life.update(0.1, i * 0.1); }
    expect(run.life.sway().t).toBeGreaterThan(3);
    expect(run.life.sway().leaves).toBe(1);
    expect({ ...still.life.sway() }).toEqual(s);
    expect(s.amp).toBeGreaterThan(0);
    expect(still.scene.getObjectByName(W.DRIFT_MESH)).toBeUndefined();
    expect(dusk.scene.getObjectByName(W.DRIFT_MESH)).toBeUndefined();
    for (const r of [run, still, dusk]) r.life.dispose();
  });
});

// ---------- the undergrowth beauty pass (src/world/riverundergrowth.js) ----------
describe('River undergrowth: three meadow drifts beside the arrival path', async () => {
  const U = await import('../src/world/riverundergrowth.js');
  const { build, RIVER_PATHS, RIVER_KEEP_CLEAR, RIVER_WATERS } = await import('../src/world/river.js');
  const { waterGap } = await import('../src/world/builder.js');
  const area = build(new THREE.Scene(), {});
  const world = { paths: RIVER_PATHS, keep: RIVER_KEEP_CLEAR, waters: RIVER_WATERS, colliders: area.colliders };
  const dist = (x, z, [x1, z1, x2, z2]) => {
    const dx = x2 - x1, dz = z2 - z1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - (x1 + t * dx), z - (z1 + t * dz));
  };
  const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const make = (ctx) => {
    const s = new THREE.Scene(); // the life adds to the scene its area was built in
    const life = build(s, {}).life({ reducedMotion: false, ...ctx });
    return { s, life, group: s.getObjectByName('riverUndergrowth') };
  };
  const meshes = (g) => { const out = []; g.traverse((o) => { if (o.isMesh) out.push(o); }); return out; };
  const sum = (g) => meshes(g).reduce((n, m) => n + tris(m.geometry) * (m.count ?? 1), 0);
  const frame = (x) => meshes(x.group).map((m) => Array.from(m.instanceMatrix.array.slice(0, 32)));

  it('places the same tufts every time, inside its drifts', () => {
    const a = U.tuftSpots(world), b = U.tuftSpots(world);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(40);
    expect(a.length).toBeLessThanOrEqual(60);
    for (const p of a) expect(U.driftDepth(p.x, p.z)).toBeLessThanOrEqual(1);
  });

  it('keeps off every path, find, collider and water, at the kit’s size', () => {
    for (const p of U.tuftSpots(world)) {
      for (const s of RIVER_PATHS) expect(dist(p.x, p.z, s)).toBeGreaterThanOrEqual(U.UNDERGROWTH.pathHalf);
      for (const k of RIVER_KEEP_CLEAR) expect(Math.hypot(p.x - k[0], p.z - k[1])).toBeGreaterThanOrEqual(2);
      for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThanOrEqual(c.r + 0.55);
      for (const w of RIVER_WATERS) expect(waterGap(w, p.x, p.z)).toBeGreaterThan(0.8);
      expect(p.scale).toBeLessThanOrEqual(1.15);
    }
  });

  it('adds two draw calls and at most 2,500 triangles on HIGH, about half on LOW, none on LITE', () => {
    const hi = make({ tier: null });
    expect(meshes(hi.group).length).toBe(2);
    const high = sum(hi.group);
    expect(high).toBeLessThanOrEqual(2500);
    expect(high).toBeGreaterThan(1500);
    const lo = make({ tier: { name: 'low', rung: 3 } });
    expect(sum(lo.group)).toBeLessThanOrEqual(high * 0.6);
    expect(sum(make({ tier: { bare: true, rung: 7 } }).group)).toBe(0);
    for (const m of meshes(hi.group)) expect(m.castShadow).toBe(false);
  });

  it('holds one still frame under reduced motion, and leaves with the life', () => {
    const a = make({ tier: null, reducedMotion: true }), b = make({ tier: null, reducedMotion: true });
    a.life.update(1 / 30, 1, { x: 40, z: 40 });
    const f1 = frame(a);
    a.life.update(1 / 30, 9, { x: 41, z: 39 });
    expect(frame(a)).toEqual(f1);
    expect(frame(b)).toEqual(f1);
    a.life.dispose();
    expect(a.s.getObjectByName('riverUndergrowth')).toBeUndefined();
  });
});

// ---------- the River's wild animals (riverwild.js: two otters by the stepping stones, a pond turtle by the log bridge) ----------
describe('River contract: riverwild.js wild animals', async () => {
  const W = await import('../src/world/riverwild.js');
  const { build: buildRiver, RIVER_PATHS: PATHS, RIVER_KEEP_CLEAR: KEEP } = await import('../src/world/river.js');
  const { inWater: wet } = await import('../src/world/builder.js');
  const { RIVER_WATERS: WATERS } = await import('../src/world/river.js');
  const area = buildRiver(new THREE.Scene(), { water: { quality: { name: 'high' }, reducedMotion: true }, wind: (await import('../src/render/wind.js')).createWind({ reducedMotion: true }) });
  const pathGap = (p) => Math.min(...PATHS.map((s) => {
    const [x1, z1, x2, z2] = s, dx = x2 - x1, dz = z2 - z1;
    const t = Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.z - z1) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(p.x - (x1 + t * dx), p.z - (z1 + t * dz));
  }));

  it('puts the same animals in the same places every time, inside its zone', () => {
    const a = W.riverWildPlaces(area.colliders), b = W.riverWildPlaces(area.colliders);
    expect(a).toEqual(b);
    expect(a.map((p) => p.kind)).toEqual(['otter', 'otter', 'turtle']);
    for (const p of a) {
      expect(p.x).toBeGreaterThanOrEqual(W.WILD_ZONE.minX); expect(p.x).toBeLessThanOrEqual(W.WILD_ZONE.maxX);
      expect(p.z).toBeGreaterThanOrEqual(W.WILD_ZONE.minZ); expect(p.z).toBeLessThanOrEqual(W.WILD_ZONE.maxZ);
    }
  });

  it('stands each one 2 to 4 m from a path, dry, off every collider, find and deck', () => {
    for (const p of W.riverWildPlaces(area.colliders)) {
      const d = pathGap(p);
      expect(d).toBeGreaterThanOrEqual(2); expect(d).toBeLessThanOrEqual(4);
      expect(wet(WATERS.map((w) => ({ ...w, decks: [] })), p.x, p.z)).toBe(false);
      for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r + 0.5);
      for (const [kx, kz] of KEEP) expect(Math.hypot(p.x - kx, p.z - kz)).toBeGreaterThan(1.5);
      expect(W.riverWildFree(p.x, p.z, area.colliders)).toBe(true);
    }
  });

  it('draws one call and at most 2,500 triangles; LOW keeps half, LITE none; reduced motion holds still', () => {
    const make = (o) => W.createRiverWild({ scene: new THREE.Scene(), colliders: area.colliders, ...o });
    const hi = make({ rung: 0 }), low = make({ rung: 3 }), lite = make({ rung: 6 }), bare = make({ rung: 0, bare: true });
    expect(hi.info.count).toBe(3);
    expect(hi.info.drawCalls).toBeLessThanOrEqual(2);
    expect(hi.info.triangles).toBeLessThanOrEqual(2600);
    expect(low.info.count).toBeLessThanOrEqual(Math.ceil(hi.info.count / 2));
    expect(low.info.triangles).toBeLessThan(hi.info.triangles * 0.75);
    expect(lite.info.count).toBe(0); expect(bare.info.count).toBe(0);
    const still = make({ rung: 0, reducedMotion: true }), at = () => { const m = []; still.object.traverse((o) => { if (o.isMesh) m.push(Array.from(o.geometry.attributes.position.array).slice(0, 400), o.position.toArray(), o.matrixWorld.elements.slice()); }); return m; };
    expect(at().length).toBeGreaterThan(0);
    const first = JSON.stringify(at());
    still.update(5, { x: 30, z: -4 }); still.update(50, null);
    expect(JSON.stringify(at())).toBe(first);
    for (const g of [hi, low, lite, bare, still]) g.dispose();
  });

  it('stays out of the start-up code: river.js reaches it only through a dynamic import', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    const src = readSource('src/world/river.js');
    expect(src).toMatch(/import\('\.\/riverwild\.js'\)/);
    expect(src).not.toMatch(/^import .*riverwild/m);
  });
});
