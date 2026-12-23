// The basket as the cat sees it (?balloonview=1): her own cat from just behind, looking out over the front rim, Juniper beside her
// with his satchel, the wicker rim along the bottom of the view and the ropes going up. Drawn over the view below with its own
// camera, which never turns: the land (or the stop's world) turns behind it when she looks round. Also the cloud: a white veil
// between the view and the basket, and a few wisps streaming past while the basket is in it. Units: the cat rig's (about 0.95 tall).
import { Scene, Group, Mesh, MeshLambertMaterial, MeshBasicMaterial, PlaneGeometry, PerspectiveCamera, HemisphereLight, DirectionalLight } from 'three';
import { buildCat } from '../../cat/model.js';
import { buildDressingModel } from '../../ui/dressingroom.js';
import { clamp01 } from './path.js';
import { puff } from './below.js';

/** @typedef {import('./below.js').Kit} Kit */
/** @typedef {import('../../worldwalk/soup.js').Soup} Soup */

const WICKER = [0.66, 0.45, 0.25], WICKER_DARK = [0.52, 0.34, 0.18], RIM = [0.45, 0.29, 0.15], ROPE = [0.42, 0.33, 0.22], LEATHER = [0.54, 0.29, 0.16];
const RIM_Y = 0.74, FRONT = -1.1, SIDE = 1.3;
export const FG_EYE = { y: 1.42, z: 0.55 }; // the camera: just behind and above her head
const LOOK_AT = { y: 1.0, z: -3 };
const WISPS = 10;

/** Her cat, as the dressing room builds her (her coat and what she wears), else a tabby. */
function herCat(/** @type {import('../../types/save.js').State | null | undefined} */ state, /** @type {typeof import('../../progression.js').CATALOG} */ catalog) {
  try {
    if (state) {
      const m = buildDressingModel(state, catalog, {});
      return buildCat(m.hero.breed, Object.fromEntries(m.slots.map((x) => [x.slot, x.itemId])), m.hero.look ? { look: m.hero.look } : undefined);
    }
  } catch { /* a save the dressing room cannot read: the plain cat */ }
  return buildCat('tabby');
}

/** A rope from a to b: two thin crossed strips. @param {Soup} soup @param {number[]} a @param {number[]} b */
function rope(soup, a, b, w = 0.035) {
  for (const [ox, oz] of [[w, 0], [0, w]]) {
    soup.quad([a[0] - ox, a[1], a[2] - oz], [a[0] + ox, a[1], a[2] + oz], [b[0] + ox, b[1], b[2] + oz], [b[0] - ox, b[1], b[2] - oz], ROPE);
    soup.quad([a[0] + ox, a[1], a[2] + oz], [a[0] - ox, a[1], a[2] - oz], [b[0] - ox, b[1], b[2] - oz], [b[0] + ox, b[1], b[2] + oz], ROPE);
  }
}

/** The basket's walls (woven: rows of two browns), its rim, the ropes up to the burner frame. */
export function basketSoup(/** @type {Kit} */ kit) {
  const soup = new kit.Soup();
  const back = FG_EYE.z + 1.2;
  for (let row = 0; row < 5; row++) { // the weave, row by row, a little proud of each other
    const y = 0.07 + row * 0.13, col = row % 2 ? WICKER : WICKER_DARK;
    for (let i = 0; i < 9; i++) soup.box(-SIDE + (i + 0.5) * (2 * SIDE / 9), y, FRONT, 2 * SIDE / 9 - 0.015, 0.12, 0.09, (i + row) % 2 ? col : WICKER);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) soup.box(s * SIDE, y, FRONT + (i + 0.5) * ((back - FRONT) / 7), 0.09, 0.12, (back - FRONT) / 7 - 0.015, (i + row) % 2 ? col : WICKER);
  }
  soup.box(0, RIM_Y - 0.05, FRONT, 2 * SIDE + 0.16, 0.12, 0.2, RIM); // the rim: a padded leather roll
  for (const s of [-1, 1]) soup.box(s * SIDE, RIM_Y - 0.05, (FRONT + back) / 2, 0.2, 0.12, back - FRONT + 0.1, RIM);
  soup.box(0, 0, (FRONT + back) / 2, 2 * SIDE, 0.04, back - FRONT, WICKER_DARK); // the floor
  for (const s of [-1, 1]) {
    rope(soup, [s * (SIDE - 0.08), RIM_Y, FRONT + 0.06], [s * 0.62, 4.2, -0.5]);
    rope(soup, [s * (SIDE - 0.08), RIM_Y, back - 0.2], [s * 0.62, 4.2, 0.9]);
  }
  soup.box(0.62, 0.05, -0.2, 0.28, 0.34, 0.24, LEATHER); // a sandbag and a coil of rope on the floor
  soup.drum(-0.7, 0.02, 0.12, 0.9, 0.22, ROPE, ROPE, 10);
  return soup;
}

/** Juniper, the post cat: the cat rig's light build in calico, his satchel on his side. */
function juniper(/** @type {Kit} */ kit) {
  const g = new Group();
  const cat = buildCat('calico', {}, { simple: true });
  g.add(cat);
  const bag = new kit.Soup();
  bag.box(0.26, 0.48, 0.05, 0.12, 0.28, 0.34, LEATHER); bag.box(0.27, 0.6, 0.05, 0.14, 0.1, 0.36, RIM); bag.box(0.28, 0.67, 0.05, 0.02, 0.12, 0.2, [0.99, 0.98, 0.94]);
  const bagMesh = new Mesh(bag.geometry(), new MeshLambertMaterial({ vertexColors: true }));
  g.add(bagMesh);
  return { g, cat, dispose() { bagMesh.geometry.dispose(); /** @type {import('three').Material} */ (bagMesh.material).dispose(); } };
}

/**
 * The basket, the two cats and the cloud's veil and wisps, with their own camera.
 * @param {{ kit: Kit, state: import('../../types/save.js').State | null | undefined, catalog: typeof import('../../progression.js').CATALOG }} o
 */
export function createBasket({ kit, state, catalog }) {
  const { hash } = kit;
  const scene = new Scene();
  scene.add(new HemisphereLight(0xeef6ff, 0x8a7a60, 1.3));
  const sun = new DirectionalLight(0xffe8c8, 1.5);
  sun.position.set(-2, 5, 3);
  scene.add(sun);
  const rig = new Group(); // sways as a whole
  scene.add(rig);
  const wickerMat = new MeshLambertMaterial({ vertexColors: true });
  const basket = new Mesh(basketSoup(kit).geometry(), wickerMat);
  rig.add(basket);
  const her = herCat(state, catalog);
  her.position.set(-0.12, 0.3, -0.32); // (on the folded blanket, her chin over the rim; the rig looks toward -z, as the camera does)
  rig.add(her);
  const jun = juniper(kit);
  jun.g.position.set(0.8, 0.1, -0.45);
  jun.g.rotation.y = 0.32; // turned a little toward her
  rig.add(jun.g);
  const parts = /** @type {{ head?: import('three').Object3D, earL?: import('three').Object3D, earR?: import('three').Object3D, tail?: import('three').Object3D }} */ (her.userData.parts ?? {});
  const junParts = /** @type {{ head?: import('three').Object3D }} */ (jun.cat.userData.parts ?? {});
  const rest = { head: parts.head?.rotation.y ?? 0, earL: parts.earL?.rotation.z ?? 0, tail: parts.tail?.rotation.y ?? 0, jun: junParts.head?.rotation.y ?? 0 };
  const camera = new PerspectiveCamera(60, 1, 0.05, 60);
  camera.position.set(0, FG_EYE.y, FG_EYE.z);
  camera.lookAt(0, LOOK_AT.y, LOOK_AT.z);
  // the cloud, between the view and the basket: drawn first, on its own (veilScene)
  const veilScene = new Scene();
  veilScene.add(new HemisphereLight(0xffffff, 0xc9d3de, 1.0));
  const veilSun = new DirectionalLight(0xffffff, 1.1);
  veilSun.position.set(-3, 6, 2);
  veilScene.add(veilSun);
  const veilCam = camera; // (the same camera: the veil hangs just in front of it)
  const veilMat = new MeshBasicMaterial({ color: 0xf6f8fa, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
  const veil = new Mesh(new PlaneGeometry(4, 4), veilMat);
  veil.position.copy(camera.position);
  veil.quaternion.copy(camera.quaternion);
  veil.translateZ(-0.2);
  veilScene.add(veil);
  const wisp = new kit.Soup();
  puff(wisp, 0, 0, 0, 1, 4, 9);
  for (let i = 0; i < 3; i++) puff(wisp, (i - 1) * 0.9, 0.2 * (i % 2), 0.2, 0.7);
  const wispGeo = wisp.geometry(), wispMat = new MeshLambertMaterial({ vertexColors: true, color: 0xe8edf2, emissive: 0x5c6670, transparent: true, opacity: 0, depthWrite: false });
  const wisps = Array.from({ length: WISPS }, (_, i) => { const m = new Mesh(wispGeo, wispMat); m.scale.setScalar(2.2 + hash(i, 1, 3) * 2.6); veilScene.add(m); return m; });

  /**
   * One frame. `white`: how deep in cloud (0 clear .. 1 white); `rush`: which way the cloud streams past (1 toward her, -1 up past
   * her as the basket sinks, 0 none); `look`: her look round (yaw), which her head follows a little.
   * @param {number} t @param {{ white: number, rush: number, look: number, still?: boolean }} o
   */
  function update(t, { white, rush, look, still = false }) {
    veilMat.opacity = clamp01(white) * 0.86;
    veil.visible = white > 0.002;
    const thick = clamp01(Math.min(white * 2.4, (1 - white) * 6 + (white > 0.97 ? 0.75 : 0))); // (thickest at the edges of the cloud; still some inside it)
    wispMat.opacity = thick * 0.9;
    for (let i = 0; i < WISPS; i++) {
      const m = wisps[i], cycle = 3.2 + hash(i, 2, 3) * 2, k = ((t / cycle) + hash(i, 3, 3)) % 1;
      const side = (hash(i, 4, 3) - 0.5) * 16, high = (hash(i, 5, 3) - 0.35) * 8;
      if (rush >= 0) m.position.set(side, FG_EYE.y + high, -30 + k * 34); // toward her, past either side
      else m.position.set(side, FG_EYE.y - 14 + k * 30, -8 - hash(i, 6, 3) * 14); // up past her: the basket sinks through it
      m.visible = thick > 0.01 && !still;
    }
    if (still) return;
    rig.rotation.z = 0.008 * Math.sin(t * 0.9);
    rig.rotation.x = 0.006 * Math.sin(t * 0.7 + 1);
    if (parts.head) parts.head.rotation.y = rest.head + Math.max(-0.5, Math.min(0.5, look * 0.45));
    if (parts.earL && parts.earR) { const flick = Math.max(0, Math.sin(t * 1.3) - 0.93) * 3; parts.earL.rotation.z = rest.earL + flick * 0.4; }
    if (parts.tail) parts.tail.rotation.y = rest.tail + 0.25 * Math.sin(t * 1.1);
    if (junParts.head) junParts.head.rotation.y = rest.jun + 0.25 * Math.sin(t * 0.35);
  }
  /** Fit the camera to the view: a wide enough look on a tall phone, not a fish-eye. */
  function resize(/** @type {number} */ w, /** @type {number} */ h) {
    camera.aspect = w / Math.max(1, h);
    camera.fov = fovFor(camera.aspect);
    const back = clamp01((1.2 - camera.aspect) / 0.75); // (a tall phone: a step back, so Juniper is in the picture beside her)
    camera.position.set(0, FG_EYE.y + 0.2 * back, FG_EYE.z + 1.15 * back);
    camera.lookAt(0, LOOK_AT.y + 0.45 * back, LOOK_AT.z); // (and a look a little higher: the land, not the floor, fills the tall picture)
    camera.updateProjectionMatrix();
    veil.position.copy(camera.position); veil.quaternion.copy(camera.quaternion); veil.translateZ(-0.2);
  }
  function dispose() {
    basket.geometry.dispose(); wickerMat.dispose(); veil.geometry.dispose(); veilMat.dispose(); wispGeo.dispose(); wispMat.dispose(); jun.dispose();
    // (the cats' own geometries and materials are the rig's, perhaps shared with the game's cats: the renderer's disposal frees them on its side)
  }
  return { scene, camera, veilScene, veilCam, update, resize, dispose, her, juniper: jun.g };
}

/** The vertical field of view for a shape of screen: about 70 degrees across, between 56 and 88 up and down. */
export function fovFor(/** @type {number} */ aspect) {
  const want = (2 * Math.atan(Math.tan((35 * Math.PI) / 180) / Math.max(0.2, aspect)) * 180) / Math.PI;
  return Math.min(88, Math.max(56, want));
}
