// Pebble on Gull Rock: the drawn things. Two posts, the old snapped rope, the line, the test rope, the basket, three coils,
// the blanket, a glint and a splash. Small boxes and rings only (1,500 triangles at most in all; test/pebblestory.test.js).
import * as THREE from 'three';
import { TOP, POST_H, NEAR_POST, FAR_POST, SPLASH_AT } from './spots.js';

const mat = (/** @type {number} */ color) => new THREE.MeshLambertMaterial({ color });
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {THREE.Material} */ m, x = 0, y = 0, z = 0) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  return mesh;
};
const WOOD = 0x6e5236; const ROPE = 0xd9bf80; const OLD = 0x8a7a5c; const RED = 0xc2402f;

// A rope as a chain of thin boxes between two points, hanging `sag` metres at its middle.
export function ropeChain(n = 6, color = ROPE, thick = 0.045) {
  const group = new THREE.Group();
  const m = mat(color);
  const parts = Array.from({ length: n }, () => group.add(box(thick, thick, 1, m)).children.at(-1));
  const at = (/** @type {THREE.Vector3} */ a, /** @type {THREE.Vector3} */ b, /** @type {number} */ k, /** @type {number} */ sag) => new THREE.Vector3().lerpVectors(a, b, k).setY(a.y + (b.y - a.y) * k - sag * 4 * k * (1 - k));
  return {
    group,
    /** @param {THREE.Vector3} a @param {THREE.Vector3} b */
    span(a, b, sag = 0) {
      parts.forEach((p, i) => {
        const from = at(a, b, i / n, sag); const to = at(a, b, (i + 1) / n, sag);
        const part = /** @type {THREE.Object3D} */ (p);
        part.scale.z = Math.max(0.001, from.distanceTo(to));
        part.position.lerpVectors(from, to, 0.5);
        part.lookAt(to.x, to.y, to.z); // (the group sits at the origin, so these are world points)
      });
    },
  };
}

export const topOf = (/** @type {{ x: number, z: number }} */ p, lift = 0) => new THREE.Vector3(p.x, TOP + POST_H + lift, p.z);

function post(/** @type {{ x: number, z: number }} */ p) {
  const g = new THREE.Group();
  const wood = mat(WOOD);
  g.add(box(0.14, POST_H + 0.1, 0.14, wood, p.x, TOP + (POST_H + 0.1) / 2 - 0.05, p.z));
  g.add(box(0.22, 0.05, 0.22, wood, p.x, TOP + POST_H + 0.05, p.z));
  return g;
}

// A coil lying flat, its origin at its middle. Big or small by its ring, furry by the tufts that stick out all round it.
export function coil(/** @type {{ big: boolean, furry: boolean }} */ { big, furry }) {
  const g = new THREE.Group();
  const r = big ? 0.3 : 0.15;
  const tube = big ? 0.065 : 0.035;
  const rope = mat(furry ? OLD : ROPE);
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r - i * tube * 0.35, tube, 4, 10), rope);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = i * tube * 1.5;
    g.add(ring);
  }
  const red = mat(RED);
  for (const s of [-1, 1]) g.add(box(tube * 2.4, tube * 2.4, tube * 4, red, s * (r + tube * 0.6), tube, 0));
  if (furry) {
    const tuft = new THREE.ConeGeometry(tube * 0.35, tube * 2.4, 3);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const t = new THREE.Mesh(tuft, rope);
      t.position.set(Math.cos(a) * (r + tube * 1.4), (i % 3) * tube * 1.5, Math.sin(a) * (r + tube * 1.4));
      t.rotation.set(0, -a, -Math.PI / 2 + (i % 2 ? 0.5 : -0.5));
      g.add(t);
    }
  }
  g.name = 'pebble:coil';
  return g;
}

export function blanket(up = 0) {
  const g = new THREE.Group();
  g.add(box(0.44, 0.08, 0.34, mat(0x8fc4ff), 0, up, 0));
  g.add(box(0.45, 0.085, 0.09, mat(0xf2eee4), 0, up, 0));
  g.name = 'pebble:blanket';
  return g;
}

function basket() {
  const g = new THREE.Group();
  const wicker = mat(0xa9773f);
  g.add(box(0.5, 0.05, 0.4, wicker));
  for (const s of [-1, 1]) {
    g.add(box(0.5, 0.16, 0.04, wicker, 0, 0.1, s * 0.2));
    g.add(box(0.04, 0.16, 0.4, wicker, s * 0.25, 0.1, 0));
    g.add(box(0.025, 0.34, 0.025, wicker, s * 0.25, 0.34, 0)); // the hanger up to the line
  }
  g.add(box(0.52, 0.025, 0.025, wicker, 0, 0.51, 0));
  const lining = blanket(0.05); // folded in the bottom
  lining.visible = false;
  g.add(lining);
  g.name = 'pebble:basket';
  return { group: g, lining };
}

// Where the basket hangs: u 0 at the near post's side of the gap, 1 at the rock's.
export const basketAt = (/** @type {number} */ u, /** @type {THREE.Vector3} */ out) => out.set(NEAR_POST.x - 0.4 + (FAR_POST.x + 0.75 - NEAR_POST.x) * u, TOP + POST_H - 0.52, NEAR_POST.z);

export function buildThings() {
  const posts = new THREE.Group();
  posts.name = 'pebble:posts';
  posts.add(post(NEAR_POST), post(FAR_POST));
  const stubs = new THREE.Group(); // the old line, snapped: an end hanging from each post
  stubs.name = 'pebble:snapped';
  const old = mat(OLD);
  for (const [p, s] of /** @type {[{ x: number, z: number }, number][]} */ ([[NEAR_POST, -1], [FAR_POST, 1]])) {
    stubs.add(box(0.26, 0.055, 0.055, old, p.x + s * 0.12, TOP + POST_H - 0.02, p.z + 0.12));
    stubs.add(box(0.055, 0.55, 0.055, old, p.x + s * 0.22, TOP + POST_H - 0.28, p.z + 0.2)); // beside the post, so it shows from the headland
  }
  const line = ropeChain(8);
  line.group.name = 'pebble:line';
  line.span(topOf(NEAR_POST), topOf(FAR_POST), 0.06);
  const rope = ropeChain(8); // the end she takes to the post: tried, then trailing from her mouth
  rope.group.name = 'pebble:rope';
  rope.group.visible = false;
  const b = basket();
  const glint = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: 0xfff3a8 }));
  glint.name = 'pebble:glint';
  glint.visible = false;
  const splash = new THREE.Group();
  splash.name = 'pebble:splash';
  const foam = mat(0xeaf6ff);
  const drop = new THREE.OctahedronGeometry(0.12);
  for (let i = 0; i < 6; i++) splash.add(new THREE.Mesh(drop, foam));
  splash.visible = false;
  splash.position.set(SPLASH_AT.x, SPLASH_AT.y, SPLASH_AT.z);
  return { posts, stubs, line, rope, basket: b.group, lining: b.lining, glint, splash, all: [posts, stubs, line.group, rope.group, b.group, glint, splash] };
}
