// =============================================================================
// PLACE JOBS, THE DOCKS: THE SMALL PROPS THE THREE JOBS BRING (task 20). Lazy jobs chunk only.
// Every prop is ONE merged mesh (one draw call) with vertex colours and a lit material, built from triangle lists by hand: only the three.js members
// walk.js hands the chunk exist here (no BoxGeometry, no Euler). No prop casts a shadow, none is solid (the jobs chunk cannot add colliders), and each
// is small: a crate stack, a barrow, the sardine crate, a rat hole, a tin can, a barge door and its lantern, a cosy box, a gull.
// buildX() -> a Group (userData.noMerge) the caller adds to the scene and frees with freeProp().
// =============================================================================
import { THREE, litMaterial } from '../tools.js';
/** @typedef {import('../../types/jobs.js').JobNode} JobNode */

// ---- triangle lists -----------------------------------------------------------------------
// A part = { tris: [[a, b, c], ...] (each a point [x, y, z]), color, at, rot: [rx, ry, rz], flat?: true } (flat = a single sheet: no outward flip)
const centre = (/** @type {number[][][]} */ tris) => {
  const c = [0, 0, 0];
  let n = 0;
  for (const t of tris) for (const p of t) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; n++; }
  return n ? c.map((v) => v / n) : c;
};

export function boxTris(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) {
  const x = w / 2, y = h / 2, z = d / 2;
  const v = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]];
  const f = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [3, 6, 2], [3, 7, 6], [0, 4, 7], [0, 7, 3], [1, 2, 6], [1, 6, 5]];
  return f.map(([a, b, c]) => [v[a], v[b], v[c]]);
}

// A cylinder standing on y (a cone when rTop differs), `sides` round, capped.
export function prismTris(/** @type {number} */ sides, /** @type {number} */ r, /** @type {number} */ h, rTop = r) {
  const tris = [];
  const ring = (/** @type {number} */ rad, /** @type {number} */ y) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * Math.PI * 2; return [Math.cos(a) * rad, y, Math.sin(a) * rad]; });
  const lo = ring(r, -h / 2), hi = ring(rTop, h / 2);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    tris.push([lo[i], hi[i], hi[j]], [lo[i], hi[j], lo[j]], [[0, -h / 2, 0], lo[j], lo[i]], [[0, h / 2, 0], hi[i], hi[j]]);
  }
  return tris;
}

// A flat fan: the points of a polygon in the x-y plane (facing +z), one sheet.
export function fanTris(/** @type {number[][]} */ pts) {
  const out = [];
  for (let i = 1; i < pts.length - 1; i++) out.push([[...pts[0], 0], [...pts[i], 0], [...pts[i + 1], 0]]);
  return out;
}

// Roll about z first, then pitch about x, then yaw about y (a fish lies down, then turns on the spot).
const rotate = (/** @type {number[]} */ p, /** @type {number[]} */ [rx, ry, rz]) => {
  let [x, y, z] = p;
  if (rz) { const c = Math.cos(rz), s = Math.sin(rz); [x, y] = [x * c - y * s, x * s + y * c]; }
  if (rx) { const c = Math.cos(rx), s = Math.sin(rx); [y, z] = [y * c - z * s, y * s + z * c]; }
  if (ry) { const c = Math.cos(ry), s = Math.sin(ry); [x, z] = [x * c + z * s, -x * s + z * c]; }
  return [x, y, z];
};

// Bake parts into one geometry with a flat normal and a vertex colour per triangle.
export function bake(/** @type {import('../../types/jobs.js').MeshPart[]} */ parts) {
  const pos = [], nor = [], col = [];
  const color = new THREE.Color();
  for (const part of parts) {
    const at = part.at ?? [0, 0, 0], rot = part.rot ?? [0, 0, 0], sc = part.scale ?? [1, 1, 1];
    const c0 = centre(part.tris);
    color.set(part.color ?? 0xffffff);
    for (const t of part.tris) {
      let [a, b, c] = t.map((/** @type {number[]} */ p) => p.map((/** @type {number} */ v, /** @type {number} */ i) => v * sc[i]));
      const ctr = [(a[0] + b[0] + c[0]) / 3 - c0[0] * sc[0], (a[1] + b[1] + c[1]) / 3 - c0[1] * sc[1], (a[2] + b[2] + c[2]) / 3 - c0[2] * sc[2]];
      let n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
      if (!part.flat && n[0] * ctr[0] + n[1] * ctr[1] + n[2] * ctr[2] < 0) { [b, c] = [c, b]; n = n.map((v) => -v); }
      const l = Math.hypot(...n) || 1;
      n = rotate(n.map((v) => v / l), rot);
      for (const p of [a, b, c]) {
        const q = rotate(p, rot);
        pos.push(q[0] + at[0], q[1] + at[1], q[2] + at[2]);
        nor.push(n[0], n[1], n[2]);
        col.push(color.r, color.g, color.b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  return g;
}

function solid(/** @type {import('../../types/jobs.js').MeshPart[]} */ parts, /** @type {string} */ name) {
  const mesh = new THREE.Mesh(bake(parts), litMaterial(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
  mesh.castShadow = false;
  mesh.userData.noCast = true;
  const g = new THREE.Group();
  g.name = name;
  g.userData.noMerge = true;
  g.add(mesh);
  return g;
}
// A glow or a puff: unlit, soft, see-through.
export function glowMesh(/** @type {number[][][]} */ tris, /** @type {number} */ color, /** @type {number} */ opacity) {
  const g = new THREE.BufferGeometry();
  const pos = [];
  for (const t of tris) for (const p of t) pos.push(...p);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));
  m.castShadow = false;
  m.userData.noCast = true;
  m.userData.noMerge = true;
  return m;
}

// Free everything a prop group made (geometry and materials are its own).
export function freeProp(/** @type {import('three').Object3D} */ root) {
  if (!root) return;
  root.parent?.remove(root);
  const seen = new Set();
  root.traverse((/** @type {JobNode} */ o) => {
    if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose?.(); }
    for (const m of o.material ? /** @type {import('three').Material[]} */ ([]).concat(o.material) : []) if (!seen.has(m)) { seen.add(m); m.dispose?.(); }
  });
}

export const triangleCount = (/** @type {import('three').Object3D} */ root) => {
  let n = 0;
  root.traverse((/** @type {JobNode} */ o) => { if (o.isMesh && o.geometry) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return n;
};

const WOOD = 0xa5804e, WOOD_DARK = 0x7c5c38, STRAP = 0x46382a, TIN = 0xa9b4bd;

// ---- the fish market's yard ----------------------------------------------------------------------
// A stack of three crates (a hide): two below, one on top, 1.3 m high, about 1.5 m wide.
export function buildCrateStack() {
  const crate = (/** @type {number[]} */ at, /** @type {number} */ rot, c = WOOD) => [
    { tris: boxTris(0.74, 0.62, 0.74), color: c, at, rot: [0, rot, 0] },
    { tris: boxTris(0.78, 0.06, 0.78), color: STRAP, at: [at[0], at[1] + 0.2, at[2]], rot: [0, rot, 0] },
  ];
  return solid([...crate([-0.42, 0.31, 0], 0.08), ...crate([0.42, 0.31, 0.05], -0.1, WOOD_DARK), ...crate([0, 0.93, 0.02], 0.2)], 'docks-crates');
}

// A wheelbarrow (a hide): a tray, a wheel, two legs and two handles.
export function buildBarrow() {
  return solid([
    { tris: boxTris(0.9, 0.34, 0.62), color: 0x587a5a, at: [0, 0.52, 0], rot: [0, 0, 0.08] },
    { tris: boxTris(0.84, 0.06, 0.56), color: 0x3c5a3e, at: [0, 0.38, 0] },
    { tris: prismTris(10, 0.26, 0.1), color: 0x2c2c32, at: [0.62, 0.26, 0], rot: [Math.PI / 2, 0, 0] },
    { tris: boxTris(0.7, 0.05, 0.05), color: WOOD_DARK, at: [-0.68, 0.62, 0.24], rot: [0, 0, -0.18] },
    { tris: boxTris(0.7, 0.05, 0.05), color: WOOD_DARK, at: [-0.68, 0.62, -0.24], rot: [0, 0, -0.18] },
    { tris: boxTris(0.05, 0.4, 0.05), color: WOOD_DARK, at: [-0.28, 0.2, 0.24] },
    { tris: boxTris(0.05, 0.4, 0.05), color: WOOD_DARK, at: [-0.28, 0.2, -0.24] },
  ], 'docks-barrow');
}

// The sardine crate: an open tray heaped with silver fish (the target of the sneak).
export function buildSardineCrate() {
  const parts = /** @type {import('../../types/jobs.js').MeshPart[]} */ ([
    { tris: boxTris(0.8, 0.05, 0.5), color: WOOD, at: [0, 0.03, 0] },
    { tris: boxTris(0.8, 0.26, 0.04), color: WOOD, at: [0, 0.16, 0.25] },
    { tris: boxTris(0.8, 0.26, 0.04), color: WOOD, at: [0, 0.16, -0.25] },
    { tris: boxTris(0.04, 0.26, 0.5), color: WOOD_DARK, at: [0.4, 0.16, 0] },
    { tris: boxTris(0.04, 0.26, 0.5), color: WOOD_DARK, at: [-0.4, 0.16, 0] },
  ]);
  // sixteen sardines, low-poly spindles lying every which way
  for (let i = 0; i < 16; i++) {
    const x = -0.28 + (i % 4) * 0.19, z = -0.15 + Math.floor(i / 4) * 0.1, a = ((i * 37) % 11) / 11 * Math.PI;
    parts.push({ tris: prismTris(5, 0.034, 0.17, 0.012), color: i % 3 ? 0xb8c8d6 : 0x93a9bb, at: [x, 0.22 + (i % 2) * 0.03, z], rot: [0, a, Math.PI / 2] });
  }
  return solid(parts, 'docks-sardine-crate');
}

// ---- the alley -------------------------------------------------------------------------------------------
// A rat hole in a wall: a dark arch, a rim of broken brick and a little dust. `yaw` turns it to face out of the wall (0 faces +z).
export function buildHole(yaw = 0) {
  const arch = [];
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; arch.push([Math.cos(a) * 0.17, 0.02 + Math.sin(a) * 0.2]); }
  const parts = [
    { tris: fanTris(arch), color: 0x0e0b09, at: [0, 0, 0.012], flat: true },
    { tris: boxTris(0.07, 0.07, 0.05), color: 0x7a5a4a, at: [-0.22, 0.05, 0.03], rot: [0, 0.4, 0] },
    { tris: boxTris(0.06, 0.05, 0.05), color: 0x6a4e40, at: [0.21, 0.04, 0.03], rot: [0, -0.3, 0] },
    { tris: boxTris(0.08, 0.05, 0.05), color: 0x8a6a58, at: [-0.1, 0.01, 0.12], rot: [0, 0.8, 0] },
    { tris: boxTris(0.05, 0.04, 0.05), color: 0x7a5a4a, at: [0.12, 0.01, 0.15], rot: [0, 0.2, 0] },
    { tris: prismTris(7, 0.2, 0.03), color: 0x4a443e, at: [0, 0.015, 0.1], scale: [1, 1, 0.8] },
  ];
  const g = solid(parts, 'docks-hole');
  g.rotation.y = yaw;
  g.scale.setScalar(1.8); // a hole a cat's eye finds from across an alley
  return g;
}

// A tin can lying on its side (it wobbles in the job's step effect).
export function buildCan() {
  return solid([
    { tris: prismTris(9, 0.07, 0.17), color: TIN, rot: [0, 0, Math.PI / 2], at: [0, 0.07, 0] },
    { tris: prismTris(9, 0.072, 0.03), color: 0xb04a3a, rot: [0, 0, Math.PI / 2], at: [0, 0.07, 0] },
  ], 'docks-can');
}

// ---- gulls over the shed -------------------------------------------------------------------------------
// A gull seen from below: a body, a head, a tail and two wings (the wings are the part that flaps). Returns { group, left, right }.
export function buildGull() {
  const g = new THREE.Group();
  g.name = 'docks-gull';
  g.userData.noMerge = true;
  const body = solid([
    { tris: prismTris(6, 0.07, 0.34, 0.03), color: 0xf2f2ee, rot: [0, 0, Math.PI / 2] },
    { tris: prismTris(6, 0.055, 0.1), color: 0xf2f2ee, at: [0.2, 0.03, 0] },
    { tris: boxTris(0.07, 0.02, 0.012), color: 0xe0a030, at: [0.28, 0.02, 0] },
    { tris: boxTris(0.14, 0.012, 0.1), color: 0xb8bcc2, at: [-0.2, 0, 0] },
  ], 'docks-gull-body');
  g.add(body);
  const wing = (/** @type {number} */ sign) => {
    const w = solid([{ tris: [[[0, 0, 0], [0.12, 0, sign * 0.5], [-0.14, 0, sign * 0.4]], [[0.12, 0, sign * 0.5], [-0.14, 0, sign * 0.4], [-0.02, 0, sign * 0.62]]], color: 0xdcdcd8, flat: true }], 'docks-gull-wing');
    g.add(w);
    return w;
  };
  return { group: g, left: wing(-1), right: wing(1) };
}

// ---- the barge ---------------------------------------------------------------------------------------------------
// The west barge sits at (-14, 0) turned a quarter, so its cabin's south wall is the plane z = -1.1 and runs x -17.7 .. -14.7 (docks.js, builder.barge).
export const BARGE_DOOR = Object.freeze({ x: -15.95, z: -1.13, y0: 0.65, w: 0.62, h: 0.92 });

// The door, hinged on its EAST edge (world x -15.64) and facing out of the cabin's south wall: hinge.rotation.y = PI is shut, PI - 1.7 is wide
// open (swinging out to the south). With a brass lock.
export function buildBargeDoor() {
  const { w, h } = BARGE_DOOR;
  const g = solid([
    { tris: boxTris(w, h, 0.045), color: 0x7a3a2e, at: [w / 2, h / 2, 0] },
    { tris: boxTris(w - 0.12, h - 0.14, 0.02), color: 0x93503e, at: [w / 2, h / 2, 0.02] },
    { tris: boxTris(0.07, 0.09, 0.05), color: 0xe0b840, at: [w - 0.1, h * 0.5, 0.04] },
  ], 'docks-barge-door');
  const hinge = new THREE.Group();
  hinge.name = 'docks-barge-hinge';
  hinge.userData.noMerge = true;
  hinge.add(g);
  hinge.position.set(BARGE_DOOR.x + w / 2, BARGE_DOOR.y0, BARGE_DOOR.z);
  hinge.rotation.y = Math.PI;
  return hinge;
}

// What the open door shows: a warm lit doorway in the cabin wall and a red cushion and blanket on the threshold. Returns { group, panel, cushion }
// (panel: the glow, opacity 0 until the door opens; cushion: hidden until it does).
export function buildBargeInterior() {
  const { w, h } = BARGE_DOOR;
  const g = new THREE.Group();
  g.name = 'docks-barge-interior';
  g.userData.noMerge = true;
  const panel = glowMesh([[[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0]], [[-w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0]]], 0xffc873, 0);
  panel.position.z = -0.004;
  const cushion = solid([
    { tris: boxTris(0.46, 0.13, 0.3), color: 0xc8483a, at: [0, 0.07, -0.17] },
    { tris: boxTris(0.32, 0.04, 0.2), color: 0xf0e4c8, at: [0.04, 0.16, -0.16], rot: [0, 0.2, 0] },
  ], 'docks-barge-cushion');
  cushion.visible = false;
  g.add(panel, cushion);
  g.position.set(BARGE_DOOR.x, BARGE_DOOR.y0, -1.1);
  return { group: g, panel, cushion };
}

// The barge lantern: a dark glass box on a hook off the cabin roof's edge; the glow mesh brightens when lit. Returns { group, glow, lamp }.
export const BARGE_LANTERN = Object.freeze({ x: -15.0, y: 1.45, z: -1.27 });
export function buildBargeLantern() {
  const g = new THREE.Group();
  g.name = 'docks-barge-lantern';
  g.userData.noMerge = true;
  g.add(solid([
    { tris: boxTris(0.05, 0.3, 0.05), color: 0x2a2a30, at: [0, 0.3, 0] },
    { tris: boxTris(0.22, 0.04, 0.22), color: 0x2a2a30, at: [0, 0.16, 0] },
    { tris: boxTris(0.22, 0.04, 0.22), color: 0x2a2a30, at: [0, -0.14, 0] },
    { tris: prismTris(6, 0.1, 0.26), color: 0x6a5a40, at: [0, 0.01, 0] },
  ], 'docks-barge-lantern-body'));
  const lamp = glowMesh(prismTris(6, 0.075, 0.2), 0xffd37a, 0.2);
  const glow = glowMesh(prismTris(10, 0.42, 0.01), 0xffc060, 0);
  glow.rotation.x = Math.PI / 2;
  g.add(lamp, glow);
  g.position.set(BARGE_LANTERN.x, BARGE_LANTERN.y, BARGE_LANTERN.z);
  return { group: g, lamp, glow };
}

// ---- the surprise ---------------------------------------------------------------------------------------------------
// A cosy box: an open cardboard box with a red cushion and a folded blanket in it (a place to sit; the game counts "a perfect box fit").
export function buildCosyBox() {
  return solid([
    { tris: boxTris(0.84, 0.05, 0.64), color: 0xb08a5a, at: [0, 0.03, 0] },
    { tris: boxTris(0.84, 0.36, 0.04), color: 0xc09a68, at: [0, 0.2, 0.32] },
    { tris: boxTris(0.84, 0.36, 0.04), color: 0xc09a68, at: [0, 0.2, -0.32] },
    { tris: boxTris(0.04, 0.36, 0.64), color: 0xb08a5a, at: [0.42, 0.2, 0] },
    { tris: boxTris(0.04, 0.36, 0.64), color: 0xb08a5a, at: [-0.42, 0.2, 0] },
    { tris: boxTris(0.7, 0.1, 0.5), color: 0xc8483a, at: [0, 0.1, 0] },
    { tris: boxTris(0.5, 0.05, 0.3), color: 0xf0e4c8, at: [0.05, 0.17, 0.02], rot: [0, 0.2, 0] },
  ], 'docks-cosy-box');
}
