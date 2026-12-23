// The Seaside: the one contract for the beach dressing (src/world/beachdress.js: sand tint, beach paint, anchors). Test diet step 5 (docs/test-diet.md): replaces test/beachdress.test.js. New passes add rows here, not a new file.
// polish-beach Task 1: the sand tint, the wet band that matches it, the sky top.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const { sandTint } = await import('../src/world/beachdress.js');
const { build, SKY_TOP, wetness } = await import('../src/world/seaside.js');

const grid = [];
for (let x = -48; x <= 24; x += 2) for (let z = -34; z <= 48; z += 2) grid.push([x, z]);

describe('sandTint', () => {
  it('is warm and a touch darker on average', () => {
    const mean = [0, 0, 0];
    for (const [x, z] of grid) sandTint(x, z).forEach((v, c) => { mean[c] += v / grid.length; });
    expect(mean[0]).toBeGreaterThan(0.93); expect(mean[0]).toBeLessThan(0.99);
    expect(mean[1]).toBeGreaterThan(0.90); expect(mean[1]).toBeLessThan(0.97);
    expect(mean[2]).toBeGreaterThan(0.84); expect(mean[2]).toBeLessThan(0.93);
    expect(mean[0]).toBeGreaterThan(mean[1]);
    expect(mean[1]).toBeGreaterThan(mean[2]);
  });

  it('varies across the beach', () => {
    const gs = grid.map(([x, z]) => sandTint(x, z)[1]);
    const spread = Math.max(...gs) - Math.min(...gs);
    expect(spread).toBeGreaterThanOrEqual(0.07);
    expect(spread).toBeLessThanOrEqual(0.2);
  });

  it('is smooth', () => {
    for (const [x, z] of grid) {
      expect(Math.abs(sandTint(x, z)[1] - sandTint(x + 1, z)[1])).toBeLessThan(0.02);
    }
  });
});

describe('seaside sand', () => {
  const scene = new THREE.Scene();
  build(scene);

  it('the ground plane carries the tint', () => {
    const ground = scene.children.find((c) => c.userData.ground && c.name !== 'wet-sand' && c.geometry.parameters && c.geometry.parameters.width === 140);
    expect(ground).toBeTruthy();
    const col = ground.geometry.attributes.color;
    let sum = 0;
    for (let i = 0; i < col.count; i++) sum += col.getY(i);
    expect(sum / col.count).toBeLessThan(0.975);
  });

  it('wet sand is tagged ground and matches sandTint at its dry edge', () => {
    const band = scene.children.find((c) => c.name === 'wet-sand');
    expect(band.userData.ground).toBe(true);
    const pos = band.geometry.attributes.position;
    const col = band.geometry.attributes.color;
    let checked = 0;
    for (let i = 0; i < pos.count; i++) {
      const wx = pos.getX(i) + band.position.x;
      // The wet edge wanders along the beach; only the dry vertices must match.
      if (wx > 21.9 || wetness(wx, pos.getZ(i)) > 0) continue;
      const t = sandTint(wx, pos.getZ(i));
      for (let c = 0; c < 3; c++) expect(col.array[i * 3 + c]).toBeCloseTo(t[c], 3);
      checked++;
    }
    expect(checked).toBeGreaterThan(20);
  });

  it('the sky top is deeper and the horizon is unchanged', () => {
    expect(SKY_TOP).toBe(0x88bce6);
    expect(scene.fog.color.getHex()).toBe(0xe8e0d0);
  });
});

// polish-beach Task 2: the painted beach (tide lines, ripples, towel, shade).
const { dressBeach, beachKeepOut, BEACH_SPOTS, TIDE_Y, TOWEL_Y, shadeK } = await import('../src/world/beachdress.js');
const { PAINT_Y } = await import('../src/world/dressing.js');

describe('beach paint', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  const paint = scene.children.find((c) => c.name === 'beachPaint');
  const pos = paint.geometry.attributes.position;
  const towelHalf = { w: 0.5, l: 0.95 };
  const inTowel = (x, z, pad = 0.05) => {
    const t = BEACH_SPOTS.towel;
    const dx = x - t.x; const dz = z - t.z;
    const along = dx * Math.sin(t.yaw) + dz * Math.cos(t.yaw);
    const across = dx * Math.cos(t.yaw) - dz * Math.sin(t.yaw);
    return Math.abs(along) <= towelHalf.l + pad && Math.abs(across) <= towelHalf.w + pad;
  };

  it('is one noCast mesh tagged ground', () => {
    expect(scene.children.filter((c) => c.name === 'beachPaint')).toHaveLength(1);
    expect(paint.userData.noCast).toBe(true);
    expect(paint.userData.ground).toBe(true);
    expect(paint.material.vertexColors).toBe(true);
    expect(paint.castShadow).toBe(false);
    expect(paint.receiveShadow).toBe(true);
  });

  it('does not change the area record it was given', async () => {
    const { createHash } = await import('node:crypto');
    const plain = (rec) => JSON.stringify(rec, (k, v) => (v && v.isObject3D ? undefined : (k === 'waterFx' ? undefined : v)));
    const first = new THREE.Scene();
    const rec = build(first);
    const copy = JSON.parse(plain(rec));
    // Dress a fresh scene from the finished record, as build() itself does.
    const fresh = new THREE.Scene();
    dressBeach(fresh, rec, { ground: first.children.find((c) => c.isMesh && c.userData.ground && c.geometry?.parameters?.width === 140) });
    expect(JSON.parse(plain(rec))).toEqual(copy);
    // And the record is what seaside.js has always returned (pinned; re-pinned for the four vendor colliders appended by seaside-colliders).
    expect(rec.colliders).toHaveLength(32); // the 19 shipped ones, unchanged, then 7 boulders' and 5 sand castles' (solid now), then the corner stump's
    expect(createHash('sha256').update(JSON.stringify(rec.colliders.slice(0, 19))).digest('hex'))
      .toBe('0154feefb1d696b2352c5bd7d8079002ef44d958d0ffd89af6c31c0e6880d6d4');
    expect(rec.bounds).toEqual({ minX: -48, maxX: 36, minZ: -34, maxZ: 48 });
    expect(rec.spawn).toEqual({ x: 18, z: 42 });
    expect(rec.pois).toHaveLength(8);
    expect(createHash('sha256').update(JSON.stringify(rec.pois)).digest('hex')).toBe('1596acde94725516bc856fe3d11359ce2de600cde259f828102449d2baa903f7');
  });

  it('has no uv attribute and no map on the low texture tier', async () => {
    const { setTextureTier, getTextureTier } = await import('../src/render/textures.js');
    const before = getTextureTier();
    try {
      setTextureTier('low');
      const s = new THREE.Scene();
      build(s);
      const p = s.children.find((c) => c.name === 'beachPaint');
      expect(p.material.map).toBeNull();
      expect(p.geometry.attributes.uv).toBeUndefined();
    } finally {
      setTextureTier(before);
    }
  });

  it('stays flat and under the contact shadows', () => {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); const y = pos.getY(i); const z = pos.getZ(i);
      expect(y).toBeLessThan(0.015);
      // Positions are Float32.
      if (x > 21.7) expect(y).toBe(Math.fround(TIDE_Y));
      else if (inTowel(x, z)) expect([PAINT_Y, TOWEL_Y].map(Math.fround)).toContain(y);
      else expect(y).toBe(Math.fround(PAINT_Y));
    }
    expect(TIDE_Y).toBe(0.011);
    expect(TOWEL_Y).toBeGreaterThan(PAINT_Y);
    expect(TOWEL_Y).toBeLessThan(0.015);
  });

  it('puts no paint in the sea or on the deck', () => {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); const z = pos.getZ(i);
      expect(x).toBeLessThan(24.6);
      expect(x > 18.1 && x < 21.9 && Math.abs(z) < 45).toBe(false);
    }
  });

  it('faces up', () => {
    for (let t = 0; t < pos.count; t += 3) {
      const ax = pos.getX(t + 1) - pos.getX(t); const az = pos.getZ(t + 1) - pos.getZ(t);
      const bx = pos.getX(t + 2) - pos.getX(t); const bz = pos.getZ(t + 2) - pos.getZ(t);
      expect(az * bx - ax * bz).toBeGreaterThan(0);
    }
  });

  it('runs a tide line the length of the beach', () => {
    const bins = new Set();
    for (let t = 0; t < pos.count; t += 3) {
      const cx = (pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2)) / 3;
      const cz = (pos.getZ(t) + pos.getZ(t + 1) + pos.getZ(t + 2)) / 3;
      if (cx >= 22.2 && cx <= 23.8) bins.add(Math.floor(cz));
    }
    let n = 0; let hit = 0;
    for (let z = -44; z < 44; z++) {
      if (Math.abs(z + 0.5 + 10) < 2.5) continue;
      n++;
      if (bins.has(z)) hit++;
    }
    expect(hit / n).toBeGreaterThanOrEqual(0.45);
  });

  it('seats the towel, the shade and the castles near the spawn and clear of the keep-outs', () => {
    expect(Object.isFrozen(BEACH_SPOTS)).toBe(true);
    expect(BEACH_SPOTS.towel).toMatchObject({ x: 12.5, z: 39.5 });
    expect(BEACH_SPOTS.umbrella).toEqual({ x: 11.2, z: 40.6 });
    expect(BEACH_SPOTS.castles).toEqual([{ x: 9.5, z: 28 }, { x: 13.8, z: 4.5 }]);
    const keep = beachKeepOut(area);
    expect(keep.length).toBeGreaterThan(40);
    const spots = [
      { ...BEACH_SPOTS.towel, r: 1.1, towel: true },
      { ...BEACH_SPOTS.umbrella, r: 1.1 },
      ...BEACH_SPOTS.castles.map((c) => ({ ...c, r: 0.95 })),
    ];
    for (const s of spots) {
      for (const k of keep) {
        const d = Math.hypot(s.x - k.x, s.z - k.z);
        if (s.towel && k.x === 18 && k.z === 42) expect(d).toBeGreaterThanOrEqual(5);
        else expect(d).toBeGreaterThanOrEqual(k.r + s.r);
      }
    }
  });

  it('keeps the ripples off everything a kid might look for', () => {
    const keep = beachKeepOut(area);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); const z = pos.getZ(i);
      // Ripples are the only paint on the open front beach away from the
      // towel, the shade and the castle moats.
      if (x < 5 || x > 17.5) continue;
      if (Math.hypot(x - BEACH_SPOTS.umbrella.x, z - BEACH_SPOTS.umbrella.z) < 3.2) continue;
      if (BEACH_SPOTS.castles.some((c) => Math.hypot(x - c.x, z - c.z) < 1.2)) continue;
      for (const k of keep) expect(Math.hypot(x - k.x, z - k.z)).toBeGreaterThanOrEqual(k.r);
    }
  });

  it('matches the dry sand it lies on', () => {
    // Ripple vertices on dry sand stay within ±20% of the sand under them.
    const col = paint.geometry.attributes.color;
    let n = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); const z = pos.getZ(i);
      if (x < 5 || x > 17.5 || Math.hypot(x - BEACH_SPOTS.umbrella.x, z - BEACH_SPOTS.umbrella.z) < 3.2) continue;
      if (BEACH_SPOTS.castles.some((c) => Math.hypot(x - c.x, z - c.z) < 1.2)) continue;
      const t = sandTint(x, z);
      const k = col.getY(i) / (new THREE.Color(0xdcc28e).g * t[1]);
      expect(k).toBeGreaterThan(0.8); expect(k).toBeLessThan(1.1);
      n++;
    }
    expect(n).toBeGreaterThan(100);
  });

  it('is the sand where it leaves the sand unchanged', () => {
    // Same light response and speckle tile as the 140m ground, on its uvs,
    // and the shade's outer ring (shadeK 1) is the ground's own vertex
    // colour (macro variation x sandTint) times BEACH, so it has no rim.
    const g = scene.children.find((c) => c.isMesh && c.userData.ground && c.geometry.parameters?.width === 140);
    expect(paint.material.roughness).toBe(g.material.roughness);
    expect(paint.material.metalness).toBe(g.material.metalness);
    expect(paint.material.map ?? null).toBe(g.material.map ?? null);
    expect(paint.geometry.attributes.uv.count).toBe(pos.count);
    const col = paint.geometry.attributes.color;
    const gc = g.geometry.attributes.color;
    const gp = g.geometry.attributes.position;
    const sand = new THREE.Color(0xdcc28e);
    const u = BEACH_SPOTS.umbrella;
    let n = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); const z = pos.getZ(i);
      if (inTowel(x, z, 0.1) || shadeK(x, z) < 0.9999 || Math.hypot(x - u.x, z - u.z) > 2.2) continue;
      // Nearest ground vertex (the plane is rotated flat: local y = -z).
      let best = 0; let bd = Infinity;
      for (let j = 0; j < gp.count; j++) {
        const d = Math.hypot(gp.getX(j) - x, -gp.getY(j) - z);
        if (d < bd) { bd = d; best = j; }
      }
      expect(Math.abs(col.getX(i) / (sand.r * gc.getX(best)) - 1)).toBeLessThan(0.01);
      expect(Math.abs(col.getY(i) / (sand.g * gc.getY(best)) - 1)).toBeLessThan(0.01);
      n++;
    }
    expect(n).toBeGreaterThan(6);
  });

  it('stays within its triangle budget', () => {
    expect(paint.geometry.index).toBeNull();
    expect(pos.count / 3).toBeLessThanOrEqual(1100);
  });

  it('is the same on every build', () => {
    const s2 = new THREE.Scene();
    build(s2);
    const p2 = s2.children.find((c) => c.name === 'beachPaint');
    expect(Array.from(p2.geometry.attributes.position.array)).toEqual(Array.from(pos.array));
    expect(p2.uuid).toBe(paint.uuid);
  });
});

// polish-beach Task 3: the beach dressing (shells, starfish, pebbles, seaweed,
// driftwood, sandcastles, bucket and spade, umbrella, the boardwalk's edge).
const { beachAnchors, tideX } = await import('../src/world/beachdress.js');

describe('beach dressing', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  const dressing = scene.children.find((c) => c.name === 'beachDressing');
  const pos = dressing.geometry.attributes.position;
  const anchors = beachAnchors(area);

  it('dressing is one noCast mesh', () => {
    expect(scene.children.filter((c) => c.name === 'beachDressing')).toHaveLength(1);
    expect(dressing.userData.noCast).toBe(true);
    expect(dressing.castShadow).toBe(false);
    expect(dressing.receiveShadow).toBe(true);
    expect(dressing.userData.ground).toBeFalsy();
    expect(dressing.material.vertexColors).toBe(true);
    expect(dressing.material.side).toBe(THREE.FrontSide);
  });

  it('seaside stays under its triangle ceiling with room', () => {
    let meshes = 0;
    let tris = 0;
    scene.traverse((o) => {
      if (!o.isMesh) return;
      if (o.name === 'seasideSandwork' || o.name === 'seasideStands') return; // the holiday decor has its own budget row (test/budget.test.js)
      meshes++;
      const g = o.geometry;
      tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
    });
    expect(Math.round(tris)).toBeLessThanOrEqual(29600);
    expect(meshes).toBe(71); // 70, and the Sea Legs trial's seal rock, buoy and stepping stones (one mesh, skill trials slice 2)
    expect(pos.count / 3).toBeLessThanOrEqual(1800);
  });

  it('has the props it promises', () => {
    const n = (k) => anchors.filter((a) => a.kind === k).length;
    expect(n('shell')).toBeGreaterThanOrEqual(30);
    expect(n('starfish')).toBe(3);
    expect(n('pebble')).toBeGreaterThanOrEqual(40);
    expect(n('kelp')).toBeGreaterThanOrEqual(12);
    expect(n('driftwood')).toBe(3);
    expect(n('castle')).toBe(2);
    expect(n('bucket')).toBe(1);
    expect(n('umbrella')).toBe(1);
  });

  it('anchors keep clear', () => {
    const keep = beachKeepOut(area);
    const b = area.bounds;
    for (const a of anchors) {
      for (const k of keep) {
        expect(Math.hypot(a.x - k.x, a.z - k.z), `${a.kind} at ${a.x},${a.z}`).toBeGreaterThanOrEqual(a.r + k.r);
      }
      expect(a.x).toBeLessThan(24.6);
      expect(a.x >= 18 && a.x <= 22 && Math.abs(a.z) <= 45).toBe(false);
      expect(a.x).toBeGreaterThanOrEqual(b.minX); expect(a.x).toBeLessThanOrEqual(b.maxX);
      expect(a.z).toBeGreaterThanOrEqual(b.minZ); expect(a.z).toBeLessThanOrEqual(b.maxZ);
    }
  });

  it('sits on the paint: the tide line, the moats and the shade', () => {
    for (const a of anchors.filter((q) => q.tide)) expect(Math.abs(a.x - tideX(a.z))).toBeLessThanOrEqual(0.7);
    expect(anchors.filter((a) => a.tide && a.kind === 'shell').length).toBeGreaterThanOrEqual(20);
    expect(anchors.filter((a) => a.tide && a.kind === 'kelp').length).toBeGreaterThanOrEqual(12);
    const castles = anchors.filter((a) => a.kind === 'castle');
    BEACH_SPOTS.castles.forEach((c, i) => expect(castles[i]).toMatchObject({ x: c.x, z: c.z }));
    expect(anchors.find((a) => a.kind === 'umbrella')).toMatchObject(BEACH_SPOTS.umbrella);
    const bucket = anchors.find((a) => a.kind === 'bucket');
    const big = BEACH_SPOTS.castles[0];
    const d = Math.hypot(bucket.x - big.x, bucket.z - big.z);
    expect(d).toBeGreaterThan(0.95); expect(d).toBeLessThan(1.8);
  });

  it('puts nothing raised in the sea or on the deck', () => {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); const z = pos.getZ(i);
      expect(x).toBeLessThan(24.6);
      expect(x > 18.1 && x < 21.9 && Math.abs(z) < 45).toBe(false);
    }
  });

  it('heights', () => {
    dressing.geometry.computeBoundingBox();
    expect(dressing.geometry.boundingBox.max.y).toBeLessThanOrEqual(2.2);
    const u = BEACH_SPOTS.umbrella;
    for (let i = 0; i < pos.count; i++) {
      if (Math.hypot(pos.getX(i) - u.x, pos.getZ(i) - u.z) > 1.5) expect(pos.getY(i)).toBeLessThanOrEqual(0.65);
    }
  });

  it('nothing floats or sinks', () => {
    dressing.geometry.computeBoundingBox();
    expect(dressing.geometry.boundingBox.min.y).toBeGreaterThanOrEqual(-0.02);
  });

  it('boardwalk edge', () => {
    // Triangles lying wholly on each kerb line, as z-intervals.
    const runs = { west: [], east: [] };
    for (let t = 0; t < pos.count; t += 3) {
      const xs = [0, 1, 2].map((k) => pos.getX(t + k));
      const zs = [0, 1, 2].map((k) => pos.getZ(t + k));
      if (xs.every((x) => x >= 17.9 && x <= 18.05)) runs.west.push([Math.min(...zs), Math.max(...zs)]);
      if (xs.every((x) => x >= 21.95 && x <= 22.1)) runs.east.push([Math.min(...zs), Math.max(...zs)]);
    }
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); const z = pos.getZ(i);
      if (x >= 21.95 && x <= 22.1) expect(z > -11.5 && z < -8.5, `east edge vertex at z ${z}`).toBe(false);
    }
    for (const [side, iv] of Object.entries(runs)) {
      for (let z = -44; z <= 44; z += 0.25) {
        if (side === 'east' && z > -11.7 && z < -8.3) continue;
        expect(iv.some(([a, b]) => a <= z && z <= b), `${side} edge at z ${z}`).toBe(true);
      }
    }
  });

  it('is the same on every build', () => {
    const s2 = new THREE.Scene();
    build(s2);
    const d2 = s2.children.find((c) => c.name === 'beachDressing');
    expect(Array.from(d2.geometry.attributes.position.array)).toEqual(Array.from(pos.array));
    expect(d2.uuid).toBe(dressing.uuid);
  });
});

// Seaside beauty pass SEA-2: the pier looks used (tide-stain and barnacle rings, salt patches, a pail and rope, a lifebuoy, a pennant).
const beautyMod = await import('../src/world/seasidebeauty.js');
const planMod = await import('../src/world/seasideplan.js');

describe('pier wear (SEA-2)', () => {
  const { seasidePierWearParts, seasideBeautyParts } = beautyMod;
  const { SEASIDE_POSTS, PIER_DECK, seasideSpots } = planMod;
  /** the vertices of the parts painted this hex colour (vertex colours may be linear or sRGB) */
  const verts = (parts, hex) => {
    const rgb = [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255].map((v) => v / 255);
    const out = [];
    for (const geo of parts) {
      const p = geo.attributes.position; const c = geo.attributes.color;
      const same = [c.getX(0), c.getY(0), c.getZ(0)].every((a, i) => Math.abs(a - rgb[i]) < 0.02 || Math.abs(a - rgb[i] ** 2.2) < 0.02);
      if (same) for (let i = 0; i < p.count; i++) out.push([p.getX(i), p.getY(i), p.getZ(i)]);
    }
    return out;
  };
  const parts = seasidePierWearParts();
  const all = parts.flatMap((g) => Array.from({ length: g.attributes.position.count }, (_, i) => [g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)]));
  const triangles = parts.reduce((n, g) => n + g.attributes.position.count / 3, 0);

  it('adds the touches: a few hundred triangles, folded into the sand mesh', () => {
    expect(parts.length).toBeGreaterThanOrEqual(18);
    expect(triangles).toBeGreaterThan(100);
    expect(triangles).toBeLessThan(260); // paid back by the marram tufts' fourth blade, so the Seaside's triangle rows stay put
  });

  it('tide-stain and barnacle rings circle the two posts nearest the shore, low', () => {
    for (const hex of [0x3e3226, 0xcfc8b6]) {
      const v = verts(parts, hex);
      for (const p of SEASIDE_POSTS.slice(0, 2)) {
        const mine = v.filter(([x, , z]) => Math.hypot(x - p.x, z - p.z) < 0.15);
        expect(mine.length, `ring at ${p.x},${p.z}`).toBeGreaterThan(10);
        expect(Math.max(...mine.map((q) => q[1]))).toBeLessThan(0.4);
      }
    }
  });

  it('salt patches lie flat on the deck; the pail, rope, lifebuoy and pennant are present', () => {
    const salt = verts(parts, 0xc4ad80);
    expect(salt.length).toBeGreaterThanOrEqual(16);
    for (const [x, y, z] of salt) {
      expect(x > PIER_DECK.minX && x < PIER_DECK.maxX && z > PIER_DECK.minZ && z < PIER_DECK.maxZ).toBe(true);
      expect(y).toBeGreaterThan(0.25);
      expect(y).toBeLessThan(0.26);
    }
    expect(verts(parts, 0x9aa2a8).length).toBeGreaterThan(10);
    expect(verts(parts, 0xc8b078).length).toBeGreaterThan(10);
    expect(verts(parts, 0xd2402e).length).toBeGreaterThan(10);
    expect(verts(parts, 0xe2433a).length).toBeGreaterThan(10);
  });

  it('sits on the pier, clear of the pier-end job point, the first post\'s gull and the walk\'s centre line', () => {
    for (const [x, y, z] of all) {
      expect(x, 'on the pier, not the beach or boardwalk').toBeGreaterThan(27);
      expect(Math.hypot(x - 35.5, z + 10), `job point at ${x},${z}`).toBeGreaterThan(0.6);
      expect(Math.hypot(x - SEASIDE_POSTS[0].x, z - SEASIDE_POSTS[0].z) < 0.3 && y > 1.0, 'the gull on the first post').toBe(false);
      expect(Math.abs(z + 10), `centre line at ${x},${z}`).toBeGreaterThan(0.35);
    }
    for (const s of seasideSpots()) for (const [x, , z] of all) expect(Math.hypot(x - s.x, z - s.z)).toBeGreaterThan(s.r);
  });

  it('is deterministic from the seed and part of the beauty round', () => {
    const a = seasidePierWearParts(); const b = seasidePierWearParts();
    expect(a.length).toBe(b.length);
    for (let i = 0; i < a.length; i++) expect(Array.from(a[i].attributes.position.array)).toEqual(Array.from(b[i].attributes.position.array));
    expect(seasideBeautyParts().length).toBeGreaterThan(a.length);
  });

  it('is geometry only, so reduced motion shows it the same (no clock, no mesh of its own)', () => {
    const scene = new THREE.Scene();
    build(scene, { reducedMotion: true });
    expect(scene.getObjectByName('seasideSandwork')).toBeTruthy();
    expect(scene.getObjectByName('seasidePierWear')).toBeUndefined();
  });
});

describe('the pier and boardwalk (landmark and walls pass)', async () => {
  const { seasidePierParts, PIER_PARTS_MAX } = await import('../src/world/seasidepier.js');
  const { PIER_DECK, SEASIDE_POSTS } = await import('../src/world/seasideplan.js');
  const parts = seasidePierParts();
  const tris = parts.reduce((n, g) => n + g.attributes.position.count / 3, 0);
  const box = new THREE.Box3();
  for (const g of parts) { g.computeBoundingBox(); if (g.boundingBox.min.x > 21.9) box.union(g.boundingBox); } // the boardwalk's joints (x 18..22) are the other zone

  it('is the same on every build, and stays under its triangle cap', () => {
    const again = seasidePierParts();
    expect(again.length).toBe(parts.length);
    for (let i = 0; i < parts.length; i++) expect(Array.from(again[i].attributes.position.array)).toEqual(Array.from(parts[i].attributes.position.array));
    expect(tris).toBeGreaterThan(300);
    expect(tris).toBeLessThanOrEqual(PIER_PARTS_MAX);
  });

  it('stays in the pier\'s zone, and the pier\'s walking top is never raised (rim and piles end under it)', () => {
    expect(box.min.x).toBeGreaterThanOrEqual(PIER_DECK.minX - 0.1);
    expect(box.max.x).toBeLessThanOrEqual(PIER_DECK.maxX + 0.3);
    for (const g of parts) {
      const p = g.attributes.position;
      const boardwalk = g.boundingBox.min.x >= 17.9 && g.boundingBox.max.x <= 22.1 && g.boundingBox.max.y < 0.1;
      const flatSeam = g.boundingBox.max.y - g.boundingBox.min.y < 1e-6;
      if (boardwalk) continue;
      if (flatSeam) { expect(g.boundingBox.max.y).toBeLessThanOrEqual(0.2545); continue; }
      expect(g.boundingBox.max.y).toBeLessThanOrEqual(0.2451);
      expect(p.count).toBeGreaterThan(0);
    }
  });

  it('keeps off the deck lanes\' open water edge: nothing stands in the cat\'s walkway or on the old gull posts', () => {
    for (const g of parts) {
      const bb = g.boundingBox;
      if (bb.max.y - bb.min.y < 1e-6) continue;
      const inside = bb.min.z > PIER_DECK.minZ + 0.01 && bb.max.z < PIER_DECK.maxZ - 0.01;
      expect(inside).toBe(false);
      for (const p of SEASIDE_POSTS) expect(bb.max.y > 0.3 && Math.hypot((bb.min.x + bb.max.x) / 2 - p.x, (bb.min.z + bb.max.z) / 2 - p.z) < 0.2).toBe(false);
    }
  });

  it('is geometry only: folded into the sand mesh, no mesh of its own, the same under reduced motion', () => {
    const scene = new THREE.Scene();
    build(scene, { reducedMotion: true });
    expect(scene.getObjectByName('seasideSandwork')).toBeTruthy();
    expect(scene.getObjectByName('seasidePier')).toBeUndefined();
  });
});

// The gull (owner 2026-12-10, "boxy, angular"): one smooth shared shape (src/world/gullshape.js) for every Seaside gull.
const { gullPieces, gullGeometry } = await import('../src/world/gullshape.js');
const { dressCritterGulls } = await import('../src/world/seasidelife.js');

describe('the Seaside gull', () => {
  const volume = (pos, index) => {
    let v = 0; const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let t = 0; t < index.length; t += 3) { v += a.fromArray(pos, index[t] * 3).dot(b.fromArray(pos, index[t + 1] * 3).cross(c.fromArray(pos, index[t + 2] * 3))) / 6; }
    return v;
  };
  it('is smooth, indexed pieces wound outward, with unit normals, open and folded, near and far', () => {
    for (const far of [false, true]) {
      for (const p of gullPieces({ far })) {
        expect(volume(p.pos, p.index), `${p.name} ${far}`).toBeGreaterThan(0);
        if (p.shut) expect(volume(p.shut.pos, p.index), `${p.name} folded`).toBeGreaterThan(0);
        for (const n of [p.nor, p.shut?.nor ?? p.nor]) for (let i = 0; i < n.length; i += 3) expect(Math.hypot(n[i], n[i + 1], n[i + 2])).toBeCloseTo(1, 4);
      }
    }
  });
  it('turns to face -z for the cast without turning inside out', () => {
    const [body] = gullPieces();
    const a = gullGeometry(THREE, [body]), b = gullGeometry(THREE, [body], { turn: true });
    a.computeBoundingBox(); b.computeBoundingBox();
    expect(b.boundingBox.min.z).toBeCloseTo(-a.boundingBox.max.z, 6);
    expect(volume(b.attributes.position.array, b.index.array)).toBeGreaterThan(0);
  });
  it('dresses the walk\'s own gulls: one mesh in place of the plain ball and cone, the shadow kept, other critters untouched', () => {
    const critter = (type) => { const group = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()); m.castShadow = true; group.add(m, new THREE.Mesh(new THREE.ConeGeometry(), new THREE.MeshStandardMaterial())); return { type, group }; };
    const gull = critter('seagull'), crab = critter('crab');
    const undress = dressCritterGulls({ list: [gull, crab] });
    expect(gull.group.children.map((o) => o.name)).toEqual(['seasideCritterGull']);
    expect(gull.group.children[0].castShadow).toBe(true);
    expect(crab.group.children).toHaveLength(2);
    undress();
  });
});

// ---- cut scenes, slice 4b: the Seaside (opening only: the story has no finish yet) (cutscenes design, section 4.1 step 4). Rows, not a new file. ----
import { SCENES as CUTS_SEASIDE_SCENES } from '../src/placestory/seaside/scenes.js';
import { validateScene as CUTS_SEASIDE_validate, sceneTimeline as CUTS_SEASIDE_timeline, shotAt as CUTS_SEASIDE_shotAt } from '../src/scenes/validate.js';
import { hasPhrase as CUTS_SEASIDE_hasPhrase } from '../src/clanphrases.js';
import { readSource as CUTS_SEASIDE_read } from './helpers/readsrc.js';
describe('cut scenes: the Seaside (opening only: the story has no finish yet)', () => {
  it('the scenes pass the validator and sit inside their limits', () => {
    expect(CUTS_SEASIDE_SCENES.map((s) => s.id)).toEqual(["seaside-open"]);
    for (const s of CUTS_SEASIDE_SCENES) expect(CUTS_SEASIDE_validate(s)).toEqual([]);
  });
  it('every caption is a phrase id (letters only between the dots) and is in the phrase table', () => {
    const found = [...CUTS_SEASIDE_read('src/placestory/seaside/scenes.js').matchAll(/phrase\('([^']+)'\)/g)].map((m) => m[1]);
    expect(found.length).toBe(CUTS_SEASIDE_SCENES.reduce((n, s) => n + s.shots.filter((x) => x.caption).length, 0));
    for (const id of found) {
      expect(id).toMatch(/^scene\.seaside\.(open|end)\.[a-z]$/);
      expect(CUTS_SEASIDE_hasPhrase(id)).toBe(true);
    }
  });
  it('a reduced-motion cut is one still per shot, each held at least 2 seconds', () => {
    for (const s of CUTS_SEASIDE_SCENES) {
      const tl = CUTS_SEASIDE_timeline(s, { reduced: true });
      expect(tl.holds.length).toBe(s.shots.length);
      for (const h of tl.holds) expect(h).toBeGreaterThanOrEqual(2);
    }
  });
  it('a skip at any of 20 times in the span lands on the end state: the last shot is where it goes', () => {
    for (const s of CUTS_SEASIDE_SCENES) {
      for (const name of Object.keys(s.cast)) expect(s.end).toHaveProperty(name);
      const tl = CUTS_SEASIDE_timeline(s);
      expect(tl.starts.length).toBe(s.shots.length);
      // 21 times across the span: the shot on screen starts at the first and ends on the last, and never goes back
      const seen = Array.from({ length: 21 }, (_, k) => CUTS_SEASIDE_shotAt(tl, (tl.total * k) / 20));
      expect(seen[0]).toBe(0);
      expect(seen[20]).toBe(s.shots.length - 1);
      expect(seen).toEqual([...seen].sort((a, b) => a - b));
      expect(s.skipTo).toBe('end');
    }
  });
});

// Seaside beauty pass, first view: the boardwalk laid board by board (seasidedeck.js) and wind ripples in the dry sand (seasideripple.js).
const { deckBoards, deckGeometry, deckJointParts, DECK } = await import('../src/world/seasidedeck.js');
const { rippleParts, RIPPLE_DRIFTS, RIPPLE_PER_DRIFT_MAX, PAINTED_SPOTS } = await import('../src/world/seasideripple.js');
const { part } = await import('../src/world/seasidedecor.js');
const beachSpots = await import('../src/world/beachdress.js');
const { groundStrips } = await import('../src/render/pawprints.js');

describe('first view: the boardwalk deck and the sand ripples', () => {
  const posOf = (/** @type {THREE.BufferGeometry} */ g) => Array.from(g.attributes.position.array);
  const centres = (/** @type {THREE.BufferGeometry[]} */ parts) => parts.map((g) => { g.computeBoundingBox(); const c = new THREE.Vector3(); g.boundingBox.getCenter(c); return [c.x, c.z]; });

  // The deck's geometry is in the 4 x 90 plane's own frame; seaside.js rotates it -PI/2 about x and
  // places it at (20, 0.03, 0). These rows read it where the cat sees it, so they apply that same placement.
  const worldOf = (/** @type {THREE.BufferGeometry} */ g) => g.clone().applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(20, DECK.y, 0));

  it('lays the deck the same on every build, one geometry, inside the old plane, facing up', () => {
    const a = deckGeometry(); const b = deckGeometry();
    expect(posOf(a)).toEqual(posOf(b));
    const w = worldOf(a);
    w.computeBoundingBox();
    expect(w.boundingBox.min.x).toBeCloseTo(18, 5); expect(w.boundingBox.max.x).toBeCloseTo(22, 5);
    expect(w.boundingBox.min.z).toBeCloseTo(-45, 5); expect(w.boundingBox.max.z).toBeCloseTo(45, 5);
    expect(w.boundingBox.min.y).toBeCloseTo(DECK.y - 0.015, 5); // the plain quad 1.5 cm under the boards
    expect(w.boundingBox.max.y).toBeCloseTo(DECK.y, 5);
    const n = w.attributes.normal; for (let i = 0; i < n.count; i++) expect(n.getY(i)).toBe(1);
    // winding: every triangle's face looks up
    const p = w.attributes.position;
    for (let t = 0; t < p.count; t += 3) {
      const u = [p.getX(t + 1) - p.getX(t), p.getZ(t + 1) - p.getZ(t)]; const v = [p.getX(t + 2) - p.getX(t), p.getZ(t + 2) - p.getZ(t)];
      expect(u[1] * v[0] - u[0] * v[1]).toBeGreaterThan(0);
    }
  });

  it('is a flat 4 x 90 PlaneGeometry in the scene, so groundStrips (paw prints) sees the strip at x 20, z 0', () => {
    const scene = new THREE.Scene();
    build(scene);
    const deck = scene.children.find((o) => o.isMesh && o.geometry?.type === 'PlaneGeometry' && o.geometry.parameters.width === 4 && o.geometry.parameters.height === 90);
    expect(deck).toBeTruthy();
    expect(deck.position.x).toBe(20);
    expect(deck.position.z).toBe(0);
    const s = groundStrips(scene).find((g) => Math.abs(g.x - 20) < 1e-6 && Math.abs(g.z) < 1e-6);
    expect(s).toBeTruthy();
    expect(s.halfW).toBeCloseTo(2, 6);
    expect(s.halfL).toBeCloseTo(45, 6);
  });

  it('covers the whole deck with no gap and no overlap, and its tones average 1 (as bright as the plain deck)', () => {
    let area = 0; let tone = 0; let weight = 0;
    for (const [, z0, z1, t] of deckBoards()) { expect(z0).toBeGreaterThan(z1); area += (z0 - z1) * 0.25; tone += t * (z0 - z1); weight += z0 - z1; expect(t).toBeGreaterThanOrEqual(0.9); expect(t).toBeLessThanOrEqual(1.1); }
    expect(area).toBeCloseTo(4 * 90, 6);
    expect(Math.abs(tone / weight - 1)).toBeLessThan(0.01);
  });

  it('puts a joint at each jointed board end, in the deck, never at the deck\'s ends, and stays inside its triangle budget', () => {
    const joints = deckJointParts(part);
    const jointed = deckBoards().filter((b) => b[4]);
    expect(joints).toHaveLength(jointed.length);
    expect(deckBoards().length).toBeLessThanOrEqual(600);
    for (const [x, z] of centres(joints)) { expect(x).toBeGreaterThan(18); expect(x).toBeLessThan(22); expect(z).toBeLessThan(45); expect(z).toBeGreaterThan(0); }
    const tris = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
    expect(tris(deckGeometry()) + joints.reduce((s, g) => s + tris(g), 0)).toBeLessThanOrEqual(1250);
  });

  const area = build(new THREE.Scene());
  it('puts the ripples in the same place every time, in the dry sand, clear of the boardwalk, the pier, the props and the colliders', () => {
    const a = rippleParts(part, 2); const b = rippleParts(part, 2);
    expect(a.map(posOf)).toEqual(b.map(posOf));
    expect(a.length).toBeGreaterThan(10);
    expect(a.length).toBeLessThanOrEqual(RIPPLE_DRIFTS * RIPPLE_PER_DRIFT_MAX);
    for (const g of a) {
      const p = g.attributes.position;
      expect(p.count / 3).toBe(6);
      for (let i = 0; i < p.count; i++) {
        expect(p.getX(i)).toBeLessThan(18 - 1); // never over the boardwalk (x 18..22) or the sea side
        expect(p.getX(i)).toBeGreaterThan(-13);
        expect(p.getZ(i)).toBeGreaterThan(2); expect(p.getZ(i)).toBeLessThan(44);
        expect(p.getY(i)).toBeGreaterThan(0.006); expect(p.getY(i)).toBeLessThan(0.012);
        for (const c of area.colliders) if (c.r !== undefined && c.x !== undefined) expect(Math.hypot(p.getX(i) - c.x, p.getZ(i) - c.z)).toBeGreaterThan(c.r * 0.5);
      }
    }
  });

  it('keeps clear of the beach dressing\'s painted spots (its own copy of them cannot drift)', () => {
    const { BEACH_SPOTS } = beachSpots;
    expect(PAINTED_SPOTS).toEqual([[BEACH_SPOTS.towel.x, BEACH_SPOTS.towel.z], [BEACH_SPOTS.umbrella.x, BEACH_SPOTS.umbrella.z], ...BEACH_SPOTS.castles.map((c) => [c.x, c.z])]);
  });

  it('draws about half on LOW, nothing on LITE', () => {
    const hi = rippleParts(part, 2).length; const low = rippleParts(part, 1).length; const lite = rippleParts(part, 0).length;
    expect(lite).toBe(0);
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThanOrEqual(Math.ceil(hi / 2) + 2);
  });

  it('is still: the ripples and the joints are in the sand mesh, which is not animated here (reduced motion has nothing to hold)', () => {
    const s = new THREE.Scene(); build(s);
    const sw = s.children.find((c) => c.name === 'seasideSandwork');
    expect(sw.userData.noCast).toBe(true);
    expect(s.children.filter((c) => c.name === 'seasideSandwork')).toHaveLength(1);
  });
});

// ---- Seaside beauty pass: the undergrowth (src/world/seasideundergrowth.js): two dune-plant drifts by the boardwalk's west kerb, the nature kit's meadow and sea hollies ----
const U = await import('../src/world/seasideundergrowth.js');
const KIT = await import('../src/world/natureplant.js');
describe('the undergrowth drifts', () => {
  const triangles = (/** @type {THREE.Object3D} */ o) => { let n = 0; o.traverse((m) => { const g = /** @type {THREE.Mesh} */ (m).geometry; if (g) n += (g.index ? g.index.count : g.attributes.position.count) / 3; }); return n; };
  const meadowOpts = (/** @type {string} */ tier) => ({ area: { minX: 14.9, maxX: 17.5, minZ: 24, maxZ: 43.8 }, ok: U.inDrift, count: 50, edge: 0.7, flowers: 0.6, height: 0.76, seed: U.SEED, tier, reducedMotion: false, grass: U.COLOURS.grass });
  it('the same seed gives the same plants', () => {
    const a = KIT.meadowPlacements(meadowOpts('high')), b = KIT.meadowPlacements(meadowOpts('high'));
    expect(a.length).toBeGreaterThan(30);
    expect(a).toEqual(b);
    expect(U.hollyPlaces()).toEqual(U.hollyPlaces());
  });
  it('every plant stands inside a drift, clear of the kerb, the boardwalk, the billboard and the props', () => {
    const area = build(new THREE.Scene(), {});
    const spots = [...KIT.meadowPlacements(meadowOpts('high')), ...U.hollyPlaces()];
    for (const p of spots) {
      expect(U.inDrift(p.x, p.z)).toBe(true);
      expect(p.x).toBeLessThan(17.6); // the boardwalk's kerb is at x 18
      for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r);
      for (const q of [...area.pois, ...area.collectibles, ...area.boxes, ...area.perches]) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(0.9);
      expect(Math.hypot(p.x - area.spawn.x, p.z - area.spawn.z)).toBeGreaterThan(2);
    }
  });
  it('the counts are capped, tufts are never enlarged, and the whole pass stays within 2,500 triangles', () => {
    const all = KIT.meadowPlacements(meadowOpts('high'));
    expect(all.length).toBeLessThanOrEqual(50);
    for (const p of all) expect(p.scale ?? 1).toBeLessThanOrEqual(1.05);
    expect(U.hollyPlaces().length).toBeLessThanOrEqual(3);
    const m = KIT.makeMeadow(meadowOpts('high')), h = KIT.makeFlowers({ head: 'thistle', placements: U.hollyPlaces(), colours: [...U.COLOURS.holly], seed: U.SEED, tier: 'high' });
    expect(triangles(m.object) + triangles(h.object)).toBeLessThanOrEqual(2500);
    m.dispose(); h.dispose();
  });
  it('is two draw calls, LOW draws about half, LITE nothing, and reduced motion holds one still frame', async () => {
    const run = async (/** @type {unknown} */ tier, /** @type {boolean} */ still) => {
      const scene = new THREE.Scene(), u = U.createUndergrowth({ scene, tier, reducedMotion: still });
      await u.ready;
      const tris = triangles(scene), calls = scene.children.length;
      u.update(1, { x: 17, z: 40 }); u.update(5, { x: 17, z: 40 });
      u.dispose();
      return { tris, calls, left: scene.children.length };
    };
    const hi = await run('high', false), lo = await run('low', false), lite = await run('lite', false), still = await run('high', true);
    expect(hi.calls).toBe(2);
    expect(lo.tris).toBeLessThanOrEqual(hi.tris * 0.75);
    expect(lite.tris).toBe(0); expect(lite.calls).toBe(0);
    expect(still.tris).toBe(hi.tris);
    expect(hi.left).toBe(0);
  });
  it('the Seaside life asks for it, and no random number is used', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    expect(readSource('src/world/seasidelife.js')).toMatch(/createUndergrowth/);
    expect(readSource('src/world/seasideundergrowth.js')).not.toMatch(/Math\.random/);
  });
});

// Birds and insects (src/world/seasidenature.js): three oystercatcher-style waders on the wet strip and two butterflies over the sea hollies, from the nature kit.
const NAT = await import('../src/world/seasidenature.js');
describe('the birds and insects (seasidenature.js)', () => {
  const triangles = (/** @type {THREE.Object3D} */ o) => { let n = 0; o.traverse((m) => { const g = /** @type {THREE.Mesh} */ (m).geometry; if (g) n += (g.index ? g.index.count : g.attributes.position.count) / 3; }); return n; };
  const run = async (/** @type {number} */ rung, /** @type {boolean} */ still) => {
    const scene = new THREE.Scene(), n = NAT.createSeasideNature({ scene, tier: { rung }, reducedMotion: still });
    await n.ready;
    const tris = triangles(scene), calls = scene.children.length;
    n.update(1, { x: 17, z: 40 }); n.update(5, { x: 17, z: 40 });
    const info = n.info;
    n.dispose();
    return { tris, calls, left: scene.children.length, info };
  };
  it('the same seed gives the same birds and insects, and no random number is used', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    expect(NAT.NATURE_SEED).toBe(5231);
    expect(readSource('src/world/seasidenature.js')).not.toMatch(/Math\.random|Date\.now/);
    expect(readSource('src/world/seasidelife.js')).toMatch(/createSeasideNature/);
  });
  it('the waders stand on the wet strip (east of the boardwalk) and the butterflies sit over the holly drifts', () => {
    for (const w of NAT.WADERS) expect(w.x).toBeGreaterThan(22);
    const area = build(new THREE.Scene(), {});
    for (const w of NAT.WADERS) for (const c of area.colliders) expect(Math.hypot(w.x - c.x, w.z - c.z)).toBeGreaterThan(c.r);
    expect(NAT.BUTTERFLY_HEIGHT).toBeGreaterThan(0.3);
    expect(NAT.BUTTERFLY_HEIGHT).toBeLessThan(1.2);
  });
  it('is two new draw calls, under the triangle ceiling, LOW about half, LITE nothing, and reduced motion holds one still frame', async () => {
    const hi = await run(0, false), lo = await run(3, false), lite = await run(6, false), still = await run(0, true);
    expect(hi.calls).toBe(2);
    expect(hi.info.drawCalls).toBe(2);
    expect(hi.tris).toBeLessThanOrEqual(2500);
    expect(lo.tris).toBeLessThanOrEqual(hi.tris * 0.75);
    expect(lite.tris).toBe(0); expect(lite.calls).toBe(0);
    expect(still.tris).toBe(hi.tris);
    expect(hi.left).toBe(0);
  });
});

// Wind and motion (src/world/seasidewind.js): the breeze moves what already stands there; one new mesh of blown blades.
const WIND = await import('../src/world/seasidewind.js');
describe('wind and motion (seasidewind.js)', () => {
  const { bladePlan, windGeometry, windLevel, windAt, addSeasideWind, sailWeight, canopyWeight, WIND: W } = WIND;
  const builtScene = () => { const s = new THREE.Scene(); const area = build(s); return { s, area }; };
  const boatsOf = (s) => { const out = []; s.traverse((o) => { if (o.userData.boat) out.push(o); }); return out; };
  const hullPos = (boat) => Array.from(boat.children[0].geometry.attributes.position.array);

  it('the plan is the same every time, inside the beach, and clear of paths, people, stands and colliders', () => {
    const { area } = builtScene();
    const a = bladePlan(area.colliders), b = bladePlan(area.colliders);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThanOrEqual(6);
    const spots = planMod.seasideSpots();
    for (const bl of a) for (let k = 0; k <= 12; k++) {
      const x = bl.x - (k / 12) * bl.dist, z = bl.z + (k / 12) * bl.drift;
      expect(x).toBeGreaterThan(2); expect(x).toBeLessThan(18); // sand, never the boardwalk (x 18 to 22)
      expect(z).toBeGreaterThan(-34); expect(z).toBeLessThan(48);
      for (const c of area.colliders) expect(Math.hypot(x - c.x, z - c.z)).toBeGreaterThan(c.r);
      for (const sp of spots) expect(Math.hypot(x - sp.x, z - sp.z)).toBeGreaterThan(sp.r);
    }
  });

  it('is one small mesh: at most 500 triangles, one draw call; LOW at most half, LITE none', () => {
    const hi = windGeometry('high'), lo = windGeometry('low'), li = windGeometry('lite');
    expect(hi.triangles).toBeGreaterThan(0);
    expect(hi.triangles).toBeLessThanOrEqual(W.maxTriangles);
    expect(lo.triangles).toBeLessThanOrEqual(Math.ceil(hi.triangles / 2));
    expect(lo.triangles).toBeGreaterThan(0);
    expect(li.triangles).toBe(0);
    expect(windLevel({ rung: 7 })).toBe('lite'); expect(windLevel({ name: 'low' })).toBe('low'); expect(windLevel(undefined)).toBe('high');
    const { s } = builtScene();
    const before = s.children.length;
    const w = addSeasideWind({ scene: s, tier: { rung: 0 } });
    expect(s.children.length).toBe(before + 1);
    expect(w.stats).toEqual({ triangles: hi.triangles, drawCalls: 1 });
    w.dispose(); expect(s.children.length).toBe(before);
    const none = addSeasideWind({ scene: s, tier: { bare: true } });
    expect(none.stats.drawCalls).toBe(0); expect(s.children.length).toBe(before);
  });

  it('a blade is 12 to 15 cm long and lies on the sand', () => {
    const p = windGeometry('high').geometry.attributes.position;
    let lo = 1e9, hi = -1e9, top = 0;
    for (let i = 0; i < p.count; i++) { lo = Math.min(lo, p.getX(i)); hi = Math.max(hi, p.getX(i)); top = Math.max(top, p.getY(i)); }
    expect((hi - lo) * 100).toBeGreaterThanOrEqual(12); expect((hi - lo) * 100).toBeLessThanOrEqual(15);
    expect(top).toBeLessThan(0.03);
  });

  it('reduced motion adds and patches nothing: every boat, canopy and clump is as drawn, and nothing hangs in the air', () => {
    const { s } = builtScene();
    const hulls = boatsOf(s).map(hullPos), mats = []; s.traverse((o) => { if (o.isMesh) mats.push(o.material); });
    const w = addSeasideWind({ scene: s, reducedMotion: true, tier: { rung: 0 } });
    for (let i = 0; i < 50; i++) w.update(0.1);
    expect(w.mesh).toBeNull();
    boatsOf(s).forEach((b, i) => { expect(hullPos(b)).toEqual(hulls[i]); expect(b.rotation.x).toBe(0); expect(b.rotation.z).toBe(0); expect(b.position.y).toBe(0); });
    const after = []; s.traverse((o) => { if (o.isMesh) after.push(o.material); });
    expect(after).toEqual(mats);
  });

  it('the boats rock a hand\'s breadth and the hull stays closed over the water; no boat leaves its place', () => {
    const { s } = builtScene();
    const spots = boatsOf(s).map((b) => [b.position.x, b.position.z]);
    const w = addSeasideWind({ scene: s, tier: { rung: 0 } });
    let maxRoll = 0, minY = 9, maxY = -9;
    for (let i = 0; i < 400; i++) {
      w.update(0.1);
      for (const b of boatsOf(s)) { maxRoll = Math.max(maxRoll, Math.abs(b.rotation.z), Math.abs(b.rotation.x)); minY = Math.min(minY, b.position.y); maxY = Math.max(maxY, b.position.y); }
    }
    expect(maxRoll).toBeGreaterThan(0.01); expect(maxRoll).toBeLessThan(0.06);
    expect(minY).toBeGreaterThan(-0.06);
    // the keel's highest corner (half the beam times the roll, half the length times the pitch) stays under the sea's top (y 0.05)
    expect(maxY + 1 * 0.05 + 2.25 * 0.03).toBeLessThan(0.15);
    expect(maxY).toBeLessThan(0.02);
    boatsOf(s).forEach((b, i) => { expect([b.position.x, b.position.z]).toEqual(spots[i]); });
    w.dispose();
    for (const b of boatsOf(s)) expect(b.position.y).toBe(0);
  });

  it('a sail is weighted on its free side only: the mast line (the luff and the masthead) never moves, the hull never moves', () => {
    expect(sailWeight(0.07, 0.9, -0.7)).toBe(0); expect(sailWeight(0.07, 3.4, -0.7)).toBe(0);
    expect(sailWeight(0.07, 0.9, 0.9)).toBeCloseTo(1, 5);
    expect(sailWeight(1, 0.5, 0)).toBe(0); expect(sailWeight(0.55, 1.2, 1.6)).toBe(0); // hull and wheelhouse
    const { s } = builtScene(); addSeasideWind({ scene: s, tier: { rung: 0 } });
    for (const b of boatsOf(s)) {
      const w = b.children[0].geometry.attributes.aWind, p = b.children[0].geometry.attributes.position;
      expect(w).toBeTruthy();
      for (let i = 0; i < w.count; i++) if (w.getX(i) > 0) { expect(Math.abs(p.getX(i) - 0.07)).toBeLessThan(1e-3); expect(p.getY(i)).toBeGreaterThan(0.85); }
    }
  });

  it('a canopy moves at its skirt and holds at its apex and its pole', () => {
    const c = WIND.CANOPIES[1];
    expect(canopyWeight(c.x, 2.28, c.z)).toBe(0); // the apex
    expect(canopyWeight(c.x, 1.0, c.z)).toBe(0); // the pole below
    expect(canopyWeight(c.x + c.reach, 2.07 - 0.21, c.z)).toBeGreaterThan(0.9); // the rim
    expect(canopyWeight(0, 2, 0)).toBe(0); // anywhere else
  });

  it('the gust is gentle and always positive', () => {
    for (let t = 0; t < 600; t += 0.7) { expect(windAt(t)).toBeGreaterThanOrEqual(0.2); expect(windAt(t)).toBeLessThanOrEqual(1); }
  });

  it('marram and sea holly are patched (holly stiffer), the same walk twice moves the same, and dispose puts every material back', () => {
    const run = () => { const { s } = builtScene(); const w = addSeasideWind({ scene: s, tier: { rung: 0 } }); for (let i = 0; i < 30; i++) w.update(0.1); return boatsOf(s).map((b) => [b.rotation.x, b.rotation.z, b.position.y]); };
    expect(run()).toEqual(run());
    const { s } = builtScene(); let n = 0; const before = [];
    s.traverse((o) => { if (o.isMesh && o.userData.beachPlant) before.push(o.material); });
    const w = addSeasideWind({ scene: s, tier: { rung: 0 } });
    s.traverse((o) => { if (o.isMesh && o.userData.beachPlant) { n++; expect(before).not.toContain(o.material); expect(o.material.defines.WIND_STIFF).toBe(o.userData.beachPlant === 'holly' ? '0.45' : '1.00'); } });
    expect(n).toBeGreaterThanOrEqual(6);
    w.dispose();
    s.traverse((o) => { if (o.isMesh && o.userData.beachPlant) expect(before).toContain(o.material); });
  });
});

// Beauty pass, 2026-12-22: the painted ground (src/world/seasidegroundkit.js): the nature kit's rippled sand under the beach, plus one merged mesh of marram tufts, shell-pale stones and pebbles.
describe('Seaside: the painted ground (the nature kit\'s floor, and its tufts and stones)', async () => {
  const GK = await import('../src/world/seasidegroundkit.js');
  const { beachKeepOut } = await import('../src/world/beachdress.js');
  const { seasideSpots, PIER_DECK, BOARDWALK } = await import('../src/world/seasideplan.js');
  const { readSource: groundRead } = await import('./helpers/readsrc.js');
  const lifeOf = (tier, reduced = false) => { const scene = new THREE.Scene(); const a = build(scene); const life = a.life({ scene, reducedMotion: reduced, dusk: false, player: null, doc: null, tier }); return { scene, life, a }; };
  const dressOf = (o) => o.scene.children.find((c) => c.name === 'natureground:dressing');
  const trisOf = (o) => { let n = 0; o.traverse((c) => { if (c.isMesh) n += ((c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3) * (c.isInstancedMesh ? c.count : 1); }); return n; };
  it('puts the same tufts and stones in the same places every time, inside the walk, off the boardwalk, the pier, the spots, the finds and every collider', () => {
    const o = lifeOf(null);
    const keep = [...beachKeepOut(o.a), ...o.a.colliders];
    const a = GK.seasideDressingPlacements(keep);
    expect(a.length).toBeGreaterThan(40);
    expect(JSON.stringify(GK.seasideDressingPlacements(keep))).toBe(JSON.stringify(a));
    for (const p of a) {
      expect(p.x).toBeGreaterThan(o.a.bounds.minX); expect(p.x).toBeLessThan(BOARDWALK.minX - 1);
      expect(p.z).toBeGreaterThan(o.a.bounds.minZ); expect(p.z).toBeLessThan(o.a.bounds.maxZ);
      expect(p.x > PIER_DECK.minX - 1 && p.z > PIER_DECK.minZ - 1 && p.z < PIER_DECK.maxZ + 1).toBe(false);
      for (const s of seasideSpots()) expect(Math.hypot(p.x - s.x, p.z - s.z)).toBeGreaterThan(s.r);
      for (const k of keep) expect(Math.hypot(p.x - k.x, p.z - k.z)).toBeGreaterThan(k.r);
    }
    o.life.dispose();
  });
  it('is one painted beach (no new draw, no new mesh) and one merged dressing mesh of at most 2,500 triangles, not casting, on HIGH', () => {
    const o = lifeOf(null);
    const d = dressOf(o);
    expect(d).toBeTruthy();
    expect(trisOf(d)).toBeLessThanOrEqual(2500);
    expect(d.castShadow).toBeFalsy();
    expect(o.scene.children.filter((c) => c.name === 'natureground:dressing')).toHaveLength(1);
    expect(o.scene.children.filter((c) => c.material?.name === 'natureground:sand')).toHaveLength(1);
    o.life.dispose();
  });
  it('draws about half the dressing on LOW (at most half) and none on LITE; reduced motion is the same picture; dispose puts the sand back', () => {
    const hi = trisOf(dressOf(lifeOf(null))), lo = lifeOf({ name: 'low', rung: 3 }), lite = lifeOf({ bare: true, rung: 7 });
    const loT = dressOf(lo) ? trisOf(dressOf(lo)) : 0, liteT = dressOf(lite) ? trisOf(dressOf(lite)) : 0;
    expect(loT).toBeLessThanOrEqual(hi / 2 + 1);
    expect(liteT).toBe(0);
    expect(trisOf(dressOf(lifeOf(null, true)))).toBe(hi);
    const sand = lo.scene.children.find((c) => c.material?.name === 'natureground:sand');
    lo.life.dispose(); lite.life.dispose();
    expect(sand.material.name).not.toBe('natureground:sand');
    expect(dressOf(lo)).toBeUndefined();
  });
  it('lays the sand ripples at about half strength, in patches, and none round the arrival towels (round two)', async () => {
    const { paintBytes } = await import('../src/world/naturegroundpaint.js');
    const { SEASIDE_TOWELS } = await import('../src/world/seasideplan.js');
    const o = lifeOf(null);
    const sand = o.scene.children.find((c) => c.material?.name === 'natureground:sand');
    expect(sand.material.ngUniforms.ngAmt.value.x).toBeCloseTo(0.42 * GK.RIPPLE_STRENGTH, 5);
    const r = GK.SEASIDE_GROUND_RECIPE, B = r.box, n = 512, span = B.maxX - B.minX;
    const { data, w } = paintBytes({ ...r, size: n });
    const modeAt = (x, z) => data[((Math.floor((z - B.minZ) / span * w)) * w + Math.floor((x - B.minX) / span * w)) * 4 + 3] / 255;
    for (const t of SEASIDE_TOWELS) expect(modeAt(t.x, t.z)).toBeLessThan(0.2);
    let rippled = 0, total = 0;
    for (let x = -40; x <= 10; x += 2) for (let z = -30; z <= 40; z += 2) { total++; if (modeAt(x, z) > 0.4) rippled++; }
    expect(rippled / total).toBeGreaterThan(0.05);
    expect(rippled / total).toBeLessThan(0.4);
    o.life.dispose();
  });
  it('stays in the Seaside\'s own chunk: the kit file is imported by seaside.js alone, never by start-up, and draws no random number', () => {
    expect(groundRead('src/world/seaside.js')).toMatch(/seasidegroundkit\.js/);
    expect(groundRead('src/world/seasidegroundkit.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

// Seaside beauty pass (2026-12-22): the nature corners (src/world/seasidecorners.js): a driftwood log, a root stump and a short log in marram, a few metres from the boardwalk.
const { SEASIDE_CORNERS, CORNER_REACH, STUMP_COLLIDER, cornerParts, makeSeasideCorners } = await import('../src/world/seasidecorners.js');
const { seasideSpots, BOARDWALK } = await import('../src/world/seasideplan.js');

describe('nature corners', () => {
  const area = build(new THREE.Scene());
  const keep = [...beachKeepOut(area), ...seasideSpots(), ...area.colliders.filter((k) => k !== STUMP_COLLIDER && !(k.x === STUMP_COLLIDER.x && k.z === STUMP_COLLIDER.z)), { x: area.spawn.x, z: area.spawn.z, r: 1 }, ...BEACH_SPOTS.castles.map((k) => ({ x: k.x, z: k.z, r: 1 })), { x: BEACH_SPOTS.towel.x, z: BEACH_SPOTS.towel.z, r: 1.1 }];
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const make = (/** @type {any} */ tier, reducedMotion = false) => { const scene = new THREE.Scene(); const r = makeSeasideCorners({ scene, tier, reducedMotion }); return { scene, ...r }; };

  it('is seeded: the same corners give the same bytes twice', () => {
    for (const c of SEASIDE_CORNERS) {
      const a = cornerParts(c).map((g) => Array.from(g.attributes.position.array));
      const b = cornerParts(c).map((g) => Array.from(g.attributes.position.array));
      expect(a).toEqual(b);
    }
  });

  it('stands inside its zone: dry sand 1.5 to 4.5 m from the boardwalk kerb, every piece on the ground', () => {
    for (const c of SEASIDE_CORNERS) {
      const kerb = BOARDWALK.minX - Math.max(c.x, ...c.marram.map((m) => m[0]));
      expect(kerb, c.id).toBeGreaterThanOrEqual(0.8);
      expect(BOARDWALK.minX - c.x, c.id).toBeLessThanOrEqual(5);
      for (const g of cornerParts(c)) {
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          expect(Math.hypot(p.getX(i) - c.x, p.getZ(i) - c.z), c.id).toBeLessThan(CORNER_REACH + (c.len ?? 0) / 2 + 1.4);
          expect(p.getY(i), c.id).toBeGreaterThan(-0.15);
          expect(p.getX(i), c.id).toBeLessThan(BOARDWALK.minX - 0.4);
        }
      }
    }
  });

  it('the stump has a small collider, and stands 1 m clear of every other collider and spot', () => {
    expect(area.colliders.some((k) => k.x === STUMP_COLLIDER.x && k.z === STUMP_COLLIDER.z && k.r > 0.2 && k.r <= 0.4)).toBe(true);
    for (const k of [...seasideSpots(), ...area.colliders.filter((o) => o.r !== STUMP_COLLIDER.r || o.x !== STUMP_COLLIDER.x)]) expect(Math.hypot(STUMP_COLLIDER.x - k.x, STUMP_COLLIDER.z - k.z) - k.r - STUMP_COLLIDER.r, JSON.stringify(k)).toBeGreaterThanOrEqual(1);
  });

  it('keeps off the paths, the colliders, the finds, the towel and the castles', () => {
    for (const c of SEASIDE_CORNERS) for (const [x, z] of [[c.x, c.z], ...c.marram]) {
      for (const k of keep) expect(Math.hypot(x - k.x, z - k.z), `${c.id} at ${x},${z} vs ${JSON.stringify(k)}`).toBeGreaterThanOrEqual(Math.min(k.r, 2.6) * 0.9 + 0.25);
    }
  });

  it('is capped: at most 2,500 triangles and 2 draw calls, one merged mesh and the kit marram', () => {
    const { scene, info } = make({ rung: 0 });
    expect(info.drawCalls).toBe(2);
    expect(info.triangles).toBeLessThanOrEqual(2500);
    expect(scene.children.filter((o) => o.name === 'seasideCorners')).toHaveLength(1);
    const mesh = /** @type {THREE.Mesh} */ (scene.getObjectByName('seasideCorners'));
    expect(mesh.castShadow).toBe(false);
    expect(tris(mesh.geometry)).toBeLessThanOrEqual(1700);
  });

  it('draws at most half on LOW and nothing on LITE', () => {
    const hi = make({ rung: 0 }).info, lo = make({ rung: 3 }).info, lite = make({ rung: 5 });
    expect(lo.triangles).toBeLessThanOrEqual(hi.triangles / 2 + 120);
    expect(lo.corners).toBeLessThan(hi.corners);
    expect(lite.info.triangles).toBe(0);
    expect(lite.scene.children).toHaveLength(0);
  });

  it('the Seaside life hangs them on the gulls mesh, adds nothing else to the scene and takes them away again', () => {
    const scene = new THREE.Scene();
    const life = build(scene).life({ scene, tier: { rung: 0 } });
    const gulls = /** @type {THREE.Object3D} */ (scene.getObjectByName('seasideGulls'));
    expect(gulls.children.map((o) => o.name)).toContain('seasideCorners');
    expect(scene.getObjectByName('seasideCorners')?.parent).toBe(gulls);
    expect(scene.getObjectByName('seasideCorners')?.userData.duskLawnTint).toBeTruthy();
    life.update(0.016, 1, { x: 12, z: 0 });
    life.dispose();
    expect(scene.getObjectByName('seasideCorners')).toBeFalsy();
  });

  it('holds one steady frame under reduced motion and moves nothing else', () => {
    const a = make({ rung: 0 }, true), b = make({ rung: 0 }, true);
    const mesh = /** @type {THREE.Mesh} */ (a.scene.getObjectByName('seasideCorners'));
    const before = Array.from(mesh.geometry.attributes.position.array);
    a.update(1, { x: 15, z: 38 }); a.update(9, { x: 15, z: 38 });
    expect(Array.from(mesh.geometry.attributes.position.array)).toEqual(before);
    expect(mesh.matrixAutoUpdate).toBe(true);
    expect(Array.from(/** @type {THREE.Mesh} */ (b.scene.getObjectByName('seasideCorners')).geometry.attributes.position.array)).toEqual(before); // the same on every build
    a.dispose(); b.dispose();
  });
});

describe('the wild animals (src/world/seasidewild.js: the shared animals kit, two crabs on the wet sand)', () => {
  it('stand inside their zone, off the boardwalk, the colliders and the job spots, below the cat, and are capped', async () => {
    const { WILD, wildFree, createSeasideWild } = await import('../src/world/seasidewild.js');
    const rec = build(new THREE.Scene());
    expect(WILD.length).toBeLessThanOrEqual(3);
    for (const a of WILD) {
      expect(wildFree(a.x, a.z)).toBe(true);
      expect(a.x).toBeGreaterThan(22.5); expect(a.x).toBeLessThan(25);
      for (const c of rec.colliders) expect(Math.hypot(a.x - c.x, a.z - c.z)).toBeGreaterThan(c.r + 0.3);
    }
    const w = createSeasideWild({ reducedMotion: false, tier: { rung: 0 } });
    expect(w.info.count).toBe(WILD.length);
    expect(w.info.triangles).toBeLessThanOrEqual(2500);
    expect(w.info.drawCalls).toBeLessThanOrEqual(3);
    expect(new THREE.Box3().setFromObject(w.object).max.y).toBeLessThan(0.5);
    w.dispose();
  });

  it('are seeded (the same twice), LOW draws at most half the triangles, LITE none', async () => {
    const { createSeasideWild } = await import('../src/world/seasidewild.js');
    const pose = (/** @type {number} */ rung) => {
      const w = createSeasideWild({ reducedMotion: false, tier: { rung } });
      w.update(0.05, { x: 21, z: 31 });
      const out = { tri: w.info?.triangles ?? 0, p: w.object ? w.object.children.map((c) => c.position.toArray()) : null };
      w.dispose();
      return out;
    };
    const hi = pose(0);
    expect(pose(0)).toEqual(hi);
    expect(pose(3).tri).toBeLessThanOrEqual(hi.tri / 2 + 1);
    expect(pose(7)).toEqual({ tri: 0, p: null });
  });

  it('hold a still frame under reduced motion', async () => {
    const { createSeasideWild } = await import('../src/world/seasidewild.js');
    const w = createSeasideWild({ reducedMotion: true, tier: { rung: 0 } });
    const snap = () => JSON.stringify(w.object?.children.map((c) => [c.position.toArray(), c.rotation.toArray()]));
    const a = snap();
    for (let i = 0; i < 20; i++) w.update(0.1, { x: 22.5, z: 31.5 });
    expect(snap()).toBe(a);
    w.dispose();
  });
});

// ---- Seaside beauty pass: rock and bark (src/world/seasiderock.js). The bluff and the overlook wear weathered beds, joints and pits; the boulders are worn stone. Rows, not a new file. ----
describe('Seaside rock and bark', () => {
  const rockScene = () => { const s = new THREE.Scene(); build(s); return s; };
  const boxes = (s) => s.children.filter((c) => c.isMesh && c.geometry.type === 'BoxGeometry' && c.geometry.parameters.height === 8);
  const trisOf = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

  it('is the same every build (seeded by position only)', () => {
    const a = rockScene(); const c = rockScene();
    const stones = (s) => s.children.filter((c) => c.isMesh && c.geometry.attributes.color && c.geometry.attributes.position.count === 240 && Math.abs(c.position.y - 0.3) < 1e-9);
    const arr = (s) => [...boxes(s), ...stones(s)].flatMap((m) => [Array.from(m.geometry.attributes.position.array), Array.from(m.geometry.attributes.color.array)]);
    expect(arr(a).length).toBe(18);
    expect(arr(a)).toEqual(arr(c));
  });

  it('the faces nobody sees are not drawn, and the two rock boxes together draw fewer triangles than before the pass (7056 + 2320)', () => {
    const [cliff, overlook] = boxes(rockScene());
    for (const m of [cliff, overlook]) { expect(m.geometry.groups[3].count).toBe(0); expect(m.geometry.groups[5].count).toBe(0); expect(m.geometry.groups[4].count).toBeGreaterThan(0); }
    expect(trisOf(cliff.geometry) + trisOf(overlook.geometry)).toBeLessThanOrEqual(7056 + 2320);
  });

  it('the beds, joints and pits are painted, not cut: the face depth is a function of the column alone, and the face carries many distinct tones', () => {
    const [cliff] = boxes(rockScene());
    const pos = cliff.geometry.attributes.position;
    const col = cliff.geometry.attributes.color;
    const g = cliff.geometry.groups[4];
    const idx = cliff.geometry.index.array;
    const depthAt = new Map(); const tones = new Set(); let flat = 0; let seen = 0;
    for (let k = g.start; k < g.start + g.count; k++) {
      const v = idx[k]; const d = Math.round((9 - pos.getZ(v)) * 1e4); const x = pos.getX(v).toFixed(3);
      if (depthAt.has(x)) expect(depthAt.get(x)).toBe(d); else depthAt.set(x, d);
      tones.add(Math.round((col.getX(v) + col.getY(v) + col.getZ(v)) * 200)); seen++; if (d < 1) flat++;
    }
    expect(tones.size).toBeGreaterThan(40);
    expect(flat).toBeGreaterThan(seen * 0.03);
  });

  it('never leaves its box: every push is into the rock (the collider line stays on the face)', () => {
    for (const m of boxes(rockScene())) {
      const { width, depth } = m.geometry.parameters; const pos = m.geometry.attributes.position;
      for (let v = 0; v < pos.count; v++) { expect(Math.abs(pos.getX(v))).toBeLessThanOrEqual(width / 2 + 1e-5); expect(Math.abs(pos.getZ(v))).toBeLessThanOrEqual(depth / 2 + 1e-5); }
    }
  });

  it('the seven beach boulders are worn vertex-coloured stone, still at their places, no taller than the old ones (top 0.8) so the perches stand on them', () => {
    const s = rockScene();
    const rocks = s.children.filter((c) => c.isMesh && c.geometry.attributes.color && c.geometry.attributes.position.count === 240 && Math.abs(c.position.y - 0.3) < 1e-9);
    expect(rocks).toHaveLength(7);
    for (const r of rocks) {
      r.geometry.computeBoundingBox();
      expect(r.position.y + r.geometry.boundingBox.max.y).toBeLessThanOrEqual(0.8 + 0.06);
      expect(r.material.vertexColors).toBe(true);
    }
  });
});
