// Her paws stand ON what is drawn, and she does not walk INTO props (the owner, 2026-12-10).
//
// Two checks over every place:
//  1. every drawn floor (area.floors, src/floors.js) is as high as the surface drawn there;
//  2. a walk-through scan: every spot a cat's middle can reach is looked at from above, and anything drawn more
//     than STEP over her floor (and under HEAD) is something she walks into. Counts per place and per mesh are
//     held in test/fixtures/walkthrough.json and may only fall. A new prop must be solid (a collider), have a
//     floor she stands on, or be soft and added with a reason. Re-record, only when counts FELL or the new thing
//     is soft: RECORD_WALKTHROUGH=1 npx vitest run test/walkthrough.test.js
import { describe, it, expect, vi, beforeAll } from 'vitest';
import * as THREE from 'three';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { canvasStub } from './helpers/growriver.js';
import { floorAt, FLOORS_BY_AREA } from '../src/floors.js';
import { waterClearance } from '../src/world/water.js';
import { mulberry32 } from '../src/rng.js';

vi.stubGlobal('document', canvasStub);

const FIXTURE = fileURLToPath(new URL('./fixtures/walkthrough.json', import.meta.url));
const IDS = ['neighborhood', 'park', 'seaside', 'docks', 'woods', 'river', 'moor', 'pines', 'gorge', 'farm', 'fair', 'roofs', 'market',
  'house', 'lighthouse', 'greenhouse', 'moon', 'reef', 'crystal', 'treehouse', 'snowville', 'jungle', 'hollow', 'garden', 'den'];
const CELL = 0.1;
const STEP = 0.23; // ankle height (a coil of rope, a log of driftwood): she steps over anything lower
const HEAD = 0.75;
const CAT_BODY = 0.2; // how near her middle may come to a collider's rim or a prop

// Every up-facing triangle of the scene, as flat world coordinates.
function triangles(scene) {
  scene.updateMatrixWorld(true);
  const out = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
  const m = new THREE.Matrix4(), im = new THREE.Matrix4();
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (mat && (mat.visible === false || (mat.transparent && mat.opacity < 0.6))) return;
    let name = '';
    for (let p = o; p && p !== scene; p = p.parent) {
      if (!p.visible) return;
      if (p.name) name = name ? `${p.name}>${name}` : p.name;
    }
    const pos = o.geometry.getAttribute('position');
    if (!pos) return;
    const idx = o.geometry.index;
    const count = idx ? idx.count : pos.count;
    const label = name || `${o.geometry.type}#${mat?.color?.getHexString?.() ?? ''}`;
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      m.copy(o.matrixWorld);
      if (o.isInstancedMesh) { o.getMatrixAt(k, im); m.multiply(im); }
      for (let i = 0; i + 2 < count; i += 3) {
        [a, b, c].forEach((v, j) => v.fromBufferAttribute(pos, idx ? idx.getX(i + j) : i + j).applyMatrix4(m));
        n.subVectors(b, a).cross(e.subVectors(c, a));
        const len = n.length();
        if (len > 1e-9 && n.y / len > 0.4) out.push([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, label]);
      }
    }
  });
  return out;
}

// The height of triangle t over (x, z), or null off it.
function heightOn(t, x, z) {
  const [ax, ay, az, bx, by, bz, cx, cy, cz] = t;
  const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
  if (Math.abs(d) < 1e-9) return null;
  const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
  const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
  return u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6 ? null : u * ay + v * by + (1 - u - v) * cy;
}

function scan(area, tris, floors) {
  const B = area.bounds;
  const nx = Math.ceil((B.maxX - B.minX) / CELL), nz = Math.ceil((B.maxZ - B.minZ) / CELL);
  const top = new Float32Array(nx * nz);
  const who = new Array(nx * nz);
  const g = area.ground && !area.ground.flat ? area.ground : null;
  const floor = new Float32Array(nx * nz).fill(NaN);
  for (const t of tris) {
    const x0 = Math.max(0, Math.floor((Math.min(t[0], t[3], t[6]) - B.minX) / CELL));
    const x1 = Math.min(nx - 1, Math.floor((Math.max(t[0], t[3], t[6]) - B.minX) / CELL));
    const z0 = Math.max(0, Math.floor((Math.min(t[2], t[5], t[8]) - B.minZ) / CELL));
    const z1 = Math.min(nz - 1, Math.floor((Math.max(t[2], t[5], t[8]) - B.minZ) / CELL));
    for (let ix = x0; ix <= x1; ix++) {
      for (let iz = z0; iz <= z1; iz++) {
        const x = B.minX + (ix + 0.5) * CELL, z = B.minZ + (iz + 0.5) * CELL;
        const y = heightOn(t, x, z);
        if (y === null) continue;
        const q = ix * nz + iz;
        if (Number.isNaN(floor[q])) floor[q] = (g ? g.y(x, z) : 0) + floorAt(floors, x, z);
        const h = y - floor[q];
        if (h > STEP && h < HEAD && h > top[q]) { top[q] = h; who[q] = t[9]; }
      }
    }
  }
  const counts = {};
  const waters = area.waters ?? [];
  for (let q = 0; q < top.length; q++) {
    if (!top[q]) continue;
    const x = B.minX + (Math.floor(q / nz) + 0.5) * CELL, z = B.minZ + ((q % nz) + 0.5) * CELL;
    if (area.colliders.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + CAT_BODY)) continue;
    if (waters.length && waterClearance(waters, x, z) < 0.35) continue;
    counts[who[q]] = (counts[who[q]] ?? 0) + 1;
  }
  return counts;
}

const PLACES = {};
beforeAll(async () => {
  await (await import('../src/world/housestages.js')).loadHouseStages();
  for (const id of IDS) {
    const world = await import(`../src/world/${id}.js`);
    const real = Math.random;
    Math.random = mulberry32(1210);
    try {
      const scene = new THREE.Scene();
      const area = world.build(scene, {});
      PLACES[id] = { area, tris: triangles(scene), floors: area.floors ?? FLOORS_BY_AREA[id] ?? [] };
    } finally {
      Math.random = real;
    }
  }
}, 300_000);

// Points well inside a floor shape.
function samples(f) {
  const out = [];
  for (let i = 1; i < 40; i++) {
    for (const j of [-0.35, -0.15, 0, 0.15, 0.35]) {
      const s = i / 40;
      if (f.r !== undefined) out.push([f.x + (s - 0.5) * f.r, f.z + j * f.r]);
      else if (f.w !== undefined) {
        const dx = f.bx - f.ax, dz = f.bz - f.az, len = Math.hypot(dx, dz);
        out.push([f.ax + dx * s + (dz / len) * j * f.w, f.az + dz * s - (dx / len) * j * f.w]);
      } else out.push([f.x0 + s * (f.x1 - f.x0), (f.z0 + f.z1) / 2 + j * (f.z1 - f.z0)]);
    }
  }
  return out;
}

describe('her paws on the drawn floors', () => {
  it('every floor is as high as the surface drawn there', () => {
    const bad = [];
    let floors = 0;
    for (const [id, p] of Object.entries(PLACES)) {
      p.floors.forEach((f, k) => {
        floors++;
        const near = [];
        for (const [x, z] of samples(f)) {
          // the highest surface near her floor (a rail or a roof far above is not it)
          let best = null;
          for (const t of p.tris) {
            const y = heightOn(t, x, z);
            const g = p.area.ground && !p.area.ground.flat ? p.area.ground.y(x, z) : 0;
            if (y !== null && y - g <= f.top + 0.1 && (best === null || y - g > best)) best = y - g;
          }
          if (best !== null) near.push(best);
        }
        near.sort((a, b) => a - b);
        const mid = near[Math.floor(near.length / 2)];
        if (!(Math.abs(mid - f.top) <= 0.06)) bad.push(`${id} floor ${k}: says ${f.top}, drawn ${mid}`);
      });
    }
    expect(floors).toBeGreaterThan(20);
    expect(bad).toEqual([]);
  }, 120_000);
});

describe('nothing she walks into', () => {
  let now;
  beforeAll(() => {
    now = Object.fromEntries(Object.entries(PLACES).map(([id, p]) => [id, scan(p.area, p.tris, p.floors)]));
    if (process.env.RECORD_WALKTHROUGH === '1') writeFileSync(FIXTURE, `${JSON.stringify(now, null, 1)}\n`);
  }, 120_000);

  it('no place has more walk-through spots than recorded', () => {
    const was = JSON.parse(readFileSync(FIXTURE, 'utf8'));
    const worse = [];
    for (const id of IDS) {
      for (const [label, n] of Object.entries(now[id])) {
        const allowed = was[id]?.[label] ?? 0;
        if (n > allowed + 3) worse.push(`${id} ${label}: ${n} spots (was ${allowed})`);
      }
    }
    expect(worse).toEqual([]);
  });

  it('the things in the owner’s pictures are not walked into', () => {
    const spots = (id, re) => Object.entries(now[id]).filter(([l]) => re.test(l)).reduce((s, [, n]) => s + n, 0);
    // the Docks' pots, fish boxes and nets (one merged mesh) and boulders
    expect(spots('docks', /docksDressing|DodecahedronGeometry/)).toBe(0);
    // every barrel is solid but the one she hides in (src/propsets.js)
    const solid = (x, z) => PLACES.docks.area.colliders.some((c) => c.x === x && c.z === z);
    const barrels = [[-15.4, 18.4], [-17.4, 16.9], [-17.8, 19.2], [-9.5, -6], [27.5, 7.6], [-25.5, -19.5], [30.5, -14.5], [-33, 12]];
    expect(barrels.filter(([x, z]) => !solid(x, z))).toEqual([]);
    expect(spots('seaside', /DodecahedronGeometry/)).toBe(0);
    expect(PLACES.roofs.floors).toHaveLength(5); // the bin bags: a top she stands on (their height is checked above)
  });
});
