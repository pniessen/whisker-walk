// The Moor: the one contract for the Moor dressing (src/world/moordress.js). Test diet step 5 (docs/test-diet.md): replaces test/moordress.test.js. New passes add rows here, not a new file. MOR-3 (cairns, stone ring) from main is the last block.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { createHash } from 'node:crypto';
import { stubCanvasDocument } from './helpers/canvas.js';

// The Moor's dressing (polish-rivermoor Task 4): a rolling ground tint, two
// sheep paths, clitter round the tors, scattered boulders, a rocky lake shore,
// wind-bent moor grass and far tors past the bounds. All of it is looks only:
// nothing here may move gameplay data, stand on a path or a find, or stand
// taller than its class. The rules below are restated as plain distances.

stubCanvasDocument();

const moor = await import('../src/world/moor.js');
const D = await import('../src/world/moordress.js');
const { waterGap } = await import('../src/world/builder.js');
const { DISCS } = await import('../src/rivalclans.js');
const { WIND_DIR } = await import('../src/render/grass.js');
const { shadeProps } = await import('../src/world/moorshade.js');
const { GRASS_HOOKS } = moor;
const { castsFromBox, isTransparentMat } = await import('../src/render/rig.js');

const {
  build, SPAWN, MOOR_WATERS, MOOR_PATHS, MOOR_TRAIL, MOOR_GORGE_TRAIL, MOOR_KEEP_CLEAR, MOOR_DECKS,
  MOOR_LAKE, MOOR_RIVER_MOUTH, HIGH_TOR, MOOR_CHAIN_ROCKS, TORS, moorTrunks, moorReeds,
} = moor;
const { SHEEP_PATHS, FAR_TORS, moorClitter, moorBoulders, moorGrass, moorShoreStones, moorGroundTint } = D;

const segDist = (x, z, [x1, z1, x2, z2]) => {
  const dx = x2 - x1, dz = z2 - z1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - (x1 + t * dx), z - (z1 + t * dz));
};
const rectDist = (d, x, z) => Math.hypot(Math.max(d.minX - x, 0, x - d.maxX), Math.max(d.minZ - z, 0, z - d.maxZ));
const OPEN = MOOR_WATERS.map((w) => ({ ...w, decks: [] }));
const waterDist = (x, z) => Math.min(...OPEN.map((w) => waterGap(w, x, z)));
const inBounds = (x, z) => x >= -50 && x <= 50 && z >= -50 && z <= 50;
const triCount = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
const cm = (v) => Math.round(v * 100) / 100 === v;
const TRAILS = [...MOOR_TRAIL, ...MOOR_GORGE_TRAIL];
// The four scenery tors, the High Tor's pillar and the two chain boulders.
const ROCKS = [...TORS, HIGH_TOR, ...MOOR_CHAIN_ROCKS];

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
  boulder: { water: 1.0, deck: 3, path: 2.0, trail: 1.8, clear: 2.5, spawn: 5, tor: 0.8, trunk: 1.2, camp: 1 },
  grass: { water: 0.4, deck: 2, path: 1.9, trail: 1.4, clear: 1.5, spawn: 3, tor: 0.2, trunk: 0.6, camp: 0 },
};

function expectClear(list, rule, what) {
  for (const p of list) {
    const at = `${what} ${p.x},${p.z}`;
    expect(inBounds(p.x, p.z), at).toBe(true);
    expect(cm(p.x) && cm(p.z), at).toBe(true);
    expect(waterDist(p.x, p.z), at).toBeGreaterThanOrEqual(rule.water);
    for (const d of MOOR_DECKS) expect(rectDist(d, p.x, p.z), at).toBeGreaterThanOrEqual(rule.deck);
    for (const s of MOOR_PATHS) expect(segDist(p.x, p.z, s), at).toBeGreaterThanOrEqual(rule.path);
    for (const s of TRAILS) expect(segDist(p.x, p.z, s), at).toBeGreaterThanOrEqual(rule.trail);
    for (const [cx, cz] of MOOR_KEEP_CLEAR) expect(Math.hypot(p.x - cx, p.z - cz), at).toBeGreaterThanOrEqual(rule.clear);
    expect(Math.hypot(p.x - SPAWN.x, p.z - SPAWN.z), at).toBeGreaterThanOrEqual(rule.spawn);
    for (const t of ROCKS) expect(Math.hypot(p.x - t.x, p.z - t.z), at).toBeGreaterThanOrEqual(t.r + rule.tor);
    for (const t of moorTrunks()) expect(Math.hypot(p.x - t.x, p.z - t.z), at).toBeGreaterThanOrEqual(rule.trunk * t.scale);
    const disc = DISCS.moor;
    expect(Math.hypot(p.x - disc.cx, p.z - disc.cz), at).toBeGreaterThanOrEqual(disc.r + rule.camp);
  }
}

const GAMEPLAY = (area) => JSON.stringify({
  colliders: area.colliders, perches: area.perches, spawn: area.spawn, bounds: area.bounds,
  waters: area.waters, pois: area.pois, collectibles: area.collectibles, scenics: area.scenics,
  critterSpawns: area.critterSpawns, puddles: area.puddles, boxes: area.boxes, moments: area.moments,
});

const scene = new THREE.Scene();
const area = build(scene);

describe('the Moor dressing', () => {
  it('gameplay data is byte-identical', () => {
    expect(createHash('sha256').update(GAMEPLAY(area)).digest('hex'))
      .toBe('f7f0bd41dcd7c7e0476f14e7324e84d5b6e032b0e334df4a4fa2167703fdd9f6');
  });

  it('the exported records are the ones the Moor is built from', () => {
    const decks = MOOR_WATERS.flatMap((w) => w.decks ?? []);
    expect(MOOR_DECKS).toHaveLength(decks.length);
    for (const d of decks) expect(MOOR_DECKS).toContain(d);
    expect(MOOR_LAKE).toBe(MOOR_WATERS.find((w) => w.id === 'lake'));
    expect(MOOR_RIVER_MOUTH).toBe(MOOR_WATERS.find((w) => w.id === 'river-mouth'));
    expect(scene.getObjectByName('highTor').position.x).toBe(HIGH_TOR.x);
    expect(MOOR_CHAIN_ROCKS.find((r) => r.name === 'highTorRock')).toBeTruthy();
  });

  it('boulders lie in small groups, clear of paths, finds, decks, spawn, tors, trunks and the camp', () => {
    const list = moorBoulders();
    expect(list.length).toBeGreaterThanOrEqual(15);
    expect(list.length).toBeLessThanOrEqual(30);
    expectClear(list, RULES.boulder, 'boulder');
    for (const p of list) {
      const mates = list.filter((q) => q !== p && Math.hypot(q.x - p.x, q.z - p.z) < 1.8).length;
      expect(mates, `${p.x},${p.z}`).toBeGreaterThanOrEqual(1);
      expect(p.h).toBeLessThanOrEqual(0.35);
      expect(p.r).toBeGreaterThanOrEqual(0.2);
      expect(p.r).toBeLessThanOrEqual(0.7);
    }
  });

  it('moor grass keeps off paths, finds, decks, spawn, tors, trunks and the camp', () => {
    const list = moorGrass();
    expect(list.length).toBeGreaterThan(300);
    expect(list.length).toBeLessThanOrEqual(450);
    expectClear(list, RULES.grass, 'grass');
    for (const g of list) {
      expect(g.h).toBeGreaterThanOrEqual(0.25);
      expect(g.h).toBeLessThanOrEqual(0.5);
      expect(['straw', 'olive', 'rust']).toContain(g.tone);
    }
  });

  it('clitter rings each tor and the High Tor, off every path and trail', () => {
    const list = moorClitter();
    const tors = [...TORS, HIGH_TOR];
    const per = tors.map(() => 0);
    for (const c of list) {
      const at = `${c.x},${c.z}`;
      expect(cm(c.x) && cm(c.z), at).toBe(true);
      const i = tors.reduce((best, t, k) => (Math.hypot(c.x - t.x, c.z - t.z) < Math.hypot(c.x - tors[best].x, c.z - tors[best].z) ? k : best), 0);
      const t = tors[i];
      per[i]++;
      const d = Math.hypot(c.x - t.x, c.z - t.z);
      expect(d, at).toBeGreaterThanOrEqual(t.r * 0.7 - 1e-6);
      expect(d, at).toBeLessThanOrEqual(t.r * 1.05 + 1e-6);
      expect(c.r).toBeGreaterThanOrEqual(0.18);
      expect(c.r).toBeLessThanOrEqual(0.45);
      expect(c.h).toBeLessThanOrEqual(0.35);
      for (const s of MOOR_PATHS) expect(segDist(c.x, c.z, s) - 1.5, at).toBeGreaterThanOrEqual(1.2);
      for (const s of TRAILS) expect(segDist(c.x, c.z, s) - 1, at).toBeGreaterThanOrEqual(1.2);
      // the High Tor's chain boulder stays free to hop onto
      for (const r of MOOR_CHAIN_ROCKS) expect(Math.hypot(c.x - r.x, c.z - r.z), at).toBeGreaterThanOrEqual(1.2);
      expect(waterDist(c.x, c.z), at).toBeGreaterThanOrEqual(1);
      // every find, but the High Tor's own perch and golden mouse on its pillar
      for (const [px, pz] of MOOR_KEEP_CLEAR) {
        if (Math.hypot(px - HIGH_TOR.x, pz - HIGH_TOR.z) <= HIGH_TOR.r) continue;
        expect(Math.hypot(c.x - px, c.z - pz), at).toBeGreaterThanOrEqual(1.5);
      }
      for (const d of MOOR_DECKS) expect(rectDist(d, c.x, c.z), at).toBeGreaterThanOrEqual(3);
      expect(Math.hypot(c.x - DISCS.moor.cx, c.z - DISCS.moor.cz), at).toBeGreaterThanOrEqual(DISCS.moor.r + 1);
      expect(Math.hypot(c.x - SPAWN.x, c.z - SPAWN.z), at).toBeGreaterThanOrEqual(5);
    }
    for (const n of per) {
      expect(n).toBeGreaterThanOrEqual(6);
      expect(n).toBeLessThanOrEqual(9);
    }
  });

  it('shore stones straddle the lake waterline, never in the river mouth, off the reeds', () => {
    const list = moorShoreStones();
    expect(list.length).toBeGreaterThanOrEqual(50);
    expect(list.length).toBeLessThanOrEqual(70);
    const reeds = moorReeds();
    for (const s of list) {
      const at = `${s.x},${s.z}`;
      expect(cm(s.x) && cm(s.z), at).toBe(true);
      expect(inBounds(s.x, s.z), at).toBe(true);
      expect(Math.abs(waterGap(MOOR_LAKE, s.x, s.z)), at).toBeLessThanOrEqual(0.7);
      expect(waterGap(MOOR_RIVER_MOUTH, s.x, s.z), at).toBeGreaterThanOrEqual(0.4);
      for (const r of reeds) expect(Math.hypot(s.x - r.x, s.z - r.z), at).toBeGreaterThanOrEqual(1.0);
      for (const d of MOOR_DECKS) expect(rectDist(d, s.x, s.z), at).toBeGreaterThanOrEqual(1.5);
      expect(s.h).toBeLessThanOrEqual(0.22);
    }
  });

  it('far tors stand outside the bounds, off every water', () => {
    expect(FAR_TORS).toHaveLength(5);
    for (const t of FAR_TORS) {
      const at = `${t.x},${t.z}`;
      const out = Math.max(Math.abs(t.x), Math.abs(t.z));
      expect(out, at).toBeGreaterThanOrEqual(52.5);
      expect(out, at).toBeLessThanOrEqual(55);
      expect(out - t.r, at).toBeGreaterThan(50);
      expect(t.h).toBeGreaterThanOrEqual(2.5);
      expect(t.h).toBeLessThanOrEqual(4);
      expect(t.r).toBeGreaterThanOrEqual(1.8);
      expect(t.r).toBeLessThanOrEqual(2.6);
      expect(waterDist(t.x, t.z), at).toBeGreaterThanOrEqual(t.r + 2);
    }
  });

  it('the sheep paths wind through the bounds, 2 m off every water', () => {
    expect(SHEEP_PATHS).toHaveLength(2);
    const lines = D.sheepPathLines();
    expect(lines).toHaveLength(2);
    lines.forEach((pts, i) => {
      expect(pts[0]).toEqual(SHEEP_PATHS[i][0]);
      expect(pts[pts.length - 1]).toEqual(SHEEP_PATHS[i][SHEEP_PATHS[i].length - 1]);
      for (const [x, z] of pts) {
        expect(inBounds(x, z), `${x},${z}`).toBe(true);
        expect(waterDist(x, z), `${x},${z}`).toBeGreaterThanOrEqual(2);
      }
    });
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
    // beauty-moor (moorbeauty.js folded in): 5,500 -> 6,250 (measured 6,162)
    expect(triCount(dress.geometry) + triCount(paint.geometry)).toBeLessThanOrEqual(6250);
    const p = paint.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) expect(p.getY(i)).toBe(Math.fround(0.005));
    expect(dress.material.side).toBe(THREE.DoubleSide);
    // its own key, with the cloud shade's added after it (build() is on the high tier here; moorshade.js)
    expect(dress.material.customProgramCacheKey()).toBe('dressing-both-sides-v1|moor-cloud-shade');
    const stats = budgetStats(scene);
    // polish-brambles: the camp's bramble mounds and thorned canes cost 2,820
    // more triangles (+3,000); +900 for polish-canopies' oak, birch and round crowns
    // +500 for polish-pines2's tiered pines (+319) and polish-camps5's Highrock (+174)
    // polish-bushes: the 3 hidden-mouse bushes wear leaf cards (+506)
    // beauty-moor: +750 (64,120 -> 64,870)
    expect(stats.triangles).toBeLessThanOrEqual(66400); // ground texture pass (moorground.js): +1,950 stones, tufts and pebbles, less the flat sheep-track and shingle ribbons now painted into the floor: 64,890 -> 66,304
    expect(stats.meshes).toBe(85 + 2 + 1 + 1); // +1 (ground texture): the one merged mesh of stones, tufts and pebbles. +1: polish-paths' one pathTrail mesh (the hidden path strips were already counted)
    expect(stats.casters).toBe(48);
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

  it('nothing in the bounds stands taller than its class', () => {
    const pos = scene.getObjectByName('dressing').geometry.attributes.position;
    const grass = moorGrass();
    let rockVerts = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (!inBounds(x, z)) continue;
      const at = `${x},${y},${z}`;
      // grass at most 0.45 m, the constraints' low-prop ceiling
      expect(y, at).toBeLessThanOrEqual(0.45);
      const nearGrass = grass.some((g) => Math.hypot(g.x - x, g.z - z) < 0.6);
      if (!nearGrass) {
        rockVerts++;
        expect(y, at).toBeLessThanOrEqual(0.35);
      }
    }
    expect(rockVerts).toBeGreaterThan(100);
  }, 120_000);

  it('the grass leans along the wind', () => {
    expect(D.MOOR_WIND).toEqual(WIND_DIR);
  });

  it('the ground is tinted: lighter crests, darker hollows, greener by the water', () => {
    const all = [];
    for (let x = -48; x <= 48; x += 4) for (let z = -48; z <= 48; z += 4) all.push(moorGroundTint(x, z));
    for (const m of all) for (const v of m) {
      // 0.45 since polish-moorlook: a peaty hollow's blue goes to ~0.48
      expect(v).toBeGreaterThan(0.45);
      expect(v).toBeLessThan(1.25);
    }
    const g = all.map((m) => m[1]);
    expect(Math.max(...g) - Math.min(...g)).toBeGreaterThan(0.12);
    const ground = scene.children.find((c) => c.userData.ground);
    const col = ground.geometry.attributes.color;
    const seen = new Set();
    for (let i = 0; i < col.count; i += 37) seen.add(col.getX(i).toFixed(2));
    expect(seen.size).toBeGreaterThan(5);
  });

  // MOR-2: cloud shadows are a patch on the ground's own material (moorshade.js)
  describe('cloud shadows (MOR-2)', () => {
    const counts = (s) => {
      let meshes = 0, tris = 0;
      s.traverse((o) => {
        if (!o.isMesh || o.name === 'natureground:dressing') return; // (the ground texture's stones and tufts are tiered on purpose, moorground.js: a low-tier moor draws half of them)
        meshes++;
        const g = o.geometry;
        tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
      });
      return { meshes, tris, children: s.children.length };
    };
    const built = (water) => { const s = new THREE.Scene(); const a = build(s, { water }); return { s, a, g: s.children.find((c) => c.userData.ground) }; };

    it('adds no mesh, no draw and no triangle: a high-tier moor counts the same as a low-tier one', () => {
      const hi = built({ quality: 'high' });
      const lo = built({ quality: 'low' });
      expect(counts(hi.s)).toEqual(counts(lo.s));
      expect(hi.g.userData.cloudShade).toBeTruthy();
    });

    it('is absent on the low tier', () => {
      const lo = built({ quality: 'low' });
      expect(lo.g.userData.cloudShade).toBeUndefined();
      expect(lo.g.material.onBeforeCompile.toString()).not.toContain('uShade');
    });

    it('drifts along the wind with the lake clock, and stands still, fainter, under reduced motion', () => {
      const hi = built({ quality: 'high' });
      const u = hi.g.userData.cloudShade;
      expect(u.x).toBe(0);
      hi.a.waterFx[0].update(10);
      expect(u.x).toBeCloseTo(10 * 1.7, 5); // a shadow crosses ~100 m in about a minute
      hi.a.waterFx[0].update(5);
      expect(u.x).toBeCloseTo(15 * 1.7, 5);
      const still = built({ quality: 'high', reducedMotion: true });
      const v = still.g.userData.cloudShade;
      still.a.waterFx[0].update(30);
      expect(v.x).toBe(0);
      expect(v.z).toBeLessThan(u.z);
      expect(v.z).toBeGreaterThan(0);
    });

    it('is a function of time and a seed only: two builds agree', () => {
      const a = built({ quality: 'high' });
      const b = built({ quality: 'high' });
      for (const x of [a, b]) x.a.waterFx[0].update(12.5);
      expect(a.g.userData.cloudShade.toArray()).toEqual(b.g.userData.cloudShade.toArray());
    });

    it('keeps the patch on the clone dusk and rain put on the ground', () => {
      const { g } = built({ quality: 'high' });
      const c = g.material.clone();
      const shader = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>' };
      c.onBeforeCompile(shader, {});
      expect(shader.uniforms.uShade).toBeTruthy();
      expect(shader.fragmentShader).toContain('uShade');
    });

    // the cloud shadows you can see: deep enough to read, and nothing glows inside one
    const wears = (m) => m.onBeforeCompile.toString().includes('uShade');

    it('is deep enough to see at a glance, and gentle at dusk', () => {
      const { g } = built({ quality: 'high' });
      expect(g.userData.cloudShade.z).toBeGreaterThanOrEqual(0.35);
      expect(g.userData.cloudShade.z).toBeLessThanOrEqual(0.45);
      const shader = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>' };
      g.material.onBeforeCompile(shader, {});
      expect(shader.fragmentShader).toContain('directionalLights[0]'); // the sun's own light tells day from dusk
    });

    it('darkens the heather, gorse, rocks and tors with the same field as the ground', () => {
      const { s, g } = built({ quality: 'high' });
      const bed = (name) => s.children.find((c) => c.name === name);
      for (const n of ['heather', 'gorse']) for (const part of bed(n).children) expect(wears(part.material)).toBe(true);
      for (const n of ['highTor', 'tor-0', 'dressing', 'chain-boulder-1']) {
        const o = bed(n);
        if (o) expect(wears(o.material)).toBe(true);
      }
      expect(s.children.some((c) => c.geometry?.type === 'DodecahedronGeometry' && wears(c.material))).toBe(true);
      expect(g.userData.cloudShadeUniform).toBeTruthy();
      const lo = built({ quality: 'low' });
      expect(wears(lo.s.children.find((c) => c.name === 'heather').children[0].material)).toBe(false);
    });

    it('darkens the grass blades through the area hook, and not off the Moor', () => {
      expect(typeof GRASS_HOOKS.shade).toBe('function');
      built({ quality: 'high' });
      const blade = new THREE.MeshStandardMaterial();
      GRASS_HOOKS.shade(blade);
      expect(wears(blade)).toBe(true);
      built({ quality: 'low' }); // no shade on the low tier: the hook does nothing
      const bare = new THREE.MeshStandardMaterial();
      GRASS_HOOKS.shade(bare);
      expect(wears(bare)).toBe(false);
    });

    it('patches a material shared by two things once', () => {
      const { s } = built({ quality: 'high' });
      const m = s.children.find((c) => c.name === 'highTor').material;
      const first = m.onBeforeCompile;
      shadeProps(s.children.find((c) => c.name === 'highTor'), s.children.find((c) => c.userData.ground));
      expect(m.onBeforeCompile).toBe(first);
    });
  });
});

// ---------- MOR-3: waymark cairns and a ring of low standing stones (2026-12-09) ----------
// [what, count, min distance from the paths/trails/water, max height m]
const ROWS = [
  ['cairns', 3, 2.2],
  ['ring', 1, 3.5],
];

describe('Moor beauty: MOR-3 cairns and stone ring', () => {
  let a, b;
  beforeAll(() => {
    a = D.addMoorDressing(new THREE.Scene());
    b = D.addMoorDressing(new THREE.Scene());
  }, 120_000);

  it.each(ROWS)('%s: the count, and clear of paths, trails, water, decks, the spawn and the tors', (name, count, gap) => {
    expect(a[name]).toHaveLength(count);
    for (const p of a[name]) {
      for (const s of MOOR_PATHS) {
        const [x1, z1, x2, z2] = s;
        const t = Math.max(0, Math.min(1, ((p.x - x1) * (x2 - x1) + (p.z - z1) * (z2 - z1)) / ((x2 - x1) ** 2 + (z2 - z1) ** 2)));
        expect(Math.hypot(p.x - x1 - t * (x2 - x1), p.z - z1 - t * (z2 - z1)), name).toBeGreaterThan(gap);
      }
      expect(D.fitsMoor(p.x, p.z, { water: 1, deck: 2, path: 1.9, trail: 1.4, clear: 1.5, spawn: 5, tor: 0.3, trunk: 0.6, camp: 0 }), `${name} ${p.x},${p.z}`).toBe(true);
      for (const [px, pz] of MOOR_KEEP_CLEAR) expect(Math.hypot(p.x - px, p.z - pz)).toBeGreaterThan(1.5);
      expect(MOOR_WATERS.every((w) => waterGap({ ...w, decks: [] }, p.x, p.z) > 1)).toBe(true);
      expect(MOOR_DECKS.length).toBeGreaterThan(0);
      expect(Math.hypot(p.x - SPAWN.x, p.z - SPAWN.z)).toBeGreaterThan(5);
      for (const t of [...TORS, HIGH_TOR]) expect(Math.hypot(p.x - t.x, p.z - t.z)).toBeGreaterThan(t.r);
    }
  });

  it('the same seed gives the same cairns, ring and meshes', () => {
    expect(b.cairns).toEqual(a.cairns);
    expect(b.ring).toEqual(a.ring);
    expect(Array.from(b.dressing.geometry.attributes.position.array)).toEqual(Array.from(a.dressing.geometry.attributes.position.array));
  });

  it('adds no mesh: still the two noCast meshes, under the triangle ceiling', () => {
    expect(a.dressing.userData.noCast).toBe(true);
    expect(a.paint.userData.noCast).toBe(true);
    expect(triCount(a.dressing.geometry) + triCount(a.paint.geometry)).toBeLessThanOrEqual(6250);
  });
});

// ---------- big plants (the Moor beauty pass: every thorn and border pine is a nature-kit tree, plus the groves by the way in) ----------
describe('big plants: the kit hawthorns and pines', () => {
  const P = () => import('../src/world/moorplants.js');
  const sceneWith = async (tier, reducedMotion = false) => {
    const scene = new THREE.Scene();
    const area = build(scene, { water: { quality: tier, reducedMotion } });
    for (let i = 0; i < 100 && !scene.children.some((o) => o.name.startsWith('natureplant:')); i++) await new Promise((r) => setTimeout(r, 20));
    return { scene, area };
  };
  const kitTris = (scene) => {
    let n = 0;
    scene.traverse((o) => { if (o.isMesh && o.parent?.name.startsWith('natureplant:') && o.material.colorWrite !== false) n += triCount(o.geometry) * (o.count ?? 1); });
    return n;
  };
  it('the wall thorns are seeded (the same every time), stand just outside the east wall (so no cat reaches one and none needs a collider), in clumps with gaps, counts capped', async () => {
    const { wallThorns } = await P();
    const a = wallThorns();
    expect(a).toEqual(wallThorns());
    expect(a.length).toBeGreaterThanOrEqual(6);
    expect(a.length).toBeLessThanOrEqual(12);
    for (const t of a) { expect(t.x).toBeGreaterThan(50.5); expect(t.x).toBeLessThan(53.5); expect(t.z).toBeLessThan(50); expect(t.scale).toBeLessThanOrEqual(1); }
    const zs = a.map((t) => t.z).sort((p, q) => p - q);
    expect(zs.some((z, i) => i > 0 && z - zs[i - 1] > 5)).toBe(true); // gaps between the clumps
    expect(new Set(a.map((t) => t.scale)).size).toBeGreaterThanOrEqual(a.length - 2); // never copies
  });

  it('plantPlan: every plan tree once, sizes never above 1 (no enlarged kit plant), several sizes, the same every time', async () => {
    const { plantPlan } = await P();
    const trees = moor.moorTrees();
    const plan = plantPlan(trees);
    expect(plan).toEqual(plantPlan(trees));
    expect(plan.thorn.length + plan.far.length).toBe(trees.thorns.length);
    expect(plan.pine).toHaveLength(trees.pines.length);
    for (const p of [...plan.thorn, ...plan.far, ...plan.pine, ...plan.grove, ...plan.young]) { expect(p.scale).toBeGreaterThan(0.4); expect(p.scale).toBeLessThanOrEqual(1); }
    expect(new Set([...plan.far, ...plan.pine, ...plan.thorn].map((p) => p.scale)).size).toBeGreaterThan(5);
  });

  it('HIGH hides the old trees\' meshes and draws the kit (a still frame); the Old Hawthorn keeps its limb', async () => {
    const { scene, area } = await sceneWith('high', true);
    expect('life' in area).toBe(false); // the Moor has no life (test/jobsmoor.test.js)
    const old = scene.getObjectByName('oldHawthorn');
    const limb = old.getObjectByName('hawthornLimb');
    expect(limb.visible).toBe(true);
    expect(old.children.filter((c) => c !== limb && c.visible)).toHaveLength(0);
    const kits = scene.children.filter((o) => o.name.startsWith('natureplant:'));
    expect(kits.length).toBeGreaterThanOrEqual(3);
    expect(kits.length).toBeLessThanOrEqual(7); // draw calls: three meshes and their shade stand-ins
    expect(kitTris(scene)).toBeLessThan(14000);
  });

  it('LOW draws about half of the wall thorns and LITE none, and both keep every old tree', async () => {
    const low = await sceneWith('low');
    expect(low.scene.getObjectByName('oldHawthorn').children.every((c) => c.visible)).toBe(true);
    const lowTris = kitTris(low.scene);
    expect(lowTris).toBeLessThan(3500);
    const lite = await sceneWith('lite');
    expect(kitTris(lite.scene)).toBe(0);
  });

  it('the Old Hawthorn\'s limb tapers from the trunk out to the mouse (no flat cut stub), and the mouse\'s perch stays carried', async () => {
    const { scene } = await sceneWith('high', true);
    const limb = scene.getObjectByName('oldHawthorn').getObjectByName('hawthornLimb');
    const p = limb.geometry.parameters;
    expect(p.radiusTop).toBeLessThan(p.radiusBottom); // thin at the mouse's end, thick at the trunk
    expect(p.radiusTop).toBe(0); // it ends in a point, so no flat cut face shows
    expect(limb.visible).toBe(true); // the golden mouse's perch stays carried
  });

  it('the hawthorn crowns are pressed flat-topped: no kit leaf rises above 3.8 m (the acacia lean)', async () => {
    const { scene } = await sceneWith('high', true);
    let top = 0;
    scene.traverse((/** @type {any} */ o) => {
      if (!o.isMesh || !o.parent?.name.startsWith('natureplant:crown-broadleaf')) return; // the kit's name for a broadleaf crown
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) top = Math.max(top, pos.getY(i));
    });
    expect(top).toBeGreaterThan(3);
    expect(top).toBeLessThanOrEqual(3.8); // the unflattened crown rose to about 4.4 m
  });
});

// ---------- the painted ground (beauty pass: ground texture; src/world/moorground.js, the nature kit) ----------
describe('the painted ground', () => {
  const buildAt = (quality, reducedMotion = false) => { const scene = new THREE.Scene(); const area = build(scene, { water: { quality, reducedMotion } }); return { scene, area }; };
  const dressOf = (scene) => scene.children.find((c) => c.name === 'natureground:dressing');
  const tris = (m) => (m?.geometry ? triCount(m.geometry) : 0);
  let HIGH;
  beforeAll(() => { HIGH = buildAt('high'); }, 120_000);

  it('paints the moor floor itself (no new draw on the ground) and adds one merged dressing mesh', () => {
    const ground = HIGH.scene.children.find((c) => c.userData.ground);
    expect(ground.material.name).toBe('natureground:turf');
    expect(ground.material.userData.cloudShaded).toBe(true); // the cloud shade is patched onto the painted material, not lost
    expect(HIGH.scene.children.filter((c) => c.name === 'natureground:dressing').length).toBe(1);
    expect(dressOf(HIGH.scene).userData.noCast).toBe(true);
  });

  it('has no flat sheep-track or shingle ribbons any more: they are painted into the floor', () => {
    expect(triCount(HIGH.scene.getObjectByName('groundPaint').geometry)).toBeLessThan(1000);
  });

  it('keeps the dressing under 2,500 triangles, the same every build', () => {
    const t = tris(dressOf(HIGH.scene));
    expect(t).toBeGreaterThan(900);
    expect(t).toBeLessThanOrEqual(2500);
    const again = dressOf(buildAt('high').scene);
    expect(tris(again)).toBe(t);
    expect(Array.from(again.geometry.attributes.position.array)).toEqual(Array.from(dressOf(HIGH.scene).geometry.attributes.position.array));
  }, 120_000);

  it('draws about half on LOW and none on LITE', () => {
    const t = tris(dressOf(HIGH.scene));
    const low = tris(dressOf(buildAt({ name: 'low', rung: 3 }).scene));
    expect(low).toBeLessThanOrEqual(Math.ceil(t * 0.62));
    expect(low).toBeGreaterThan(0);
    expect(tris(dressOf(buildAt({ bare: true, rung: 7 }).scene))).toBe(0);
  }, 120_000);

  it('keeps every piece inside the moor, off the paths and trails, out of the water and the colliders', () => {
    const pos = dressOf(HIGH.scene).geometry.attributes.position;
    let bad = 0;
    for (let i = 0; i < pos.count; i += 3) {
      const x = pos.getX(i), z = pos.getZ(i);
      if (Math.abs(x) > 49.8 || Math.abs(z) > 49.8) bad++; // (a tuft's blades reach a little past its centre)
      if ([...MOOR_PATHS, ...TRAILS].some((s) => segDist(x, z, s) < 1.0)) bad += 1000;
      if (waterDist(x, z) < 0.2) bad += 1000;
      for (const c of HIGH.area.colliders) if (Math.hypot(x - c.x, z - c.z) < c.r - 0.05) bad++;
    }
    expect(bad).toBe(0);
  });

  it('holds still: reduced motion builds the same picture (nothing moves)', () => {
    expect(tris(dressOf(buildAt('high', true).scene))).toBe(tris(dressOf(HIGH.scene)));
  }, 120_000);
});
