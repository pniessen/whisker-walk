// =============================================================================
// VIEW FADE: PARTS OF A PLACE'S MERGED MESHES THAT GET OUT OF THE CAMERA'S WAY (the story clarity check, 2026-12-08: the cat hidden under the Jungle veranda, a leaf clump
// filling the Treehouse view). The tree fade (src/treefade.js) fades whole objects; a place that merges its drawing into a few meshes has no object per roof or leaf clump.
// Here a place names its PARTS at build (opt-in): while the merged mesh is made, each source piece is asked who it belongs to, and the part remembers its vertex ranges and
// its box. While a part stands between the camera and the cat, its ranges are drawn with a see-through clone of the mesh's material (geometry groups); when nothing of a
// mesh is faded it has its own material and no groups again, so a clear view costs no extra draw call. The shadow stays (every group still casts).
// The controller rides on one of the meshes (userData.viewFade); the tree fade finds it, updates it each walk frame after the camera is placed, and disposes it.
// Nothing is allocated in a frame in which no part changes between solid and faded.
// =============================================================================
import * as THREE from 'three';

const FADE_OPACITY = 0.05; // treefade.js's figure, written out: importing it would put the whole walk fade into each place's download (test/viewfade.test.js holds the two equal)
const DOWN_S = 0.2; // full to faded
const UP_S = 0.4; // faded to full
const SHY = 0.35; // m the line stops short of the look point: what the cat leans on is not in her way
const HOLD = 0.25; // m more room a faded part is given before it comes back (no flicker on an edge)

/**
 * What a piece belongs to, or null for "never fades".
 * @typedef {{ id: string, shape?: 'box' | 'ball', pad?: number, near?: number, under?: boolean }} PartSpec
 *   shape  the part's volume, from its pieces' box: the box, or the ellipsoid inside it (leaves)
 *   pad    m round the volume that the camera-to-cat line also counts
 *   near   m from the volume within which the camera hides the part altogether
 *   under  also fade while the cat is beneath it (a veranda roof)
 */
/** @typedef {{ x: number, y: number, z: number }} Pt */
/** @typedef {{ cam: Pt, look: Pt | null }} View */
/** @typedef {{ id: string, ball: boolean, pad: number, near: number, under: boolean, box: THREE.Box3, cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, op: number, uses: Use[] }} Part */
/** @typedef {{ rec: Rec, mat: Tinted | null }} Use */
/** @typedef {THREE.Material & { color?: THREE.Color }} Tinted */
/** @typedef {{ mesh: THREE.Mesh, orig: Tinted, ranges: { start: number, count: number, part: Part }[], total: number }} Rec */
/** @typedef {{ from: number, count: number, spec: PartSpec | null, box: THREE.Box3 | null, at: number }} Run */

// Whether the segment a->b meets the volume of part p, grown by g metres.
function meets(/** @type {Part} */ p, /** @type {number} */ ax, /** @type {number} */ ay, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ by, /** @type {number} */ bz, /** @type {number} */ g) {
  const hx = p.hx + g, hy = p.hy + g, hz = p.hz + g;
  if (p.ball) { // in the ellipsoid's own space it is a unit ball
    const x = (ax - p.cx) / hx, y = (ay - p.cy) / hy, z = (az - p.cz) / hz;
    const dx = (bx - ax) / hx, dy = (by - ay) / hy, dz = (bz - az) / hz;
    const len = dx * dx + dy * dy + dz * dz;
    const t = len > 0 ? Math.min(1, Math.max(0, -(x * dx + y * dy + z * dz) / len)) : 0;
    return (x + dx * t) ** 2 + (y + dy * t) ** 2 + (z + dz * t) ** 2 <= 1;
  }
  let t0 = 0, t1 = 1; // the slab test
  for (let k = 0; k < 3; k++) {
    const a = k === 0 ? ax - p.cx : k === 1 ? ay - p.cy : az - p.cz;
    const d = k === 0 ? bx - ax : k === 1 ? by - ay : bz - az;
    const h = k === 0 ? hx : k === 1 ? hy : hz;
    if (Math.abs(d) < 1e-9) { if (Math.abs(a) > h) return false; continue; }
    const u = (-h - a) / d, v = (h - a) / d;
    t0 = Math.max(t0, Math.min(u, v));
    t1 = Math.min(t1, Math.max(u, v));
    if (t0 > t1) return false;
  }
  return true;
}

// 0 clear, 1 in the way, 2 the camera is in or against it.
function judge(/** @type {Part} */ p, /** @type {View} */ view) {
  const { cam } = view, look = /** @type {Pt} */ (view.look);
  const more = p.op < 1 ? HOLD : 0;
  const ex = look.x - cam.x, ey = look.y - cam.y, ez = look.z - cam.z;
  const dist = Math.hypot(ex, ey, ez);
  if (meets(p, cam.x, cam.y, cam.z, cam.x, cam.y, cam.z, p.near + more)) return 2;
  if (p.under && Math.abs(look.x - p.cx) <= p.hx + more && Math.abs(look.z - p.cz) <= p.hz + more && look.y < p.cy) return 1; // (below its middle: a hop on the veranda does not bring the roof back)
  if (dist <= SHY) return 0;
  const k = 1 - SHY / dist;
  return meets(p, cam.x, cam.y, cam.z, cam.x + ex * k, cam.y + ey * k, cam.z + ez * k, p.pad + more) ? 1 : 0;
}

const _box = new THREE.Box3();

// Move a geometry's runs into the order given: the index's when it has one, else every attribute's.
function relay(/** @type {THREE.BufferGeometry} */ geo, /** @type {Run[]} */ runs, /** @type {number} */ total) {
  for (const attr of geo.index ? [geo.index] : Object.values(geo.attributes)) {
    const size = attr.itemSize;
    const data = /** @type {Float32Array} */ (attr.array);
    const src = data.slice(0, total * size);
    let to = 0;
    for (const r of runs) {
      data.set(src.subarray(r.from * size, (r.from + r.count) * size), to);
      to += r.count * size;
    }
  }
}

/**
 * @param {(box: THREE.Box3, piece: THREE.BufferGeometry, mesh: string) => PartSpec | null} partOf asked once per source piece of every marked mesh
 */
export function createViewFade(partOf) {
  const parts = new Map(); // id -> part
  const list = /** @type {Part[]} */ ([]);
  const meshes = /** @type {Rec[]} */ ([]);
  let disposed = false;
  let prepared = false;

  function partFor(/** @type {PartSpec} */ spec) {
    let p = parts.get(spec.id);
    if (!p) {
      p = { id: spec.id, ball: spec.shape === 'ball', pad: spec.pad ?? 0, near: spec.near ?? 0.3, under: !!spec.under, box: new THREE.Box3(), cx: 0, cy: 0, cz: 0, hx: 0, hy: 0, hz: 0, op: 1, uses: [] };
      parts.set(spec.id, p);
      list.push(p);
    }
    return p;
  }
  // One run of a mesh's vertices joins a part. Runs are given in order along the mesh.
  function claim(/** @type {Rec} */ rec, /** @type {number} */ start, /** @type {number} */ count, /** @type {THREE.Box3} */ box, /** @type {PartSpec} */ spec) {
    const p = partFor(spec);
    p.box.union(box);
    const last = rec.ranges.at(-1);
    if (last && last.part === p && last.start + last.count === start) last.count += count;
    else rec.ranges.push({ start, count, part: p });
    if (!p.uses.some((/** @type {Use} */ u) => u.rec === rec)) p.uses.push({ rec, mat: null });
  }
  const record = (/** @type {THREE.Mesh} */ mesh) => /** @type {Rec} */ ({ mesh, orig: mesh.material, ranges: [], total: 0 });
  const keep = (/** @type {Rec} */ rec, /** @type {number} */ total) => { if (rec.ranges.length) { rec.total = total; meshes.push(rec); } };

  // Call when a mesh has been merged: `pieces` are its source geometries, in merge order (all indexed, or all not). The mesh's triangles are laid out again, what never
  // fades first and then each part's pieces side by side, so a faded part costs one draw however many pieces it was drawn from.
  function mark(/** @type {THREE.Mesh} */ mesh, /** @type {THREE.BufferGeometry[]} */ pieces) {
    const runs = /** @type {Run[]} */ ([]);
    const order = new Map(); // part id (null: never fades) -> its place in the new layout
    order.set(null, 0);
    let total = 0;
    for (const g of pieces) {
      const count = g.index ? g.index.count : g.attributes.position.count;
      _box.setFromBufferAttribute(/** @type {THREE.BufferAttribute} */ (g.attributes.position));
      const spec = count ? partOf(_box, g, mesh.name) : null;
      const id = spec?.id ?? null;
      if (!order.has(id)) order.set(id, order.size);
      runs.push({ from: total, count, spec, box: spec ? _box.clone() : null, at: /** @type {number} */ (order.get(id)) });
      total += count;
    }
    if (order.size === 1) return;
    runs.sort((a, b) => a.at - b.at); // (stable: pieces of one part keep their order)
    relay(mesh.geometry, runs, total);
    const rec = record(mesh);
    let start = 0;
    for (const r of runs) {
      if (r.spec) claim(rec, start, r.count, /** @type {THREE.Box3} */ (r.box), r.spec);
      start += r.count;
    }
    keep(rec, total);
  }

  // One run of a mesh that is not merged from pieces (a hand-filled buffer), with its box said outright. `total` is the mesh's whole vertex count.
  function range(/** @type {THREE.Mesh} */ mesh, /** @type {number} */ start, /** @type {number} */ count, /** @type {number} */ total, /** @type {THREE.Box3} */ box, /** @type {PartSpec} */ spec) {
    const rec = record(mesh);
    claim(rec, start, count, box, spec);
    keep(rec, total);
  }

  // The volumes, from the boxes gathered by mark().
  function prepare() {
    prepared = true;
    for (const p of list) {
      const { min, max } = p.box;
      p.cx = (min.x + max.x) / 2; p.cy = (min.y + max.y) / 2; p.cz = (min.z + max.z) / 2;
      p.hx = Math.max(0.05, (max.x - min.x) / 2); p.hy = Math.max(0.05, (max.y - min.y) / 2); p.hz = Math.max(0.05, (max.z - min.z) / 2);
    }
  }

  const cloneOf = (/** @type {Use} */ use) => {
    if (!use.mat) {
      const m = use.rec.orig, c = m.clone();
      // clone() does not copy these; the clone must compile the same shader
      c.onBeforeCompile = m.onBeforeCompile;
      c.customProgramCacheKey = m.customProgramCacheKey;
      c.transparent = true;
      c.depthWrite = false;
      use.mat = c;
    }
    return use.mat;
  };

  // Groups for a mesh as its parts now stand: the original material for every solid run, a clone for each faded part; none faded, no groups at all.
  function regroup(/** @type {Rec} */ rec) {
    const geo = rec.mesh.geometry;
    geo.clearGroups();
    const mats = [rec.orig];
    let from = 0;
    for (const r of rec.ranges) {
      if (r.part.op >= 1) continue;
      const use = /** @type {Use} */ (r.part.uses.find((u) => u.rec === rec));
      const clone = cloneOf(use);
      let i = mats.indexOf(clone);
      if (i < 0) i = mats.push(clone) - 1;
      if (r.start > from) geo.addGroup(from, r.start - from, 0);
      geo.addGroup(r.start, r.count, i);
      from = r.start + r.count;
    }
    if (mats.length === 1) { rec.mesh.material = rec.orig; return; }
    if (from < rec.total) geo.addGroup(from, rec.total - from, 0);
    // (a place that reads its mesh's material.userData finds it on the list too)
    rec.mesh.material = Object.assign(mats, { userData: rec.orig.userData });
  }

  const dirty = new Set();
  // A clone follows its original's colour (a place may tint it as the day goes).
  function setOpacity(/** @type {Part} */ p) {
    for (const u of p.uses) {
      if (!u.mat) continue;
      u.mat.opacity = u.rec.orig.opacity * p.op;
      if (u.rec.orig.color) u.mat.color?.copy(u.rec.orig.color);
    }
  }

  return {
    mark,
    range,
    // the parts, for tests and checks (read-only)
    parts() { if (!prepared) prepare(); return list; },
    // Put the controller where the walk will find it.
    attach() { if (meshes.length) meshes[0].mesh.userData.viewFade = this; },
    /** @param {number} dt @param {View} view @param {View | null} [second] cat two's view in split screen @param {boolean} [still] reduced motion: no easing */
    update(dt, view, second = null, still = false) {
      if (disposed) return;
      if (!prepared) prepare();
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        let hit = judge(p, view);
        if (hit < 2 && second) hit = Math.max(hit, judge(p, second));
        const target = hit === 2 ? 0 : hit === 1 ? FADE_OPACITY : 1;
        if (p.op === target) { if (p.op < 1) setOpacity(p); continue; }
        const was = p.op;
        const rate = (1 - FADE_OPACITY) / (target < was ? DOWN_S : UP_S);
        p.op = still ? target : target < was ? Math.max(target, was - rate * dt) : Math.min(target, was + rate * dt);
        if ((was < 1) !== (p.op < 1)) for (const u of p.uses) dirty.add(u.rec);
        setOpacity(p);
      }
      if (!dirty.size) return;
      for (const rec of dirty) regroup(rec);
      dirty.clear();
      for (const p of list) if (p.op < 1) setOpacity(p); // a clone made just now
    },
    // Walk start: true shows one faded part of each mesh so its shader is compiled then, not at the first fade; false puts all back.
    warm(/** @type {boolean} */ on) {
      if (disposed) return;
      for (const rec of meshes) {
        const p = rec.ranges[0].part, op = p.op;
        if (on) p.op = FADE_OPACITY;
        regroup(rec);
        p.op = op;
      }
    },
    dispose() {
      for (const rec of meshes) { rec.mesh.geometry.clearGroups(); rec.mesh.material = rec.orig; }
      for (const p of list) { p.op = 1; for (const u of p.uses) { u.mat?.dispose(); u.mat = null; } }
      disposed = true;
    },
  };
}
