// THE GREAT WALL: THE LIFE'S DRAWN THINGS (slice 2). The props (the scroll's stand,
// the shelves, the plate and portcullis of the needs-two gate, the scroll), the magpie, the hares, the wind chimes and the pennants. Each is made once a walk and moved by greatwalllive.js.
// Every mesh casts nothing and is left out of the merge. No canvas, no Math.random: every number is greatwalllifeplan.js's.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { paint, place } from './hollowkit.js';
import * as L from './greatwalllifeplan.js';

/** @template {THREE.Object3D} T @param {T} o @param {string} name @returns {T} */
export const mark = (o, name) => { o.name = `greatwall:${name}`; o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.SphereGeometry(r, 8, 6), x, y, z, o), hex, 0);
const painted = () => litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });

const PLATE_COLD = 0x8d8068;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

/** The scroll's stand and the two shelves (one merged mesh), then the scroll itself, and the needs-two gate's plate, mark and portcullis (hidden until two cats walk). */
export function createProps(/** @type {THREE.Scene} */ scene) {
  const wood = 0x6a4a34, light = 0x9a7a58, stone = 0xb7a88b;
  const s = L.STAND;
  const parts = [
    paint(place(box(0.3, 0.9, 0.3), s.x, s.y + 0.45, s.z), wood, 0), // the stand's post
    paint(place(box(0.8, 0.07, 0.55), s.x, s.y + 0.95, s.z, { pitch: -0.25 }), light, 1), // its sloped top
  ];
  for (const t of L.SHELF_TOWERS) {
    const h = L.shelfAt(t);
    parts.push(paint(place(box(1.0, 0.07, 0.5), h.x, h.y + 0.55, h.z), light, 1));
    for (const dx of [-0.4, 0.4]) parts.push(paint(place(box(0.07, 0.55, 0.45), h.x + dx, h.y + 0.27, h.z), wood, 0));
  }
  const fixed = mark(new THREE.Mesh(merged(parts), painted()), 'props');
  scene.add(fixed);

  const scroll = mark(new THREE.Mesh(merged([paint(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 8).rotateZ(Math.PI / 2), 0xf1e6c8, 0), paint(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 8).rotateZ(Math.PI / 2).translate(0.2, 0, 0), 0xa84a3c, 0), paint(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 8).rotateZ(Math.PI / 2).translate(-0.2, 0, 0), 0xa84a3c, 0)]), painted()), 'scroll');
  scene.add(scroll);

  const gate = new THREE.Group(); // the plate, the mark beyond and the portcullis
  const plateMat = new THREE.MeshBasicMaterial({ color: PLATE_COLD }), beyondMat = new THREE.MeshBasicMaterial({ color: PLATE_COLD });
  const disc = (/** @type {THREE.Material} */ mat, /** @type {{ x: number, y: number, z: number }} */ at, /** @type {number} */ r, /** @type {string} */ name) => { const m = mark(new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.06, 16), mat), name); m.position.set(at.x, at.y + 0.04, at.z); gate.add(m); return m; };
  disc(plateMat, L.PLATE, 0.8, 'plate');
  disc(beyondMat, L.BEYOND, 0.7, 'beyond');
  const pc = L.PORTCULLIS, top = pc.y + pc.h + 0.15;
  const frame = mark(new THREE.Mesh(merged([
    ...[-1, 1].map((sx) => paint(place(box(0.28, pc.h + 0.4, 0.3), pc.x + sx * (pc.w / 2 + 0.1), pc.y + (pc.h + 0.4) / 2 - 0.1, pc.z), stone, 0)),
    paint(place(box(pc.w + 0.7, 0.3, 0.36), pc.x, top, pc.z), stone, 1),
  ]), painted()), 'portcullis');
  const barGeo = merged(Array.from({ length: 9 }, (_, i) => paint(place(box(0.07, pc.h, 0.07), -pc.w / 2 + 0.1 + (i * (pc.w - 0.2)) / 8, -pc.h / 2, 0), 0x4a4038, 0)).concat(paint(place(box(pc.w, 0.07, 0.07), 0, -pc.h * 0.55, 0), 0x4a4038, 0)));
  const bars = mark(new THREE.Mesh(barGeo, painted()), 'bars');
  bars.position.set(pc.x, pc.y + pc.h + 0.05, pc.z); // hangs from the lintel; raising it squashes it up under the lintel
  gate.add(frame, bars);
  gate.visible = false;
  scene.add(gate);
  return {
    fixed, scroll, gate, bars,
    /** The gate's state: `taken` (two flags: plate, beyond) and `open` 0..1 (how far the bars have risen). @param {boolean[]} taken @param {number} open */
    setGate(taken, open) {
      plateMat.color.set(taken[0] ? 0x7ee08a : PLATE_COLD);
      beyondMat.color.set(taken[1] ? 0x7ee08a : PLATE_COLD);
      bars.scale.y = Math.max(0.06, 1 - open);
    },
  };
}

/** The magpie: black-and-white, a long tail, two wings that flap in a hop. Faces +z. The group is placed by the life. */
export function createMagpie(/** @type {THREE.Scene} */ scene) {
  const night = 0x1f2a3e, snow = 0xf4f0e8, sheen = 0x2e6a78;
  const body = merged([
    ball(0.1, 0, 0.12, 0, night, { sz: 1.5 }), ball(0.075, 0, 0.1, 0.05, snow, { sz: 1.6, sy: 0.8 }), // the back and the white belly
    ball(0.062, 0, 0.22, 0.14, night), // the head
    paint(place(new THREE.ConeGeometry(0.025, 0.09, 5), 0, 0.21, 0.23, { pitch: Math.PI / 2 }), 0x15151c, 0), // the beak
    ball(0.012, -0.04, 0.24, 0.18, snow), ball(0.012, 0.04, 0.24, 0.18, snow), // the eyes
    paint(place(box(0.07, 0.025, 0.34), 0, 0.12, -0.28, { pitch: 0.12 }), sheen, 0), // the long tail
  ]);
  const wing = (/** @type {number} */ s) => merged([paint(place(box(0.2, 0.02, 0.15), s * 0.1, 0, 0), night, 0), paint(place(box(0.08, 0.021, 0.1), s * 0.14, 0.003, -0.02), snow, 0)]);
  const group = new THREE.Group();
  group.name = 'greatwall:magpie';
  const m = mark(new THREE.Mesh(body, painted()), 'magpie-body');
  const wings = [-1, 1].map((s) => { const w = mark(new THREE.Mesh(wing(s), painted()), 'magpie-wing'); w.position.set(s * 0.07, 0.17, 0.0); group.add(w); return w; });
  group.add(m);
  group.scale.setScalar(2);
  group.visible = true;
  scene.add(group);
  return { group, body: m, wings };
}

/** A hare: brown, long upright ears, a white scut and belly; sits facing +z. */
export function createHare(/** @type {THREE.Scene} */ scene, /** @type {number} */ i) {
  const fur = i ? 0xa88660 : 0x9b7a55, pale = 0xe8dcc4, dark = 0x2a2018;
  const geo = merged([
    ball(0.17, 0, 0.2, 0, fur, { sz: 1.35, sy: 0.95 }), ball(0.12, 0, 0.15, 0.1, pale, { sz: 1.4, sy: 0.6 }), // the body and belly
    ball(0.095, 0, 0.34, 0.22, fur), // the head
    ball(0.02, -0.05, 0.37, 0.29, dark), ball(0.02, 0.05, 0.37, 0.29, dark), ball(0.016, 0, 0.33, 0.31, 0xc98a7a), // eyes, nose
    paint(place(new THREE.ConeGeometry(0.035, 0.3, 5), -0.045, 0.53, 0.17, { roll: -0.12 }), fur, 0), paint(place(new THREE.ConeGeometry(0.035, 0.3, 5), 0.045, 0.53, 0.17, { roll: 0.12 }), fur, 1), // the ears
    ball(0.06, 0, 0.2, -0.27, 0xf6f0e4), // the scut
  ]);
  const group = new THREE.Group();
  group.name = 'greatwall:hare';
  group.add(mark(new THREE.Mesh(geo, painted()), 'hare-body'));
  group.scale.setScalar(1.4);
  scene.add(group);
  return { group };
}

/** The wind chimes under the Gate's lintel: a ring and five tubes of rising lengths, one mesh that sways from the ring. */
export function createChimes(/** @type {THREE.Scene} */ scene) {
  const tubes = [0.34, 0.42, 0.5, 0.38, 0.3].map((len, i) => paint(new THREE.CylinderGeometry(0.018, 0.018, len, 6).translate(Math.cos(i * 1.2566) * 0.1, -0.12 - len / 2, Math.sin(i * 1.2566) * 0.1), 0xd8d2b8, i));
  const geo = merged([paint(new THREE.TorusGeometry(0.13, 0.014, 4, 10).rotateX(Math.PI / 2).translate(0, -0.1, 0), 0xb7a88b, 0), paint(new THREE.CylinderGeometry(0.012, 0.012, 0.1, 4).translate(0, -0.02, 0), 0xb7a88b, 0), ...tubes]);
  const mesh = mark(new THREE.Mesh(geo, painted()), 'chimes');
  mesh.position.set(L.CHIMES.x, L.CHIMES.y, L.CHIMES.z);
  scene.add(mesh);
  return { mesh };
}

/** The pennants: a pole and a small red triangle on each south post of each tower; the flags are one InstancedMesh that streams east in the wind. */
export function createPennants(/** @type {THREE.Scene} */ scene) {
  const poles = mark(new THREE.Mesh(merged(L.PENNANTS.map((p) => paint(place(new THREE.CylinderGeometry(0.025, 0.03, 1.1, 5), p.x, p.y + 0.55, p.z), 0x6a4a34, 0))), painted()), 'poles');
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0.18, 0, 0, -0.14, 0, 0.8, 0.02, 0]), 3));
  tri.computeVertexNormals();
  const flags = mark(new THREE.InstancedMesh(tri, new THREE.MeshBasicMaterial({ color: 0xa84a3c, side: THREE.DoubleSide }), L.PENNANTS.length), 'pennants');
  scene.add(poles, flags);
  return {
    poles, flags,
    /** @param {number} gust 0..1 @param {number} t @param {boolean} still */
    set(gust, t, still) {
      L.PENNANTS.forEach((p, i) => {
        const yaw = still ? 0 : -0.25 * gust + Math.sin(t * 4.1 + i * 1.7) * 0.18 * (0.3 + gust);
        flags.setMatrixAt(i, _m.compose(_p.set(p.x, p.y + 0.95, p.z), _q.setFromEuler(_e.set(0, yaw, still ? 0 : -0.1 * gust)), _s.set(1 - 0.15 * (still ? 0 : gust), 1, 1)));
      });
      flags.instanceMatrix.needsUpdate = true;
    },
  };
}

