// How a secret tunnel's end looks (docs/superpowers/specs/2026-12-07-teleport-doors-design.md 3.1) and the small animal that
// pops out of it. LAZY, in the teleport chunk, and drawn by src/tunnel.js, never by an area builder (as telegate.js).
// A natural thing at home in its place with a dark cat-sized hole at its foot: no glow, no sign, no swirl disc.
//   'roots'  a trunk with arching roots over the hole (a pine, the old apple tree, a park oak)
//   'log'    a fallen hollow log, its open end towards her (the river bank)
//   'sett'   a badger's mound with two holes (the heather)
//   'cleft'  grey rocks with a narrow gap (the dunes, the headland, the gorge wall)
// Asleep the hole is plugged (packed leaves, or a fallen stone); awake it is open and a few motes drift out of it, tinted by
// the far place. Each end: at most TUNNEL_BUDGET (3 meshes, 400 triangles, nothing transparent). The group sits at the end's
// spot, its local -z the way she crawls in (`faces`), local x along its width, as a gate's.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { FLAT_GROUND } from '../ground.js';
import { piece, box, buryFoot } from './telegate.js';

export const TUNNEL_BUDGET = Object.freeze({ meshes: 3, triangles: 400, transparent: 0 });
export const TUNNEL_LOOKS = Object.freeze(['roots', 'log', 'sett', 'cleft']);
const OUT_YAW = { north: 0, south: Math.PI, east: -Math.PI / 2, west: Math.PI / 2 };
const DARK = 0x17110d;

// What she cannot walk through: circles in the end's own frame (lx across, lz along the way in, -z being in).
export const TUNNEL_SOLIDS = Object.freeze({
  roots: Object.freeze([{ lx: 0, lz: -1.45, r: 0.95 }]),
  log: Object.freeze([{ lx: 0, lz: -1.3, r: 0.8 }, { lx: 0, lz: -2.4, r: 0.8 }]),
  sett: Object.freeze([{ lx: 0, lz: -1.9, r: 1.3 }]),
  cleft: Object.freeze([{ lx: -1.35, lz: -1.1, r: 0.95 }, { lx: 1.35, lz: -1.1, r: 0.95 }, { lx: 0, lz: -2.3, r: 1.2 }]),
});

// the hole: a dark ellipse standing on the face, just proud of it
const hole = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ ry, salt = 0) => piece(new THREE.CircleGeometry(1, 14).scale(rx, ry, 1), { x, y, z, tint: DARK, salt });
/** @typedef {{ x?: number, y?: number, z?: number, rx?: number, ry?: number, rz?: number, tint: number, moss?: number, mossTo?: number, wob?: number, salt?: number, detail?: number }} PieceOpts */
const rock = (/** @type {number} */ r, /** @type {number} */ sx, /** @type {number} */ sy, /** @type {number} */ sz, /** @type {PieceOpts} */ o) => piece(new THREE.IcosahedronGeometry(r, o.detail ?? 1).scale(sx, sy, sz), o);

function rootsBody(/** @type {number} */ foliage) {
  const bark = 0x6d5238;
  const parts = [
    piece(new THREE.CylinderGeometry(0.8, 1.0, 3.4, 10, 1, false), { y: 1.7, z: -1.45, ry: 0.3, tint: bark, moss: 1, mossTo: 1.4, wob: 0.05, salt: 11 }),
    // the roots that arch over a doorway
    piece(box(0.34, 1.1, 0.5), { x: -0.62, y: 0.55, z: -0.55, rz: 0.12, tint: 0x5f452c, moss: 1, mossTo: 0.9, wob: 0.04, salt: 12 }),
    piece(box(0.34, 1.1, 0.5), { x: 0.62, y: 0.55, z: -0.55, rz: -0.12, tint: 0x5f452c, moss: 1, mossTo: 0.9, wob: 0.04, salt: 13 }),
    piece(box(1.5, 0.3, 0.5), { y: 1.18, z: -0.55, tint: 0x6a4e33, wob: 0.04, salt: 14 }),
    piece(box(0.3, 0.2, 1.1), { x: -1.2, y: 0.08, z: -0.5, ry: 0.5, tint: bark, wob: 0.04, salt: 15 }),
    piece(box(0.3, 0.2, 1.1), { x: 1.25, y: 0.08, z: -0.6, ry: -0.5, tint: bark, wob: 0.04, salt: 16 }),
    piece(new THREE.IcosahedronGeometry(1.6, 1), { x: -0.2, y: 4.2, z: -1.45, tint: foliage, wob: 0.1, salt: 17 }),
    hole(0, 0.52, -0.32, 0.46, 0.55, 18),
  ];
  return { geo: mergeGeometries(parts, false), plugAt: [0, 0.45, -0.1] };
}
function logBody() {
  const parts = [
    piece(new THREE.CylinderGeometry(0.8, 0.8, 2.8, 10, 1, false), { y: 0.8, z: -1.6, rx: Math.PI / 2, tint: 0x7b5b3c, moss: 0.8, mossTo: 0.9, wob: 0.05, salt: 21 }),
    piece(new THREE.TorusGeometry(0.78, 0.1, 4, 10), { y: 0.8, z: -0.21, tint: 0x5e4630, wob: 0.03, salt: 22 }),
    hole(0, 0.8, -0.17, 0.66, 0.66, 23),
    piece(box(0.18, 0.5, 0.18), { x: 0.5, y: 1.5, z: -2.2, rz: 0.4, tint: 0x6b4f33, salt: 24 }),
    piece(new THREE.IcosahedronGeometry(0.22, 0).scale(1, 0.7, 1), { x: -0.9, y: 0.12, z: -0.5, tint: 0xd9534f, salt: 25 }),
    piece(new THREE.IcosahedronGeometry(0.2, 0).scale(1, 0.7, 1), { x: -1.15, y: 0.1, z: -0.8, tint: 0xe8d6a3, salt: 26 }),
  ];
  return { geo: mergeGeometries(parts, false), plugAt: [0, 0.75, -0.15] };
}
function settBody() {
  const parts = [
    buryFoot(piece(new THREE.IcosahedronGeometry(1.5, 1).scale(1.9, 0.75, 1.45), { y: 0.3, z: -1.7, tint: 0x8a7650, moss: 0.5, mossTo: 0.9, wob: 0.08, salt: 31 })),
    hole(0, 0.34, 0.45, 0.42, 0.34, 32),
    hole(1.15, 0.3, 0.28, 0.3, 0.24, 33),
    piece(box(0.5, 0.18, 0.5), { x: 0, y: 0.09, z: 0.55, tint: 0x6a5a3a, wob: 0.04, salt: 34 }), // the worn lip of the hole
  ];
  for (const [x, z, t] of [[-1.2, -0.9, 0x9a6fc0], [0.7, -1.05, 0xa57ccb], [-0.4, -2.4, 0x8d63b8], [1.7, -1.7, 0x9a6fc0]]) parts.push(piece(new THREE.IcosahedronGeometry(0.28, 0).scale(1, 0.8, 1), { x, y: 0.3, z, tint: t, salt: 35 }));
  return { geo: mergeGeometries(parts, false), plugAt: [0, 0.3, 0.3] };
}
function cleftBody() {
  const parts = [
    rock(1.1, 0.9, 1.7, 1, { x: -1.35, y: 1.2, z: -1.1, tint: 0x8c9296, moss: 0.8, mossTo: 0.9, wob: 0.1, salt: 41 }),
    rock(1.1, 0.9, 1.6, 1, { x: 1.35, y: 1.1, z: -1.1, tint: 0x82888d, moss: 0.8, mossTo: 0.9, wob: 0.1, salt: 42 }),
    rock(1.2, 1.3, 1.6, 0.9, { x: 0, y: 1.5, z: -2.3, tint: 0x767c82, moss: 0.6, mossTo: 1.2, wob: 0.1, salt: 43 }),
    rock(0.9, 1.5, 0.5, 0.9, { x: 0, y: 2.3, z: -1.25, tint: 0x969b9e, wob: 0.08, salt: 44, detail: 0 }),
    hole(0, 0.62, -1.0, 0.5, 0.62, 45),
  ];
  return { geo: buryFoot(mergeGeometries(parts, false)), plugAt: [0, 0.45, -0.7] };
}
const BODIES = { roots: rootsBody, log: logBody, sett: settBody, cleft: cleftBody };

// What plugs an asleep hole: a heap of packed leaves, or (in rock) a fallen stone.
function plugGeo(/** @type {string} */ look, /** @type {number[]} */ [x, y, z]) {
  if (look === 'cleft') return [rock(0.62, 1.1, 0.95, 0.9, { x, y: y + 0.15, z, tint: 0x8f9498, moss: 0.7, mossTo: 0.7, wob: 0.07, salt: 51, detail: 0 })];
  return [[-0.25, 0.1, 0xb98b3e, 52], [0.25, 0.0, 0xa9743a, 53], [0, 0.4, 0xc99a4a, 54], [-0.05, 0.1, 0x8f6a35, 55]]
    .map(([dx, dy, t, salt]) => piece(new THREE.IcosahedronGeometry(0.34, 0).scale(1.2, 0.8, 1), { x: x + dx, y: y + dy, z: z + 0.1, tint: t, wob: 0.05, salt }));
}

// The motes: tinted by the place the tunnel goes to (salt spray white, apple-blossom pink, heather purple, ...).
export const FAR_TINT = Object.freeze({ seaside: 0xf2fbff, farm: 0xffc4da, moor: 0xb990f0, river: 0xbfe8e0, pines: 0xb8e08a, lighthouse: 0xfff0b0, gorge: 0xe8c890, park: 0xd6f0a8 });
const moteTint = (/** @type {string} */ to) => FAR_TINT[/** @type {keyof typeof FAR_TINT} */ (to)] ?? 0xe8f0d8;

/**
 * One tunnel end's group, at the end's spot. `awake` false: the hole is plugged and nothing drifts. `calm`: nothing moves.
 * Its userData holds `cue`, the group of the small animal that pops out (hidden), for src/tunnel.js to move.
 */
export function buildTunnelEnd(/** @type {{ id: string, x: number, z: number, faces: string, look: string, to: string, foliage?: number }} */ end, { ground = FLAT_GROUND, awake = true, calm = false } = /** @type {{ ground?: typeof FLAT_GROUND, awake?: boolean, calm?: boolean }} */ ({})) {
  const look = TUNNEL_LOOKS.includes(end.look) ? end.look : 'roots';
  const g = new THREE.Group();
  g.name = 'tunnelend';
  g.userData = { endId: end.id, look, awake };
  g.position.set(end.x, ground.y(end.x, end.z), end.z);
  g.rotation.y = OUT_YAW[/** @type {keyof typeof OUT_YAW} */ (end.faces)];
  const made = BODIES[/** @type {keyof typeof BODIES} */ (look)](end.foliage ?? 0x4f8a4a);
  const geo = awake ? made.geo : mergeGeometries([made.geo, ...plugGeo(look, made.plugAt)], false);
  const body = new THREE.Mesh(geo, litMaterial(awake ? 0xffffff : 0xcfd2cc, { vertexColors: true, roughness: 0.95 }));
  body.name = 'tunnelBody';
  g.add(body);
  if (!awake) return g;
  // four motes of the far place drifting out of the hole
  const motes = [[-0.25, 0.7, 0.2], [0.2, 1.1, 0.5], [0.0, 1.5, 0.1], [0.3, 0.5, 0.7]].map(([x, y, z]) => {
    const m = new THREE.OctahedronGeometry(0.045, 0);
    m.deleteAttribute('uv');
    m.translate(x, y, z);
    return m;
  });
  const moteMesh = new THREE.Mesh(mergeGeometries(motes, false), new THREE.MeshBasicMaterial({ color: moteTint(end.to) }));
  moteMesh.name = 'tunnelMotes';
  moteMesh.userData.noMerge = true;
  moteMesh.userData.noCast = true;
  g.add(moteMesh);
  if (!calm) {
    moteMesh.onBeforeRender = () => {
      const t = (globalThis.performance?.now?.() ?? 0) / 1000;
      moteMesh.position.y = ((t * 0.18) % 1) * 0.5;
      moteMesh.rotation.y = t * 0.5;
    };
  }
  return g;
}

// ---- the small animal that pops out ----
// kind: [body colour, head colour, size, ears (m), what else]. One merged mesh each, under 120 triangles.
const ANIMALS = /** @type {Record<string, [number, number, number, number, string]>} */ ({
  rabbit: [0x9b8468, 0xa89478, 1, 0.22, 'ears'],
  frog: [0x5da24a, 0x6fb858, 0.8, 0, 'eyes'],
  mouse: [0x9a9aa2, 0xa8a8b0, 0.7, 0.09, 'round'],
  crab: [0xd9603f, 0xe0704c, 0.7, 0, 'claws'],
  squirrel: [0xb5683a, 0xc07640, 0.9, 0.08, 'tail'],
  chick: [0xf2d24a, 0xf5dc66, 0.65, 0, 'beak'],
});
export const ANIMAL_KINDS = Object.freeze(Object.keys(ANIMALS));
const blob = (/** @type {number} */ r, /** @type {number} */ sx, /** @type {number} */ sy, /** @type {number} */ sz, /** @type {PieceOpts} */ o) => piece(new THREE.IcosahedronGeometry(r, 0).scale(sx, sy, sz), o);
export function buildCueAnimal(/** @type {string} */ kind) {
  const [bc, hc, k, ear, extra] = ANIMALS[kind] ?? ANIMALS.mouse;
  const parts = [blob(0.2, 1, 0.9, 1.3, { y: 0.2, z: 0, tint: bc, salt: 61 }), blob(0.14, 1, 1, 1, { y: 0.34, z: 0.22, tint: hc, salt: 62 })];
  if (extra === 'ears') for (const s of [-1, 1]) parts.push(piece(box(0.05, ear, 0.04), { x: s * 0.07, y: 0.34 + 0.14 + ear / 2, z: 0.2, rz: s * -0.15, tint: bc, salt: 63 }));
  if (extra === 'round') for (const s of [-1, 1]) parts.push(blob(ear, 1, 1, 0.4, { x: s * 0.1, y: 0.46, z: 0.2, tint: 0xd8a8a8, salt: 64 }));
  if (extra === 'eyes') for (const s of [-1, 1]) parts.push(blob(0.05, 1, 1, 1, { x: s * 0.08, y: 0.46, z: 0.26, tint: 0xf4f4a0, salt: 65 }));
  if (extra === 'claws') for (const s of [-1, 1]) parts.push(blob(0.07, 1.3, 0.9, 1, { x: s * 0.24, y: 0.26, z: 0.3, tint: 0xe8714a, salt: 66 }));
  if (extra === 'tail') parts.push(blob(0.16, 0.6, 1.4, 0.8, { y: 0.34, z: -0.3, tint: 0xc9814e, salt: 67 }));
  if (extra === 'beak') parts.push(piece(new THREE.ConeGeometry(0.035, 0.08, 4).rotateX(Math.PI / 2), { y: 0.33, z: 0.38, tint: 0xe8892a, salt: 68 }));
  const mesh = new THREE.Mesh(mergeGeometries(parts, false), litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }));
  mesh.name = 'tunnelCue';
  mesh.userData.noMerge = true;
  mesh.scale.setScalar(k * 1.35);
  const grp = new THREE.Group();
  grp.name = 'tunnelCueRig';
  grp.add(mesh);
  grp.visible = false;
  return grp;
}

// Where the animal is at `t` seconds into its cue: pops out (0.8 s), looks at her (1.2 s), ducks back (0.8 s). `out` is how far
// from the hole (0..1), `turn` a small look from side to side; null once it is over. Calm: it just shows for the same time, still.
export const CUE_MS = 2800;
export function cuePose(/** @type {number} */ tMs, calm = false) {
  if (tMs < 0 || tMs >= CUE_MS) return null;
  if (calm) return { out: 1, turn: 0 };
  const ease = (/** @type {number} */ x) => x * x * (3 - 2 * x);
  if (tMs < 800) return { out: ease(tMs / 800), turn: 0 };
  if (tMs < 2000) return { out: 1, turn: Math.sin(((tMs - 800) / 1200) * Math.PI * 2) * 0.5 };
  return { out: 1 - ease((tMs - 2000) / 800), turn: 0 };
}

// Adds one end's group to the scene and returns it.
export const addTunnelEnds = Object.freeze({ one: (/** @type {THREE.Object3D} */ scene, /** @type {Parameters<typeof buildTunnelEnd>[0]} */ end, /** @type {Parameters<typeof buildTunnelEnd>[1]} */ opts) => { const g = buildTunnelEnd(end, opts); scene.add(g); return g; } });
