// The walk camera's tree fade (polish pass 1a Task 4).
//
// The follow camera can end up inside a canopy or behind a trunk (camps, the
// Gorge clifftop, the Pines and its island, and right after a fight ends).
// Rather than move the camera — anything inside player.update would change
// the flat trace — this fades the trees that are in the way, every walk
// frame, AFTER player.update and the fight camera have placed the camera.
//
// "In the way" reuses the fight camera's tree shapes (findOccluders): the
// line from the camera to the cat's look point, carried on PAST_LOOK (1.2 m)
// beyond the look point level with it, passes through the tree
// (segmentBlocked with a 0.15 pad), or the camera stands inside the tree's
// padded bounding cylinder. The extension is ruling R11: on the Pines island
// a stand pine just behind the cat filled the phone screen without ever being
// on the camera→cat line. It runs horizontally (look.y), so it reaches a
// trunk behind the cat and not the ground or a canopy far above it.
//
// Fading swaps each mesh's material for a per-tree clone (transparent, no
// depth write), so a material another tree shares is never touched, and the
// shadow pass is unchanged (castShadow is not written, and three.js's depth
// material ignores opacity/transparent). When the tree reaches full opacity
// again the original goes back; clones are kept for reuse and disposed in
// dispose(). `visible` is never written: the fight camera owns it.
//
// Buildings and lamps (polish-viewclear2). findFadeOccluders adds two more
// kinds of entry, fed to the same per-object path. A top-level scene group that
// holds a userData.window mesh (builder.house, builder.warehouse) gets a box;
// the whole building fades when the camera is inside the box or within
// BUILDING_PAD of it, or when the camera→look segment (not the PAST_LOOK
// extension: a building beyond the cat stays solid) meets the box. A group with
// userData.fadeOccluder (a lamp post) gets its shapes placed like a trunk, with
// no wind lean, and fades by the same line test as a tree, and also when the
// camera is within NEAR_POLE of it (a pole beside the lens, off the line).
//
// Windows (polish-roughedges). A faded building's glass panes still read as
// bright pale slabs at opacity 0.05 (the glass preset's sheen survives the
// alpha), floating in the foreground when the camera stands inside the box. So
// while a building is below WINDOW_HIDE its window meshes (userData.window)
// are hidden outright, and shown again as it comes back above it. A window's
// own `visible` is written here and nowhere else (the fight camera hides the
// whole group, never a pane), and swapOut / dispose always show them again.
//
// Parts of merged meshes (a veranda roof, a leaf clump: world/viewfade.js). A
// place that marked them carries their controller on one mesh (userData.viewFade);
// findFadeOccluders lists it as { view } and this fade drives it, same frame.
//
// Merged pine stands (builder.pineStand: occluder.obj === null, with
// occluder.stand and occluder.index) fade one pine at a time. Every pine in a
// stand has the same parts, merged in tree order, so pine i owns the index
// range [i * per, (i + 1) * per) of each stand mesh, per = index.count / trees
// (a stand whose meshes do not split that way is left alone for good). Each
// stand pine eases on its own like a Group tree; while any is below full
// opacity the mesh's material becomes [original, ...one clone per faded pine]
// and geometry.groups covers the index buffer in order: a run of unfaded
// pines is one group on the original, each faded pine its own group on its
// clone. When none is faded the original goes back and the groups are
// cleared. The shadow pass still draws every group, so the shadow stays.
//
// Close trees (polish-closeups). With the camera inside or right beside a tree
// (a River willow, a Gorge pine), its faded foliage still read as a big green
// slab at FADE_OPACITY: several translucent faces stack. So a faded tree (a
// findOccluders entry, never a building box or a fadeOccluder lamp) whose axis
// is within its R + NEAR_FOLIAGE of the camera horizontally, with the camera
// below its top + 1, eases on down to FOLIAGE_NEAR_OPACITY (0). Its trunk
// clones keep the FADE_OPACITY floor (opacity base * max(op, FADE_OPACITY)), so
// the trunk, and what stands on it, never vanishes. A Group tree's trunk
// clones are its meshes whose geometry box, in the Group's own frame, tops out
// at or under its occluder's first cylinder (the trunk: the Old Willow's limb
// counts); a material shared by trunk and foliage counts as trunk. A stand's
// trunk mesh is `standTrunks`.
import * as THREE from 'three';
import { segmentBlocked } from './fightcam.js';

export const FADE_OPACITY = 0.05;
export const PAST_LOOK = 1.2; // m the fade line runs on beyond the look point (R11)
const FADE_DOWN_S = 0.2; // full → FADE_OPACITY
const FADE_UP_S = 0.4; // FADE_OPACITY → full
const LINE_PAD = 0.15;
export const NEAR_POLE = 1.5; // m: a tagged pole this close to the camera (horizontally) fades even off the line
export const WINDOW_HIDE = 0.3; // opacity below which a faded building's window panes are hidden
const _ray = new THREE.Raycaster();
const _from = new THREE.Vector3();
const _dir = new THREE.Vector3();
const /** @type {THREE.Intersection[]} */ _hits = [];
export const BUILDING_PAD = 0.4; // m: a camera this close to a building's box counts as inside it
// A building's line test stops this far short of the cat. A building's solid
// block is made of circles, so a cat pressed against a wall can have her middle
// a hand's width inside the building's box; the line from the camera then ended
// inside the box and the whole building she was looking at went see-through
// (the Farm's barn at its big doors, owner's report 2026-11-19). The wall she
// touches is not between her and the camera. A cat well inside (a loft, an open
// shed) is more than this deep, so the walls in front of her still fade. 0.9:
// a building's box also takes in what stands against its wall (the grain
// store's sacks and awning reach 0.9 m out), and she can stand among those.
export const SHY_OF_CAT = 0.9;
export const FOLIAGE_NEAR_OPACITY = 0; // a close tree's foliage (trunk keeps FADE_OPACITY)
export const NEAR_FOLIAGE = 2.5; // m beyond a tree's R within which the camera counts as close

const DOWN_RATE = (1 - FADE_OPACITY) / FADE_DOWN_S;
const UP_RATE = (1 - FADE_OPACITY) / FADE_UP_S;

// Whether the segment a→b meets the box (slab test). No allocation.
export function segmentHitsBox(/** @type {import('./types/nia15a').FadeView['cam']} */ a, /** @type {import('./types/nia15a').FadeView['cam']} */ b, /** @type {NonNullable<import('./types/nia15a').FadeOccluder['box']>} */ box) {
  let t0 = 0, t1 = 1;
  for (let k = 0; k < 3; k++) {
    const a0 = k === 0 ? a.x : k === 1 ? a.y : a.z;
    const d = (k === 0 ? b.x : k === 1 ? b.y : b.z) - a0;
    const lo = k === 0 ? box.minX : k === 1 ? box.minY : box.minZ;
    const hi = k === 0 ? box.maxX : k === 1 ? box.maxY : box.maxZ;
    if (Math.abs(d) < 1e-12) {
      if (a0 < lo || a0 > hi) return false;
    } else {
      let u = (lo - a0) / d, v = (hi - a0) / d;
      if (u > v) { const w = u; u = v; v = w; }
      if (u > t0) t0 = u;
      if (v < t1) t1 = v;
      if (t0 > t1) return false;
    }
  }
  return true;
}

// A tagged shape's entry by its object, for an owner that moves the object after
// the walk has read it (the Old House's secret bookcase swings open: world/housefinds.js
// re-places its entry's x, z and shapes).
export const fadeEntryOf = new WeakMap();

// Fade-only entries for the walk camera: tagged shapes (userData.fadeOccluder)
// and window-bearing building groups. Same entry shape as findOccluders.
export function findFadeOccluders(/** @type {THREE.Scene} */ scene) {
  const /** @type {import('./types/nia15a').FadeOccluder[]} */ out = [];
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (o.userData?.viewFade) out.push(/** @type {import('./types/nia15a').FadeOccluder} */ ({ view: o.userData.viewFade }));
    const shapes = o.userData?.fadeOccluder;
    if (!shapes) return;
    const e = o.matrixWorld.elements;
    const s = Math.hypot(e[0], e[1], e[2]);
    const px = e[12], py = e[13], pz = e[14];
    const placed = shapes.map((/** @type {{ t: string, r: number, y0: number, y1: number, y: number, ry: number }} */ sh) => /** @type {import('./types/nia15a').FadeShape} */ (sh.t === 'cyl'
      ? { t: 'cyl', x: px, z: pz, r: sh.r * s, y0: py + sh.y0 * s, y1: py + sh.y1 * s, p: 0 }
      : { t: 'ell', x: px, y: py + sh.y * s, z: pz, r: sh.r * s, ry: sh.ry * s, p: 0 }));
    const R = Math.max(...placed.map((/** @type {import('./types/nia15a').FadeShape} */ q) => q.r));
    const top = Math.max(...placed.map((/** @type {import('./types/nia15a').FadeShape} */ q) => (q.t === 'cyl' ? q.y1 : q.y + q.ry)));
    const entry = { obj: o, x: px, z: pz, R, top, shapes: placed, near: NEAR_POLE, nearCat: o.userData.fadeNearCat || 0 };
    fadeEntryOf.set(o, entry);
    out.push(entry);
  });
  for (const child of scene.children) {
    if (child.isMesh || child.userData?.occluder || child.userData?.occluderStand || child.userData?.fadeOccluder) continue;
    let hasWindow = false;
    child.traverse((o) => { if (o.isMesh && o.userData?.window) hasWindow = true; });
    if (!hasWindow) continue;
    // The y extent comes from every mesh; the xz extent only from wall-level
    // meshes (world min.y below half the building's height), so a house's
    // overhanging pyramid roof does not widen the box past its walls. Precise
    // boxes: a rotated cone's AABB is not its real extent.
    const /** @type {THREE.Object3D[]} */ all = [];
    child.traverse((o) => { if (o.isMesh) all.push(o); });
    const mb = new THREE.Box3(), yb = new THREE.Box3(), xb = new THREE.Box3();
    const bounds = all.map((m) => mb.setFromObject(m, true).clone());
    for (const b of bounds) yb.union(b);
    const half = (yb.min.y + yb.max.y) / 2;
    for (let i = 0; i < bounds.length; i++) if (bounds[i].min.y < half) xb.union(bounds[i]);
    const b = { min: { x: xb.min.x, z: xb.min.z }, max: { x: xb.max.x, z: xb.max.z } };
    out.push({
      obj: child,
      box: { minX: b.min.x, maxX: b.max.x, minY: yb.min.y, maxY: yb.max.y, minZ: b.min.z, maxZ: b.max.z },
      x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2,
      R: Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2, top: yb.max.y,
    });
  }
  return out;
}

// Whether each of a tree's original materials (in `originals` key order) is
// trunk: used by a mesh whose geometry box, carried into the tree Group's own
// frame, tops out at or under the occluder's first cylinder.
const _box = new THREE.Box3();
const _mat = new THREE.Matrix4();
const _m = new THREE.Matrix4();
function trunkFlags(/** @type {THREE.Object3D} */ obj, /** @type {THREE.Material[]} */ keys) {
  const cyl = obj.userData?.occluder?.find?.((/** @type {import('./types/nia15a').FadeShape} */ sh) => sh.t === 'cyl');
  if (!cyl) return null;
  const trunk = new Set();
  obj.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    _mat.identity();
    for (let a = o; a && a !== obj; a = /** @type {THREE.Object3D} */ (a.parent)) _mat.premultiply(_m.compose(a.position, a.quaternion, a.scale));
    _box.copy(o.geometry.boundingBox).applyMatrix4(_mat);
    if (_box.max.y <= cyl.y1 + 1e-3) for (const m of [].concat(o.material)) trunk.add(m);
  });
  return keys.map((m) => trunk.has(m));
}

function cloneFor(/** @type {THREE.Material} */ m) {
  const c = m.clone();
  // Material.clone() does not copy these; a clone must compile the same shader.
  c.onBeforeCompile = m.onBeforeCompile;
  c.customProgramCacheKey = m.customProgramCacheKey;
  c.transparent = true;
  c.depthWrite = false;
  return c;
}

// Whether a mesh of this building really stands on the line from the camera
// to SHY_OF_CAT short of the cat. The box says "perhaps": a cat who has walked
// in through an open shed's front, the camera looking in after her, has
// nothing between them, and the shed stays solid (owner's report 2026-11-19:
// "all structures disappear when I enter"). Only asked once the line has met
// the box, so it costs nothing for buildings that are not near the line.
function wallInTheWay(/** @type {THREE.Object3D | null} */ obj, /** @type {import('./types/nia15a').FadeView} */ { cam, shy }) {
  if (!obj) return true;
  _from.set(cam.x, cam.y, cam.z);
  _dir.set(shy.x - cam.x, shy.y - cam.y, shy.z - cam.z);
  const len = _dir.length();
  if (len < 1e-3) return false;
  _ray.set(_from, _dir.divideScalar(len));
  _ray.far = len;
  _hits.length = 0;
  _ray.intersectObject(obj, true, _hits);
  return _hits.length > 0;
}

// First use of a stand: its meshes, and whether each splits into one equal
// index range per tree (every pine has the same parts). If not, never again.
function prepareStand(/** @type {import('./types/nia15a').FadeStand} */ st) {
  if (st.ok !== null) return st.ok;
  const n = st.group.userData?.occluderStand?.trees?.length ?? 0;
  const /** @type {import('./types/nia15a').FadeStand['meshes']} */ meshes = [];
  st.group.traverse((o) => { if (o.isMesh) meshes.push(/** @type {import('./types/nia15a').FadeMesh} */ (o)); });
  st.ok = n > 0 && meshes.length > 0
    && st.trees.every((t) => t.index >= 0 && t.index < n)
    && meshes.every((m) => {
      const idx = m.geometry?.index;
      return idx && idx.count > 0 && idx.count % (n * 3) === 0
        && m.geometry.groups.length === 0 && !Array.isArray(m.material);
    });
  if (!st.ok) return false;
  st.meshes = meshes;
  st.originals = meshes.map((m) => /** @type {THREE.Material} */ (m.material));
  st.base = st.originals.map((m) => m.opacity);
  st.trunk = meshes.map((m) => m.name === 'standTrunks');
  st.per = meshes.map((m) => /** @type {THREE.BufferAttribute} */ (m.geometry.index).count / n);
  return true;
}

// Put a stand's meshes into the state for the given faded trees (sorted by
// index): the originals when there are none, else material arrays + groups.
function applyStand(/** @type {import('./types/nia15a').FadeStand} */ st, /** @type {import('./types/nia15a').StandTree[]} */ fadedTrees) {
  for (let k = 0; k < st.meshes.length; k++) {
    const m = st.meshes[k], geo = m.geometry, orig = st.originals[k];
    geo.clearGroups();
    if (fadedTrees.length === 0) { m.material = orig; continue; }
    const mats = [orig];
    const per = st.per[k];
    let runStart = 0; // start of the current run of unfaded trees
    for (const t of fadedTrees) {
      const start = t.index * per;
      if (start > runStart) geo.addGroup(runStart, start - runStart, 0);
      if (!t.clones) t.clones = st.originals.map(cloneFor);
      mats.push(t.clones[k]);
      geo.addGroup(start, per, mats.length - 1);
      runStart = start + per;
    }
    if (runStart < /** @type {THREE.BufferAttribute} */ (geo.index).count) geo.addGroup(runStart, /** @type {THREE.BufferAttribute} */ (geo.index).count - runStart, 0);
    m.material = mats;
  }
  st.applied = fadedTrees.length > 0;
}

function setStandOpacity(/** @type {import('./types/nia15a').StandTree} */ t) {
  const st = t.st;
  const floor = Math.max(t.op, FADE_OPACITY);
  for (let k = 0; k < t.clones.length; k++) t.clones[k].opacity = st.base[k] * (st.trunk[k] ? floor : t.op);
}

// After the per-tree pass, for a stand one of whose trees moved this frame:
// rebuild it when its set of faded trees changed, then set the opacities.
function syncStand(/** @type {import('./types/nia15a').FadeStand} */ st) {
  if (!st.ok) return;
  const fadedTrees = st.trees.filter((t) => t.op < 1).sort((a, b) => a.index - b.index);
  const key = fadedTrees.map((t) => t.index).join(',');
  if (key !== st.shown) { applyStand(st, fadedTrees); st.shown = key; }
  for (const t of fadedTrees) setStandOpacity(t);
}

function restoreStand(/** @type {import('./types/nia15a').FadeStand} */ st) {
  if (!st.ok) return;
  if (st.applied) applyStand(st, []);
  st.shown = '';
  for (const t of st.trees) t.op = 1;
}

export function createTreeFade(/** @type {import('./types/nia15a').FadeOccluder[]} */ occluders = [], /** @type {{ reducedMotion?: boolean }} */ { reducedMotion = false } = {}) {
  const /** @type {import('./types/nia15a').FadeTree[]} */ trees = [];
  const stands = new Map(); // stand Group → its state (see prepareStand)
  const /** @type {import('./types/nia15a').StandTree[]} */ standTrees = [];
  const views = occluders.flatMap((o) => (o.view ? [o.view] : [])); // marked parts of merged meshes
  const treeEntry = (/** @type {import('./types/nia15a').FadeOccluder} */ occ) => /** @type {import('./types/nia15a').FadeTree} */ (/** @type {unknown} */ ({ occ, obj: /** @type {THREE.Object3D} */ (occ.obj), tree: !occ.box && occ.near === undefined && !!/** @type {THREE.Object3D} */ (occ.obj).userData?.occluder, op: 1, swapped: false, meshes: null, originals: null, clones: null, base: null, trunk: null, cache: null, windows: null, winHidden: false }));
  for (const occ of occluders) {
    if (occ.obj) trees.push(treeEntry(occ));
    else if (occ.stand && Number.isInteger(occ.index)) {
      let st = stands.get(occ.stand);
      if (!st) {
        st = /** @type {import('./types/nia15a').FadeStand} */ (/** @type {unknown} */ ({ group: occ.stand, ok: null, meshes: null, originals: null, base: null, per: null, trees: [], shown: '', applied: false }));
        stands.set(occ.stand, st);
      }
      const t = /** @type {import('./types/nia15a').StandTree} */ (/** @type {unknown} */ ({ occ, st, tree: true, index: occ.index, op: 1, clones: null }));
      st.trees.push(t);
      standTrees.push(t);
    }
  }
  const faded = new Set();
  const moved = new Set(); // stands with a tree that eased this frame (reused)
  // One view's line, reused every frame: the camera; far = the fade line's end, PAST_LOOK beyond the look point; shy = a
  // building's line end, SHY_OF_CAT short of the look point. Split screen (coop/splitsys.js setSecond) adds cat two's
  // as V1: the materials are shared by both views, so a tree fades when it is in the way of EITHER cat.
  const mkView = () => /** @type {import('./types/nia15a').FadeView} */ (/** @type {unknown} */ ({ cam: { x: 0, y: 0, z: 0 }, far: { x: 0, y: 0, z: 0 }, shy: { x: 0, y: 0, z: 0 }, look: null, dist: 0 }));
  const V0 = mkView(); const V1 = mkView();
  const second = { camera: /** @type {{ position: THREE.Vector3 } | null} */ (null), look: /** @type {import('./types/nia15a').FadeView['look'] | null} */ (null), ttl: 0 };
  let two = false; let wantR = false; let closeR = false;
  let disposed = false;

  // First fade of a tree: find its meshes, remember their materials, clone.
  function prepare(/** @type {import('./types/nia15a').FadeTree} */ t) {
    t.meshes = [];
    t.originals = [];
    t.windows = [];
    t.obj.traverse((o) => { if (o.isMesh) { t.meshes.push(/** @type {import('./types/nia15a').FadeMesh} */ (o)); t.originals.push(/** @type {THREE.Mesh} */ (o).material); if (o.userData?.window) t.windows.push(o); } });
    t.cache = new Map(); // original → clone, so two meshes sharing one share its clone
    const one = (/** @type {THREE.Material} */ m) => {
      let c = t.cache.get(m);
      if (!c) { c = cloneFor(m); t.cache.set(m, c); }
      return c;
    };
    t.clones = t.originals.map((m) => (Array.isArray(m) ? m.map(one) : one(m)));
    const keys = [...t.cache.keys()];
    t.base = keys.map((m) => m.opacity);
    t.trunk = t.tree ? trunkFlags(t.obj, keys) : null;
  }

  function setOpacity(/** @type {import('./types/nia15a').FadeTree} */ t) {
    let i = 0;
    const floor = Math.max(t.op, FADE_OPACITY);
    for (const c of t.cache.values()) {
      c.opacity = t.base[i] * (t.trunk && t.trunk[i] ? floor : t.op);
      i++;
    }
  }

  function swapIn(/** @type {import('./types/nia15a').FadeTree} */ t) {
    if (!t.meshes) prepare(t);
    for (let i = 0; i < t.meshes.length; i++) t.meshes[i].material = t.clones[i];
    t.swapped = true;
    faded.add(t.obj);
  }

  // Hide a faded building's panes below WINDOW_HIDE, show them otherwise.
  function setWindows(/** @type {import('./types/nia15a').FadeTree} */ t, /** @type {boolean} */ hide) {
    if (!t.windows || t.winHidden === hide) return;
    t.winHidden = hide;
    for (const w of t.windows) w.visible = !hide;
  }

  function swapOut(/** @type {import('./types/nia15a').FadeTree} */ t) {
    setWindows(t, false);
    for (let i = 0; i < t.meshes.length; i++) t.meshes[i].material = t.originals[i];
    t.swapped = false;
    faded.delete(t.obj);
  }

  // Eases the tree toward faded (in the way: FADE_OPACITY, or
  // FOLIAGE_NEAR_OPACITY for a close tree) or full; false when it is full and
  // clear, so there is nothing to do.
  function evalWant(/** @type {import('./types/nia15a').FadeTree | import('./types/nia15a').StandTree} */ t, /** @type {import('./types/nia15a').FadeView} */ v) {
    const o = t.occ;
    const { cam, far, shy, look, dist: camDist } = v;
    let want = false, close = false;
    if (o.box) {
      // a building: the camera inside (or within BUILDING_PAD), or the cam→look segment through it
      if (Math.hypot(o.x - look.x, o.z - look.z) <= camDist + o.R + BUILDING_PAD) {
        const b = o.box;
        want = (cam.x >= b.minX - BUILDING_PAD && cam.x <= b.maxX + BUILDING_PAD
          && cam.y >= b.minY - BUILDING_PAD && cam.y <= b.maxY
          && cam.z >= b.minZ - BUILDING_PAD && cam.z <= b.maxZ + BUILDING_PAD)
          || (camDist > SHY_OF_CAT && segmentHitsBox(cam, shy, b) && wallInTheWay(o.obj, v));
      }
    } else if (Math.hypot(o.x - look.x, o.z - look.z) <= camDist + Math.max(o.R, o.near || 0, o.nearCat || 0) + PAST_LOOK) {
      // quick reject passed: a tree farther from the cat than the fade line can reach is skipped
      // (a `near` pole is also kept when it stands within o.near of the camera)
      const dCam = Math.hypot(cam.x - o.x, cam.z - o.z);
      want = (dCam < o.R && cam.y < o.top)
        || (o.near !== undefined && dCam < o.near && cam.y < o.top)
        || (/** @type {number} */ (o.nearCat) > 0 && Math.hypot(o.x - look.x, o.z - look.z) < /** @type {number} */ (o.nearCat)) || segmentBlocked(cam, far, /** @type {Parameters<typeof segmentBlocked>[2]} */ (o), LINE_PAD);
      close = want && t.tree && dCam < o.R + NEAR_FOLIAGE && cam.y < o.top + 1;
    }
    wantR = want; closeR = close;
  }

  function step(/** @type {import('./types/nia15a').FadeTree | import('./types/nia15a').StandTree} */ t, /** @type {number} */ dt, /** @type {boolean} */ hidden) {
    const o = t.occ;
    evalWant(t, V0);
    if (!wantR && two) evalWant(t, V1);
    let want = wantR;
    const close = closeR;
    // A tagged shape its owner is holding solid for now (the Fairground's
    // slide while the cat is on it: src/fairlive.js).
    if (want && o.near !== undefined && o.obj?.userData.fadeHold) want = false;
    if (!want && t.op >= 1) return false;
    const target = close ? FOLIAGE_NEAR_OPACITY : want ? FADE_OPACITY : 1;
    // A tree the fight camera hid (fightcam.js) snaps: it reappears already
    // faded instead of opaque-then-easing in front of the cat.
    if (reducedMotion || (want && hidden)) t.op = target;
    else if (t.op > target) t.op = Math.max(target, t.op - DOWN_RATE * dt);
    else t.op = Math.min(target, t.op + UP_RATE * dt);
    if (t.op >= 1) t.op = 1;
    return true;
  }

  function aim(/** @type {import('./types/nia15a').FadeView} */ v, /** @type {import('./types/nia15a').FadeView['cam']} */ p, /** @type {import('./types/nia15a').FadeView['cam']} */ look) {
    const { cam, far, shy } = v;
    cam.x = p.x; cam.y = p.y; cam.z = p.z;
    v.look = look;
    const camDist = v.dist = Math.hypot(cam.x - look.x, cam.y - look.y, cam.z - look.z);
    const h = Math.hypot(look.x - cam.x, look.z - cam.z);
    if (h > 1e-3) {
      far.x = look.x + ((look.x - cam.x) / h) * PAST_LOOK;
      far.z = look.z + ((look.z - cam.z) / h) * PAST_LOOK;
    } else { far.x = look.x; far.z = look.z; }
    far.y = look.y;
    if (camDist > SHY_OF_CAT) {
      const k = 1 - SHY_OF_CAT / camDist;
      shy.x = cam.x + (look.x - cam.x) * k; shy.y = cam.y + (look.y - cam.y) * k; shy.z = cam.z + (look.z - cam.z) * k;
    }
  }

  return {
    // Split screen: cat two's camera and look point (live for a few updates, so it lapses by itself).
    setSecond(/** @type {{ position: THREE.Vector3 }} */ camera, /** @type {import('./types/nia15a').FadeView['cam']} */ look) { second.camera = camera; second.look = look; second.ttl = 3; },
    update(/** @type {number} */ dt, /** @type {{ position: THREE.Vector3 }} */ camera, /** @type {import('./types/nia15a').FadeView['cam']} */ look) {
      if (disposed || (trees.length === 0 && standTrees.length === 0 && views.length === 0)) return;
      aim(V0, camera.position, look);
      two = second.ttl > 0 && !!second.camera;
      if (second.ttl > 0) second.ttl--;
      if (two) aim(V1, /** @type {NonNullable<typeof second.camera>} */ (second.camera).position, /** @type {NonNullable<typeof second.look>} */ (second.look));
      for (let i = 0; i < views.length; i++) views[i].update(dt, V0, two ? V1 : null, reducedMotion);
      for (let i = 0; i < standTrees.length; i++) {
        const t = standTrees[i];
        const st = t.st;
        if (st.ok === false) continue;
        if (!step(t, dt, st.group.visible === false)) continue;
        if (t.op < 1 && !prepareStand(st)) { for (const u of st.trees) u.op = 1; continue; }
        moved.add(st);
      }
      if (moved.size > 0) { for (const st of moved) syncStand(st); moved.clear(); }
      for (let i = 0; i < trees.length; i++) {
        const t = trees[i];
        if (!step(t, dt, t.obj.visible === false)) continue;
        if (t.op >= 1) {
          t.op = 1;
          if (t.swapped) swapOut(t);
          continue;
        }
        if (!t.swapped) swapIn(t);
        setOpacity(t);
        setWindows(t, t.op < WINDOW_HIDE);
      }
    },
    // Walk start: the first fade would compile each tree material's transparent
    // variant mid-walk (a stutter on a phone). One tree of each kind (its
    // materials' type and shader key) is swapped into its clones for
    // `compile` (walk.js: renderer.compile), then every original goes back.
    prewarm(/** @type {() => void} */ compile) {
      if (disposed) return;
      const kinds = new Set(), picked = [];
      for (const t of trees) {
        const parts = new Set();
        t.obj.traverse((o) => {
          if (o.isMesh) for (const m of /** @type {THREE.MeshStandardMaterial[]} */ ([]).concat(o.material)) parts.add(`${m.type}:${m.customProgramCacheKey()}:${m.vertexColors}:${m.side}:${m.flatShading}:${!!m.map}`);
        });
        const key = [...parts].sort().join('|');
        if (!kinds.has(key)) { kinds.add(key); picked.push(t); }
      }
      for (const t of picked) swapIn(t);
      // ...and tree 0 of each usable stand in its faded state.
      const warm = [];
      for (const st of stands.values()) {
        if (!prepareStand(st)) continue;
        const t = st.trees.reduce((/** @type {import('./types/nia15a').StandTree} */ a, /** @type {import('./types/nia15a').StandTree} */ b) => (b.index < a.index ? b : a));
        applyStand(st, [t]);
        for (let k = 0; k < t.clones.length; k++) t.clones[k].opacity = st.base[k] * FADE_OPACITY;
        warm.push(st);
      }
      for (const v of views) v.warm(true);
      try { compile(); } finally {
        for (const v of views) v.warm(false);
        for (const t of picked) swapOut(t);
        // back to what the walk had shown
        for (const st of warm) { st.shown = null; syncStand(st); }
      }
    },
    // Bigger areas: a strip tile's trees join and leave during a walk. add()
    // takes one findOccluders entry (a Group tree, never a stand's); remove()
    // puts the tree's own materials back and frees its clones.
    add(/** @type {import('./types/nia15a').FadeOccluder} */ occ) {
      if (disposed || !occ?.obj) return;
      trees.push(treeEntry(occ));
    },
    remove(/** @type {THREE.Object3D} */ obj) {
      for (let i = 0; i < trees.length; i++) {
        const t = trees[i];
        if (t.obj !== obj) continue;
        if (t.swapped) swapOut(t);
        if (t.cache) for (const c of t.cache.values()) c.dispose();
        trees.splice(i, 1);
        return true;
      }
      return false;
    },
    // The tree Groups currently below full opacity (live; read-only).
    faded() { return faded; },
    dispose() {
      for (const t of trees) {
        if (t.swapped) swapOut(t);
        t.op = 1;
        setWindows(t, false);
        if (t.cache) for (const c of t.cache.values()) c.dispose();
        t.meshes = t.originals = t.clones = t.base = t.trunk = t.cache = t.windows = /** @type {never} */ (null);
      }
      for (const st of stands.values()) {
        restoreStand(st);
        for (const t of st.trees) {
          if (t.clones) for (const c of t.clones) c.dispose();
          t.clones = null;
        }
      }
      for (const v of views) v.dispose();
      faded.clear();
      disposed = true;
    },
  };
}
