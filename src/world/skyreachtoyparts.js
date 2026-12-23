// Skyreach's five toys, the meshes (off with ?skychute=0; a lazy file, skyreachtoys.js only): a wind harp, three cloud drums, a field of pinwheels,
// a weathervane with its little clouds, and a bubble pipe with its bubbles. Only drawing: what they do is skyreachtoys.js. Soft colours, round shapes,
// nothing sharp and nothing that casts a shadow.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { HARP, DRUMS, PINWHEELS, VANE, PIPE } from './skychuteplan.js';

const PASTEL = Object.freeze([0xffb3c7, 0xffd98a, 0xfff2a0, 0xb5e8b0, 0xa8d4ff, 0xd2b8ff, 0xffc9a8, 0xc8f0ff]);
export const BUBBLES = 12;

/** Build them all. @param {THREE.Object3D} scene @param {{ lite?: boolean }} [o] */
export function buildToyParts(scene, o = {}) {
  const seg = o.lite ? 8 : 14;
  const root = new THREE.Group();
  root.name = 'skyreach:toys';
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  /** @type {THREE.Material[]} */ const mats = [];
  /** @param {THREE.BufferGeometry} g */ const geo = (g) => { geos.push(g); return g; };
  /** @param {number} color @param {object} [extra] */ const mat = (color, extra = {}) => { const m = litMaterial(color, { roughness: 0.9, ...extra }); mats.push(m); return m; };
  /** @param {THREE.BufferGeometry} g @param {THREE.Material} m @param {THREE.Object3D} parent @param {string} [name] */
  const mesh = (g, m, parent, name) => { const x = new THREE.Mesh(g, m); x.userData.noCast = true; if (name) x.name = name; parent.add(x); return x; };
  const wood = mat(0xd9b38c), cream = mat(0xfff6ea, { emissive: 0xfff6ea, emissiveIntensity: 0.25 });
  const post = geo(new THREE.CylinderGeometry(0.07, 0.09, 1, seg));
  const knob = geo(new THREE.SphereGeometry(0.13, seg, 8));

  // THE WIND HARP: two posts, a bar, eight strings (each its own colour) she plays by walking along it
  const harp = new THREE.Group(); harp.name = 'skyreach:toy-harp'; root.add(harp);
  const hw = HARP.x1 - HARP.x0, hx = (HARP.x0 + HARP.x1) / 2;
  for (const x of [HARP.x0 - 0.15, HARP.x1 + 0.15]) { const p = mesh(post, wood, harp); p.position.set(x, 0.55, HARP.z); p.scale.y = 1.1; mesh(knob, cream, harp).position.set(x, 1.12, HARP.z); }
  const bar = mesh(geo(new THREE.CylinderGeometry(0.05, 0.05, hw + 0.3, seg).rotateZ(Math.PI / 2)), wood, harp); bar.position.set(hx, 1.05, HARP.z);
  const base = mesh(geo(new THREE.BoxGeometry(hw + 0.3, 0.08, 0.14)), wood, harp); base.position.set(hx, 0.12, HARP.z);
  const stringGeo = geo(new THREE.CylinderGeometry(0.018, 0.018, 0.9, 6));
  const strings = Array.from({ length: HARP.strings }, (_, i) => {
    const s = mesh(stringGeo, mat(PASTEL[i % PASTEL.length], { emissive: PASTEL[i % PASTEL.length], emissiveIntensity: 0.35 }), harp, `skyreach:toy-string-${i}`);
    s.position.set(HARP.x0 + (hw * i) / (HARP.strings - 1), 0.6, HARP.z);
    return s;
  });

  // THE CLOUD DRUMS: soft round drums with a puffy top; each squashes when she lands on it
  const drumGeo = geo(new THREE.CylinderGeometry(1, 1, 1, seg * 2));
  const topGeo = geo(new THREE.SphereGeometry(1, seg * 2, 8, 0, Math.PI * 2, 0, Math.PI / 2));
  const drums = DRUMS.map((d, i) => {
    const g = new THREE.Group(); g.name = `skyreach:toy-drum-${i}`; g.position.set(d.x, 0, d.z); root.add(g);
    const body = mesh(drumGeo, mat(PASTEL[(i * 2 + 1) % PASTEL.length]), g); body.scale.set(d.r, 0.22, d.r); body.position.y = 0.11;
    const top = mesh(topGeo, cream, g); top.scale.set(d.r * 0.98, 0.16, d.r * 0.98); top.position.y = 0.22;
    return g;
  });

  // THE PINWHEELS: six on sticks, four soft petals each, turning as she runs by
  const stick = geo(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 6));
  const petal = geo(new THREE.CircleGeometry(0.2, seg, 0, Math.PI / 2));
  const wheels = PINWHEELS.map((w, i) => {
    const g = new THREE.Group(); g.name = `skyreach:toy-pinwheel-${i}`; g.position.set(w.x, 0, w.z); root.add(g);
    mesh(stick, wood, g).position.y = 0.48;
    const hub = new THREE.Group(); hub.position.set(0, 0.95, 0.04); hub.rotation.y = i * 0.7; g.add(hub);
    const spin = new THREE.Group(); hub.add(spin);
    for (let k = 0; k < 4; k++) { const p = mesh(petal, mat(PASTEL[(i + k) % PASTEL.length], { side: THREE.DoubleSide }), spin); p.rotation.z = (k * Math.PI) / 2; }
    mesh(knob, cream, spin).scale.setScalar(0.35);
    return spin;
  });

  // THE WEATHERVANE: a post, a round arrow with a fish for a tail, and three little clouds that drift the other way
  const vane = new THREE.Group(); vane.name = 'skyreach:toy-vane'; vane.position.set(VANE.x, 0, VANE.z); root.add(vane);
  const vp = mesh(post, wood, vane); vp.scale.y = 1.7; vp.position.y = 0.85;
  const arrow = new THREE.Group(); arrow.position.y = 1.75; vane.add(arrow);
  const shaft = mesh(geo(new THREE.CylinderGeometry(0.04, 0.04, 1.2, seg).rotateX(Math.PI / 2)), mat(0xf2c46b), arrow); shaft.position.z = 0;
  mesh(geo(new THREE.ConeGeometry(0.16, 0.3, seg).rotateX(Math.PI / 2)), mat(0xf27b7b), arrow).position.z = 0.72;
  const fish = mesh(geo(new THREE.SphereGeometry(0.2, seg, 8)), mat(0x7fb4e8), arrow); fish.scale.set(0.45, 0.8, 1.1); fish.position.z = -0.6;
  mesh(knob, cream, vane).position.y = 1.75;
  const puffGeo = geo(new THREE.SphereGeometry(0.35, seg, 8));
  const clouds = [0, 1, 2].map((i) => {
    const c = new THREE.Group(); c.name = `skyreach:toy-cloud-${i}`; vane.add(c);
    for (const [dx, dy, s] of [[0, 0, 1], [0.35, -0.05, 0.75], [-0.35, -0.05, 0.8]]) { const p = mesh(puffGeo, cream, c); p.position.set(dx, dy, 0); p.scale.setScalar(s); }
    return c;
  });

  // THE BUBBLE PIPE: a little stand with a bowl, and bubbles that rise from it
  const pipe = new THREE.Group(); pipe.name = 'skyreach:toy-pipe'; pipe.position.set(PIPE.x, 0, PIPE.z); root.add(pipe);
  const pp = mesh(post, wood, pipe); pp.scale.y = 0.8; pp.position.y = 0.4;
  const bowl = mesh(geo(new THREE.SphereGeometry(0.2, seg, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)), mat(0xd2b8ff, { side: THREE.DoubleSide }), pipe); bowl.position.y = 0.9;
  const stem = mesh(geo(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 6).rotateZ(Math.PI / 2.6)), mat(0xd2b8ff), pipe); stem.position.set(0.22, 0.98, 0);
  const bubbleMat = new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.4, depthWrite: false });
  mats.push(bubbleMat);
  const bubbleGeo = geo(new THREE.SphereGeometry(0.12, seg, 8));
  const bubbles = Array.from({ length: BUBBLES }, (_, i) => { const b = mesh(bubbleGeo, bubbleMat, pipe, `skyreach:toy-bubble-${i}`); b.visible = false; return b; });

  scene.add(root);
  return {
    root, strings, drums, wheels, arrow, clouds, bubbles,
    dispose() { scene.remove(root); for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); },
  };
}
