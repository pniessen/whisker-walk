// Venice's ridden gondola and its gondolier, drawn our own way: a long black boat with both ends turned up, a red seat in the middle and a flat deck at each end for a cat; a
// gondolier in plain work clothes with one long oar, who walks to whichever end is the stern and ducks under the bridges; a few pale ripples astern. No canvas, no Math.random.
import * as THREE from 'three';
import { BLACK, WOOD, RED, LEAD, GOLD, createKit, box, cyl } from './venicekit.js';

export const DECK_Y = 0.36; // the end decks' top: where a cat sits and the gondolier stands
export const HIP = 0.62, CROUCH = 0.34, BOW = 1.35; // the gondolier's hips above the deck, how far they drop and how far the body bends under a bridge

function meshesIn(/** @type {(kit: import('./venicekit.js').Kit) => void} */ draw) {
  const group = new THREE.Group();
  const kit = createKit();
  draw(kit);
  for (const m of kit.meshes()) group.add(m);
  return group;
}

export function buildGondola() {
  const boat = meshesIn((kit) => { // length along +z, the water at y 0
    kit.put('gondola', box(0.9, 0.26, 3.3), BLACK, [0, 0.17, 0]);
    kit.put('gondola', box(0.7, 0.05, 3.2), WOOD, [0, DECK_Y - 0.03, 0]);
    for (const e of [-1, 1]) {
      kit.put('gondola', new THREE.ConeGeometry(0.46, 1.1, 4).scale(1, 1, 0.5), BLACK, [0, 0.25, e * 2.15], { pitch: e * 1.4 });
      kit.put('gondola', box(0.07, 0.46, 0.09), BLACK, [0, 0.6, e * 2.62]);
      kit.put('gondola', new THREE.TorusGeometry(0.12, 0.03, 4, 8, Math.PI * 1.4), LEAD, [0, 0.9, e * 2.62], { yaw: Math.PI / 2 });
      kit.put('gondola', box(0.07, 0.1, 3.3), BLACK, [e * 0.43, 0.38, 0]);
    }
    kit.put('gondola', box(0.52, 0.04, 0.47), GOLD, [0, 0.35, 0]);
    kit.put('gondola', box(0.5, 0.16, 0.45), RED, [0, 0.44, 0]);
    kit.put('gondola', box(0.5, 0.3, 0.08), RED, [0, 0.55, 0.24]);
  });
  boat.name = 'venice:ride-gondola';

  const legs = meshesIn((kit) => {
    for (const s of [-1, 1]) kit.put('legs', cyl(0.07, 0.06, HIP, 6), 0x34404d, [s * 0.1, HIP / 2, 0]);
  });
  const body = meshesIn((kit) => { // from the hips up; facing +z
    kit.put('body', cyl(0.19, 0.15, 0.55, 8), 0x7d96a8, [0, 0.28, 0]);
    kit.put('body', new THREE.SphereGeometry(0.13, 10, 8), 0xc99572, [0, 0.72, 0]);
    kit.put('body', new THREE.SphereGeometry(0.14, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0x4a3626, [0, 0.75, -0.01]);
    for (const s of [-1, 1]) kit.put('body', cyl(0.045, 0.04, 0.42, 6), 0x7d96a8, [s * 0.17, 0.34, 0.15], { pitch: -0.9, roll: s * 0.3 });
  });
  const oar = meshesIn((kit) => { // held at the hands, the blade trailing down into the water
    kit.put('oar', cyl(0.022, 0.022, 2.3, 6), WOOD, [0, -0.62, 0]);
    kit.put('oar', box(0.14, 0.5, 0.03), WOOD, [0, -1.9, 0]);
  });
  oar.position.set(0, 0.3, 0.32);
  body.add(oar);
  const man = new THREE.Group();
  man.add(legs, body);
  man.name = 'venice:gondolier';

  /** @type {number[]} */ const pos = [];
  for (let i = 0; i < 4; i++) {
    const z = -2.9 - i * 0.55, w = 0.35 + i * 0.22;
    for (const s of [-1, 1]) pos.push(s * w, 0.045, z, s * (w + 0.09), 0.045, z, s * (w + 0.2), 0.045, z - 0.4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const wake = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xcfe8e0, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }));
  wake.name = 'venice:wake';
  Object.assign(wake.userData, { noContactShadow: true, noMerge: true });

  return { boat, man, legs, body, oar, wake };
}

/** Every geometry and material under the pieces. */
export function disposeGondola(/** @type {THREE.Object3D[]} */ objs) {
  for (const o of objs) {
    o.removeFromParent();
    o.traverse((n) => {
      const m = /** @type {THREE.Mesh} */ (n);
      m.geometry?.dispose();
      for (const mat of [m.material].flat()) mat?.dispose();
    });
  }
}
