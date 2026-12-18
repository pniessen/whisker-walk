// The Fairground story's things: the walking rival, and the few props. test/fairgames.test.js counts all of it into the
// Fair's triangle cap, so everything the story ever draws is built here, at once, by buildFairCast. Nothing casts a shadow.
// Built on a local uuid stream: no dice of the walk's are thrown.
import * as THREE from 'three'; import { cuesOn, deco } from '../../cues.js';
import { buildCat } from '../../cat/model.js';
import { litMaterial } from '../../render/materials.js';
import { FLAT_GROUND } from '../../ground.js';
import { withLocalUuids } from '../../world/localuuids.js';
import { FLAG, PAD, PAD_TOP, MARKS, ROSETTE, runStart } from './layout.js';

/** The rival's look: short-furred ginger with stripes, in the cat builder's own words. */
export const RIVAL_LOOK = Object.freeze({ coat: 'ginger', marks: 'chocolate', pattern: 'stripes', fur: 'short', eyes: 'green', size: 1 });
export const RIBBONS_MAX = 6; // two tricks of three

const HIS = 0xf0902c, HERS = 0x3f86e0, GOLD = 0xffd23a, CHALK = 0xf8f6ee, RED = 0xd9403a, GLOW = 0xffe36b;

/** Non-indexed triangles of one colour. */
function painted(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  const c = new THREE.Color(hex);
  const n = g.getAttribute('position').count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  return g;
}
function joined(/** @type {THREE.BufferGeometry[]} */ parts) {
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    const total = parts.reduce((n, g) => n + g.getAttribute(name).array.length, 0);
    const arr = new Float32Array(total);
    let at = 0;
    for (const g of parts) { arr.set(g.getAttribute(name).array, at); at += g.getAttribute(name).array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, 3));
  }
  for (const g of parts) g.dispose();
  return out;
}
function quiet(/** @type {THREE.Object3D} */ o) {
  o.traverse((m) => {
    const mesh = /** @type {THREE.Mesh} */ (m);
    if (mesh.isMesh) { mesh.castShadow = false; Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true }); }
  });
  return o;
}
const lit = () => litMaterial(0xffffff, { vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
const shine = () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
function mesh(/** @type {string} */ name, /** @type {THREE.BufferGeometry[]} */ parts, /** @type {THREE.Material} */ mat) {
  const m = new THREE.Mesh(joined(parts), mat);
  m.name = `fairStory:${name}`;
  return m;
}
const flatRing = (/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ sides, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex) =>
  painted(new THREE.RingGeometry(r0, r1, sides).rotateX(-Math.PI / 2).translate(x, y, z), hex);

// a rosette: a round of ribbon, its pale middle and two tails (10 triangles), facing +z
const rosettePieces = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ hex) => [
  painted(new THREE.CircleGeometry(r, 6).translate(x, 0, 0), hex),
  painted(new THREE.PlaneGeometry(r * 0.55, r * 1.5).rotateZ(-0.25).translate(x - r * 0.4, -r * 1.2, -0.004), hex),
  painted(new THREE.PlaneGeometry(r * 0.55, r * 1.5).rotateZ(0.25).translate(x + r * 0.4, -r * 1.2, -0.004), hex),
];

function flagPole() {
  return mesh('flag', [
    painted(new THREE.CylinderGeometry(0.03, 0.045, FLAG.h, 6, 1, true).translate(0, FLAG.h / 2, 0), 0xf4f0e8),
    painted(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, FLAG.h - 0.28, 0), new THREE.Vector3(0, FLAG.h - 0.7, 0), new THREE.Vector3(0, FLAG.h - 0.5, -0.55)]), RED),
  ].map((g) => { if (!g.getAttribute('normal')) g.computeVertexNormals(); return g; }), lit());
}
function star() {
  if (cuesOn()) { // a round white rosette, not a gold star
    const r = mesh('star', [painted(new THREE.CircleGeometry(0.22, 18).rotateY(Math.PI / 2), deco(GOLD, 0xffffff)), painted(new THREE.CircleGeometry(0.1, 14).rotateY(Math.PI / 2).translate(0.006, 0, 0), deco(RED, 0xe86aa8)), painted(new THREE.CircleGeometry(0.1, 14).rotateY(-Math.PI / 2).translate(-0.006, 0, 0), deco(RED, 0xe86aa8))], shine());
    r.position.set(FLAG.x, FLAG.h + 0.16, FLAG.z);
    return r;
  }
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.12 : 0.28;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const m = mesh('star', [painted(new THREE.ShapeGeometry(shape).rotateY(Math.PI / 2), GOLD)], shine());
  m.position.set(FLAG.x, FLAG.h + 0.16, FLAG.z);
  return m;
}
// the ribbons over a cat's head: each with a white edge, so it reads against anything, and drawn over the scenery
function row(/** @type {string} */ name, /** @type {number} */ hex) {
  const parts = [];
  for (let i = 0; i < RIBBONS_MAX; i++) {
    const x = (i - (RIBBONS_MAX - 1) / 2) * 0.24;
    parts.push(painted(new THREE.CircleGeometry(0.115, 8).translate(x, 0, -0.002), CHALK), ...rosettePieces(0.09, x, hex));
  }
  const mat = shine();
  Object.assign(mat, { depthTest: false, depthWrite: false, transparent: true });
  const m = mesh(name, parts, mat);
  m.visible = false;
  m.frustumCulled = false;
  m.renderOrder = 20;
  return m;
}
/** Shows the first `n` ribbons of a row, centred over its place. */
function ribbons(/** @type {THREE.Mesh} */ m, /** @type {number} */ n) {
  const shown = Math.max(0, Math.min(RIBBONS_MAX, n));
  const one = m.geometry.getAttribute('position').count / RIBBONS_MAX;
  m.geometry.setDrawRange(0, shown * one);
  // (only what is drawn is centred over the cat)
  m.geometry.userData.shift = ((RIBBONS_MAX - shown) / 2) * 0.24;
  m.userData.shown = shown;
  m.visible = shown > 0;
}

/** @param {{ y(x: number, z: number): number }} [ground]  the walk's own (the Fair is flat) */
export function buildFairCast(ground = FLAT_GROUND) {
  return withLocalUuids('fair-story', () => {
    const rival = buildCat('tabby', undefined, { simple: true, look: RIVAL_LOOK });
    rival.name = 'fairStory:rival';
    rival.userData.blinkSeed = 0.37;
    quiet(rival);

    const pole = flagPole();
    pole.position.set(FLAG.x, ground.y(FLAG.x, FLAG.z), FLAG.z);
    const chalk = mesh('chalk', MARKS.map((m) => flatRing(0.26, 0.36, 14, m.mark.x, 0.025, m.mark.z, CHALK)), shine());
    const rosette = mesh('rosette', [...rosettePieces(0.2, 0, RED), painted(new THREE.CircleGeometry(0.09, 8).translate(0, 0, 0.006), deco(GOLD, 0xffffff))], shine());
    rosette.position.set(ROSETTE.x, ROSETTE.y, ROSETTE.z);
    rosette.rotation.y = ROSETTE.yaw;
    const rings = mesh('rings', [flatRing(0.92, 1.0, 28, 0, 0.03, 0, deco(GLOW, 0xffffff))], shine()); // a hit
    rings.position.set(PAD.x, ground.y(PAD.x, PAD.z), PAD.z);
    const bull = mesh('bull', [flatRing(0.44, 0.55, 28, 0, 0, 0, deco(GLOW, 0xffffff))], shine());      // the middle: come down inside this
    bull.position.set(PAD.x, PAD_TOP + 0.012, PAD.z);
    // a chalk line across the lane and two arrows towards the pad: where a full run-up starts
    const arrow = (/** @type {number} */ x) => {
      const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, 0, -0.32), new THREE.Vector3(x, 0, 0.32), new THREE.Vector3(x + 0.34, 0, 0)]);
      g.computeVertexNormals();
      return painted(g, deco(GLOW, 0xffffff));
    };
    const runup = mesh('runup', [painted(new THREE.PlaneGeometry(0.12, 1.2).rotateX(-Math.PI / 2), CHALK), arrow(0.3), arrow(0.8)], shine());
    runup.position.set(runStart(PAD, 5.4).x, ground.y(PAD.x, PAD.z) + 0.026, PAD.z);

    const props = { flag: pole, star: star(), chalk, rosette, rings, bull, runup, his: row('his', HIS), hers: row('hers', HERS) };
    for (const o of Object.values(props)) quiet(o);
    for (const o of [props.chalk, props.rosette, props.rings, props.bull, props.runup]) o.visible = false;
    return { rival, props, all: [rival, ...Object.values(props)], ribbons };
  });
}
