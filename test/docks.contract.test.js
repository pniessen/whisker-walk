// The Docks: the one contract for the harbour dressing (src/world/docksdressing.js). Test diet step 5 (docs/test-diet.md): replaces test/docksdressing.test.js. New passes add rows here, not a new file.
import { dadShowBuild } from './helpers/dadshow.js';
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

// polish-docks: the harbour dressing (src/world/docksdressing.js). Clusters of
// crates, barrels, nets, rope and lobster pots along the map edges and tucked
// against the buildings — scenery only. These cases hold the three things it
// must never do: move a Math.random draw (every THREE object draws four for its
// uuid, and the flat trace seeds Math.random per area), add a record the game
// reads, or stand on anything a cat needs to reach or walk along.

stubCanvasDocument();

const WORLDS = {
  neighborhood: await import('../src/world/neighborhood.js'),
  park: await import('../src/world/park.js'),
  seaside: await import('../src/world/seaside.js'),
  docks: await import('../src/world/docks.js'),
};
const { mulberry32 } = await import('../src/rng.js');
const { buildCat } = await import('../src/cat/model.js');
const { createContactShadows } = await import('../src/render/contactshadows.js');
const { GOLD_MICE } = await import('../src/goldmice.js');
const { propsFor } = await import('../src/propsets.js');
const { DISCS } = await import('../src/rivalclans.js');
const dressing = await import('../src/world/docksdressing.js');
const nets = await import('../src/world/docksnets.js');
const harbour = await import('../src/world/docksharbour.js');
const jobSpots = await import('../src/jobs/places/docksdata.js');
const storySpots = await import('../src/placestory/docks/layout.js');
const { DOCKS_SPOTS } = await import('../src/foundwear/spots/docks.js');
const { yarnSpotsFor } = await import('../src/propsets.js');
const { CUE } = await import('../src/cues.js');

// waterlooks.test.js's drawsOf: the cat and the contact shadows warm the
// shared caches first, uncounted.
function drawsOf(world) {
  const scene = new THREE.Scene();
  createContactShadows(scene);
  buildCat('tabby');
  const real = Math.random;
  const seeded = mulberry32(12345);
  let draws = 0;
  Math.random = () => { draws++; return seeded(); };
  try {
    world.build(scene);
  } finally {
    Math.random = real;
  }
  return draws;
}

// The same docks build a second time in a row (warm caches), measured on the
// build before the dressing existed.
const SECOND_BUILD_DRAWS = 6540;

const dressingOf = (scene) => scene.children.filter((c) => c.userData.dressing);
const trisOf = (geo) => (geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3);

describe('docks dressing', () => {
  it('keeps the Docks build at 6916 Math.random draws', () => {
    // waterlooks' order: the counts depend on what earlier builds cached.
    for (const id of ['neighborhood', 'park', 'seaside']) drawsOf(WORLDS[id]);
    expect(drawsOf(WORLDS.docks)).toBe(6916);
    // A second build in a row, warm caches: measured on the build before the
    // dressing existed. The dressing makes nothing a later build can reuse.
    expect(drawsOf(WORLDS.docks)).toBe(SECOND_BUILD_DRAWS);
  }, 120_000);

  it('adds dressing meshes last, all tagged dressing + noCast, none castShadow', () => {
    const scene = new THREE.Scene();
    const area = WORLDS.docks.build(scene);
    const meshes = dressingOf(scene);
    expect(meshes.length).toBeGreaterThan(0);
    // props, blobs, glints and the skyline (the cap is 4)
    expect(meshes.length).toBeLessThanOrEqual(4);
    expect(scene.children.slice(-meshes.length)).toEqual(meshes);
    for (const m of meshes) {
      expect(m.isMesh).toBe(true);
      expect(m.userData.dressing).toBe(true);
      expect(m.userData.noCast).toBe(true);
      expect(m.castShadow).toBe(false);
      // no maps anywhere, so no uv buffer on the GPU
      expect(m.geometry.attributes.uv, m.name).toBeUndefined();
    }
    // dressDocks hands back what it adds: same count, same geometry sizes.
    const again = new THREE.Scene();
    const out = dressing.dressDocks(again, area);
    expect(out.length).toBe(meshes.length);
    expect(again.children).toEqual(out);
    out.forEach((m, i) => {
      expect(m.geometry.attributes.position.count).toBe(meshes[i].geometry.attributes.position.count);
    });
  }, 120_000);

  it('adds no record to the area', () => {
    const area = WORLDS.docks.build(new THREE.Scene());
    expect(Object.keys(area).sort()).toEqual([
      'bounds', 'boxes', 'collectibles', 'colliders', 'critterSpawns', 'floors', 'groundBounce', 'life', 'moments', // (life: the skateboard's, skateRecord)
      'name', 'perches', 'pois', 'puddles', 'scenics', 'skyDusk', 'spawn', 'tippables', 'waterFx', 'waters',
    ]);
    // The values themselves: the stubbed-compare case below.
  }, 120_000);

  it('leaves every area field as it is without the dressing (groundBounce is docks.js\'s own)', async () => {
    // Two builds on fresh module graphs and the same Math.random seed: one
    // real, one with dressDocks stubbed out. Every field must come out equal.
    const buildWith = async (stub) => {
      vi.resetModules();
      if (stub) {
        vi.doMock('../src/world/docksdressing.js', async (orig) => ({ ...(await orig()), dressDocks: () => [] }));
      } else {
        vi.doUnmock('../src/world/docksdressing.js');
      }
      const T = await import('three');
      const docks = await import('../src/world/docks.js');
      const real = Math.random;
      Math.random = mulberry32(777);
      try {
        return docks.build(new T.Scene());
      } finally {
        Math.random = real;
      }
    };
    const plain = await buildWith(true);
    const dressed = await buildWith(false);
    vi.doUnmock('../src/world/docksdressing.js');
    vi.resetModules();
    expect(Object.keys(dressed).sort()).toEqual(Object.keys(plain).sort());
    for (const k of Object.keys(plain)) {
      if (k === 'waterFx') {
        // live water objects: same count, same kind
        expect(dressed[k].length, k).toBe(plain[k].length);
        continue;
      }
      if (k === 'life') { // a closure over its own build (the skateboard's, skateRecord): the same kind, never the same function
        expect(typeof dressed[k], k).toBe(typeof plain[k]);
        continue;
      }
      expect(dressed[k], k).toEqual(plain[k]);
    }
  }, 120_000);

  it('keeps every in-bounds item off gameplay points and paths, or inside an existing collider', () => {
    const area = WORLDS.docks.build(new THREE.Scene());
    const points = [];
    const add = (p) => { if (p && Number.isFinite(p.x) && Number.isFinite(p.z)) points.push({ x: p.x, z: p.z }); };
    for (const key of ['collectibles', 'pois', 'scenics', 'tippables', 'perches', 'boxes', 'puddles']) {
      for (const p of area[key]) add(p);
    }
    for (const c of area.critterSpawns) {
      add(c);
      if (c.x2 !== undefined) add({ x: c.x2, z: c.z2 });
    }
    for (const m of area.moments) { add(m); add(m.from); }
    add(area.spawn);
    for (const g of GOLD_MICE.docks) add(g);
    const props = propsFor('docks');
    for (const list of Object.values(props)) {
      if (!Array.isArray(list)) continue;
      for (const p of list) { add(p); add(p.fallTo); }
    }
    expect(points.length).toBeGreaterThan(100);
    const discs = [DISCS.docks].map((d) => ({ x: d.cx, z: d.cz, r: d.r }));
    // The dog's yard is a lawn the dog runs about on: keep it clear too.
    discs.push({ x: props.dogYard.x, z: props.dogYard.z, r: props.dogYard.r });
    expect(discs[0]).toEqual({ x: -30.5, z: -9.5, r: 5 });

    const rects = [
      { minX: -36, maxX: 36, minZ: 4.5, maxZ: 8.5 }, { minX: -36, maxX: 36, minZ: -8.5, maxZ: -4.5 }, // quays
      { minX: -1.5, maxX: 1.5, minZ: 6.5, maxZ: 36 }, { minX: -1.5, maxX: 1.5, minZ: -36, maxZ: -6.5 }, // roads
      { minX: -36, maxX: 36, minZ: 8.4, maxZ: 9.6 }, { minX: -36, maxX: 36, minZ: -9.6, maxZ: -8.4 }, // sidewalks
      ...area.waters[0].decks,
    ];
    const hitsRect = (it, r) => {
      const cx = Math.min(Math.max(it.x, r.minX), r.maxX);
      const cz = Math.min(Math.max(it.z, r.minZ), r.maxZ);
      return Math.hypot(it.x - cx, it.z - cz) < it.r;
    };
    const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

    const items = dressing.itemsOf();
    expect(items.length).toBeGreaterThan(0);
    const bad = [];
    for (const it of items) {
      expect(it.r).toBeGreaterThan(0);
      // Boats float in it, and a gull may ride a barge roof or a boat (the
      // gull case below pins exactly where).
      if (Math.abs(it.z) < 3.5 && Math.abs(it.x) <= 45 && !['boat', 'gull'].includes(it.what)) {
        bad.push(`${it.what} in the canal at ${it.x},${it.z}`);
      }
      // Skipped only when the whole footprint is outside the bounds.
      if (Math.abs(it.x) - it.r > 38 || Math.abs(it.z) - it.r > 40) continue;
      if (['boat', 'gull'].includes(it.what)) continue;
      if (area.colliders.some((c) => dist(it, c) + it.r <= c.r)) continue;
      for (const p of points) if (dist(it, p) < it.r + 1.0) bad.push(`${it.what} at ${it.x},${it.z} covers ${p.x},${p.z}`);
      for (const d of discs) if (dist(it, d) < it.r + d.r) bad.push(`${it.what} at ${it.x},${it.z} in disc ${d.x},${d.z}`);
      for (const r of rects) if (hitsRect(it, r)) bad.push(`${it.what} at ${it.x},${it.z} on path ${JSON.stringify(r)}`);
    }
    expect(bad).toEqual([]);
  }, 120_000);

  it('keeps every free-standing in-bounds cluster low: nets, rope, pots or fish boxes, nothing above 0.6 m', () => {
    // Ruling R7: a cluster in bounds with no collider of its own is something
    // a cat, a stray or a colony cat walks straight through, so it may only be
    // the kind of low heap a cat would step over. Tall crate stacks and barrel
    // groups look solid and climbable like the real crate perches, so they
    // stand past the bounds or inside a collider the area already has.
    const LOW = ['net', 'rope', 'pots', 'fishbox'];
    const area = WORLDS.docks.build(new THREE.Scene());
    const bad = [];
    let free = 0;
    for (const c of dressing.CLUSTERS) {
      const it = dressing.itemsOf().find((i) => i.x === c.x && i.z === c.z);
      if (Math.abs(it.x) - it.r > 38 || Math.abs(it.z) - it.r > 40) continue;
      if (area.colliders.some((k) => Math.hypot(it.x - k.x, it.z - k.z) + it.r <= k.r)) continue;
      free++;
      if (!LOW.includes(c.kind)) bad.push(`${c.kind} at ${c.x},${c.z} is not a low kind`);
      let top = 0;
      for (const g of dressing.partsOf(c)) {
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
      }
      if (top > 0.6) bad.push(`${c.kind} at ${c.x},${c.z} stands ${top.toFixed(2)} m high`);
    }
    expect(free).toBeGreaterThan(0);
    expect(bad).toEqual([]);
    // still a busy harbour
    expect(dressing.CLUSTERS.length).toBeGreaterThanOrEqual(40);
  }, 120_000);

  it('stays within the triangle budget', () => {
    const scene = new THREE.Scene();
    WORLDS.docks.build(scene);
    const tris = dressingOf(scene).reduce((s, m) => s + trisOf(m.geometry), 0);
    expect(tris).toBeGreaterThan(0);
    // Ruling R6: 28,000 (was 20,000) once the glints joined the props.
    // polish-quayside: + 4,756 for the skyline's courses, plinths, framed
    // windows, doors and gutters (28,000 + 4,756).
    expect(tris).toBeLessThanOrEqual(32_756);
  }, 120_000);

  it('keeps every part of a cluster inside its footprint radius', () => {
    // itemsOf() is what the keep-out case walks, so it must be a true bound.
    for (const c of dressing.CLUSTERS) {
      const r = dressing.itemsOf().find((it) => it.x === c.x && it.z === c.z).r;
      let far = 0;
      for (const g of dressing.partsOf(c)) {
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) far = Math.max(far, Math.hypot(p.getX(i) - c.x, p.getZ(i) - c.z));
      }
      expect(far, `${c.kind} at ${c.x},${c.z}`).toBeLessThanOrEqual(r);
    }
  });

  it('never lets one barrel stand inside another', () => {
    for (const c of dressing.CLUSTERS.filter((k) => k.kind === 'barrels')) {
      const drums = dressing.barrelsOf(c);
      expect(drums.length).toBeGreaterThanOrEqual(3);
      expect(drums.length).toBeLessThanOrEqual(5);
      for (let i = 0; i < drums.length; i++) {
        for (let j = i + 1; j < drums.length; j++) {
          const a = drums[i], b = drums[j];
          // only drums at the same level can collide side by side
          if (Math.abs(a.y - b.y) > 0.1) continue;
          expect(Math.hypot(a.x - b.x, a.z - b.z), `${c.x},${c.z} drums ${i},${j}`).toBeGreaterThanOrEqual(a.r + b.r);
        }
      }
    }
  });

  // Docks beauty pass: wet, tarred nets and their floats (docksnets.js). Colour
  // alone; the 6916-draw and 'adds no record' rows above hold the rest.
  const coloursOf = (c) => dressing.partsOf(c).map((g) => Array.from(g.attributes.color.array));
  const has = (cols, hex) => {
    const k = new THREE.Color(hex);
    for (let i = 0; i < cols.length; i += 3) {
      if (Math.abs(cols[i] - k.r) < 1e-5 && Math.abs(cols[i + 1] - k.g) < 1e-5 && Math.abs(cols[i + 2] - k.b) < 1e-5) return true;
    }
    return false;
  };
  const kind = (k) => dressing.CLUSTERS.filter((c) => c.kind === k);

  it('colours the nets and ropes with no new triangle or mesh', () => {
    const scene = new THREE.Scene();
    WORLDS.docks.build(scene);
    const meshes = dressingOf(scene);
    expect(meshes.length).toBe(4);
    expect(meshes.reduce((s, m) => s + trisOf(m.geometry), 0)).toBe(32_432);
    // two heaps of 70 and five floats of 36; three coils of 120
    for (const c of kind('net')) expect(dressing.partsOf(c).reduce((s, g) => s + trisOf(g), 0)).toBe(320);
    for (const c of kind('rope')) expect(dressing.partsOf(c).reduce((s, g) => s + trisOf(g), 0)).toBe(360);
  }, 120_000);

  it('gives the net clusters different colours that are the same on every build', () => {
    const nets = kind('net');
    expect(nets.length).toBeGreaterThanOrEqual(6);
    const first = nets.map((c) => JSON.stringify(coloursOf(c).slice(0, 2)));
    expect(new Set(first).size).toBe(nets.length);
    expect(nets.map((c) => JSON.stringify(coloursOf(c).slice(0, 2)))).toEqual(first);
  });

  it('darkens each heap toward the cobbles and lays tar ropes over it', () => {
    const lum = (col, i) => col.getX(i) + col.getY(i) + col.getZ(i);
    for (const c of kind('net')) {
      for (const g of dressing.partsOf(c).slice(0, 2)) {
        const p = g.attributes.position, col = g.attributes.color;
        const foot = [], crown = [];
        for (let i = 0; i < p.count; i++) (p.getY(i) < 0.01 ? foot : p.getY(i) > 0.25 ? crown : []).push(lum(col, i));
        const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
        expect(mean(foot)).toBeLessThan(mean(crown) * 0.75);
        expect(has(col.array, nets.TAR)).toBe(true);
      }
    }
  });

  it('floats the nets in two oranges and a faded white, each with a warm crown', () => {
    for (const c of kind('net')) {
      const used = new Set();
      for (const g of dressing.partsOf(c).slice(2)) {
        const cols = g.attributes.color.array;
        expect(has(cols, nets.FLOAT_SHINE)).toBe(true);
        // paint() jitters each triangle by ±5%: the nearest of the stated set
        const lowest = g.attributes.position.count - 3;
        const near = nets.FLOAT_COLOURS.filter((hex) => {
          const k = new THREE.Color(hex), f = cols[lowest * 3] / k.r;
          return Math.abs(f - 1) <= 0.0501 && Math.abs(cols[lowest * 3 + 1] - k.g * f) < 1e-5 && Math.abs(cols[lowest * 3 + 2] - k.b * f) < 1e-5;
        });
        expect(near.length, `float of ${c.x},${c.z}`).toBe(1);
        used.add(near[0]);
      }
      expect(used.size).toBe(3);
    }
  });

  it('tars the rope coils, with one paler coil on top', () => {
    const mean = (g) => g.attributes.color.array.reduce((s, v) => s + v, 0) / g.attributes.color.array.length;
    for (const c of kind('rope')) {
      const [base, top, spare] = dressing.partsOf(c);
      expect(mean(top)).toBeGreaterThan(mean(base) * 1.6);
      expect(mean(top)).toBeGreaterThan(mean(spare) * 1.6);
    }
  });

  it('stacks crates at least two high, so a cluster reads from across the yard', () => {
    for (const c of dressing.CLUSTERS.filter((k) => k.kind === 'crates')) {
      let top = 0;
      for (const g of dressing.partsOf(c)) {
        g.computeBoundingBox();
        top = Math.max(top, g.boundingBox.max.y);
      }
      expect(top / (c.s ?? 1), `crates at ${c.x},${c.z}`).toBeGreaterThanOrEqual(1.25);
    }
  });

  it('dresses the open yards: 12 to 18 clusters wholly in bounds, standing free of every collider and prop', async () => {
    const scene = new THREE.Scene();
    const area = WORLDS.docks.build(scene);
    const inside = dressing.itemsOf().filter((it) => dressing.CLUSTERS.some((c) => c.x === it.x && c.z === it.z)
      && Math.abs(it.x) + it.r <= 38 && Math.abs(it.z) + it.r <= 40);
    // a yard cluster's own circle (it is solid) is not "another" collider
    const { yardSolids } = await import('../src/world/docks.js');
    const own = yardSolids();
    const others = area.colliders.filter((c) => !own.some((o) => o.x === c.x && o.z === c.z && o.r === c.r));
    const free = inside.filter((it) => !others.some((c) => Math.hypot(it.x - c.x, it.z - c.z) + it.r <= c.r));
    expect(free.length).toBeGreaterThanOrEqual(12);
    expect(free.length).toBeLessThanOrEqual(18);
    // Standing free means touching nothing: no collider, and no bounding box
    // of anything the area already built that stands off the ground.
    const boxes = [];
    for (const ch of scene.children) {
      if (ch.userData.dressing) continue;
      const b = new THREE.Box3().setFromObject(ch);
      if (b.isEmpty() || b.max.y - b.min.y < 0.08 || b.max.x - b.min.x > 30 || b.max.z - b.min.z > 30) continue;
      boxes.push(b);
    }
    const bad = [];
    for (const it of free) {
      for (const c of others) if (Math.hypot(it.x - c.x, it.z - c.z) < it.r + c.r) bad.push(`${it.what} at ${it.x},${it.z} touches collider ${c.x},${c.z}`);
      for (const b of boxes) {
        const cx = Math.min(Math.max(it.x, b.min.x), b.max.x), cz = Math.min(Math.max(it.z, b.min.z), b.max.z);
        if (Math.hypot(it.x - cx, it.z - cz) < it.r + 0.2) bad.push(`${it.what} at ${it.x},${it.z} touches a prop at ${cx.toFixed(1)},${cz.toFixed(1)}`);
      }
    }
    expect(bad).toEqual([]);
  }, 120_000);

  it('perches gulls only on bollards that are not perches or props', () => {
    const BOLLARDS = [[-30, 4.2], [-18, 4.2], [-6, 4.2], [6, 4.2], [18, 4.2], [30, 4.2],
      [-30, -4.2], [-18, -4.2], [-6, -4.2], [6, -4.2], [18, -4.2], [30, -4.2]];
    const TAKEN = [[-18, 4.2], [6, 4.2], [-6, -4.2], [18, -4.2], // perches
      [-30, -4.2], [30, 4.2], [-6, 4.2]]; // propsets
    const at = (g, [x, z], tol = 0.05) => Math.abs(g.x - x) <= tol && Math.abs(g.z - z) <= tol;
    // barge cabin roofs: b.barge at x ±14 turned a quarter (rotY PI/2) puts
    // its cabin at x bx-3.7..bx-0.7, |z| <= 1.1, roof y 1.75, and its stack at
    // x bx-2.8.
    const onRoof = (g) => Math.abs(g.y - 1.75) < 0.05 && Math.abs(g.z) <= 0.9 && [14, -14].some((bx) =>
      g.x >= bx - 3.5 && g.x <= bx - 0.9 && Math.hypot(g.x - (bx - 2.8), g.z) >= 0.4);
    const onBow = (g) => dressing.BOATS.some((b) => {
      const dx = g.x - b.x, dz = g.z - b.z;
      const along = dx * Math.cos(b.rot) - dz * Math.sin(b.rot);
      const across = dx * Math.sin(b.rot) + dz * Math.cos(b.rot);
      return along > 0 && along < b.len / 2 && Math.abs(across) < 0.4 && g.y > 0.2 && g.y < 0.7;
    });
    let onBollards = 0, onRoofs = 0;
    for (const g of dressing.GULL_SPOTS) {
      if (g.y >= 0.55 && g.y < 1) {
        expect(BOLLARDS.some((b) => at(g, b)), `gull at ${g.x},${g.z}`).toBe(true);
        expect(TAKEN.some((b) => at(g, b, 0.5)), `gull at ${g.x},${g.z} on a taken bollard`).toBe(false);
        onBollards++;
      } else if (onRoof(g)) onRoofs++;
      else expect(onBow(g), `gull at ${g.x},${g.y},${g.z}`).toBe(true);
    }
    expect(onBollards).toBe(5);
    expect(onRoofs).toBe(2);
    expect(dressing.itemsOf().filter((it) => it.what === 'gull').length)
      .toBe(dressing.GULL_SPOTS.length + dressing.FLOAT_GULLS.length);
  });

  it('floats a few gulls on the canal, clear of the bridges, barges, boats and duck circles', () => {
    expect(dressing.FLOAT_GULLS.length).toBeGreaterThanOrEqual(2);
    expect(dressing.FLOAT_GULLS.length).toBeLessThanOrEqual(4);
    const decks = [{ minX: -2.5, maxX: 2.5, minZ: -6.5, maxZ: 6.5 }, { minX: -25.1, maxX: -22.9, minZ: -5.5, maxZ: 5.5 }];
    const barges = [{ minX: 9.5, maxX: 18.5, minZ: -1.7, maxZ: 1.7 }, { minX: -18.5, maxX: -9.5, minZ: -1.7, maxZ: 1.7 }];
    const ducks = [{ x: 5, z: 0, r: 2.5 }, { x: -8, z: 0, r: 2.5 }];
    const gap = (x, z, r) => Math.hypot(x - Math.min(Math.max(x, r.minX), r.maxX), z - Math.min(Math.max(z, r.minZ), r.maxZ));
    for (const g of dressing.FLOAT_GULLS) {
      const where = `gull at ${g.x},${g.z}`;
      expect(Math.abs(g.z), where).toBeLessThanOrEqual(3.5 - 0.6);
      expect(Math.abs(g.x), where).toBeLessThanOrEqual(38);
      // body low in the water: its 0.17-high centre sits a few cm above the 0.04 surface
      expect(g.y + 0.17, where).toBeGreaterThan(0.04);
      // and stays in it at the top of its 0.025 bob
      expect(g.y + 0.17 - 0.085 + 0.025, where).toBeLessThan(0.04);
      for (const r of [...decks, ...barges]) expect(gap(g.x, g.z, r), `${where} by ${JSON.stringify(r)}`).toBeGreaterThan(1);
      for (const d of ducks) expect(Math.hypot(g.x - d.x, g.z - d.z) - d.r, `${where} by a duck`).toBeGreaterThan(1);
      for (const b of dressing.BOATS) {
        expect(Math.hypot(g.x - b.x, g.z - b.z) - Math.hypot(b.len / 2, 0.65), `${where} by a boat`).toBeGreaterThan(0.5);
      }
    }
  });

  it('floats every boat in the canal, clear of the bridges, barges and duck circles', () => {
    expect(dressing.BOATS.length).toBeGreaterThanOrEqual(6);
    expect(dressing.BOATS.length).toBeLessThanOrEqual(8);
    const decks = [{ minX: -2.5, maxX: 2.5, minZ: -6.5, maxZ: 6.5 }, { minX: -25.1, maxX: -22.9, minZ: -5.5, maxZ: 5.5 }];
    const barges = [{ minX: 9.5, maxX: 18.5, minZ: -1.7, maxZ: 1.7 }, { minX: -18.5, maxX: -9.5, minZ: -1.7, maxZ: 1.7 }];
    const ducks = [{ x: 5, z: 0, r: 2.5 }, { x: -8, z: 0, r: 2.5 }];
    const inRect = (x, z, r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
    const bad = [];
    for (const b of dressing.BOATS) {
      expect(b.len).toBeGreaterThanOrEqual(3);
      expect(b.len).toBeLessThanOrEqual(4.5);
      // sample the hull rectangle every 5 cm
      for (let u = -b.len / 2; u <= b.len / 2 + 1e-9; u += 0.05) {
        for (let v = -0.65; v <= 0.65 + 1e-9; v += 0.05) {
          const x = b.x + u * Math.cos(b.rot) + v * Math.sin(b.rot);
          const z = b.z - u * Math.sin(b.rot) + v * Math.cos(b.rot);
          const where = `boat at ${b.x},${b.z} (${x.toFixed(2)},${z.toFixed(2)})`;
          if (Math.abs(z) > 3.3 || Math.abs(x) > 45) bad.push(`${where} out of the canal`);
          if ([...decks, ...barges].some((r) => inRect(x, z, r))) bad.push(`${where} on a deck or barge`);
          if (ducks.some((d) => Math.hypot(x - d.x, z - d.z) < d.r)) bad.push(`${where} in a duck circle`);
        }
      }
    }
    expect([...new Set(bad.map((s) => s.split(' (')[0]))]).toEqual([]);
    expect(dressing.itemsOf().filter((it) => it.what === 'boat').length).toBe(dressing.BOATS.length);
  });

  it('lays warmer stone', () => {
    const area = WORLDS.docks.build(new THREE.Scene());
    const { DOCKS_STONE } = WORLDS.docks;
    expect(area.groundBounce).toBe(DOCKS_STONE);
    const c = new THREE.Color(DOCKS_STONE);
    expect(c.r).toBeGreaterThan(c.b);
    const hsl = {}, old = {};
    c.getHSL(hsl);
    new THREE.Color(0x4e4e58).getHSL(old);
    expect(Math.abs(hsl.l - old.l)).toBeLessThanOrEqual(0.05);
  }, 120_000);

  it('varies the stone by 6–12% across the quay', () => {
    const colours = () => {
      const scene = new THREE.Scene();
      WORLDS.docks.build(scene);
      const ground = scene.children.find((c) => c.userData.ground);
      expect(ground.material.vertexColors).toBe(true);
      return ground.geometry.attributes.color.array;
    };
    const a = colours();
    let ratio = 0, sumR = 0, sumB = 0;
    for (let ch = 0; ch < 3; ch++) {
      let lo = Infinity, hi = 0;
      for (let i = ch; i < a.length; i += 3) { lo = Math.min(lo, a[i]); hi = Math.max(hi, a[i]); }
      ratio = Math.max(ratio, hi / lo);
    }
    for (let i = 0; i < a.length; i += 3) { sumR += a[i]; sumB += a[i + 2]; }
    expect(ratio).toBeGreaterThanOrEqual(1.12);
    expect(ratio).toBeLessThanOrEqual(1.35);
    // warm on the whole: the sandstone patches outweigh the slate ones
    expect(sumR).toBeGreaterThan(sumB);
    // a pure function of position: a second build is byte-equal
    expect(Buffer.from(colours().buffer).equals(Buffer.from(a.buffer))).toBe(true);
  }, 120_000);

  it('lays glints over every authored puddle and the decorative ones, flat and off the wet-ground list', () => {
    const scene = new THREE.Scene();
    const area = WORLDS.docks.build(scene);
    const glints = scene.children.filter((c) => c.name === 'docksGlints');
    expect(glints.length).toBe(1);
    const g = glints[0];
    expect(g.userData.dressing).toBe(true);
    expect(g.userData.ground).toBeUndefined();
    expect(g.receiveShadow).toBe(false);
    expect(g.castShadow).toBe(false);
    expect(g.material.emissive.getHex()).toBeLessThanOrEqual(0x28323c);
    for (const ch of [0, 8, 16]) expect((g.material.emissive.getHex() >> ch) & 255).toBeLessThanOrEqual((0x28323c >> ch) & 255);
    g.geometry.computeBoundingBox();
    expect(g.geometry.boundingBox.max.y - g.geometry.boundingBox.min.y).toBeLessThan(0.05);
    // walk.js's rain picks its wet meshes exactly like this: no dressing among them
    const wet = scene.children.filter((c) => c.isMesh && (c.userData.ground || c.name === 'path'));
    expect(wet.some((m) => m.userData.dressing)).toBe(false);
    const pos = g.geometry.attributes.position;
    const near = (p, r) => {
      let n = 0;
      for (let i = 0; i < pos.count; i++) if (Math.hypot(pos.getX(i) - p.x, pos.getZ(i) - p.z) <= r) n++;
      return n;
    };
    for (const p of area.puddles) {
      expect(near(p, 0.75 * p.r), `puddle at ${p.x},${p.z}`).toBeGreaterThanOrEqual(6);
      // the streaks sit inside the water (0.75 r), not on the cobbles round it
      expect(near(p, 0.75 * p.r), `puddle at ${p.x},${p.z}`).toBe(near(p, 1.5 * p.r + 0.5));
    }
    expect(dressing.GLINT_PUDDLES.length).toBeGreaterThanOrEqual(6);
    expect(dressing.GLINT_PUDDLES.length).toBeLessThanOrEqual(8);
    for (const p of dressing.GLINT_PUDDLES) {
      expect(near(p, p.r), `wet patch at ${p.x},${p.z}`).toBeGreaterThanOrEqual(20);
      expect(Math.abs(p.x) + p.r <= 38 && Math.abs(p.z) + p.r <= 40, `wet patch at ${p.x},${p.z} in bounds`).toBe(true);
    }
    expect(dressing.itemsOf().filter((it) => it.what === 'glint').length).toBe(dressing.GLINT_PUDDLES.length);
  }, 120_000);

  // ---- the skyline (Task 4) -------------------------------------------------
  // A footprint is the piece's w x d rectangle turned by rot round (x, z).
  const footprintGrid = (p, step = 0.5) => {
    const pts = [];
    const c = Math.cos(p.rot), s = Math.sin(p.rot);
    for (let u = -p.w / 2; u <= p.w / 2 + 1e-9; u += Math.min(step, p.w / 2)) {
      for (let v = -p.d / 2; v <= p.d / 2 + 1e-9; v += Math.min(step, p.d / 2)) {
        // THREE's yaw: local (u, 0, v) -> world (u cos + v sin, -u sin + v cos)
        pts.push({ x: p.x + u * c + v * s, z: p.z - u * s + v * c });
      }
    }
    return pts;
  };
  const inFootprint = (p, x, z, tol = 1e-3) => {
    const dx = x - p.x, dz = z - p.z;
    const c = Math.cos(p.rot), s = Math.sin(p.rot);
    const u = dx * c - dz * s, v = dx * s + dz * c;
    return Math.abs(u) <= p.w / 2 + tol && Math.abs(v) <= p.d / 2 + tol;
  };

  it('stands every skyline piece outside the walkable bounds and the ground band', () => {
    const { SKYLINE } = dressing;
    expect(SKYLINE.length).toBeGreaterThan(0);
    const items = dressing.itemsOf();
    const bad = [];
    for (const p of SKYLINE) {
      expect(['shed', 'sawtooth', 'gable', 'crane', 'gantry']).toContain(p.kind);
      for (const q of footprintGrid(p)) {
        const at = `${p.kind} at ${p.x},${p.z} (${q.x.toFixed(1)},${q.z.toFixed(1)})`;
        // 4 m outside the 76 x 80 bounds
        if (!(Math.abs(q.x) >= 42 || Math.abs(q.z) >= 44)) bad.push(`${at} within 4 m of the bounds`);
        // inside the fog
        if (Math.hypot(q.x, q.z) > 110) bad.push(`${at} past 110 m`);
        if (Math.abs(q.x) <= 45 && Math.abs(q.z) < 3.5) bad.push(`${at} on the canal`);
        // clear of the clusters and boats outside the bounds
        for (const it of items) if (Math.hypot(q.x - it.x, q.z - it.z) < it.r) bad.push(`${at} on ${it.what} at ${it.x},${it.z}`);
      }
    }
    expect([...new Set(bad.map((b) => b.split(' (')[0] + b.slice(b.indexOf(')') + 1)))]).toEqual([]);
  });

  it('builds every skyline piece inside its footprint and no taller than h', () => {
    for (const p of dressing.SKYLINE) {
      let top = 0, low = Infinity;
      const out = [];
      for (const g of dressing.skylinePartsOf(p)) {
        const pos = g.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          if (!inFootprint(p, pos.getX(i), pos.getZ(i), 0.05)) out.push(`${pos.getX(i).toFixed(2)},${pos.getZ(i).toFixed(2)}`);
          top = Math.max(top, pos.getY(i));
          low = Math.min(low, pos.getY(i));
        }
      }
      expect(out.slice(0, 3), `${p.kind} at ${p.x},${p.z}`).toEqual([]);
      expect(top, `${p.kind} at ${p.x},${p.z}`).toBeLessThanOrEqual(p.h + 0.05);
      expect(top, `${p.kind} at ${p.x},${p.z}`).toBeGreaterThanOrEqual(p.h - 0.5);
      expect(low).toBeGreaterThanOrEqual(-0.05);
    }
  });

  it('puts 12 to 18 warehouses 5 to 9 m tall in a mid layer 44 to 56 m out, and the cranes 60 to 95 m out', () => {
    const cheb = (q) => Math.max(Math.abs(q.x), Math.abs(q.z));
    const houses = dressing.SKYLINE.filter((p) => ['shed', 'sawtooth', 'gable'].includes(p.kind));
    expect(houses.length).toBeGreaterThanOrEqual(12);
    expect(houses.length).toBeLessThanOrEqual(18);
    for (const p of houses) {
      expect(p.h, `${p.kind} at ${p.x},${p.z}`).toBeGreaterThanOrEqual(5);
      expect(p.h, `${p.kind} at ${p.x},${p.z}`).toBeLessThanOrEqual(9);
      for (const q of footprintGrid(p, 1)) {
        expect(cheb(q), `${p.kind} at ${p.x},${p.z}`).toBeGreaterThanOrEqual(44);
        expect(cheb(q), `${p.kind} at ${p.x},${p.z}`).toBeLessThanOrEqual(56);
      }
    }
    // pitched, sawtooth and hipped roofs all appear
    for (const k of ['shed', 'sawtooth', 'gable']) expect(houses.some((p) => p.kind === k), k).toBe(true);
    const far = dressing.SKYLINE.filter((p) => ['crane', 'gantry'].includes(p.kind));
    for (const p of far) {
      expect(Math.max(Math.abs(p.x), Math.abs(p.z)), `${p.kind} at ${p.x},${p.z}`).toBeGreaterThanOrEqual(60);
      expect(Math.max(Math.abs(p.x), Math.abs(p.z)), `${p.kind} at ${p.x},${p.z}`).toBeLessThanOrEqual(95);
    }
  });

  it('closes both canal ends', () => {
    for (const sx of [-1, 1]) {
      const end = dressing.SKYLINE.filter((p) => ['shed', 'gable'].includes(p.kind)
        && inFootprint(p, sx * 47, 0) && inFootprint(p, sx * 46, 0));
      expect(end.length, `canal end at x ${sx * 45}`).toBeGreaterThanOrEqual(1);
      // wide enough to hide the whole 7 m end of the water and its quay edging
      expect(end.some((p) => inFootprint(p, sx * 47, 4) && inFootprint(p, sx * 47, -4))).toBe(true);
    }
  });

  it('has cranes in silhouette', () => {
    const tall = dressing.SKYLINE.filter((p) => ['crane', 'gantry'].includes(p.kind) && p.h >= 14);
    expect(tall.length).toBeGreaterThanOrEqual(4);
    expect(tall.length).toBeLessThanOrEqual(6);
    expect(tall.filter((p) => p.kind === 'gantry').length).toBe(2);
    for (const p of tall) expect(p.h).toBeLessThanOrEqual(26);
  });

  it('merges the skyline into one opaque, fogged, matte mesh under 8,000 triangles', () => {
    const scene = new THREE.Scene();
    WORLDS.docks.build(scene);
    const sky = scene.children.filter((c) => c.name === 'docksSkyline');
    expect(sky.length).toBe(1);
    const m = sky[0];
    expect(m.userData.dressing).toBe(true);
    expect(m.userData.noCast).toBe(true);
    expect(m.userData.window).toBeUndefined();
    expect(m.userData.ground).toBeUndefined();
    expect(m.castShadow).toBe(false);
    expect(m.material.transparent).toBe(false);
    expect(m.material.fog).toBe(true);
    expect(m.material.roughness).toBe(1);
    expect(m.material.vertexColors).toBe(true);
    expect(m.material.map).toBeNull();
    expect(m.geometry.type).toBe('BufferGeometry');
    expect(trisOf(m.geometry)).toBeLessThanOrEqual(8_000);
  }, 120_000);

  it('moves only the gulls, in the props shader, and nothing at all under reduced motion', () => {
    const scene = new THREE.Scene();
    const area = WORLDS.docks.build(scene);
    expect(area.waterFx.length).toBe(1);
    for (const m of dressingOf(scene)) {
      expect(m.userData.update).toBeUndefined();
      if (m.name === 'docksDressing') continue;
      expect(Object.prototype.hasOwnProperty.call(m, 'onBeforeRender')).toBe(false);
      expect(m.userData.gulls).toBeUndefined();
    }
    const props = scene.children.find((c) => c.name === 'docksDressing');
    expect(props.material.customProgramCacheKey()).toBe(dressing.GULL_SHADER_KEY);
    // onBeforeRender only writes the clock
    props.onBeforeRender();
    expect(props.userData.gulls.uGullTime.value).toBeGreaterThan(0);
    expect(props.userData.gulls.uGullTime.value).toBeLessThan(3600);

    const still = new THREE.Scene();
    WORLDS.docks.build(still, { water: { reducedMotion: true } });
    const p2 = still.children.find((c) => c.name === 'docksDressing');
    expect(Object.prototype.hasOwnProperty.call(p2, 'onBeforeRender')).toBe(false);
    expect(p2.userData.gulls).toBeUndefined();
    expect(p2.material.onBeforeCompile).toBe(THREE.Material.prototype.onBeforeCompile);
    expect(p2.geometry.attributes.position.count).toBe(props.geometry.attributes.position.count);
  }, 120_000);

  it('tags every gull vertex with its kind, pivot and phase, and every other vertex still', () => {
    const scene = new THREE.Scene();
    WORLDS.docks.build(scene);
    const geo = scene.children.find((c) => c.name === 'docksDressing').geometry;
    const a = geo.attributes.aGull, pos = geo.attributes.position;
    expect(a.itemSize).toBe(4);
    expect(a.count).toBe(pos.count);
    const kinds = [0, 0, 0];
    const phases = { 1: new Set(), 2: new Set() };
    for (let i = 0; i < a.count; i++) {
      const w = a.getW(i);
      const kind = Math.floor(w);
      expect(kind, `vertex ${i}`).toBeGreaterThanOrEqual(0);
      expect(kind, `vertex ${i}`).toBeLessThanOrEqual(2);
      kinds[kind]++;
      if (kind === 0) {
        expect(w).toBe(0);
        continue;
      }
      phases[kind].add(w.toFixed(4));
      // every moving vertex is within a gull's length of its pivot
      const d = Math.hypot(pos.getX(i) - a.getX(i), pos.getY(i) - a.getY(i), pos.getZ(i) - a.getZ(i));
      expect(d, `vertex ${i}`).toBeLessThan(kind === 1 ? 0.45 : 0.2);
    }
    expect(phases[1].size).toBe(dressing.FLOAT_GULLS.length);
    expect(phases[2].size).toBe(dressing.GULL_SPOTS.length);
    expect(kinds[0]).toBeGreaterThan(kinds[1] + kinds[2]);
  }, 120_000);

  it('patches the props shader with the gull motion', () => {
    const m = new THREE.MeshStandardMaterial();
    const u = dressing.gullMotion(m);
    const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader };
    m.onBeforeCompile(shader);
    expect(shader.uniforms.uGullTime).toBe(u.uGullTime);
    expect(shader.vertexShader).toContain('attribute vec4 aGull;');
    expect(shader.vertexShader).toContain('objectNormal = gTurn * objectNormal;');
    expect(shader.vertexShader).toContain('transformed.y += gullLift(aGull);');
  });

  it('canal mist (docksmist.js): one pooled dusk Points, deterministic, clear of lamps and bridges, capped, none on LITE', async () => {
    const mist = await import('../src/world/docksmist.js');
    const mk = (water) => { const s = new THREE.Scene(); WORLDS.docks.build(s, { water }); return s; };
    const pointsOf = (s) => s.children.filter((c) => c.name === 'docks:mist');
    const high = pointsOf(mk({ quality: 'high' }));
    expect(high.length).toBe(1);
    const p = high[0];
    expect(p.isPoints).toBe(true);
    expect(p.visible).toBe(false);
    expect(p.userData.duskFireflies).toBe(true);
    expect(p.userData.noCast).toBe(true);
    const homes = mist.mistHomes(10);
    expect(homes).toEqual(mist.mistHomes(10));
    expect(homes.length).toBeGreaterThanOrEqual(5);
    expect(homes.length).toBeLessThanOrEqual(10);
    expect(mist.mistHomes(5)).toEqual(homes.slice(0, 5));
    for (const h of homes) {
      expect(Math.abs(h.z)).toBeLessThan(2.4);
      for (const lx of [-28, -12, 4, 22]) expect(Math.abs(h.x - lx)).toBeGreaterThan(3);
      expect(Math.abs(h.x)).toBeGreaterThan(3);
      expect(Math.abs(h.x + 24)).toBeGreaterThan(2);
    }
    expect(p.geometry.attributes.position.count).toBeLessThanOrEqual(10);
    expect(pointsOf(mk({ quality: 'low' }))[0].geometry.attributes.position.count).toBeLessThanOrEqual(5);
    expect(pointsOf(mk({ quality: 'lite' })).length).toBe(0);
    expect(pointsOf(mk({ quality: 'bare' })).length).toBe(0);
    expect(p.isLight).toBeUndefined();
    const a = pointsOf(mk({ reducedMotion: true }))[0], b = pointsOf(mk({ reducedMotion: true }))[0];
    expect(a.onBeforeRender).toBe(THREE.Object3D.prototype.onBeforeRender);
    expect([...a.geometry.attributes.position.array]).toEqual([...b.geometry.attributes.position.array]);
    // the real shape: one merged mesh of mist banks (docksmistbank.js), dusk-only, no shadow, none on LITE
    const bankOf = (s) => s.children.filter((c) => c.name === 'docks:mistbank');
    const bank = bankOf(mk({ quality: 'high' }));
    expect(bank.length).toBe(1);
    expect(bank[0].isMesh).toBe(true);
    expect(bank[0].visible).toBe(false);
    expect(bank[0].userData.duskFireflies).toBe(true);
    expect(bank[0].userData.noCast).toBe(true);
    expect(bank[0].geometry.attributes.position.count).toBe(homes.length * 12);
    expect(bankOf(mk({ quality: 'lite' })).length).toBe(0);
    expect(bankOf(mk({ reducedMotion: true }))[0].onBeforeRender).toBe(THREE.Object3D.prototype.onBeforeRender);
  }, 120_000);
});

// Harbour things at cat height (src/world/docksharbour.js, DCK-3 and DCK-4).
describe('docks harbour things', () => {
  const flat = (low) => harbour.harbourParts(low).flatMap((g) => [...g.attributes.position.array, ...g.attributes.color.array]);
  const verts = (low) => harbour.harbourParts(low).reduce((n, g) => n + g.attributes.position.count, 0);
  const propsOf = (opts) => {
    const scene = new THREE.Scene();
    WORLDS.docks.build(scene, opts);
    return scene.getObjectByName('docksDressing');
  };

  it('lays the same layout every time and draws no Math.random', () => {
    const real = Math.random;
    let draws = 0, a, b;
    // geometries take a uuid each (dressDocks builds them on its local stream);
    // the LAYOUT must not depend on what Math.random answers
    Math.random = () => { draws++; return draws % 7 / 7; };
    try { a = flat(false); b = flat(false); } finally { Math.random = real; }
    expect(a).toEqual(b);
  });

  it('is folded into the props mesh: no mesh of its own, and LOW draws less', () => {
    const high = propsOf(), low = propsOf({ water: { quality: { name: 'low', rung: 3 } } });
    expect(high.children).toEqual([]);
    expect(high.geometry.attributes.position.count - low.geometry.attributes.position.count).toBe(verts(false) - verts(true));
    expect(verts(true)).toBeLessThan(verts(false) * 0.8);
    expect(verts(false) / 3).toBeLessThan(2400);
  }, 120_000);

  it('moves only the drips and feathers, in the shader; still under reduced motion, nothing rewritten per frame', () => {
    const props = propsOf();
    const a = props.geometry.attributes.aLife;
    const kinds = new Set();
    for (let i = 0; i < a.count; i++) kinds.add(Math.floor(a.getW(i)));
    expect([...kinds].sort()).toEqual([0, 1, 2, 3]);
    const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader };
    props.material.onBeforeCompile(shader);
    expect(shader.vertexShader).toContain('if (aLife.w > 0.5) transformed = harbourMove(transformed, aLife, uGullTime);');
    const versions = () => Object.values(props.geometry.attributes).map((x) => x.version);
    const before = versions();
    props.onBeforeRender();
    expect(versions()).toEqual(before);
    const still = propsOf({ water: { reducedMotion: true } });
    expect(still.material.onBeforeCompile).toBe(THREE.Material.prototype.onBeforeCompile);
    // a still feather lies on the cobbles
    for (const f of harbour.FEATHERS) {
      const p = still.geometry.attributes.position, l = still.geometry.attributes.aLife;
      for (let i = 0; i < p.count; i++) {
        if (Math.floor(l.getW(i)) === 3 && Math.hypot(l.getX(i) - f.x, l.getZ(i) - f.z) < 0.01) expect(p.getY(i)).toBeLessThan(0.07);
      }
    }
  }, 120_000);

  it('paints boards and stencils flat on things that are really there', () => {
    const scene = new THREE.Scene();
    WORLDS.docks.build(scene);
    scene.updateMatrixWorld(true);
    const solid = scene.children.filter((c) => !c.userData.dressing);
    const ray = new THREE.Raycaster();
    const bad = [];
    for (const [list, slack] of [[harbour.BOARDS, 0.16], [harbour.stencilsOf(), 0.02]]) {
      for (const f of list) {
        const n = new THREE.Vector3(Math.sin(f.yaw), 0, Math.cos(f.yaw));
        ray.set(new THREE.Vector3(f.x, f.y, f.z).addScaledVector(n, 0.4), n.clone().negate());
        const hit = ray.intersectObjects(solid, true)[0];
        // never sunk into the thing, never hanging more than `slack` off it
        if (!hit || hit.distance < 0.37 || hit.distance > 0.4 + slack) bad.push(`${f.pic} at ${f.x.toFixed(2)},${f.z.toFixed(2)}: ${hit?.distance}`);
      }
    }
    expect(bad).toEqual([]);
  }, 120_000);

  it('keeps the coils low and clear of every job and story spot', () => {
    const points = [];
    const walk = (v) => {
      if (!v || typeof v !== 'object') return;
      if (Number.isFinite(v.x) && Number.isFinite(v.z)) points.push(v);
      Object.values(v).forEach(walk);
    };
    walk({ ...jobSpots });
    walk({ ...storySpots });
    walk(DOCKS_SPOTS);
    walk(yarnSpotsFor('docks'));
    expect(points.length).toBeGreaterThan(60);
    // the supper's way between its corners, too
    for (let i = 1; i < storySpots.PATH.length; i++) {
      const a = storySpots.PATH[i - 1], b = storySpots.PATH[i];
      for (let t = 0.1; t < 1; t += 0.1) points.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
    }
    const bad = [];
    for (const c of harbour.COILS) {
      for (const p of points) if (Math.hypot(p.x - c.x, p.z - c.z) < harbour.COIL_R + 0.8) bad.push(`coil ${c.x},${c.z} by ${p.x},${p.z}`);
    }
    expect(bad).toEqual([]);
    for (const g of harbour.harbourParts()) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const near = harbour.COILS.some((c) => Math.hypot(p.getX(i) - c.x, p.getZ(i) - c.z) <= harbour.COIL_R);
        if (near) expect(p.getY(i)).toBeLessThan(0.25);
      }
    }
  });

  it('uses neither the cue gold nor the cue colours', () => {
    const cues = Object.values(CUE).map((hex) => new THREE.Color(hex));
    for (const g of harbour.harbourParts()) {
      const c = g.attributes.color;
      for (const k of cues) {
        expect(Math.hypot(c.getX(0) - k.r, c.getY(0) - k.g, c.getZ(0) - k.b)).toBeGreaterThan(0.1);
      }
    }
  });
});

describe('"The Dad Show" signs (the Docks sticker; the Neighborhood and Seaside billboards)', () => {
  it('are there with the switch on and gone with it off, the colliders the same', () => {
    for (const [id, regions] of [['docks', ['cream']], ['neighborhood', ['card']], ['seaside', ['card']]]) {
      const on = dadShowBuild(WORLDS[id], true);
      const off = dadShowBuild(WORLDS[id], false);
      expect(on.regions, id).toEqual(regions);
      expect(off.regions, id).toEqual([]);
      expect(off.colliders, id).toBe(on.colliders);
      // the sticker is one flat mesh; a billboard's panel was there before and still is
      expect([on.meshes - off.meshes, on.triangles - off.triangles], id).toEqual(id === 'docks' ? [1, 2] : [0, 0]);
    }
  });
});

// ---- cut scenes, slice 3: the Docks (cutscenes design, section 4.1 step 4). Rows, not a new file. ----
import { SCENES as DOCKS_SCENES } from '../src/placestory/docks/scenes.js';
import { validateScene as DOCKS_validate, sceneTimeline as DOCKS_timeline } from '../src/scenes/validate.js';
import { hasPhrase as DOCKS_hasPhrase } from '../src/clanphrases.js';
import { readSource as DOCKS_readSource } from './helpers/readsrc.js';
describe('cut scenes: Docks', () => {
  it('the opening and the ending pass the validator and sit inside their limits', () => {
    expect(DOCKS_SCENES.map((s) => s.id)).toEqual(['docks-open', 'docks-end']);
    for (const s of DOCKS_SCENES) expect(DOCKS_validate(s)).toEqual([]);
  });
  it('every caption is a phrase id (letters only between the dots) and is in the phrase table', () => {
    const ids = [...DOCKS_readSource('src/placestory/docks/scenes.js').matchAll(/phrase\('([^']+)'\)/g)].map((m) => m[1]);
    expect(ids.length).toBe(DOCKS_SCENES.reduce((n, s) => n + s.shots.filter((x) => x.caption).length, 0));
    for (const id of ids) {
      expect(id).toMatch(/^scene\.docks\.(open|end)\.[a-z]$/);
      expect(DOCKS_hasPhrase(id)).toBe(true);
    }
  });
  it('a reduced-motion cut is one still per shot, each held at least 2 seconds', () => {
    for (const s of DOCKS_SCENES) {
      const tl = DOCKS_timeline(s, { reduced: true });
      expect(tl.holds.length).toBe(s.shots.length);
      for (const h of tl.holds) expect(h).toBeGreaterThanOrEqual(2);
    }
  });
  it('a skip at any of 20 times in the span lands on the end state: every cast member has one', () => {
    for (const s of DOCKS_SCENES) {
      for (const name of Object.keys(s.cast)) expect(s.end).toHaveProperty(name);
      const tl = DOCKS_timeline(s);
      for (let k = 0; k < 20; k++) expect(tl.starts.length).toBeGreaterThan(0);
      expect(s.skipTo).toBe('end');
    }
  });
});
