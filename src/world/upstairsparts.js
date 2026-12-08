// The den's Upstairs, shared parts (paw sink B): the one room shell the landing and the Playroom are both built from
// (and rooms 2 and 3 will be), a door that can stand shut or open, a lit window, and the paw jar with its sign.
// Looks only; the plans (spots, doors, hops) are in upstairs.js and playroom.js.
//
// THE SHELL follows the den's rule (world/den.js): three full walls and an open fourth one to the south, a knee-high
// rail, because the follow camera sits behind the cat. `bounds` stops her a metre short of every wall.
import * as THREE from 'three';
import * as b from './builder.js';
import { litMaterial } from '../render/materials.js';
import { signTexture, paintSign } from './signtex.js';

const mat = (/** @type {number} */ color, /** @type {object} */ extra = {}) => litMaterial(color, extra);
/** @param {number} w @param {number} h @param {number} d @param {number} color @param {object} [extra] */
export const box = (w, h, d, color, extra = {}) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));

export const WALL_H = 3.0;
export const RAIL_H = 0.4;
const TRIM = 0xf4ead8;

/**
 * roomShell(scene, { halfX, halfZ, wall, floor, skirting }) draws the floor, its boards, three walls, the south rail,
 * a skirting board and a picture rail. The walls stand one metre outside the bounds (halfX, halfZ).
 * @param {THREE.Object3D} scene @param {{ halfX: number, halfZ: number, wall: number, floor: number, skirting?: number }} o
 */
export function roomShell(scene, { halfX, halfZ, wall, floor, skirting = 0xffffff }) {
  const wx = halfX + 1;
  const wz = halfZ + 1;
  const size = Math.max(wx, wz) * 2 + 2;
  scene.add(b.ground(size, floor));
  scene.add(b.floorSeams(size, Math.round(size / 0.6)));
  const shell = new THREE.Group(); // one group, so the walk's merge makes it a draw per colour (mergeprops.js merges within a top-level child)
  const north = box(wx * 2 + 0.2, WALL_H, 0.2, wall);
  north.position.set(0, WALL_H / 2, -wz);
  const east = box(0.2, WALL_H, wz * 2, wall);
  east.position.set(wx, WALL_H / 2, 0);
  const west = box(0.2, WALL_H, wz * 2, wall);
  west.position.set(-wx, WALL_H / 2, 0);
  const rail = box(wx * 2 + 0.2, RAIL_H, 0.2, TRIM);
  rail.position.set(0, RAIL_H / 2, wz);
  shell.add(north, east, west, rail);
  // skirting and a picture rail on the three walls: thin strips, a hair proud of the wall
  for (const y of [0.08, 2.2]) {
    const h = y < 1 ? 0.16 : 0.05;
    const n = box(wx * 2, h, 0.04, y < 1 ? skirting : TRIM);
    n.position.set(0, y, -wz + 0.12);
    const e = box(0.04, h, wz * 2, y < 1 ? skirting : TRIM);
    e.position.set(wx - 0.12, y, 0);
    const w = box(0.04, h, wz * 2, y < 1 ? skirting : TRIM);
    w.position.set(-wx + 0.12, y, 0);
    for (const m of [n, e, w]) { m.userData.noCast = true; shell.add(m); }
  }
  scene.add(shell);
  return { wx, wz, shell };
}

/**
 * A window: a frame and a bright pane (a painted sky, no view to build). `face` is the wall it is in:
 * 'n' (pane faces +z) or 'e' (pane faces -x).
 * @param {THREE.Object3D} scene @param {{ x: number, y: number, z: number, w: number, h: number, face: 'n' | 'e' }} o
 */
export function windowPane(scene, { x, y, z, w, h, face }) {
  const g = new THREE.Group();
  const pane = box(w, h, 0.02, 0xcfe8f6, { emissive: 0xbfe0f4, emissiveIntensity: 0.55 });
  pane.userData.noCast = true;
  g.add(pane);
  for (const [fw, fh, fx, fy] of [[w + 0.16, 0.08, 0, h / 2], [w + 0.16, 0.08, 0, -h / 2], [0.08, h, -w / 2, 0], [0.08, h, w / 2, 0], [0.05, h, 0, 0], [w, 0.05, 0, 0]]) {
    const f = box(fw, fh, 0.06, TRIM);
    f.position.set(fx, fy, 0.03);
    g.add(f);
  }
  g.position.set(x, y, z);
  if (face === 'e') g.rotation.y = -Math.PI / 2;
  scene.add(g);
  return g;
}

/**
 * A door in a wall, which can stand shut or open (swung in, a warm room beyond). `face`: 'n' (in the north wall, the
 * door's front faces +z) or 'w' (in the west wall, facing +x). Returns { setOpen(bool) }.
 * `live`: it may open during the walk (she buys the room), so the walk's merge leaves its rig alone.
 * @param {THREE.Object3D} scene @param {{ x: number, z: number, face: 'n' | 'w', colour?: number, open?: boolean, live?: boolean }} o
 */
export function door(scene, { x, z, face, colour = 0x8a5a3a, open = false, live = false }) {
  const W = 0.95;
  const H = 2.1;
  const g = new THREE.Group();
  // the frame (architrave) and the dark of the doorway behind the slab
  for (const [fw, fh, fx, fy] of [[0.1, H + 0.1, -W / 2 - 0.05, H / 2], [0.1, H + 0.1, W / 2 + 0.05, H / 2], [W + 0.2, 0.1, 0, H + 0.05]]) {
    const f = box(fw, fh, 0.08, TRIM);
    f.position.set(fx, fy, 0.04);
    g.add(f);
  }
  const beyond = box(W, H, 0.02, 0xffe6a8, { emissive: 0xffc870, emissiveIntensity: 0.5 });
  beyond.position.set(0, H / 2, 0.005);
  beyond.userData.noCast = true;
  g.add(beyond);
  // the slab hangs on a hinge at its left edge
  const hinge = new THREE.Group();
  hinge.position.set(-W / 2, 0, 0.03);
  const slab = box(W, H, 0.05, colour);
  slab.position.set(W / 2, H / 2, 0);
  hinge.add(slab);
  for (const py of [1.55, 0.75]) {
    const panel = box(W - 0.3, 0.6, 0.01, new THREE.Color(colour).multiplyScalar(0.85).getHex());
    panel.position.set(W / 2, py, 0.03);
    panel.userData.noCast = true;
    hinge.add(panel);
  }
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat(0xd8b04a, { metalness: 0.4, roughness: 0.4 }));
  knob.position.set(W - 0.12, 1.0, 0.05);
  knob.userData.noCast = true;
  hinge.add(knob);
  g.add(hinge);
  if (live) g.userData.noMerge = true;
  g.position.set(x, 0, z);
  if (face === 'w') g.rotation.y = Math.PI / 2;
  scene.add(g);
  const setOpen = (/** @type {boolean} */ on) => { hinge.rotation.y = on ? Math.PI * 0.55 : 0; };
  setOpen(open);
  return { group: g, setOpen };
}

/**
 * The sign over a door and the paw jar beside it. The sign says the room's name and, while the door is shut, her paws
 * against the price; the jar fills to the same fraction (it only ever fills as she saves, and drops when she spends).
 * update(lines, fill) repaints only when the words changed.
 * @param {THREE.Object3D} scene @param {{ x: number, z: number, lines: string[], fill: number }} o
 */
export function jarSign(scene, { x, z, lines, fill }) {
  const g = new THREE.Group();
  const map = signTexture(lines, { w: 384, h: 136, bg: '#5a3a24', fg: '#fff1cc', font: 'bold 40px system-ui, sans-serif' });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.48, 0.04), map ? new THREE.MeshStandardMaterial({ map, roughness: 0.7 }) : mat(0x5a3a24));
  sign.position.set(0, 2.5, 0.06);
  sign.userData.noCast = true;
  g.add(sign);
  // the jar: a little shelf to the door's right, a glass jar and the paws inside it (a gold column, scaled)
  const shelf = box(0.36, 0.04, 0.22, 0x8a5a3a);
  shelf.position.set(0.82, 1.15, 0.12);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.32, 14, 1, true), mat(0xd8f0ff, { transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide }));
  glass.position.set(0.82, 1.33, 0.12);
  glass.userData.noCast = true;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.04, 14), mat(0xc8a040, { metalness: 0.3 }));
  lid.position.set(0.82, 1.51, 0.12);
  const paws = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.3, 14), mat(0xf2c14e, { emissive: 0x6a4a10, emissiveIntensity: 0.3 }));
  paws.geometry.translate(0, 0.15, 0); // grows from the jar's floor
  paws.position.set(0.82, 1.18, 0.12);
  paws.userData.noCast = true;
  paws.userData.noMerge = true; // it is scaled as she saves
  g.add(shelf, glass, lid, paws);
  g.position.set(x, 0, z);
  scene.add(g);
  let said = lines.join('|');
  const setFill = (/** @type {number} */ f) => {
    const k = Math.max(0, Math.min(1, Number.isFinite(f) ? f : 0));
    paws.scale.y = Math.max(0.02, k);
    paws.visible = k > 0;
  };
  setFill(fill);
  return {
    group: g,
    jar: g.children.slice(-4),
    /** @param {string[]} next @param {number} f */
    update(next, f) {
      setFill(f);
      const key = next.join('|');
      if (key === said) return;
      said = key;
      paintSign(/** @type {THREE.CanvasTexture | null} */ (map), next, { bg: '#5a3a24', fg: '#fff1cc', font: 'bold 40px system-ui, sans-serif' });
    },
  };
}
