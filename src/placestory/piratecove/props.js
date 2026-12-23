// Old Marrow's Map: the story's things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): the chart table with its rolled map and its open map (a picture:
// no words), three red crosses with a glint, the three finds (a shell, a brass button, a gold coin) for the old bench, the hat on a post with a carved gull, the lookout barrel on its mast with a wooden cat
// that turns in the wind, the picture board (a gull and a paw), a gull on the rope rail, and the gull's icon bubble (a map, or a cross with one, two or three dots). Warm and round; nothing sharp: a young reader's place.
import * as THREE from 'three';
import { X_SPOTS } from './beats.js';
import { crewGull, GULL_NECK } from '../../world/piratecovegull.js';
import { PIRATECOVE_BOUNDS as B, SHIP, GULL_STACK, LOOKOUT_STACK, BENCH, DINGHY_DOCK, TIDE_POOLS } from '../../world/piratecoveplan.js';

const lit = (/** @type {number} */ color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
const glow = (/** @type {number} */ color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: false });
const mesh = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ into) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = false;
  o.userData.noCast = true;
  into.add(o);
  return o;
};
const WOOD = 0x7a5a3a, PALE = 0xe9d8aa, RED = 0xc8402e, BRASS = 0x9c7a2a, GOLD = 0xf6d44a, SHELL = 0xf0c9bd, WHITE = 0xf4f1ea, BEAK = 0xf0b73a;

/** The map as a picture on a canvas (the cove from above, north up: sea, ship, two rocks and their bridge, three pools, the bench and the dock, a dotted trail and three red crosses with one, two and three dots), or null where a page cannot draw. */
export function paintMap(doc = globalThis.document) {
  try {
    const c = /** @type {HTMLCanvasElement | null} */ (doc?.createElement?.('canvas') ?? null), W = 320, H = 224;
    if (!c) return null;
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    if (!g) return null;
    const u = (/** @type {number} */ x) => ((x - B.minX) / (B.maxX - B.minX)) * (W - 24) + 12, v = (/** @type {number} */ z) => ((z - B.minZ) / (B.maxZ - B.minZ)) * (H - 24) + 12;
    const disc = (/** @type {string} */ fill, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz) => { g.fillStyle = fill; g.beginPath(); g.ellipse(u(x), v(z), rx, rz, 0, 0, Math.PI * 2); g.fill(); };
    g.fillStyle = '#e6d3a0'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#a6c8d2'; g.fillRect(12, 12, W - 24, v(-18) - 12); // the sea
    g.fillStyle = '#f0dfb0'; g.fillRect(12, v(-18), W - 24, H - 12 - v(-18)); // the sand
    g.fillStyle = '#a69883'; g.fillRect(12, v(-14), 12, v(26) - v(-14)); // the west cliff
    g.fillStyle = '#5f4630'; g.beginPath(); g.ellipse(u(SHIP.x), v((SHIP.sternZ + SHIP.bowZ) / 2), 20, (v(SHIP.sternZ) - v(SHIP.bowZ)) / 2, 0, 0, Math.PI * 2); g.fill(); // the ship
    g.fillStyle = '#b79c70'; g.fillRect(u(SHIP.x) - 6, v(SHIP.bowZ) + 6, 12, v(SHIP.sternZ) - v(SHIP.bowZ) - 12); // its deck
    for (const s of [GULL_STACK, LOOKOUT_STACK]) disc('#8d806c', s.x, s.z, 15, 13);
    g.strokeStyle = '#5f4630'; g.lineWidth = 3; g.beginPath(); g.moveTo(u(GULL_STACK.x), v(GULL_STACK.z)); g.lineTo(u(LOOKOUT_STACK.x), v(LOOKOUT_STACK.z)); g.stroke(); // the rope bridge
    for (const t of TIDE_POOLS) disc('#78aab8', t.x, t.z, t.w * 2.4, t.d * 2.4);
    disc('#5f4630', BENCH.x, BENCH.z, 7, 4); disc('#8a6a40', DINGHY_DOCK.x, DINGHY_DOCK.z, 9, 5); // the bench and the dock
    const trail = [[-4, 28], [X_SPOTS[0].x, X_SPOTS[0].z], [0, 4], [X_SPOTS[1].x, X_SPOTS[1].z], [GULL_STACK.x, -14], [X_SPOTS[2].x, X_SPOTS[2].z]];
    g.strokeStyle = '#7a2a1c'; g.lineWidth = 3; g.setLineDash?.([2, 7]); g.beginPath(); trail.forEach(([x, z], i) => (i ? g.lineTo(u(x), v(z)) : g.moveTo(u(x), v(z)))); g.stroke(); g.setLineDash?.([]); // the dotted trail
    X_SPOTS.forEach((p, i) => {
      g.strokeStyle = '#c8402e'; g.lineWidth = 6; g.beginPath(); g.moveTo(u(p.x) - 8, v(p.z) - 8); g.lineTo(u(p.x) + 8, v(p.z) + 8); g.moveTo(u(p.x) + 8, v(p.z) - 8); g.lineTo(u(p.x) - 8, v(p.z) + 8); g.stroke();
      for (let k = 0; k <= i; k++) disc('#3b2a1c', p.x + 3.2 + k * 0.6, p.z - 2.5, 3, 3);
    });
    return c;
  } catch { return null; }
}

/** The chart table: a slanted board on four legs, a rolled map (before) and the open map standing on it (after), a glow that asks for a press. Origin: the floor under its middle. `open(true)` unrolls it. */
export function chartTable() {
  const g = new THREE.Group();
  g.name = 'piratecove-story:table';
  const wood = lit(WOOD);
  for (const [x, z] of [[-0.5, -0.32], [0.5, -0.32], [-0.5, 0.32], [0.5, 0.32]]) mesh(new THREE.BoxGeometry(0.1, 1.5, 0.1), wood, x, 0.4, z, g); // (long legs: the deck is tilted under them)
  mesh(new THREE.BoxGeometry(1.3, 0.08, 0.9), wood, 0, 1.0, 0, g);
  const scroll = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 10).rotateZ(Math.PI / 2), lit(PALE, 0.8), 0, 1.15, 0, g);
  mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10).rotateZ(Math.PI / 2), lit(RED, 0.7), 0, 1.15, 0, scroll);
  const canvas = paintMap();
  const tex = canvas ? new THREE.CanvasTexture(canvas) : null;
  if (tex) tex.colorSpace = THREE.SRGBColorSpace;
  const open = mesh(new THREE.PlaneGeometry(1.5, 1.05), tex ? new THREE.MeshBasicMaterial({ map: tex }) : glow(PALE), 0, 1.62, -0.1, g); // stands up on the table's back edge, leaning away
  open.rotation.x = -0.45;
  open.visible = false;
  mesh(new THREE.BoxGeometry(1.6, 0.06, 0.06), wood, 0, 1.11, -0.08, g); // its foot
  const halo = mesh(new THREE.SphereGeometry(0.75, 10, 8), glow(0xffe9a0, 0.22), 0, 1.15, 0, g);
  const pillar = mesh(new THREE.CylinderGeometry(0.3, 0.55, 7, 10, 1, true), glow(0xfff0b0, 0.16), 0, 4.2, 0, g); // a soft light pillar over the rolled map, the cue language's own look for "here": seen from the beach
  return { group: g, halo, open(/** @type {boolean} */ on) { open.visible = on; scroll.visible = !on; halo.visible = !on; pillar.visible = !on; }, dispose() { tex?.dispose(); } };
}

/** A red cross lying flat, with one, two or three dots beside it, and a glint over it. `level('hidden' | 'faint' | 'bright')`. */
export function xMark(/** @type {number} */ n) {
  const g = new THREE.Group();
  g.name = `piratecove-story:x${n}`;
  const red = lit(RED, 0.6);
  for (const a of [Math.PI / 4, -Math.PI / 4]) mesh(new THREE.BoxGeometry(1.5, 0.06, 0.2), red, 0, 0.06, 0, g).rotation.y = a;
  for (let k = 0; k < n; k++) mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 8), lit(0x3b2a1c), 1.0 + k * 0.28, 0.05, -0.5, g);
  const halo = mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.04, 20), glow(0xffe9a0, 0.4), 0, 0.08, 0, g);
  const pillar = mesh(new THREE.CylinderGeometry(0.3, 0.55, 5, 10, 1, true), glow(0xfff0b0, 0.17), 0, 2.5, 0, g); // a soft light pillar, the cue language's own look for "here"
  g.visible = false;
  return {
    group: g, halo,
    level(/** @type {'hidden' | 'faint' | 'bright'} */ k) { g.visible = k !== 'hidden'; pillar.visible = k === 'bright'; /** @type {THREE.MeshBasicMaterial} */ (halo.material).opacity = k === 'bright' ? 0.42 : 0.14; },
  };
}

/** The mark at the boardwalk's foot, for the third cross: a tall post with a red pennant, a red cross painted on the first plank and a soft light pillar. Origin: the foot's middle on the sand. Hidden until the third cross is the step. */
export function boardwalkMark() {
  const g = new THREE.Group();
  g.name = 'piratecove-story:boardwalk-mark';
  const red = lit(RED, 0.6);
  for (const a of [Math.PI / 4, -Math.PI / 4]) mesh(new THREE.BoxGeometry(1.4, 0.06, 0.2), red, 0, 0.1, 0, g).rotation.y = a;
  mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 6), lit(WOOD), 1.5, 1.6, 0, g);
  mesh(new THREE.BoxGeometry(0.9, 0.5, 0.04), red, 1.95, 2.9, 0, g);
  mesh(new THREE.CylinderGeometry(0.3, 0.55, 6, 10, 1, true), glow(0xfff0b0, 0.17), 0, 3, 0, g);
  g.visible = false;
  return g;
}

/** The three finds, lying on the bench's seat once found: a pink shell, a brass button, a gold coin. Hidden until found. */
export function finds() {
  return [0, 1, 2].map((i) => {
    const g = new THREE.Group();
    g.name = `piratecove-story:find${i}`;
    if (i === 0) { mesh(new THREE.SphereGeometry(0.1, 8, 6).scale(1.2, 0.55, 1), lit(SHELL, 0.5), 0, 0.05, 0, g); mesh(new THREE.TorusGeometry(0.07, 0.015, 4, 8), lit(0xd9a79a), 0, 0.09, 0, g).rotation.x = Math.PI / 2; }
    else if (i === 1) { mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 12), lit(BRASS, 0.3), 0, 0.02, 0, g); for (const dx of [-0.025, 0.025]) mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.035, 5), lit(0xf0e6c8), dx, 0.025, 0, g); }
    else { mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.025, 14), lit(GOLD, 0.25), 0, 0.02, 0, g); mesh(new THREE.TorusGeometry(0.12, 0.012, 4, 14).rotateX(Math.PI / 2), lit(0xfff0a0, 0.3), 0, 0.035, 0, g); }
    g.scale.setScalar(1.5);
    g.visible = false;
    return g;
  });
}

/** The old sailor's hat on a post, with a carved wooden gull beside it (he is never seen). Origin: the post's foot. */
export function sailorPost() {
  const g = new THREE.Group();
  g.name = 'piratecove-story:post';
  mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.3, 7), lit(WOOD), 0, 0.65, 0, g);
  mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 12), lit(0x3d4a5a), 0, 1.32, 0, g); // a round blue hat's brim
  mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.16, 12), lit(0x3d4a5a), 0, 1.42, 0, g);
  mesh(new THREE.SphereGeometry(0.07, 8, 6).scale(1, 0.8, 1.6), lit(0xb99a6a), 0.14, 1.52, 0.03, g); // the carved gull on the hat
  mesh(new THREE.SphereGeometry(0.04, 6, 5), lit(0xb99a6a), 0.14, 1.58, 0.13, g);
  return g;
}

/** The lookout barrel on its mast, and a wooden cat that turns in the wind on a rod above it (shown once the hunt is told). Origin: the mast's foot on the stack's top. */
export function lookoutBarrel() {
  const g = new THREE.Group();
  g.name = 'piratecove-story:barrel';
  mesh(new THREE.CylinderGeometry(0.1, 0.14, 2.3, 8), lit(WOOD), 0, 1.15, 0, g);
  mesh(new THREE.CylinderGeometry(0.55, 0.45, 0.9, 10), lit(0x7a5a38), 0, 2.5, 0, g);
  for (const y of [2.3, 2.75]) mesh(new THREE.CylinderGeometry(0.57, 0.57, 0.05, 10), lit(0x3f4650), 0, y, 0, g);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 5), lit(0x3f4650), 0, 3.35, 0, g);
  const cat = new THREE.Group();
  cat.position.fromArray([0, 3.7, 0]);
  const wood = lit(0xb99a6a);
  mesh(new THREE.BoxGeometry(0.1, 0.3, 0.55), wood, 0, 0, 0, cat); // the cat's body
  mesh(new THREE.SphereGeometry(0.15, 8, 6), wood, 0, 0.2, 0.3, cat); // its head
  for (const dx of [-0.07, 0.07]) mesh(new THREE.ConeGeometry(0.06, 0.14, 4), wood, dx, 0.38, 0.3, cat);
  mesh(new THREE.BoxGeometry(0.06, 0.06, 0.4), wood, 0, 0.12, -0.45, cat).rotation.x = 0.7; // its tail, up
  cat.visible = false;
  g.add(cat);
  return { group: g, cat };
}

/** The picture board: a wooden board on two posts with a white gull and a brown paw painted on it (for whoever follows the gulls: no words). Hidden until the last cross. Faces +z. */
export function pictureBoard() {
  const g = new THREE.Group();
  g.name = 'piratecove-story:board';
  const wood = lit(WOOD);
  for (const dx of [-0.35, 0.35]) mesh(new THREE.BoxGeometry(0.08, 0.9, 0.08), wood, dx, 0.45, 0, g);
  mesh(new THREE.BoxGeometry(1.0, 0.7, 0.06), lit(PALE, 0.8), 0, 1.0, 0.04, g);
  mesh(new THREE.SphereGeometry(0.14, 8, 6).scale(1.4, 0.8, 1), glow(WHITE), -0.22, 1.0, 0.075, g); // the gull
  mesh(new THREE.SphereGeometry(0.07, 8, 6), glow(WHITE), -0.04, 1.08, 0.075, g);
  mesh(new THREE.ConeGeometry(0.03, 0.1, 4).rotateZ(-Math.PI / 2), glow(BEAK), 0.06, 1.08, 0.075, g);
  mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 10).rotateX(Math.PI / 2), glow(0x6b4a2e), 0.28, 0.92, 0.075, g); // the paw: a pad and four toes
  for (const [dx, dy] of [[-0.14, 0.15], [-0.05, 0.22], [0.05, 0.22], [0.14, 0.15]]) mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 8).rotateX(Math.PI / 2), glow(0x6b4a2e), 0.28 + dx, 0.92 + dy, 0.075, g);
  g.visible = false;
  return g;
}

/** A gull in a paper hat, standing, facing +z (its head is its own group so it can turn). Origin: its feet. */
export function railGull() {
  const g = new THREE.Group();
  g.name = 'piratecove-story:railgull';
  const body = new THREE.Group();
  g.add(body);
  const shape = crewGull(), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }); // the crew's own gull, real size, folded wings and a paper hat
  mesh(shape.body, m, 0, 0, 0, body);
  const head = new THREE.Group();
  head.position.fromArray(GULL_NECK);
  body.add(head);
  mesh(shape.head, m, 0, 0, 0, head);
  return { group: g, head };
}

/** The gull's bubble: a pale ball with a picture inside (a rolled map, or a red cross with one, two or three dots), floating over what the gulls look at. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'piratecove-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.85), 0, 0, 0, g);
  const mapPic = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 8).rotateZ(Math.PI / 2), glow(PALE), 0, 0, 0, mapPic);
  mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 8).rotateZ(Math.PI / 2), glow(RED), 0, 0, 0, mapPic);
  g.add(mapPic);
  /** @type {Record<string, THREE.Object3D>} */ const pics = { map: mapPic };
  for (const n of [1, 2, 3]) {
    const p = new THREE.Group();
    for (const a of [Math.PI / 4, -Math.PI / 4]) mesh(new THREE.BoxGeometry(0.3, 0.07, 0.04), glow(RED), 0, 0.03, 0, p).rotation.z = a;
    for (let k = 0; k < n; k++) mesh(new THREE.SphereGeometry(0.035, 6, 5), glow(0x3b2a1c), (k - (n - 1) / 2) * 0.1, -0.16, 0, p);
    g.add(p);
    pics[`x${n}`] = p;
  }
  g.scale.setScalar(1.8); // (seen from across the cove)
  g.visible = false;
  return {
    group: g,
    show(/** @type {string | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}
