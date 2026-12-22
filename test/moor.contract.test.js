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
    expect(stats.triangles).toBeLessThanOrEqual(68300 + 2471); // + the far ridges (moorfar.js): +1,296, measured 67,600; ground texture pass (moorground.js): +1,950 stones, tufts and pebbles, less the flat sheep-track and shingle ribbons now painted into the floor: 64,890 -> 66,304
    expect(stats.meshes).toBe(85 + 2 + 1 + 1 + 1 + 2 + 1); // +2 the undergrowth drifts (moorundergrowth.js); +1 the far ridges; +1 (ground texture): the one merged mesh of stones, tufts and pebbles. +1: polish-paths' one pathTrail mesh (the hidden path strips were already counted)
    expect(stats.casters).toBe(49); // +1: the rock pass's slabs (moorrock.js)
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
        if (!o.isMesh || o.name === 'moor-rb:rock' || o.name === 'natureground:dressing' || o.name.startsWith('moor:far')) return; // the far ridges scale with the tier on purpose (moorfar.js, tested in its own block); (the ground texture's stones and tufts are tiered on purpose, moorground.js: a low-tier moor draws half of them)
        meshes++;
        const g = o.geometry;
        tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
      });
      return { meshes, tris, children: s.children.length };
    };
    const built = (water) => { const s = new THREE.Scene(); const a = build(s, { water }); s.getObjectByName('moor:undergrowth')?.removeFromParent(); /* the kit's own LOW half is not the shade's business */ return { s, a, g: s.children.find((c) => c.userData.ground) }; };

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

// The far view and the air (moorfar.js): three hazed ridges beyond the horizon hills, one merged mesh, their cloud shade on the lake's clock.
describe('the Moor far view (moorfar.js)', () => {
  let F;
  beforeAll(async () => { F = await import('../src/world/moorfar.js'); });
  const farOf = (scene) => scene.children.filter((o) => o.name.startsWith('moor:far'));
  const buildWith = (water) => { const scene = new THREE.Scene(); const area = build(scene, { water }); return { scene, area }; };

  it('imports without building any geometry, and the same seed gives the same ridges', () => {
    const g1 = F.ridgeGeometry(F.RIDGES, F.SEGS, 0xe4e6d8), g2 = F.ridgeGeometry(F.RIDGES, F.SEGS, 0xe4e6d8);
    expect(Array.from(g1.attributes.position.array)).toEqual(Array.from(g2.attributes.position.array));
    expect(Array.from(g1.attributes.color.array)).toEqual(Array.from(g2.attributes.color.array));
  });

  it('lies far beyond the walk and its horizon hills, off every path, job spot and collider, and crests stay low and soft', () => {
    const g = F.ridgeGeometry(F.RIDGES, F.SEGS, 0xe4e6d8), p = g.attributes.position;
    let top = 0;
    for (let i = 0; i < p.count; i++) {
      expect(Math.hypot(p.getX(i), p.getZ(i))).toBeGreaterThan(130);
      expect(Math.hypot(p.getX(i), p.getZ(i))).toBeLessThan(215);
      top = Math.max(top, p.getY(i));
    }
    expect(top).toBeLessThanOrEqual(30);
    for (const h of F.RIDGES) for (let k = 0; k < 360; k++) {
      const a = (k / 360) * Math.PI * 2, d = Math.abs(F.crestAt(h, a) - F.crestAt(h, a + 0.0175));
      expect(d, `a degree of ridge ${h.r}`).toBeLessThan(2); // no spikes
    }
  });

  it('is one non-casting mesh inside the triangle allowance, LOW at most half, LITE none, and adds no collider', () => {
    const hi = buildWith({ quality: 'high' }), lo = buildWith({ quality: 'low' }), lite = buildWith({ quality: { name: 'low', rung: 7 } });
    const [m] = farOf(hi.scene);
    expect(farOf(hi.scene)).toHaveLength(1);
    expect(m.userData.noCast).toBe(true);
    expect(m.castShadow).toBe(false);
    const tris = triCount(m.geometry), low = triCount(farOf(lo.scene)[0].geometry);
    expect(tris).toBeLessThanOrEqual(2500);
    expect(low).toBeLessThanOrEqual(tris / 2 + 1);
    expect(farOf(lite.scene)).toHaveLength(0);
    expect(hi.area.colliders).toEqual(lo.area.colliders);
    expect(lite.area.colliders).toEqual(hi.area.colliders);
  });

  it('moves its shade with the lake clock, and holds one steady frame under reduced motion', () => {
    const live = buildWith({ quality: 'high' }), still = buildWith({ quality: 'high', reducedMotion: true });
    const tOf = (s) => { const m = farOf(s.scene)[0].material; const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>' }; m.onBeforeCompile(sh); return sh.uniforms.uFarT; };
    const l = tOf(live), s = tOf(still), l0 = l.value, s0 = s.value;
    for (let i = 0; i < 60; i++) { live.area.waterFx[0].update(1 / 30); still.area.waterFx[0].update(1 / 30); }
    expect(l.value).toBeGreaterThan(l0);
    expect(s.value).toBe(s0);
  });
});

// The undergrowth beauty pass (src/world/moorundergrowth.js): the kit's meadow and tormentil on two verges of the arrival path. Rows, not a new file.
describe('Moor beauty: undergrowth (two drifts of the shared plant kit)', () => {
  const U = {};
  let ctx;
  beforeAll(async () => {
    Object.assign(U, await import('../src/world/moorundergrowth.js'));
    ctx = { fits: D.fitsMoor, heather: moor.moorHeather(), gorse: moor.moorGorse() };
  }, 120_000);
  const draw = (extra = {}) => U.addUndergrowth(new THREE.Scene(), undefined, { ...ctx, ...extra });
  const tris = (r) => r.parts.reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0);
  const spots = () => [...U.driftTufts(ctx), ...U.tormentilSpots(ctx)];

  it('the same seed gives the same spots and the same meshes', () => {
    expect(U.driftTufts(ctx)).toEqual(U.driftTufts(ctx));
    expect(U.tormentilSpots(ctx)).toEqual(U.tormentilSpots(ctx));
    const [a, b] = [draw(), draw()];
    for (let i = 0; i < 2; i++) expect(Array.from(b.parts[i].object.children[0].instanceMatrix.array)).toEqual(Array.from(a.parts[i].object.children[0].instanceMatrix.array));
  });

  it('every plant stands inside a drift, off the paths, trails, water, decks, spawn, rocks, trunks, heather and gorse', () => {
    expect(U.driftTufts(ctx).length).toBeGreaterThan(30);
    for (const p of spots()) {
      expect(U.DRIFTS.some((d) => p.x >= d.minX - 0.5 && p.x <= d.maxX + 0.5 && p.z >= d.minZ - 0.5 && p.z <= d.maxZ + 0.5), `${p.x},${p.z} in a drift`).toBe(true);
      for (const s of [...MOOR_PATHS, ...TRAILS]) expect(segDist(p.x, p.z, s), `${p.x},${p.z} off the path`).toBeGreaterThan(2.3);
      if (inBounds(p.x, p.z)) {
        expect(waterDist(p.x, p.z)).toBeGreaterThan(1.4);
        for (const [px, pz] of MOOR_KEEP_CLEAR) expect(Math.hypot(p.x - px, p.z - pz)).toBeGreaterThan(1.5);
        for (const t of [...TORS, HIGH_TOR]) expect(Math.hypot(p.x - t.x, p.z - t.z)).toBeGreaterThan(t.r);
        for (const t of moorTrunks()) expect(Math.hypot(p.x - t.x, p.z - t.z)).toBeGreaterThan(0.5 * t.scale);
      }
      expect(Math.hypot(p.x - SPAWN.x, p.z - SPAWN.z)).toBeGreaterThan(3);
    }
  });

  it('the tufts are the kit size (scale at most 1.25), and the count is capped: at most 2,500 triangles in 2 draws', () => {
    for (const t of U.driftTufts(ctx)) expect(t.scale).toBeLessThanOrEqual(1.25);
    const r = draw();
    expect(r.parts.reduce((n, p) => n + p.stats.draws, 0)).toBe(2);
    expect(tris(r)).toBeLessThanOrEqual(2500);
    expect(r.group.name).toBe('moor:undergrowth');
  });

  it('LOW draws no more than the kit\'s own half, LITE draws nothing', () => {
    const [hi, lo, lite] = [draw({ tier: 'high' }), draw({ tier: 'low' }), draw({ tier: 'lite' })];
    expect(tris(lo)).toBeLessThanOrEqual(tris(hi) * 0.6);
    expect(lite.parts).toHaveLength(0);
    expect(lite.group.children).toHaveLength(0);
  });

  it('adds no collider, light or change of the gameplay data, and stands still under reduced motion', () => {
    const sc = new THREE.Scene();
    const before = build(new THREE.Scene()).colliders.length;
    const area = build(sc, { water: { quality: 'high', reducedMotion: true } });
    expect(area.colliders).toHaveLength(before);
    expect(sc.children.some((c) => c.isLight && c.parent === sc && c.name === 'moor:undergrowth')).toBe(false);
    const g = sc.getObjectByName('moor:undergrowth');
    expect(g).toBeTruthy();
    const snap = () => g.children.map((c) => JSON.stringify(c.children.map((m) => Array.from(m.instanceMatrix.array))));
    const first = snap();
    area.waterFx[0].update(0.5);
    expect(snap()).toEqual(first);
  });
});

// The Moor beauty pass: rock and bark (src/world/moorrock.js). One merged mesh of granite slabs, moss and lichen round the tors and the High Tor.
describe('Moor beauty: rock and bark', () => {
  const RB = 'moor-rb:rock';
  const rockOf = (quality, reducedMotion = false) => { const s = new THREE.Scene(); build(s, { water: { quality, reducedMotion } }); return { rock: s.getObjectByName(RB) ?? null, scene: s }; };
  let high, again, low, lite, reduced, built;
  beforeAll(() => {
    built = rockOf('high');
    high = built.rock;
    again = rockOf('high').rock;
    low = rockOf('low').rock;
    lite = rockOf('lite').rock;
    reduced = rockOf('high', true).rock;
  }, 120_000);

  it('is one cast mesh under 2,500 triangles, with no light and no collider of its own', () => {
    expect(high?.isMesh).toBe(true);
    expect(high.castShadow).toBe(true);
    expect(triCount(high.geometry)).toBeLessThanOrEqual(2500);
    expect(triCount(high.geometry)).toBeGreaterThan(300);
    expect(high.userData.noContactShadow).toBe(true);
    expect(high.geometry.attributes.color).toBeTruthy();
    let lights = 0;
    built.scene.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(built.scene.children.filter((o) => o.name === RB)).toHaveLength(1);
  });

  it('the same seed gives the same slabs, and reduced motion is the same still frame', () => {
    expect(Array.from(again.geometry.attributes.position.array)).toEqual(Array.from(high.geometry.attributes.position.array));
    expect(Array.from(again.geometry.attributes.color.array)).toEqual(Array.from(high.geometry.attributes.color.array));
    expect(Array.from(reduced.geometry.attributes.position.array)).toEqual(Array.from(high.geometry.attributes.position.array));
  });

  it('stays at the rocks it dresses: every vertex within 0.9 m of a tor or the High Tor, none more than 0.1 m under the ground', () => {
    const p = high.geometry.attributes.position;
    const rocks = [HIGH_TOR]; // round two: the four tors are left as they were
    for (let i = 0; i < p.count; i += 3) {
      const near = rocks.some((t) => Math.hypot(p.getX(i) - t.x, p.getZ(i) - t.z) <= t.r + 0.9);
      expect(near, `${p.getX(i)},${p.getZ(i)}`).toBe(true);
      expect(p.getY(i)).toBeGreaterThanOrEqual(-0.11);
    }
  });

  it('keeps the perches where they were: no slab rises above a rock\'s top', () => {
    const p = high.geometry.attributes.position;
    for (const t of [{ ...HIGH_TOR, top: HIGH_TOR.y }]) {
      let top = 0;
      for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i) - t.x, p.getZ(i) - t.z) <= t.r + 0.9) top = Math.max(top, p.getY(i));
      expect(top, `tor ${t.x},${t.z}`).toBeLessThanOrEqual(t.top + 0.03);
      expect(top).toBeGreaterThanOrEqual(t.top - 0.01);
    }
  });

  it('LOW draws at most half the triangles, LITE none', () => {
    expect(triCount(low.geometry)).toBeLessThanOrEqual(triCount(high.geometry) / 2);
    expect(triCount(low.geometry)).toBeGreaterThan(0);
    expect(lite).toBeNull();
  });
});
