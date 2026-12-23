// The Star Observatory story's own pieces, drawn plain (primitives and one unlit material each; the host frees them when the walk ends): the lamp glows on the 24 stones, a sight stone, the three stars and the Moon in the
// sky, the chart table's glow and the owl's icon bubble (a lamp, a star or the Moon). Nothing here is gold: the cue's gold is the cue's own, so the story's lights are warm white, round and soft; no four-point star.
import * as THREE from 'three';
import { LAMP_STONES, CHART_TABLE } from '../../world/starobservatoryplan.js';

const basic = (/** @type {number} */ color, /** @type {number} */ opacity = 1, additive = false) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1 || additive, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false });
const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const LAMP = 0xffe9a8, WHITE = 0xe6ecff, INDIGO = 0x3a3f8f;

/** The lamp glows: one warm round pool on each of the 24 stones (an additive flat disc, never a real light), all at scale 0 until its stone wakes. `set(i, k)` raises one to k (0 to 1), `all(k)` is every one. */
export function lampGlows(/** @type {(x: number, z: number) => number} */ gy) {
  const mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.95, 20).rotateX(-Math.PI / 2), basic(LAMP, 0.85), LAMP_STONES.length);
  mark(mesh);
  mesh.name = 'starobservatory-story:lamps';
  mesh.frustumCulled = false;
  const m = new THREE.Object3D();
  const set = (/** @type {number} */ i, /** @type {number} */ k) => {
    const s = LAMP_STONES[i];
    m.position.set(s.x, gy(s.x, s.z) + 0.2, s.z);
    m.scale.setScalar(Math.max(0.0001, k));
    m.updateMatrix();
    mesh.setMatrixAt(i, m.matrix);
    mesh.instanceMatrix.needsUpdate = true;
  };
  for (let i = 0; i < LAMP_STONES.length; i++) set(i, 0);
  return { mesh, set };
}

/** The waiting beam: a thin, soft, tall column of warm light on the next unlit stone, so it is seen from the lamp before it (and from afar). `to(x, y, z)` stands it there; `show(false)` hides it. */
export function lampBeam() {
  const m = mark(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.5, 16, 12, 1, true).translate(0, 8, 0), basic(LAMP, 0.3, true)));
  m.name = 'starobservatory-story:beam';
  m.frustumCulled = false;
  m.visible = false;
  return { mesh: m, to: (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { m.position.set(x, y, z); m.visible = true; }, show: (/** @type {boolean} */ on) => { m.visible = on; } };
}

/** A sight stone: a low round plinth with a small glass lens on top and a soft ring on the ground. `show(on)`, and `glow(k)` brightens the ring (0 to 1). */
export function sightStone() {
  const g = new THREE.Group();
  g.name = 'starobservatory-story:sight';
  const stone = mark(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.5, 14).translate(0, 0.25, 0), new THREE.MeshBasicMaterial({ color: 0xaeb8e8 })));
  const lens = mark(new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 8).translate(0, 0.66, 0), basic(WHITE, 0.95)));
  const ring = mark(new THREE.Mesh(new THREE.RingGeometry(0.75, 1.1, 28).rotateX(-Math.PI / 2).translate(0, 0.06, 0), basic(WHITE, 0.6, true)));
  g.add(stone, lens, ring);
  return { group: g, glow: (/** @type {number} */ k) => { /** @type {THREE.MeshBasicMaterial} */ (ring.material).opacity = 0.35 + 0.5 * k; lens.scale.setScalar(1 + 0.3 * k); } };
}

/** A star in the sky: a round soft disc that faces the dome (a small dim one is waiting; `size(k)` brings it up to its full, bright size, 0 to 1). */
export function skyStar() {
  const g = new THREE.Group();
  g.name = 'starobservatory-story:star';
  const core = mark(new THREE.Mesh(new THREE.CircleGeometry(1, 24), basic(WHITE, 1)));
  const halo = mark(new THREE.Mesh(new THREE.CircleGeometry(2.4, 24), basic(WHITE, 0.28, true)));
  g.add(halo, core);
  return { group: g, size: (/** @type {number} */ k) => { core.scale.setScalar(1.1 + 1.5 * k); halo.scale.setScalar(0.7 + 0.8 * k); /** @type {THREE.MeshBasicMaterial} */ (halo.material).opacity = 0.16 + 0.3 * k; } };
}

/** The Moon: a big pale disc with a small round lamp at its edge that can blink (`blink(k)`, 0 to 1). It faces the dome. */
export function moon() {
  const g = new THREE.Group();
  g.name = 'starobservatory-story:moon';
  g.add(mark(new THREE.Mesh(new THREE.CircleGeometry(6.5, 36), basic(0xf4f0e2, 1))));
  for (const [x, y, r] of [[-2.2, 1.6, 1.3], [1.8, 2.4, 0.8], [-0.4, -2.6, 1.0]]) { const c = mark(new THREE.Mesh(new THREE.CircleGeometry(r, 16), basic(0xdcd6c6, 1))); c.position.set(x, y, 0.03); g.add(c); } // a few faint hollows, so it reads as the Moon
  const lamp = mark(new THREE.Mesh(new THREE.CircleGeometry(1.7, 20).translate(2.0, -1.2, 0.08), basic(0xff9f6a, 1)));
  g.add(lamp);
  return { group: g, blink: (/** @type {number} */ k) => { lamp.visible = k > 0.001; lamp.scale.setScalar(0.45 + 0.7 * k); } };
}

/** The chart table's glow: a soft round pool over the chart, up when the third star shines. `set(k)`. */
export function chartGlow() {
  const m = mark(new THREE.Mesh(new THREE.CircleGeometry(CHART_TABLE.r - 0.4, 28).rotateX(-Math.PI / 2), basic(WHITE, 0.4, true)));
  m.name = 'starobservatory-story:chart';
  return { mesh: m, set: (/** @type {number} */ k) => { m.visible = k > 0.001; m.scale.setScalar(0.4 + 0.6 * k); } };
}

/** The owl's icon bubble: a round white bubble with a small picture in indigo, a lamp, a star or the Moon. `icon(name)` picks the picture (null: no bubble). */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'starobservatory-story:bubble';
  g.add(mark(new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), basic(0xf4f6ff, 0.95))));
  const ink = basic(INDIGO, 1);
  const pic = /** @type {Record<string, THREE.Object3D>} */ ({});
  const lamp = new THREE.Group();
  lamp.add(mark(new THREE.Mesh(new THREE.CircleGeometry(0.42, 18), ink)));
  const foot = mark(new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.2).translate(0, -0.5, 0), ink)); lamp.add(foot);
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.28 : 0.7; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const starMesh = mark(new THREE.Mesh(new THREE.ShapeGeometry(star), ink));
  const crescent = new THREE.Shape();
  crescent.absarc(0, 0, 0.62, Math.PI * 0.35, Math.PI * 1.65, false);
  crescent.absarc(0.3, 0, 0.5, Math.PI * 1.55, Math.PI * 0.45, true);
  const moonMesh = mark(new THREE.Mesh(new THREE.ShapeGeometry(crescent), ink));
  Object.assign(pic, { lamp, star: starMesh, moon: moonMesh });
  for (const p of Object.values(pic)) { p.position.z = 0.02; p.visible = false; g.add(p); }
  g.visible = false;
  return { group: g, icon(/** @type {'lamp' | 'star' | 'moon' | null} */ name) { g.visible = !!name; for (const [k, p] of Object.entries(pic)) p.visible = k === name; } };
}
