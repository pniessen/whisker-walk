// SHARED NATURE KIT, water: what lies in shallow water. makeStones (pebbles and rocks seen through the water: one InstancedMesh), makeWaterPlants (ribbon weed that streams in the water and
// lily pads, some in flower: ONE merged mesh, rewritten in place each frame) and shallowSpots (seeded places in a world's shallows, from its `waters` records, for both). No texture, no Points.
// Docs: docs/nature-kit/water.md.
import * as THREE from 'three';
import { shorePieces, waterClearance } from './water.js';
import { tierOf, countFor, nothing, bin, paintMaterial, liveMesh, streamOf, rgbOf, smooth } from './naturewatercore.js';
/** @import { KitBase, Built, XZ } from './naturewatercore.js' */

/** @typedef {{ x: number, z: number, y?: number, yaw?: number, scale?: number, run?: number, room?: number, ix?: number, iz?: number }} Spot (`ix, iz` the clearest way into the water, `run` the metres of open water that way, `room` to the nearest bank: shallowSpots fills them so weed never reaches onto the bank) */

const WAYS = 16, SECTOR = (2 * Math.PI) / WAYS; // directions probed round a spot; a blade streams within one sector of the clearest
/** The clearest way into the water from (x, z): the direction whose sector (it and its two neighbours) runs farthest through open water, a corridor round each ray widening to 0.32 m (a blade's sway and undulation) clear of the bank. */
function wayOut(/** @type {readonly unknown[]} */ waters, /** @type {number} */ x, /** @type {number} */ z) {
  const runs = Array.from({ length: WAYS }, (_, k) => {
    const c = Math.cos(k * SECTOR), s = Math.sin(k * SECTOR);
    let d = 0;
    while (d < 2 && waterClearance(waters, x + c * (d + 0.05), z + s * (d + 0.05)) < -(0.04 + 0.28 * Math.min(1, (d + 0.05) / 0.6))) d += 0.05;
    return d;
  });
  let best = 0, run = -1;
  for (let k = 0; k < WAYS; k++) { const r = Math.min(runs[(k + WAYS - 1) % WAYS], runs[k], runs[(k + 1) % WAYS]); if (r > run) { run = r; best = k; } }
  return { ix: Math.cos(best * SECTOR), iz: Math.sin(best * SECTOR), run, room: -waterClearance(waters, x, z) };
}

/**
 * shallowSpots({ waters, count, seed, near, far, clump }) — `count` seeded places in the water, between `near` and `far` metres in from the bank (default 0.15..1.4), in clumps of about
 * `clump` (default 3, within 0.35 m of each other). Never under a deck, never dry. Each is { x, z, yaw, scale, ix, iz, run, room } (scale 0.7..1.3; the rest is its way into open water, for weed).
 * @param {{ waters: readonly unknown[], count: number, seed?: number, near?: number, far?: number, clump?: number, ids?: string[] }} o
 * @returns {Spot[]}
 */
export function shallowSpots(o) {
  const rnd = streamOf(o.seed, 21), near = o.near ?? 0.15, far = o.far ?? 1.4, clump = Math.max(1, o.clump ?? 3);
  const pieces = shorePieces(o.waters).filter((p) => !o.ids || (p.id !== undefined && o.ids.includes(p.id)));
  /** @type {Spot[]} */ const out = [];
  if (!pieces.length) return out;
  const lens = pieces.map((p) => Math.hypot(p.bx - p.ax, p.bz - p.az)), total = lens.reduce((a, b) => a + b, 0);
  for (let tries = 0; out.length < o.count && tries < o.count * 40; tries++) {
    let pick = rnd() * total, i = 0;
    while (i < pieces.length - 1 && pick > lens[i]) pick -= lens[i++];
    const p = pieces[i], u = lens[i] ? pick / lens[i] : 0, tx = (p.bx - p.ax) / (lens[i] || 1), tz = (p.bz - p.az) / (lens[i] || 1);
    const ex = p.ax + (p.bx - p.ax) * u, ez = p.az + (p.bz - p.az) * u;
    let nx = -tz, nz = tx;
    if (waterClearance(o.waters, ex + nx * 0.4, ez + nz * 0.4) >= 0) { nx = -nx; nz = -nz; }
    const d = near + (far - near) * rnd() ** 1.5, cx = ex + nx * d, cz = ez + nz * d;
    for (let k = 0; k < clump && out.length < o.count; k++) {
      const x = k ? cx + (rnd() - 0.5) * 0.7 : cx, z = k ? cz + (rnd() - 0.5) * 0.7 : cz;
      const clear = waterClearance(o.waters, x, z);
      if (clear > -near * 0.6 || !Number.isFinite(clear)) continue;
      out.push({ x, z, yaw: rnd() * 6.2832, scale: 0.7 + rnd() * 0.6, ...wayOut(o.waters, x, z) });
    }
  }
  return out;
}

const STONE_COLORS = [0x8d8a86, 0x77746f, 0x9a9286, 0x6a6a68, 0xa39a8a, 0x82807c];
/** One pebble: an icosahedron (80 triangles), each corner pushed in or out by a seeded amount, flattened; unit size. */
function pebbleGeometry(/** @type {() => number} */ rnd) {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; // a corner shared by several faces moves once
    if (!seen.has(key)) seen.set(key, 0.82 + rnd() * 0.3);
    const k = seen.get(key);
    p.setXYZ(i, p.getX(i) * k * 1.12, p.getY(i) * k * 0.72, p.getZ(i) * k * 0.92);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * makeStones({ spots, y, top, size, colors, seed, tier, reducedMotion }) — pebbles and small rocks lying in shallow water. `y` the water's surface (the game's water is opaque, so a stone is seen where it breaks the surface:
 * the tops stand `top` over `y`, default 0.028, and every fourth is a bigger, taller rock). `size` the middle radius in metres (default 0.17).
 * 80 triangles a stone, one draw call (InstancedMesh). LOW half the stones, LITE none. Still always: stones do not move (the water over them does).
 * @param {KitBase & { spots: Spot[], y?: number, top?: number, size?: number, colors?: number[] }} o
 * @returns {Built & { count: number }}
 */
export function makeStones(o) {
  const tier = tierOf(o);
  const n = countFor(o.spots.length, tier);
  if (!n) return Object.assign(nothing('naturewater:stones'), { count: 0 });
  const rnd = streamOf(o.seed, 22), bins = bin();
  const geo = bins.geo(pebbleGeometry(rnd)), mat = bins.mat(new THREE.MeshLambertMaterial({ color: 0xffffff }));
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.name = 'naturewater:stones';
  Object.assign(mesh.userData, { noMerge: true, noContactShadow: true, noCast: true });
  mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const palette = (o.colors ?? STONE_COLORS).map((c) => new THREE.Color(c)), obj = new THREE.Object3D(), col = new THREE.Color();
  const bed = o.y ?? 0.03, size = o.size ?? 0.17, lift = o.top ?? 0.028;
  const step = o.spots.length / n; // LOW takes every other spot, so the picture thins evenly
  for (let i = 0; i < n; i++) {
    const s = o.spots[Math.floor(i * step)], r = size * (s.scale ?? 1) * (0.55 + 0.9 * rnd() * rnd() + 0.2) * (i % 4 === 3 ? 1.35 : 1), clear = i % 4 === 3 ? 0.045 : 0;
    obj.position.set(s.x, (s.y ?? bed) + lift + clear - r * 0.5, s.z);
    obj.rotation.set((rnd() - 0.5) * 0.2, s.yaw ?? rnd() * 6.2832, (rnd() - 0.5) * 0.2);
    obj.scale.setScalar(r);
    obj.updateMatrix();
    mesh.setMatrixAt(i, obj.matrix);
    col.copy(palette[Math.floor(rnd() * palette.length)]).offsetHSL(0, 0, (rnd() - 0.5) * 0.08);
    mesh.setColorAt(i, col);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return { object: mesh, count: n, update() {}, dispose() { mesh.removeFromParent(); mesh.dispose(); bins.free(); } };
}

// ---- weed and lily pads: one merged mesh -----------------------------------------------------------------------------------------------------------------------------------------
const BLADE_ROWS = 8; // rows of vertices along one blade of weed (7 bands, 14 triangles)
const PAD_SIDES = 16; // segments round a lily pad (two of them are the notch)

/**
 * makeWaterPlants({ weed, pads, y, bed, seed, tier, reducedMotion, weedColor, padColor, flowerColor }) — ribbon weed (clumps of long ribbons that lean, undulate and stream along the surface, swaying with the water) and
 * lily pads (notched, cupped, drifting a hair and bobbing; one in five in flower). `weed` are { x, z, scale } clumps (6 ribbons, about 84 triangles each); `pads` are { x, z, r?, flower? }
 * (48 triangles, a flower adds 20). `y` the water surface, `bed` the bed (the weed grows from it and comes up to trail along the surface: the game's water is opaque, so what lives under it is seen where it surfaces).
 * One draw call. LOW half of each, LITE none. Reduced motion: a still, slightly leaning frame.
 * @param {KitBase & { weed?: Spot[], pads?: { x: number, z: number, r?: number, flower?: boolean, yaw?: number }[], y?: number, bed?: number, weedColor?: number, padColor?: number, flowerColor?: number }} o
 * @returns {Built & { counts: { weed: number, pads: number, flowers: number } }}
 */
export function makeWaterPlants(o) {
  const tier = tierOf(o), still = !!o.reducedMotion;
  const weeds = pickEvery(o.weed ?? [], countFor((o.weed ?? []).length, tier)), pads = pickEvery(o.pads ?? [], countFor((o.pads ?? []).length, tier));
  const counts = { weed: weeds.length, pads: pads.length, flowers: 0 };
  if (!weeds.length && !pads.length) return Object.assign(nothing('naturewater:plants'), { counts });
  const rnd = streamOf(o.seed, 23), water = o.y ?? 0.03, bed = o.bed ?? 0;
  const wc = rgbOf(o.weedColor ?? 0x6c9a48), pc = rgbOf(o.padColor ?? 0x4a8a4c), fc = rgbOf(o.flowerColor ?? 0xf3cddd);
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const nrm = [];
  /** @type {number[]} */ const col = [];
  /** @type {number[]} */ const wgt = [];
  /** @type {number[]} */ const grp = [];
  /** @type {number[]} */ const ind = [];
  let groups = 0;
  const vert = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number[]} */ n, /** @type {number[]} */ c, /** @type {number} */ w, /** @type {number} */ g) => { pos.push(x, y, z); nrm.push(n[0], n[1], n[2]); col.push(c[0], c[1], c[2]); wgt.push(w); grp.push(g); return pos.length / 3 - 1; };
  /** @type {number[]} */ const pad = [];
  for (const w of weeds) {
    for (let b = 0; b < 6; b++) {
      const g = groups++, a = rnd() * 6.2832, len0 = (0.45 + rnd() * 0.4) * (w.scale ?? 1), lean = 0.35 + rnd() * 0.55, top = water + 0.009; // the ribbon comes up to the surface (the water is opaque) and trails along it
      const [dx, dz, ox, oz, len, sideMax] = bladeWay(w, a, len0, lean, (rnd() - 0.5) * 0.22, (rnd() - 0.5) * 0.22);
      const wid = (0.024 + rnd() * 0.012) * (w.scale ?? 1), wph = rnd() * 6.2832, wamp = Math.min(0.03 + rnd() * 0.05, (sideMax * 0.6) / len), nx = -dz, nz = dx, shade = 0.8 + rnd() * 0.4; // 2.4 to 3.6 cm wide at scale 1
      for (let r = 0; r < BLADE_ROWS; r++) {
        const s = r / (BLADE_ROWS - 1), rise = (top - bed) * smooth(0, 0.45, s) + 0.02 * s * s, reach = len * (0.12 * s + lean * 0.95 * s * s), half = wid * (1 - 0.6 * s) * 0.5;
        const c = [wc[0] * (0.8 + 0.5 * s) * shade, wc[1] * (0.85 + 0.4 * s) * shade, wc[2] * (0.75 + 0.3 * s) * shade];
        const lat = Math.sin(s * 6.2 + wph) * wamp * (len / 0.6) * Math.min(1, s * 3), y = bed + 0.002 + rise, cx = ox + dx * reach + nx * lat, cz = oz + dz * reach + nz * lat; // it undulates as it streams
        const ny = 0.9, nl = Math.hypot(nx, ny, nz), n = [nx / nl, ny / nl, nz / nl];
        const a0 = vert(cx + nx * half, y, cz + nz * half, n, c, s ** 1.4, g), a1 = vert(cx - nx * half, y, cz - nz * half, n, c, s ** 1.4, g);
        if (r) { const p0 = a0 - 2, p1 = a1 - 2; ind.push(p0, a0, p1, a0, a1, p1); } // wound to face up (the two-sided lit material lights a down-wound face from below: dark)
      }
    }
  }
  for (const p of pads) {
    const g = groups++, R = (p.r ?? 0.3) * (0.9 + rnd() * 0.25), yaw = p.yaw ?? rnd() * 6.2832, y0 = water + 0.004, tone = 0.88 + rnd() * 0.24, notch = 2;
    const up = [0, 1, 0], centre = vert(p.x, y0 + 0.002, p.z, up, [pc[0] * 1.35 * tone, pc[1] * 1.3 * tone, pc[2] * 1.2 * tone], 0, g);
    /** @type {number[][]} */ const rings = [[], []];
    for (let ring = 0; ring < 2; ring++) {
      for (let i = 0; i < PAD_SIDES; i++) {
        const a = yaw + (i / PAD_SIDES) * 6.2832, rr = R * (ring ? 1 : 0.55), lift = ring ? 0.014 : 0.004, vein = i % 2 ? 0.88 : 1;
        const k = (ring ? 0.82 : 1.05) * tone * vein;
        rings[ring].push(vert(p.x + Math.cos(a) * rr, y0 + lift, p.z + Math.sin(a) * rr, up, [pc[0] * k, pc[1] * k, pc[2] * k * (ring ? 0.95 : 1)], 0, g));
      }
    }
    for (let i = notch; i < PAD_SIDES; i++) {
      const j = (i + 1) % PAD_SIDES;
      ind.push(centre, rings[0][j], rings[0][i]); // every face wound up
      ind.push(rings[0][i], rings[0][j], rings[1][i], rings[0][j], rings[1][j], rings[1][i]);
    }
    pad.push(g);
    if (p.flower ?? rnd() < 0.2) {
      counts.flowers++;
      const fx = p.x + Math.cos(yaw + 3) * R * 0.18, fz = p.z + Math.sin(yaw + 3) * R * 0.18, fy = y0 + 0.012, hub = vert(fx, fy + 0.03, fz, up, [1, 0.82 * fc[1] + 0.2, 0.25], 0, g);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.2832 + yaw, sx = Math.cos(a), sz = Math.sin(a), pr = 0.075 + rnd() * 0.02;
        const tc = [fc[0], fc[1] * 0.95, fc[2] * 0.98], tl = vert(fx + Math.cos(a - 0.12) * pr, fy + 0.045, fz + Math.sin(a - 0.12) * pr, [sx * 0.6, 0.8, sz * 0.6], tc, 0, g), tr = vert(fx + Math.cos(a + 0.12) * pr, fy + 0.045, fz + Math.sin(a + 0.12) * pr, [sx * 0.6, 0.8, sz * 0.6], tc, 0, g);
        const l = vert(fx + Math.cos(a - 0.4) * 0.03, fy, fz + Math.sin(a - 0.4) * 0.03, up, [fc[0] * 0.8, fc[1] * 0.75, fc[2] * 0.8], 0, g), r = vert(fx + Math.cos(a + 0.4) * 0.03, fy, fz + Math.sin(a + 0.4) * 0.03, up, [fc[0] * 0.8, fc[1] * 0.75, fc[2] * 0.8], 0, g);
        ind.push(l, r, tr, l, tr, tl); // a petal is a cupped quad, both halves wound up (it was one triangle drawn twice, once facing down)
        if (i % 2 === 0) ind.push(r, l, hub);
      }
    }
  }
  const V = pos.length / 3, bins = bin();
  const live = liveMesh(V, new Uint32Array(ind), bins.mat(paintMaterial({ doubleSide: true })), false, 'naturewater:plants');
  bins.geo(live.geometry);
  live.normals.set(nrm); live.colors.set(col); live.touchNormals();
  const base = Float32Array.from(pos), weight = Float32Array.from(wgt), gid = Uint16Array.from(grp);
  const ph = new Float32Array(groups), ax = new Float32Array(groups), az = new Float32Array(groups), ay = new Float32Array(groups);
  for (let g = 0; g < groups; g++) ph[g] = rnd() * 6.2832;
  const isPad = new Uint8Array(groups);
  for (const g of pad) isPad[g] = 1;
  const P = live.positions;
  function frame(/** @type {number} */ t) {
    for (let g = 0; g < groups; g++) {
      if (isPad[g]) { ay[g] = Math.sin(t * 1.15 + ph[g]) * 0.0035; ax[g] = Math.sin(t * 0.21 + ph[g]) * 0.012; az[g] = Math.cos(t * 0.17 + ph[g] * 1.3) * 0.012; }
      else { ax[g] = Math.sin(t * 0.85 + ph[g]) * 0.09 + Math.sin(t * 0.37 + ph[g] * 2) * 0.05; az[g] = Math.cos(t * 0.7 + ph[g] * 1.7) * 0.09; ay[g] = 0; }
    }
    for (let i = 0; i < V; i++) {
      const g = gid[i], w = isPad[g] ? 1 : weight[i];
      P[i * 3] = base[i * 3] + ax[g] * w; P[i * 3 + 1] = base[i * 3 + 1] + ay[g]; P[i * 3 + 2] = base[i * 3 + 2] + az[g] * w;
    }
    live.touch();
  }
  frame(still ? 2.4 : 0);
  return {
    object: live.mesh, counts,
    update(/** @type {number} */ t, /** @type {XZ | null | undefined} */ _cat) { if (!still) frame(t); },
    dispose() { live.mesh.removeFromParent(); bins.free(); },
  };
}

/**
 * A blade's way, root and length at spot `w` ([dx, dz, ox, oz, len]): where the spot knows its way into the water (shallowSpots), the blade streams within that way's sector, its root offset
 * is turned that way too, and it is shortened to the open water's run, so it never lies on the bank. A hand-made spot without one keeps its seeded way (`a`).
 */
function bladeWay(/** @type {Spot} */ w, /** @type {number} */ a, /** @type {number} */ len, /** @type {number} */ lean, /** @type {number} */ offx, /** @type {number} */ offz) {
  const ix = w.ix, iz = w.iz, run = w.run, room = w.room;
  if (ix === undefined || iz === undefined || run === undefined || room === undefined) return [Math.cos(a), Math.sin(a), w.x + offx, w.z + offz, len, Infinity];
  const b = Math.atan2(iz, ix) + (a / 6.2832 - 0.5) * SECTOR, fwd = Math.abs(offx * ix + offz * iz), side = (offz * ix - offx * iz) * Math.min(1, Math.max(0, room - 0.08) / 0.11), along = 0.12 + lean * 0.95;
  return [Math.cos(b), Math.sin(b), w.x + fwd * ix - side * iz, w.z + fwd * iz + side * ix, Math.max(0.05, Math.min(len, (run - 0.15) / along)), Math.max(0, room - 0.06)];
}

/**
 * `n` of `list`, evenly spread (so LOW thins a clump evenly instead of cutting one side off).
 * @template T
 * @param {T[]} list @param {number} n @returns {T[]}
 */
function pickEvery(list, n) {
  if (n >= list.length) return list;
  /** @type {T[]} */ const out = [];
  const step = list.length / n;
  for (let i = 0; i < n; i++) out.push(list[Math.floor(i * step)]);
  return out;
}
