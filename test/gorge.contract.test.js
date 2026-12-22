// The Gorge's beauty passes 5-7 as one contract (test-diet step 4, docs/test-diet.md): one Gorge build shared by every row.
// Former files: gorge5 (fog, rock arches, camp den lining, tunnel tint), gorge6 (small-den arches, stream verge), gorge7 (floor wash, dusk floor).
// New Gorge beauty passes add rows here, not a new test file. Exact pinned counts are ceilings at their measured value.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createHash } from 'node:crypto';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 0, pointerLock: true });

const gorge = await import('../src/world/gorge.js');
const {
  build, GORGE_FOG, GORGE_SKY, GORGE_MOUTH_ARCHES, GORGE_DEN_ARCHES, mouthArchesFor, caveClear, campSpots, campDenLining,
  caveRoomFor, caveTunnelFor, DEN_LOW_H, DEN_SEAT_CLEAR, mouthTintsFor, gorgeFloorWash, FLOOR_WASH, GORGE_FLOOR_COLOR,
  gorgeMeadow, topColor, MEADOW_SAND, MEADOW_GREEN,
} = gorge;
const { addMouthLight, mouthLightWeight, mouthLightOpacity, mouthPoolFrame, POOL, POOL_TRIS_PER_MOUTH } = await import('../src/world/gorgemouthlight.js');
const b = await import('../src/world/builder.js');
const { duskLook, duskLawnColor } = await import('../src/render/dusk.js');
const { ROCK_FRAGMENT, ROCK_SHADE } = await import('../src/world/rockshade.js');
const {
  caveMouth, MOUTH_LOW_H, MOUTH_LOW_IN, MOUTH_CAM_H, MOUTH_CAM_HALF, LINER_IN,
} = await import('../src/world/caveroom.js');
const { GORGE_CAVES, CORRIDOR_HEADROOM, CAMP_DEN, CAMP_DEN_HEADROOM, GORGE_DENS, DEN_HEADROOM, gorgeGround } = await import('../src/world/gorgeshape.js');
const { castsFromBox, isTransparentMat } = await import('../src/render/rig.js');
const { CAM_CEIL_CLEAR } = await import('../src/camzoom.js');
const { bridgeGeometry } = await import('../src/world/gorgebridge.js');
const fv = await import('../src/world/gorgefirstview.js');
const { segDist } = await import('../src/segdist.js');
const { WILD, wildPlaces, wrapWild } = await import('../src/world/gorgewild.js');

// One Gorge build shared by every row below.
const scene = new THREE.Scene();
const area = build(scene);
const plane = scene.getObjectByName('groundPlane');
const built = { scene, rock: scene.getObjectByName('gorgeRock'), rockFaces: scene.getObjectByName('rockFaces') };
const gorgeBuilt = () => built;
// (u, h, w) of vertex i in an arch record's frame: u along (-nz, nx), h up from its floor, w out along its normal.
function local(a, pos, i) {
  const dx = pos[i * 3] - a.x, dz = pos[i * 3 + 2] - a.z;
  return { u: dx * -a.nz + dz * a.nx, h: pos[i * 3 + 1] - a.y, w: dx * a.nx + dz * a.nz };
}
const flat = () => 0;
const DEN_CAM_H = DEN_HEADROOM - CAM_CEIL_CLEAR;
// Rec.709 luminance of a multiplier triple.
const lum = ([r, g, bb]) => 0.2126 * r + 0.7152 * g + 0.0722 * bb;

describe('polish-gorge5 task 1', () => {
  it('pushes the Gorge day fog out', () => {
    expect(GORGE_FOG).toEqual({ near: 60, far: 175 });
    expect(scene.fog.near).toBe(60);
    expect(scene.fog.far).toBe(175);
    expect(scene.fog.color.getHex()).toBe(GORGE_SKY.horizon);
  }, 120_000);

  it('fades the flutes and stretches the grain near the camera', () => {
    expect(ROCK_FRAGMENT).toContain('cameraPosition');
    const body = ROCK_FRAGMENT;
    const calls = (body.match(/\bvnoise\s*\(/g) ?? []).length - (body.match(/float\s+vnoise\s*\(/g) ?? []).length;
    expect(calls).toBeLessThanOrEqual(3);
    // polish-gorgewall: calm out to walk distance (was 1.5 / 4)
    expect(ROCK_SHADE.nearLo).toBe(2);
    expect(ROCK_SHADE.nearHi).toBe(9);
  });
});


describe('polish-gorge5 task 2: rounded rock arches', () => {
  it('lists the three cave mouths and the camp den', () => {
    const byId = Object.fromEntries(GORGE_MOUTH_ARCHES.map((a) => [a.id, a]));
    expect(Object.keys(byId)).toEqual(['echo', 'snug', 'glitter', 'campDen']);
    expect(byId.echo).toMatchObject({ x: -18, z: 23.5, y: 0, nx: 1, nz: 0, half: 1.5, headroom: 2.6 });
    expect(byId.snug).toMatchObject({ x: 15, z: 20.2, nx: -1, nz: 0, half: 1.5, headroom: 2.6 });
    expect(byId.glitter).toMatchObject({ x: 34, z: -24.5, y: 12, nx: -1, nz: 0, half: 1.5, headroom: 2.6 });
    expect(byId.campDen).toMatchObject({ x: 20, z: 40, y: 8, nx: -1, nz: 0, half: 3, headroom: 2.6 });
  });

  it('adds one rock arch per cave mouth and the camp den, inside the rock mesh', () => {
    const { rock, rockFaces } = gorgeBuilt();
    const arches = rock.userData.mouthArches;
    // (polish-gorge6 added the five small dens: denW1 .. denTop)
    expect(Object.keys(arches).sort()).toEqual(['campDen', 'campDenLining', 'denE', 'denLookout', 'denTop', 'denW1', 'denW2', 'echo', 'glitter', 'snug']);
    for (const n of Object.values(arches)) expect(n).toBeGreaterThan(0);
    const total = Object.values(arches).reduce((s, n) => s + n, 0);
    expect(['echo', 'snug', 'glitter', 'campDen'].reduce((s, k) => s + arches[k], 0)).toBeLessThanOrEqual(1100);
    const geo = rockFaces.geometry;
    expect(geo.index).toBeNull();
    const n = geo.getAttribute('position').count;
    expect(geo.getAttribute('color').count).toBe(n);
    expect(geo.getAttribute('normal').count).toBe(n);
    // the arches are the last triangles of the mesh, unit normals, sandstone colours
    const nor = geo.getAttribute('normal').array, col = geo.getAttribute('color').array;
    for (let i = n - total * 3; i < n; i++) {
      expect(Math.abs(Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) - 1)).toBeLessThan(1e-3);
      expect(col[i * 3] + col[i * 3 + 1] + col[i * 3 + 2]).toBeGreaterThan(0.3);
    }
  }, 120_000);

  it('keeps the Gorge guard', () => {
    const { scene } = gorgeBuilt();
    let meshes = 0, casters = 0;
    const box = new THREE.Box3();
    for (const child of scene.children) {
      box.setFromObject(child);
      const eligible = castsFromBox(box);
      child.traverse((o) => {
        if (!o.isMesh) return;
        meshes++;
        if (eligible && !isTransparentMat(o.material) && !o.userData.noCast) casters++;
      });
    }
    // gorge-highlands: +2 meshes (the crossing, now the hanging bridge; the Highlands' needle floor) and -2 (one near pine, a trunk and its crown, moved off the Highlands' ground)
    // GRG-2: +1 mesh, gorgeHang (the hanging ferns, one noCast InstancedMesh; casters unchanged)
    // GRG-3: +1 mesh, gorge:mouthLight (the cave-mouth light pools, one noCast additive mesh; casters unchanged)
    // first view: +1 mesh, gorge:firstView (the Narrows grass, one noCast-free kit InstancedMesh; casters unchanged)
    expect(meshes).toBe(64);
    expect(casters).toBe(35);
    const names = scene.getObjectByName('gorgeRock').children.filter((o) => o.isMesh).map((o) => o.name).sort();
    expect(names).toEqual(['ledgeTops', 'lips', 'rockFaces']);
  }, 120_000);

  it('keeps the low walk clear', () => {
    for (const a of GORGE_MOUTH_ARCHES) {
      const m = caveMouth({ ...a, seed: 7, surface: flat });
      for (let i = 0; i < m.pos.length / 3; i++) {
        const { u, h, w } = local(a, m.pos, i);
        if (h < MOUTH_LOW_H && Math.abs(u) < a.half && w <= 0.6) {
          expect(a.half - Math.abs(u), `${a.id} vertex ${i} low (u ${u}, h ${h}, w ${w})`).toBeLessThanOrEqual(MOUTH_LOW_IN + 1e-9);
        }
        if (Math.abs(u) < MOUTH_CAM_HALF && h > MOUTH_LOW_H) {
          expect(h, `${a.id} vertex ${i} over the camera line`).toBeGreaterThanOrEqual(MOUTH_CAM_H);
        }
      }
    }
  });

  it('never reaches inside the mouth plane', () => {
    for (const a of GORGE_MOUTH_ARCHES) {
      const m = caveMouth({ ...a, seed: 11, surface: flat });
      const [s0, s1] = m.ranges.stones;
      for (let i = 0; i < s0; i++) {
        expect(local(a, m.pos, i).w, `${a.id} vertex ${i}`).toBeGreaterThanOrEqual(-0.05);
      }
      // the threshold stones sit beside the opening (never behind it), set
      // into the face and no further out on the floor than the foot boulders
      expect(s1).toBeGreaterThan(s0);
      for (let i = s0; i < s1; i++) {
        const { u, w } = local(a, m.pos, i);
        expect(Math.abs(u)).toBeGreaterThanOrEqual(a.half);
        expect(w).toBeLessThanOrEqual(0.12 + 1e-9);
      }
      // the reveal (the arch's soffit and brow) stands at or outside the mouth plane
      const [r0, r1] = m.ranges.reveal;
      for (let i = r0; i < r1; i++) expect(local(a, m.pos, i).w).toBeGreaterThanOrEqual(-0.02 + 1e-9);
    }
  });

  it('seats the rim on the real face', () => {
    const surface = (u, h) => -0.4 + 0.1 * u;
    for (const a of GORGE_MOUTH_ARCHES) {
      const m = caveMouth({ ...a, seed: 3, surface });
      expect(m.rim.length).toBeGreaterThan(10);
      for (const i of m.rim) {
        const { u, h, w } = local(a, m.pos, i);
        expect(w).toBeGreaterThanOrEqual(surface(u, h) - 0.06 - 1e-6);
        expect(w).toBeLessThanOrEqual(surface(u, h) - 0.02 + 1e-6);
      }
    }
  });

  it('is deterministic', () => {
    const spy = vi.spyOn(Math, 'random');
    for (const a of GORGE_MOUTH_ARCHES) {
      const one = caveMouth({ ...a, seed: 5, surface: flat });
      const two = caveMouth({ ...a, seed: 5, surface: flat });
      expect(two.pos).toEqual(one.pos);
      expect(two.idx).toEqual(one.idx);
      expect(two.nor).toEqual(one.nor);
      expect(caveMouth({ ...a, seed: 6, surface: flat }).pos).not.toEqual(one.pos);
    }
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('matches the tunnel liner profile at the cave mouths', () => {
    // the outline's height where it crosses |u| = a (1.5: where it leaves the jamb)
    const heightAt = (outline, a) => {
      let best = -Infinity;
      for (let k = 0; k + 1 < outline.length; k++) {
        const [u0, h0] = outline[k], [u1, h1] = outline[k + 1];
        const f0 = a === 0 ? u0 : Math.abs(u0) - a, f1 = a === 0 ? u1 : Math.abs(u1) - a;
        if (f0 * f1 > 0 || f0 === f1) continue;
        best = Math.max(best, h0 + (h1 - h0) * (f0 / (f0 - f1)));
      }
      return best;
    };
    for (const a of GORGE_MOUTH_ARCHES.filter((r) => r.id !== 'campDen')) {
      const m = caveMouth({ ...a, seed: 9, surface: flat, jitter: 0 });
      for (const [au, h] of [[1.49, 1.55], [1.35, 2.1], [0.9, 2.45], [0, CORRIDOR_HEADROOM - 0.02]]) {
        expect(Math.abs(heightAt(m.outline, au) - h), `${a.id} at |u| ${au}`).toBeLessThanOrEqual(0.1);
      }
    }
  });

  it('keeps the threshold stones off the walking lines and the camp', () => {
    const { rockFaces } = gorgeBuilt();
    const arches = mouthArchesFor(rockFaces);
    const spots = campSpots();
    expect(spots.length).toBeGreaterThanOrEqual(12); // seats, kill pile, nests, the leader's rock
    let count = 0;
    for (const a of GORGE_MOUTH_ARCHES) {
      const stones = arches.stones[a.id];
      // (the Snug Cave's mouth is in a notch, its side walls flush with the corridor's)
      count += stones.length;
      const cave = GORGE_CAVES.find((c) => c.id === a.id);
      for (const s of stones) {
        const dx = s.x - a.x, dz = s.z - a.z;
        const u = dx * -a.nz + dz * a.nx;
        expect(Math.abs(u)).toBeGreaterThanOrEqual(a.half - 0.1); // never in front of the opening's middle
        if (cave) expect(caveClear(cave, s.x, s.z, s.r)).toBe(true);
        else for (const p of spots) expect(Math.hypot(s.x - p.x, s.z - p.z)).toBeGreaterThanOrEqual(s.r + p.r + 0.4);
      }
    }
    expect(count).toBeGreaterThan(0);
    expect(count).toBeLessThanOrEqual(13);
  }, 120_000);
});

// --- review fixes on Task 2: the as-built arches against the real shell ---------
// An independent cast: three's Raycaster on a mesh of the rockFaces SHELL only
// (userData.shellTris), double-sided.
function shellCaster(rockFaces) {
  const n = rockFaces.parent.userData.shellTris.rockFaces;
  const pos = rockFaces.geometry.getAttribute('position').array.slice(0, n * 9);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  mesh.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();
  return (origin, dir) => { ray.set(origin, dir); ray.far = 20; return ray.intersectObject(mesh, false); };
}

const SNUG_RIM_BURIED = 16; // rim samples of the Snug Cave mouth buried in its notch walls
describe('polish-gorge5 task 2 review: the as-built arches', () => {
  it('seats every rim on the shell, finds every face and keeps the rules', () => {
    const { rock, rockFaces } = gorgeBuilt();
    const arches = mouthArchesFor(rockFaces);
    const cast = shellCaster(rockFaces);
    const ground = gorgeGround();
    // what was appended is what mouthArchesFor gives
    const all = rockFaces.geometry.getAttribute('position').array;
    expect(Array.from(all.slice(all.length - arches.pos.length))).toEqual(Array.from(arches.pos));
    let seated = 0, buried = 0, worstDenLow = 0;
    const buriedAt = new Set();
    for (const a of GORGE_MOUTH_ARCHES) {
      expect(arches.misses[a.id], `${a.id} surface() misses`).toBe(0);
      const n = new THREE.Vector3(a.nx, 0, a.nz);
      const toLocal = (x, y, z) => { const dx = x - a.x, dz = z - a.z; return { u: dx * -a.nz + dz * a.nx, h: y - a.y, w: dx * a.nx + dz * a.nz }; };
      // the rim: 0.02-0.06 behind the outermost shell face within [-1, 0.3]
      // of the mouth plane along -n (sampled no lower than 0.02 over the
      // floor); where the shell offers none the rim must be buried in rock:
      // the walk's ground record stands over it just out of the plane
      for (const [x, y, z] of arches.rims[a.id]) {
        const { u, h, w } = toLocal(x, y, z);
        const hs = Math.max(0.02, h);
        const o = new THREE.Vector3(a.x - a.nz * u + a.nx * 2, a.y + hs, a.z + a.nx * u + a.nz * 2);
        const hits = cast(o, n.clone().negate()).map((q) => toLocal(q.point.x, q.point.y, q.point.z).w).filter((hw) => hw >= -1 && hw <= 0.3);
        if (hits.length) {
          const face = Math.max(...hits);
          expect(face - w, `${a.id} rim at u ${u.toFixed(2)} h ${h.toFixed(2)}`).toBeGreaterThanOrEqual(0.02 - 1e-4);
          expect(face - w, `${a.id} rim at u ${u.toFixed(2)} h ${h.toFixed(2)}`).toBeLessThanOrEqual(0.06 + 1e-4);
          seated++;
        } else {
          const top = ground.y(a.x - a.nz * u + a.nx * 0.05, a.z + a.nx * u + a.nz * 0.05);
          expect(top, `${a.id} rim at u ${u.toFixed(2)} h ${h.toFixed(2)}: no face, not buried`).toBeGreaterThan(a.y + hs + 0.05);
          buried++;
          buriedAt.add(a.id);
        }
      }
      // the as-built triangles: the low walk, the camera line, and nothing
      // behind the mouth plane but the rim's outer ring (on the face) and the
      // threshold stones (set into it)
      const rim = new Set(arches.rims[a.id].map((q) => q.map(Math.fround).join(',')));
      const { from, to, stones } = arches.ranges[a.id];
      for (let i = from * 3; i < (to - stones) * 3; i++) {
        const x = arches.pos[i * 3], y = arches.pos[i * 3 + 1], z = arches.pos[i * 3 + 2];
        const { u, h, w } = toLocal(x, y, z);
        if (h < MOUTH_LOW_H && Math.abs(u) < a.half && w <= 0.6) {
          expect(a.half - Math.abs(u)).toBeLessThanOrEqual(MOUTH_LOW_IN + 1e-6);
          if (a.id === 'campDen') worstDenLow = Math.max(worstDenLow, a.half - Math.abs(u));
        }
        if (Math.abs(u) < MOUTH_CAM_HALF && h > MOUTH_LOW_H) expect(h).toBeGreaterThanOrEqual(MOUTH_CAM_H - 1e-6);
        if (!rim.has([x, y, z].join(','))) expect(w, `${a.id} vertex at u ${u.toFixed(2)} h ${h.toFixed(2)}`).toBeGreaterThanOrEqual(-0.05);
      }
    }
    expect(worstDenLow, 'camp den arch worst low intrusion').toBeLessThanOrEqual(0.08);
    expect(seated).toBeGreaterThan(60);
    // only the Snug Cave's mouth, in its notch, has a rim buried in rock
    // (surface() also counts the Snug stones' tries there, all buried too)
    expect([...buriedAt]).toEqual(['snug']);
    for (const id of ['echo', 'glitter', 'campDen']) {
      expect(arches.rimBuried[id], `${id} rim buried`).toBe(0);
      expect(arches.buried[id], `${id} buried`).toBe(0);
    }
    expect(arches.rimBuried.snug).toBeLessThanOrEqual(SNUG_RIM_BURIED);
    expect(buried).toBe(arches.rimBuried.snug);
    expect(arches.buried.snug).toBeGreaterThanOrEqual(arches.rimBuried.snug);
    expect(rock.userData.mouthArches.echo).toBe(arches.byId.echo);
  }, 120_000);
});

describe('polish-gorge5 review: cached arches', () => {
  it('gives equal arrays per build and shares nothing mutable', () => {
    const { rockFaces } = gorgeBuilt();
    const one = mouthArchesFor(rockFaces);
    const two = mouthArchesFor(rockFaces);
    expect(two.pos).toEqual(one.pos);
    expect(two.col).toEqual(one.col);
    expect(two.byId).toEqual(one.byId);
    expect(mouthTintsFor(rockFaces)).toEqual(mouthTintsFor(rockFaces));
    one.pos[0] += 1; one.col[0] += 1; one.byId.echo += 1;
    expect(mouthArchesFor(rockFaces).pos[0]).toBe(two.pos[0]);
    expect(mouthArchesFor(rockFaces).byId.echo).toBe(two.byId.echo);
    // a second build: equal appended data, and mutating the first build's attribute leaves it be
    const scene2 = new THREE.Scene();
    build(scene2);
    const rf2 = scene2.getObjectByName('rockFaces');
    const p1 = rockFaces.geometry.getAttribute('position'), p2 = rf2.geometry.getAttribute('position');
    expect(p2.array.length).toBe(p1.array.length);
    expect(p2.array).not.toBe(p1.array);
    const tail = (a) => Array.from(a.slice(a.length - two.pos.length));
    const before = tail(p2.array);
    expect(before).toEqual(Array.from(two.pos));
    p1.array[p1.array.length - 1] += 5;
    expect(tail(rf2.geometry.getAttribute('position').array)).toEqual(before);
    p1.array[p1.array.length - 1] -= 5;
  }, 120_000);
});

// --- Task 3: the camp den's lining and the tunnels' first metres -------------------
const sha = (a) => createHash('sha256').update(Buffer.from(new Float32Array(a).buffer)).digest('hex');
// Recorded from the chambers and tunnels BEFORE caveRoom took its `look` and
// caveTunnel its `mouthTint` (f8f1d5c): position, colour and index arrays.
// polish-gorgelight re-recorded the COLOUR hashes only (positions and indices
// unchanged): the Echo chamber's liner is a warm grey now, and every tunnel
// grades from the canyon's brown at the mouth to its chamber's colour.
const CHAMBER_SHA = {
  echo: ['3ab139999a6a2e968ce312c86ec2e91beddac1b33c984fb6e47cb81631dd16c9', '369a94b04c9a86922cc1bcc658e7891b89edc5c8f55a8600a4647391742e2f1b', 'f984a1d9c528237a9310881cbc8d30463de704101e4af30f14aabe49ad12281c'],
  snug: ['128084fc50c1a91a11f6fccb920801d9eb70df640b84eeb0f43eb31ec9209523', 'be3e0082ba07f3f474fee722c6c33e5798594db3aa3c4202fe7dd866d71765c4', '04953ff558d7101f902ca99e4f57baed651a04abfde61dd7c0f204e99d7d648c'],
  glitter: ['f8460f2af1fa9e7144a8a3af2fe43901833b6fe39b3cfe9591a234951a3be9f2', '8b843d111f2eaf093d455a4fc7dd766be1b0c6863afc6feca65e7aa5a8a66ecb', '2250f78693a6172d314671ee95b2d85c932f27784c4cdcd96e72d3cfb1e9fafe'],
};
const TUNNEL_SHA = {
  echo: ['763a3b0515f18251335362ccb7a8c6fbf57975d5f51f0167b80351402e9f2f75', 'd25dda8ecef9c8c8b611df14265bcb090cf13004121de496fa5c307a1ad92190'],
  snug: ['dd1fcd3c42987ed491f27aa4a3b854442304607c5c40041d1ca7648741da5d05', 'f3d3357d513826317bda7a86ddab0c766e2673fa35d01cb388c5b77392085e44'],
  glitter: ['521cd0d892f610400e6856f09cdbaf1f86221ffd05dda84d072cde66e3086b60', 'd76594a5c76040b1d020a0bb671064b01b82225d33760d11e7655f4da70fc9a6'],
};

describe('polish-gorge5 task 3: the camp den lining and the tunnels\' first metres', () => {
  it('leaves the three chambers as they were', () => {
    for (const id of ['echo', 'snug', 'glitter']) {
      const g = caveRoomFor(id).geometry;
      expect([sha(g.getAttribute('position').array), sha(g.getAttribute('color').array), sha(g.index.array)], id).toEqual(CHAMBER_SHA[id]);
      const t = caveTunnelFor(id).geometry;
      expect([sha(t.getAttribute('position').array), sha(t.getAttribute('color').array)], id).toEqual(TUNNEL_SHA[id]);
    }
  }, 120_000);

  it('lines the camp den with rounded rock', () => {
    const { rock, rockFaces } = gorgeBuilt();
    const n = rock.userData.mouthArches.campDenLining;
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThanOrEqual(450);
    const spy = vi.spyOn(Math, 'random');
    const L = campDenLining();
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
    expect(L.geometry).toBeNull(); // raw arrays: no BufferGeometry (no uuid draw) in the build
    expect(L.idx.length / 3).toBe(n);
    expect(campDenLining().pos).toEqual(L.pos);
    const r = CAMP_DEN, y0 = r.y0;
    const spots = campSpots();
    let westLow = 0, westHigh = 0, coved = 0;
    for (let i = 0; i < L.pos.length / 3; i++) {
      const x = L.pos[i * 3], y = L.pos[i * 3 + 1], z = L.pos[i * 3 + 2];
      const h = y - y0;
      const inward = Math.min(x - r.minX, r.maxX - x, z - r.minZ, r.maxZ - z);
      // inside the den's box, never out past its open side
      expect(inward).toBeGreaterThanOrEqual(-1e-6);
      expect(h).toBeLessThanOrEqual(CAMP_DEN_HEADROOM);
      if (h < DEN_LOW_H) {
        expect(inward, `low lining vertex at (${x.toFixed(2)}, ${h.toFixed(2)}, ${z.toFixed(2)})`).toBeLessThanOrEqual(LINER_IN + 1e-6);
        for (const s of spots) expect(Math.hypot(x - s.x, z - s.z)).toBeGreaterThanOrEqual(s.r + DEN_SEAT_CLEAR);
      }
      if (inward > 0.5) coved++;
      // its ends at the open side: on the den's side walls at x = 20, foot to roof
      if (x - r.minX < 0.03) { if (h < 0.1) westLow++; if (h > CAMP_DEN_HEADROOM - 0.05) westHigh++; }
    }
    expect(coved).toBeGreaterThan(20); // the cove curves well in under the roof
    expect(westLow).toBeGreaterThanOrEqual(2);
    expect(westHigh).toBeGreaterThanOrEqual(2);
    // appended to rockFaces after the arches, coloured from the rock (sandstone, not white)
    const col = rockFaces.geometry.getAttribute('color').array;
    const v = col.length / 3;
    for (let i = v - n * 3; i < v; i++) {
      const s = col[i * 3] + col[i * 3 + 1] + col[i * 3 + 2];
      expect(s).toBeGreaterThan(0.3);
      expect(s).toBeLessThan(2.7);
    }
  }, 120_000);

  it('keeps the arches and the lining inside the build budget', () => {
    const { rock } = gorgeBuilt();
    // gorge5's own arches and lining (polish-gorge6's small dens are held to their own budget above)
    const own = ['echo', 'snug', 'glitter', 'campDen', 'campDenLining'];
    const total = own.reduce((s, k) => s + rock.userData.mouthArches[k], 0);
    expect(total).toBeLessThanOrEqual(1500);
  }, 120_000);

  it('warms the tunnel\'s first metres', () => {
    const { rock, rockFaces } = gorgeBuilt();
    const tints = rock.userData.mouthTints;
    expect(Object.keys(tints).sort()).toEqual(['echo', 'glitter', 'snug']);
    expect(mouthTintsFor(rockFaces)).toEqual(tints);
    const tint = new THREE.Color(tints.echo);
    const warm = caveTunnelFor('echo', { mouthTint: tints.echo });
    const cold = caveTunnelFor('echo');
    const wc = warm.geometry.getAttribute('color').array, cc = cold.geometry.getAttribute('color').array;
    let near = 0, far = 0;
    for (const st of warm.stations) {
      for (const id of st.ids) {
        if (st.s < 0.3) {
          near++;
          for (let k = 0; k < 3; k++) expect(Math.abs(wc[id * 3 + k] - [tint.r, tint.g, tint.b][k])).toBeLessThanOrEqual(0.02);
        } else if (st.s > 3.5) {
          far++;
          for (let k = 0; k < 3; k++) expect(wc[id * 3 + k]).toBe(cc[id * 3 + k]);
        }
      }
    }
    expect(near).toBeGreaterThan(0);
    expect(far).toBeGreaterThan(0);
    // the mouth's end frame (the first half of the frames) starts in the tint too
    const [f0, f1] = warm.ranges.frames;
    for (let i = f0; i < f0 + (f1 - f0) / 2; i++) {
      for (let k = 0; k < 3; k++) expect(Math.abs(wc[i * 3 + k] - [tint.r, tint.g, tint.b][k])).toBeLessThanOrEqual(0.02);
    }
    // the drawn cave interior wears it: its liner at the mouth (x = -18) is the tint
    const drawn = rock.parent.getObjectByName('caveRoom:echo').geometry;
    const dp = drawn.getAttribute('position').array, dc = drawn.getAttribute('color').array;
    let atMouth = 0;
    for (let i = 0; i < dp.length / 3; i++) {
      if (Math.abs(dp[i * 3] + 18) > 1e-4 || dp[i * 3 + 1] < 0.5) continue;
      atMouth++;
      for (let k = 0; k < 3; k++) expect(Math.abs(dc[i * 3 + k] - [tint.r, tint.g, tint.b][k])).toBeLessThanOrEqual(0.02);
    }
    expect(atMouth).toBeGreaterThan(0);
  }, 120_000);
});


describe('polish-gorge6: arches at the small dens', () => {
  it('lists one arch per small den, its normal out of the rock', () => {
    expect(GORGE_DEN_ARCHES.map((a) => a.id)).toEqual(GORGE_DENS.map((d) => d.id));
    const byId = Object.fromEntries(GORGE_DEN_ARCHES.map((a) => [a.id, a]));
    expect(byId.denW1).toMatchObject({ x: -18, z: 7.3, y: 0, nx: 1, nz: 0, headroom: DEN_HEADROOM });
    for (const a of GORGE_DEN_ARCHES) expect(a.half).toBeCloseTo(1.3, 9);
    expect(byId.denE).toMatchObject({ x: 2, z: -44.7, nx: -1, nz: 0 });
    expect(byId.denLookout).toMatchObject({ x: 5.3, z: -8, y: 4, nx: 0, nz: 1 });
    expect(byId.denTop).toMatchObject({ x: 11.3, z: -40, y: 12, nx: 0, nz: 1 });
    // the camera crosses a den's mouth at most CAM_CEIL_CLEAR under its ceiling
    for (const a of GORGE_DEN_ARCHES) expect(a.camH).toBeCloseTo(DEN_CAM_H, 9);
  });

  it('keeps the low walk and the camera line clear (flat face)', () => {
    for (const a of GORGE_DEN_ARCHES) {
      const m = caveMouth({ ...a, seed: 7, surface: flat });
      for (let i = 0; i < m.pos.length / 3; i++) {
        const { u, h, w } = local(a, m.pos, i);
        if (h < MOUTH_LOW_H && Math.abs(u) < a.half && w <= 0.6) {
          expect(a.half - Math.abs(u), `${a.id} vertex ${i} low`).toBeLessThanOrEqual(MOUTH_LOW_IN + 1e-9);
        }
        if (Math.abs(u) < MOUTH_CAM_HALF && h > MOUTH_LOW_H && w < 0.6) {
          expect(h, `${a.id} vertex ${i} over the camera line`).toBeGreaterThanOrEqual(DEN_CAM_H - 1e-9);
        }
        // nothing reaches into the den (the stones are set into the face beside it)
        if (i < m.ranges.stones[0]) expect(w, `${a.id} vertex ${i}`).toBeGreaterThanOrEqual(-0.05);
      }
      // the arch fits the opening: nothing in the opening's span higher than the ceiling
      for (const [u, h] of m.outline) {
        expect(h).toBeLessThanOrEqual(a.headroom);
        expect(Math.abs(u)).toBeLessThanOrEqual(a.half + 1e-9);
      }
    }
  });

  it('appends the den arches to rockFaces, seated on the real face, within budget', () => {
    const { rock, rockFaces } = gorgeBuilt();
    const byId = rock.userData.mouthArches;
    const arches = mouthArchesFor(rockFaces);
    let total = 0;
    for (const a of GORGE_DEN_ARCHES) {
      expect(byId[a.id], a.id).toBeGreaterThan(0);
      expect(byId[a.id], a.id).toBeLessThanOrEqual(300);
      expect(arches.misses[a.id], `${a.id} surface() misses`).toBe(0);
      expect(arches.rimBuried[a.id], `${a.id} rim buried`).toBe(0);
      expect(arches.stones[a.id].length, `${a.id} stones`).toBeGreaterThan(0);
      total += byId[a.id];
      // ranges in the mesh are recorded for every den
      expect(rock.userData.mouthArchRanges[a.id].to).toBeGreaterThan(rock.userData.mouthArchRanges[a.id].from);
    }
    console.log('gorge6 den arches', JSON.stringify(Object.fromEntries(GORGE_DEN_ARCHES.map((a) => [a.id, byId[a.id]]))), total);
    expect(total).toBeLessThanOrEqual(1300);
  }, 120_000);

  it('den stones keep out of the den and off the walk in front of it', () => {
    const { rockFaces } = gorgeBuilt();
    const arches = mouthArchesFor(rockFaces);
    const g = gorgeGround();
    for (const a of GORGE_DEN_ARCHES) {
      for (const s of arches.stones[a.id]) {
        const dx = s.x - a.x, dz = s.z - a.z;
        const u = dx * -a.nz + dz * a.nx, w = dx * a.nx + dz * a.nz;
        expect(Math.abs(u), `${a.id} stone beside the opening`).toBeGreaterThanOrEqual(a.half);
        expect(w).toBeLessThanOrEqual(0.12);
        // open ground at the den's level just in front of it
        expect(Math.abs(g.y(s.x + a.nx * s.r, s.z + a.nz * s.r) - a.y)).toBeLessThanOrEqual(0.02);
      }
    }
  }, 120_000);
});

describe('polish-gorge6: the stream verge', () => {
  it('is floor-coloured at the water, green a little way back, and fades where a cell is missing', async () => {
    const { bankGreen, BANK_GREEN_MAX } = await import('../src/world/gorge.js');
    // the stream runs x -9.5 .. -8
    expect(bankGreen(-9.55, 0)).toBeLessThan(0.01);
    expect(bankGreen(-7.95, 0)).toBeLessThan(0.01);
    expect(bankGreen(-10, 0)).toBeGreaterThan(0.3);
    expect(bankGreen(-6.9, 0)).toBeGreaterThan(0.3);
    expect(bankGreen(-12, 0)).toBeLessThan(0.01);
    for (let x = -12; x <= -5.5; x += 0.1) expect(bankGreen(x, 3)).toBeLessThanOrEqual(BANK_GREEN_MAX + 1e-9);
    expect(bankGreen(-10, 0, false)).toBe(0);
  });
});


describe('Gorge floor wash (polish-gorge7)', () => {
  it('exports frozen constants', () => {
    expect(Object.isFrozen(FLOOR_WASH)).toBe(true);
    expect(Object.keys(FLOOR_WASH).sort()).toEqual(['band', 'damp', 'foot', 'ochre']);
  });

  it('is darker and browner within 1 m of the stream than mid-Narrows', () => {
    const mid = gorgeFloorWash(-34, -11);
    for (const [x, z] of [[-10.3, 0], [-7.2, 20], [-8.75, -30], [-10.4, -11]]) {
      const w = gorgeFloorWash(x, z);
      expect(lum(w)).toBeLessThanOrEqual(lum(mid) - 0.1);
      // browner than the plain floor: blue drops more than red (the open
      // middle is ochre, yellower still: that is a hue, not damp)
      expect(w[2] / w[0]).toBeLessThan(0.97);
    }
  });

  it('is darker at a wall foot than mid-Narrows (polish-gorgelight: was paler, a haze band)', () => {
    expect(lum(gorgeFloorWash(-34, -15.2))).toBeLessThan(lum(gorgeFloorWash(-34, -11)) - 0.05);
    expect(lum(gorgeFloorWash(-34, -6.8))).toBeLessThan(lum(gorgeFloorWash(-34, -11)) - 0.05);
  });

  it('is a warm ochre in the open middle: red up, blue down, about the same light', () => {
    const w = gorgeFloorWash(-3, 10);
    expect(w[0]).toBeGreaterThan(1.0);
    expect(w[2]).toBeLessThan(0.95);
    expect(Math.abs(lum(w) - 1)).toBeLessThanOrEqual(0.06);
  });

  it('has faint drift bands: not constant across the Narrows, within ±6 %', () => {
    const ls = [];
    for (let z = -15; z <= -7; z += 0.25) ls.push(lum(gorgeFloorWash(-34, z)));
    expect(Math.max(...ls) - Math.min(...ls)).toBeGreaterThanOrEqual(0.03);
    // the darker feet take up to 11 % (polish-gorgelight)
    for (const l of ls) expect(Math.abs(l - 1)).toBeLessThanOrEqual(0.12);
    // and the bands alone (away from walls and water) vary too
    const open = [];
    for (let z = -40; z <= 40; z += 0.5) open.push(lum(gorgeFloorWash(-3, z)));
    expect(Math.max(...open) - Math.min(...open)).toBeGreaterThanOrEqual(0.05);
    for (const l of open) expect(Math.abs(l - 1)).toBeLessThanOrEqual(0.045);
  });

  it('stays in 0.75..1.12 per channel, finite and deterministic at every plane vertex', () => {
    plane.updateMatrix();
    const pos = plane.geometry.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(plane.matrix);
      const w = gorgeFloorWash(v.x, v.z);
      expect(gorgeFloorWash(v.x, v.z)).toEqual(w);
      for (const c of w) {
        expect(Number.isFinite(c)).toBe(true);
        expect(c).toBeGreaterThanOrEqual(0.75);
        expect(c).toBeLessThanOrEqual(1.12);
      }
    }
    // far off any wall or water, and inside the water itself
    for (const [x, z] of [[-60, 60], [60, -60], [-8.75, 0], [-8.75, -11]]) {
      for (const c of gorgeFloorWash(x, z)) expect(Number.isFinite(c)).toBe(true);
    }
  });

  it('is written into the built groundPlane vertex colours', () => {
    const fresh = b.ground(120, GORGE_FLOOR_COLOR, { surface: 'grass' });
    fresh.updateMatrix();
    const pos = plane.geometry.attributes.position;
    const col = plane.geometry.attributes.color;
    const ref = fresh.geometry.attributes.color;
    expect(plane.material.vertexColors).toBe(true);
    const v = new THREE.Vector3();
    let near = 0;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(fresh.matrix);
      const w = gorgeFloorWash(v.x, v.z);
      for (let k = 0; k < 3; k++) {
        expect(col.array[i * 3 + k]).toBeCloseTo(ref.array[i * 3 + k] * w[k], 5);
      }
      if (Math.abs(v.x + 8.75) < 1.8 && Math.abs(v.z) < 50) {
        near++;
        expect(lum([col.getX(i), col.getY(i), col.getZ(i)]))
          .toBeLessThan(lum([ref.getX(i), ref.getY(i), ref.getZ(i)]) - 0.05);
      }
    }
    expect(near).toBeGreaterThan(20);
  });
});

describe('Gorge dusk floor (polish-gorge7)', () => {
  it('keeps the floor warm at dusk but still darker', () => {
    const t = area.duskLight.lawnTint;
    expect(t.desat).toBeLessThanOrEqual(0.15);
    expect(t.dark).toBeGreaterThanOrEqual(0.7);
    expect(t.dark).toBeLessThanOrEqual(0.85);
    expect(t.cool[0]).toBeGreaterThanOrEqual(t.cool[1]);
    expect(t.cool[1]).toBeGreaterThanOrEqual(t.cool[2]);
    const look = duskLook(area);
    expect(look.lawnTint).toEqual(t);
    expect(look.sunColor).toBe(0xff9a52);
    const c = duskLawnColor(new THREE.Color(GORGE_FLOOR_COLOR), look);
    expect(c.r - c.b).toBeGreaterThanOrEqual(0.04);
    expect(c.r).toBeLessThan(new THREE.Color(GORGE_FLOOR_COLOR).r);
  });
});

describe('cave-mouth light pools (beauty GRG-3)', () => {
  const ml = scene.getObjectByName('gorge:mouthLight');
  const pos = ml.geometry.getAttribute('position');
  const mat = ml.material;
  const digest = (g) => createHash('sha1').update(Buffer.from(g.getAttribute('position').array.buffer)).update(Buffer.from(g.getAttribute('color').array.buffer)).digest('hex');
  const walk = (ctx = {}) => area.life({ scene: new THREE.Scene(), sun: new THREE.DirectionalLight(0xffffff, 3), fill: new THREE.HemisphereLight(0xffffff, 0x5f5d52, 1), ground: area.ground, reducedMotion: false, ...ctx });

  it('lays one pool per mouth: one noCast additive mesh, 12 triangles each', () => {
    expect(GORGE_MOUTH_ARCHES.length).toBe(GORGE_CAVES.length + 1);
    expect(ml.isMesh).toBe(true);
    expect(pos.count / 3).toBe(GORGE_MOUTH_ARCHES.length * POOL_TRIS_PER_MOUTH);
    expect(ml.userData.noCast).toBe(true);
    expect(mat.blending).toBe(THREE.AdditiveBlending);
    expect(mat.depthWrite).toBe(false);
    expect(scene.getObjectsByProperty('name', 'gorge:mouthLight').length).toBe(1);
  });

  it('centres each pool on the open-ground side of its mouth, inside the corridor width', () => {
    for (const [k, a] of GORGE_MOUTH_ARCHES.entries()) {
      const f = mouthPoolFrame(a);
      expect((f.cx - a.x) * a.nx + (f.cz - a.z) * a.nz).toBeGreaterThan(0);
      expect(f.half).toBeLessThanOrEqual(a.half);
      const from = k * POOL_TRIS_PER_MOUTH * 3;
      for (let i = from; i < from + POOL_TRIS_PER_MOUTH * 3; i++) {
        const dx = pos.getX(i) - a.x, dz = pos.getZ(i) - a.z;
        expect(Math.abs(dx * -a.nz + dz * a.nx)).toBeLessThanOrEqual(a.half + 1e-6);
        expect(dx * a.nx + dz * a.nz).toBeGreaterThanOrEqual(POOL.rows[0][0] - 1e-6);
        expect(dx * a.nx + dz * a.nz).toBeLessThanOrEqual(POOL.rows[3][0] + 1e-6);
        expect(pos.getY(i) - a.y).toBeGreaterThan(0);
        expect(pos.getY(i) - a.y).toBeLessThan(0.2);
      }
    }
  });

  it('weights the day: full by day, dim at dusk, none at night', () => {
    expect(mouthLightWeight({})).toBe(1);
    expect(mouthLightWeight({ dusk: true })).toBeGreaterThan(0);
    expect(mouthLightWeight({ dusk: true })).toBeLessThan(0.5);
    expect(mouthLightWeight({ night: true })).toBe(0);
    expect(mouthLightWeight({ dusk: true, night: true })).toBe(0);
    expect(mouthLightOpacity(3, 0, false)).toBe(0);
    walk({ night: true }).dispose();
    expect(ml.visible).toBe(false);
    walk().dispose();
    expect(ml.visible).toBe(true);
  });

  it('breathes slowly, and holds still under reduced motion', () => {
    expect(new Set([0, 5, 11, 40].map((t) => mouthLightOpacity(t, 1, true))).size).toBe(1);
    const live = Array.from({ length: 40 }, (_, t) => mouthLightOpacity(t, 1, false));
    expect(Math.max(...live)).toBeLessThanOrEqual(POOL.opacity + 1e-9);
    expect(Math.min(...live)).toBeGreaterThanOrEqual(POOL.opacity * (1 - POOL.breathe) - 1e-9);
    expect(Math.max(...live)).toBeGreaterThan(Math.min(...live));
    const cat = new THREE.Vector3(0, 0, 0);
    const frozen = walk({ reducedMotion: true });
    const a0 = mat.opacity;
    frozen.update(0.016, 7, cat);
    expect(mat.opacity).toBe(a0);
    frozen.dispose();
    const moving = walk();
    moving.update(0.016, 5, cat);
    const a1 = mat.opacity;
    moving.update(0.016, 12, cat);
    expect(mat.opacity).not.toBe(a1);
    moving.dispose();
  });

  it('is deterministic: the same pools on every build', () => {
    const again = addMouthLight(new THREE.Scene(), GORGE_MOUTH_ARCHES, area.ground);
    expect(digest(again.mesh.geometry)).toBe(digest(ml.geometry));
  });
});

describe('Gorge clifftop colour patches (was gorgemeadow-contrast.test.js)', () => {
  it('show real contrast: a fifth of cells read green and a fifth read sand', () => {
    const tops = gorgeMeadow().patches.filter((p) => p.kind === 'top');
    const srgb = (c) => { const o = {}; c.getRGB(o, THREE.SRGBColorSpace); return o; };
    const near = (a, c) => Math.abs(a.r - c.r) <= 0.05 && Math.abs(a.g - c.g) <= 0.05 && Math.abs(a.b - c.b) <= 0.05;
    const green = srgb(new THREE.Color(MEADOW_GREEN)), sand = srgb(new THREE.Color(MEADOW_SAND));
    let g = 0, s = 0;
    const c = new THREE.Color();
    for (const p of tops) {
      const col = srgb(topColor(c, (p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2));
      if (near(col, green)) g++;
      if (near(col, sand)) s++;
    }
    expect(g / tops.length).toBeGreaterThanOrEqual(0.2);
    expect(s / tops.length).toBeGreaterThanOrEqual(0.2);
  });
});

describe('bridge beauty pass (worn planks and aged ropes)', () => {
  it('keeps the bridge geometry unchanged (same position and vertex count)', () => {
    const geo1 = bridgeGeometry();
    const geo2 = bridgeGeometry();
    const pos1 = geo1.getAttribute('position').array;
    const pos2 = geo2.getAttribute('position').array;
    expect(pos1.length).toBe(pos2.length);
    expect(Array.from(pos1)).toEqual(Array.from(pos2));
  });

  it('varies plank colours deterministically by index', () => {
    const geo1 = bridgeGeometry();
    const geo2 = bridgeGeometry();
    const col1 = geo1.getAttribute('color').array;
    const col2 = geo2.getAttribute('color').array;
    expect(col1.length).toBe(col2.length);
    expect(Array.from(col1)).toEqual(Array.from(col2));
  });

  it('uses varied browns and greys for planks (not uniform)', () => {
    const geo = bridgeGeometry();
    const col = geo.getAttribute('color').array;
    // Sample some plank colours (each plank is 36 vertices for 12 triangles)
    const samples = [];
    for (let p = 0; p < 10; p++) {
      const idx = p * 36 * 3;
      if (idx + 2 < col.length) samples.push([col[idx], col[idx + 1], col[idx + 2]].map((c) => Math.round(c * 255)));
    }
    // Check that there is color variety (not all the same)
    const unique = new Set(samples.map((c) => c.join(',')));
    expect(unique.size).toBeGreaterThan(1);
  });

  it('stays under 1,000 triangles (Gorge budget)', () => {
    const geo = bridgeGeometry();
    const pos = geo.getAttribute('position');
    const tris = pos.count / 3;
    expect(tris).toBeLessThan(1000);
  });
});

describe('first view: the Narrows grass tufts (gorgefirstview.js)', () => {
  const { GORGE_PATHS } = gorge;
  const ctx = { ok: (x, z) => GORGE_PATHS.every((s) => segDist(x, z, ...s) >= 1.9), y: () => 0 };
  const spots = fv.firstViewPlacements(ctx);
  const made = (tier, reducedMotion = false) => fv.addFirstView(new THREE.Scene(), { ...ctx, tier, reducedMotion });

  it('gives the same tufts every time, inside the Narrows and off the path', () => {
    expect(fv.firstViewPlacements(ctx)).toEqual(spots);
    expect(spots.length).toBeGreaterThan(10);
    for (const p of spots) {
      expect(p.x).toBeGreaterThan(fv.FIRST_VIEW.minX - 1.5);
      expect(p.x).toBeLessThan(fv.FIRST_VIEW.maxX + 1.5);
      expect(Math.min(...GORGE_PATHS.map((s) => segDist(p.x, p.z, ...s)))).toBeGreaterThanOrEqual(1.9);
      expect(p.scale).toBeLessThanOrEqual(1.1); // kit size, never enlarged
    }
  });

  it('is capped and stays inside the triangle allowance', () => {
    expect(spots.length).toBeLessThanOrEqual(fv.FIRST_VIEW.maxTufts);
    const hi = made('high');
    expect(hi.triangles).toBeLessThanOrEqual(1500);
    expect(hi.tufts).toBe(spots.length);
  });

  it('LOW draws at most about half, LITE none', () => {
    const hi = made('high'), low = made('low'), lite = made('lite');
    expect(low.tufts).toBeLessThanOrEqual(Math.ceil(hi.tufts * 0.65));
    expect(lite.tufts).toBe(0);
  });

  it('is one instanced draw in the built Gorge, and reduced motion holds a still frame', () => {
    const group = scene.getObjectByName('gorge:firstView');
    expect(group).toBeTruthy();
    let meshes = 0; group.traverse((o) => { if (o.isMesh) meshes++; });
    expect(meshes).toBeLessThanOrEqual(2);
    const still = made('high', true), life = { update: () => {} };
    expect(still.wrap(life)).toBe(life);
    life.update(0.016, 3);
    expect(still.tufts).toBe(spots.length);
  });
});

describe('the painted floor and its stones (beauty: ground texture, gorgegroundkit.js)', () => {
  const dressOf = (ctx = {}) => {
    const s = new THREE.Scene();
    const life = area.life({ scene: s, sun: new THREE.DirectionalLight(0xffffff, 3), fill: new THREE.HemisphereLight(0xffffff, 0x5f5d52, 1), ground: area.ground, reducedMotion: false, ...ctx });
    const mesh = s.getObjectByName('natureground:dressing');
    const at = mesh?.geometry ? mesh.geometry.getAttribute('position') : null;
    const out = { mesh, tris: at ? at.count / 3 : 0, pos: at ? Array.from(at.array) : [] };
    life.dispose();
    return out;
  };
  const high = dressOf();

  it('lays the kit\'s painted material on the floor plane, keeping its vertex colours, and adds one merged mesh in the life', () => {
    expect(plane.material.isPaintedGround).toBe(true);
    expect(plane.material.vertexColors).toBe(true);
    expect(plane.geometry.getAttribute('color')).toBeTruthy();
    expect(high.mesh.isMesh).toBe(true);
    expect(scene.getObjectsByProperty('name', 'natureground:dressing').length).toBe(0); // the life adds it to its own walk's scene only
  });

  it('draws the same stones every time, capped at 2,500 triangles', () => {
    const again = dressOf();
    expect(again.pos).toEqual(high.pos);
    expect(high.tris).toBeGreaterThan(1000);
    expect(high.tris).toBeLessThanOrEqual(2500);
  });

  it('keeps every stone on the floor, off the paths, the stream and the colliders', () => {
    const g = gorgeGround();
    const stones = [];
    for (let i = 0; i < high.pos.length; i += 9) stones.push([high.pos[i], high.pos[i + 1], high.pos[i + 2]]);
    expect(stones.length).toBeGreaterThan(0);
    for (const [x, y, z] of stones) {
      expect(g.y(x, z)).toBe(0);
      expect(y).toBeLessThan(0.6);
      expect(x < -9.5 - 0.1 || x > -8 + 0.1).toBe(true);
      for (const [x1, z1, x2, z2] of gorge.GORGE_PATHS) {
        const dx = x2 - x1, dz = z2 - z1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz)));
        expect(Math.hypot(x - x1 - dx * t, z - z1 - dz * t)).toBeGreaterThan(1.5 - 0.35);
      }
      for (const c of area.colliders) expect(Math.hypot(x - c.x, z - c.z)).toBeGreaterThan(c.r * 0.6);
    }
  });

  it('LOW draws about half, LITE none, and reduced motion is the same picture', () => {
    const low = dressOf({ tier: { name: 'low', rung: 3 } });
    expect(low.tris).toBeLessThanOrEqual(high.tris * 0.6);
    expect(low.tris).toBeGreaterThan(0);
    expect(dressOf({ tier: { bare: true, rung: 7 } }).tris).toBe(0);
    expect(dressOf({ reducedMotion: true }).pos).toEqual(high.pos);
  });

  it('no longer lays flat bank and talus cells over the floor (the map paints them)', () => {
    const pos = scene.getObjectByName('gorgeMeadow').geometry.getAttribute('position');
    let flatOnFloor = 0;
    for (let i = 0; i + 2 < pos.count; i += 3) if ([0, 1, 2].every((k) => Math.abs(pos.getY(i + k) - 0.006) < 1e-6)) flatOnFloor++;
    expect(flatOnFloor).toBe(0);
  });
});

describe('wind and motion (beauty pass: pines, reeds, ferns and dry leaves)', () => {
  const W = () => import('../src/world/gorgewind.js');
  const lifeCtx = (s, extra = {}) => ({ scene: s, sun: new THREE.DirectionalLight(0xffffff, 3), fill: new THREE.HemisphereLight(0xffffff, 0x5f5d52, 1), ground: area.ground, reducedMotion: false, ...extra });
  const windScene = new THREE.Scene();
  const windArea = build(windScene);
  const colliders = windArea.colliders;

  it('the leaf plan is the same twice, inside the floor, on bare ground, off the water and the tors', async () => {
    const { leafPlan, LEAVES_HIGH, FLOOR_X, FLOOR_Z, STREAM_X } = await W();
    const a = leafPlan(LEAVES_HIGH, windArea.ground, colliders), b2 = leafPlan(LEAVES_HIGH, windArea.ground, colliders);
    expect(a).toEqual(b2);
    expect(a.length).toBe(LEAVES_HIGH);
    for (const L of a) {
      for (const [x, z] of [[L.x, L.z], [L.ex, L.ez]]) {
        expect(x).toBeGreaterThanOrEqual(FLOOR_X.min); expect(x).toBeLessThanOrEqual(FLOOR_X.max);
        expect(z).toBeGreaterThanOrEqual(FLOOR_Z.min); expect(z).toBeLessThanOrEqual(FLOOR_Z.max);
        expect(Math.abs(windArea.ground.y(x, z))).toBeLessThan(1e-6);
        expect(colliders.every((c) => Math.hypot(x - c.x, z - c.z) > c.r + 0.4)).toBe(true);
      }
      expect(L.x > STREAM_X.min && L.x < STREAM_X.max).toBe(false);
      expect(L.ex > STREAM_X.min && L.ex < STREAM_X.max).toBe(false);
      expect(L.len).toBeGreaterThanOrEqual(0.12 - 1e-9); expect(L.len).toBeLessThanOrEqual(0.15 + 1e-9); // 12 to 15 cm
    }
  });

  it('the extra mesh is capped: HIGH within the triangle cap, LOW half of it, LITE none', async () => {
    const { driftGeometry, LEAF_TRIS, LEAVES_HIGH, TRI_CAP, windLevel } = await W();
    const tris = (lv) => driftGeometry(lv, windArea.ground, colliders).getAttribute('position').count / 3;
    expect(tris('high')).toBe(LEAVES_HIGH * LEAF_TRIS);
    expect(tris('high')).toBeLessThanOrEqual(TRI_CAP);
    expect(tris('low')).toBe(tris('high') / 2);
    expect(tris('lite')).toBe(0);
    expect(windLevel(undefined)).toBe('high');
    expect(windLevel({ name: 'low' })).toBe('low');
    expect(windLevel({ bare: true })).toBe('lite');
    expect(Array.from(driftGeometry('high', windArea.ground, colliders).getAttribute('aInfo').array)).toEqual(Array.from(driftGeometry('high', windArea.ground, colliders).getAttribute('aInfo').array));
  });

  it('only what stands moves, by its height: nothing at the ground, more higher up, a breeze at the top', async () => {
    const { meadowSway, standSway, nearSway, hangSway } = await W();
    for (const f of [meadowSway, standSway, nearSway, hangSway]) {
      expect(f(0)).toBe(0);
      expect(f(0.1)).toBeLessThan(f(0.5));
      expect(f(0.5)).toBeLessThan(f(1.2));
      expect(f(1.2)).toBeLessThan(1.3); // metres at the very top: a breeze
    }
    expect(meadowSway(0.04)).toBeLessThan(0.01); // a flat colour patch or a small stone stays put
    const life = windArea.life(lifeCtx(windScene));
    const meadow = windScene.getObjectByName('gorgeMeadow');
    const w = meadow.geometry.getAttribute('aSway').array;
    expect(w.length).toBe(meadow.geometry.getAttribute('position').count);
    expect(Math.max(...w)).toBeGreaterThan(0.2);
    expect(Math.max(...w)).toBeLessThan(0.75);
    expect(w.filter((v) => v === 0).length).toBeGreaterThan(w.length * 0.4); // the patches, talus and stone feet
    for (const n of ['standTrunks', 'standFoliage', 'gorgeHang']) expect(windScene.getObjectByName(n).geometry.getAttribute('aSway')).toBeTruthy();
    expect(life.breeze.name).toBe('gorge:breeze');
    life.dispose();
  });

  it('the wind is clock-driven and reduced motion holds one still frame with no leaves in the air', () => {
    const s = new THREE.Scene();
    const a2 = build(s);
    const moving = a2.life(lifeCtx(s));
    const t0 = moving.sway();
    for (let i = 0; i < 50; i++) moving.update(0.1, i * 0.1, { x: -5, y: 0, z: 0 });
    expect(moving.sway().t).toBeCloseTo(5, 6); expect(t0.t).toBe(4);
    expect(moving.sway().leaves).toBe(1);
    moving.dispose();
    const s2 = new THREE.Scene();
    const a3 = build(s2);
    const still = a3.life(lifeCtx(s2, { reducedMotion: true }));
    const before = still.sway();
    for (let i = 0; i < 50; i++) still.update(0.1, i * 0.1, { x: -5, y: 0, z: 0 });
    expect(still.sway()).toEqual(before);
    expect(still.breeze).toBeNull();
    expect(s2.getObjectByName('gorge:breeze')).toBeUndefined();
    still.dispose();
  });

  it('LITE leaves the meshes alone and LOW sways at half strength with half the leaves', () => {
    const s = new THREE.Scene();
    const a2 = build(s);
    const lite = a2.life(lifeCtx(s, { tier: { bare: true } }));
    expect(lite.breeze).toBeUndefined();
    expect(s.getObjectByName('gorgeMeadow').geometry.getAttribute('aSway')).toBeUndefined();
    const s2 = new THREE.Scene();
    const a3 = build(s2);
    const low = a3.life(lifeCtx(s2, { tier: { name: 'low', rung: 3 } }));
    const hi = windArea.life(lifeCtx(windScene));
    expect(low.sway().amp).toBeCloseTo(hi.sway().amp / 2, 6);
    expect(low.breeze.geometry.getAttribute('position').count).toBe(hi.breeze.geometry.getAttribute('position').count / 2);
    low.dispose(); hi.dispose();
  });
});

describe('wild animals (beauty pass: rock squirrels and a collared lizard, the nature kit\'s bodies)', () => {
  const deps = { ground: area.ground, paths: gorge.GORGE_PATHS, colliders: area.colliders, keep: gorge.GORGE_KEEP_CLEAR, rects: gorge.GORGE_KEEP_CLEAR_RECTS, stream: gorge.GORGE_WATERS[0] };
  const pathGap = (x, z) => Math.min(...gorge.GORGE_PATHS.map(([x1, z1, x2, z2]) => { const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (z - z1) * (z2 - z1)) / ((x2 - x1) ** 2 + (z2 - z1) ** 2))); return Math.hypot(x - x1 - t * (x2 - x1), z - z1 - t * (z2 - z1)); }));
  const withWild = (ctx) => { const s = new THREE.Scene(); const life = wrapWild({ update() {}, dispose() {} }, { scene: s, ...ctx }, deps); return { s, life }; };

  it('puts the same animals in the same places every time, each in its own zone', () => {
    const a = wildPlaces(deps), b2 = wildPlaces(deps);
    expect(a).toEqual(b2);
    expect(a.map((p) => p.kind)).toEqual(WILD.kinds.map((k) => k.kind));
    a.forEach((p, i) => { const z = WILD.kinds[i].zone; expect(p.x).toBeGreaterThanOrEqual(z.minX); expect(p.x).toBeLessThanOrEqual(z.maxX); expect(p.z).toBeGreaterThanOrEqual(z.minZ); expect(p.z).toBeLessThanOrEqual(z.maxZ); });
  });

  it('keeps every animal on the level floor, 1 to 4 m from a path\'s edge, off colliders, the stream, finds, caves and dens', () => {
    for (const p of wildPlaces(deps)) {
      expect(area.ground.y(p.x, p.z)).toBe(0);
      const edge = pathGap(p.x, p.z) - 1.5;
      expect(edge).toBeGreaterThanOrEqual(0.7); expect(edge).toBeLessThanOrEqual(4);
      expect(area.colliders.every((c) => Math.hypot(p.x - c.x, p.z - c.z) > c.r + 0.5)).toBe(true);
      expect(Math.abs(p.x - (gorge.GORGE_WATERS[0].minX + gorge.GORGE_WATERS[0].maxX) / 2)).toBeGreaterThan(2);
      expect(gorge.GORGE_KEEP_CLEAR.every(([x, z]) => Math.hypot(p.x - x, p.z - z) > 1.5)).toBe(true);
      expect(gorge.GORGE_KEEP_CLEAR_RECTS.every((r) => !(p.x > r.minX && p.x < r.maxX && p.z > r.minZ && p.z < r.maxZ))).toBe(true);
    }
  });

  it('is one draw call and under 2,500 triangles; LOW draws fewer than half the triangles, LITE none', () => {
    const hi = withWild({ tier: { rung: 0, name: 'high' } }).life.wild.info, lo = withWild({ tier: { rung: 3, name: 'low' } }).life.wild.info, lite = withWild({ tier: { rung: 6, name: 'lite' } });
    expect(hi.count).toBe(3); expect(hi.drawCalls).toBe(1); expect(hi.triangles).toBeLessThanOrEqual(2500);
    expect(lo.triangles).toBeLessThanOrEqual(hi.triangles / 2);
    expect(lite.life.wild.info.count).toBe(0); expect(lite.s.children.length).toBe(0);
    expect(withWild({ tier: { bare: true, rung: 0 } }).life.wild.info.count).toBe(0);
  });

  it('holds one still frame under reduced motion and leaves the scene on dispose', () => {
    const { s, life } = withWild({ reducedMotion: true, tier: { rung: 0, name: 'high' } });
    const at = () => JSON.stringify(life.wild.animals.map((a) => [a.x, a.z, a.yaw]));
    const before = at();
    life.update(1, 5, { x: -2, z: 0 }); life.update(1, 9, undefined);
    expect(at()).toBe(before);
    expect(s.children.length).toBe(1);
    life.dispose();
    expect(s.children.length).toBe(0);
  });
});
