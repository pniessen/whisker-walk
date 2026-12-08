// The blackbirds, drawn: the cock (black, orange beak and eye-ring), the hen (brown), a fledgling (speckled, short tail, a yellow
// gape). Bigger than life (1.4) so they read on a phone. A bird is a body mesh and two wings, with a few set poses; it faces -z with
// its feet at y 0. Flight is a straight hop with a lift. No dice, no clock: the caller drives it.
import * as THREE from 'three';
import { shape, mesh } from '../roofs/things.js';

/** @typedef {{ x: number, y: number, z: number }} At */
/** @typedef {'perch' | 'sing' | 'hop' | 'alarm' | 'peck' | 'puff'} Rest */

const LOOKS = Object.freeze({
  cock: { body: 0x16161b, belly: 0x1e1e25, beak: 0xf2a020, eye: 0xf2a020, tail: 0.24, scale: 1.4 },
  hen: { body: 0x6a4a34, belly: 0x8a6a50, beak: 0x7a5a30, eye: 0x2a1a10, tail: 0.22, scale: 1.4 },
  fledge: { body: 0x8a6a48, belly: 0xb09070, beak: 0xe8b830, eye: 0x2a1a10, tail: 0.1, scale: 1.5 },
});
const ball = (/** @type {number} */ r) => new THREE.SphereGeometry(r, 7, 5);
const box = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => new THREE.BoxGeometry(x, y, z);

/** @param {'cock' | 'hen' | 'fledge'} kind */
export function createBird(kind) {
  const L = LOOKS[kind];
  const group = new THREE.Group();
  group.add(mesh([
    shape(ball(0.1).scale(0.9, 0.9, 1.45), L.body, 0, 0.17, 0), shape(ball(0.085).scale(0.85, 0.7, 1.3), L.belly, 0, 0.14, -0.02),
    shape(box(0.08, 0.02, L.tail).translate(0, 0, L.tail / 2), L.body, 0, 0.2, 0.12, -0.3),
    ...[-1, 1].map((sx) => shape(box(0.012, 0.09, 0.012), 0x4a3a2a, sx * 0.035, 0.045, 0)),
  ]));
  const head = mesh([
    shape(ball(0.065), L.body, 0, 0, 0), shape(new THREE.ConeGeometry(0.026, 0.085, 4), L.beak, 0, -0.005, -0.09, -Math.PI / 2),
    ...[-1, 1].map((sx) => shape(ball(0.014), L.eye, sx * 0.052, 0.012, -0.03)),
  ]);
  head.position.set(0, 0.24, -0.13);
  group.add(head);
  const wings = [-1, 1].map((sx) => {
    const w = mesh([shape(box(0.2, 0.014, 0.15).translate(sx * 0.1, 0, 0), L.body, 0, 0, 0)]);
    w.position.set(sx * 0.08, 0.2, 0);
    group.add(w);
    return w;
  });
  group.scale.setScalar(L.scale);
  group.userData.pose = 'perch';

  let t = 0, flap = 0;
  let flight = /** @type {{ from: At, to: At, t: number, secs: number, lift: number } | null} */ (null);
  const face = (/** @type {{ x: number, z: number }} */ to) => {
    const dx = to.x - group.position.x, dz = to.z - group.position.z;
    if (Math.hypot(dx, dz) > 0.05) group.rotation.y = Math.atan2(-dx, -dz);
  };
  return {
    group, kind,
    get flying() { return !!flight; },
    place(/** @type {At} */ p) { flight = null; group.position.set(p.x, p.y, p.z); },
    fly(/** @type {At} */ to, /** @type {number} */ secs, lift = 1) {
      face(to);
      flight = { from: { x: group.position.x, y: group.position.y, z: group.position.z }, to: { x: to.x, y: to.y, z: to.z }, t: 0, secs, lift };
    },
    face,
    flap() { flap = 0.6; },
    /** @param {number} dt @param {Rest} rest what it does when it is not flying @param {boolean} reducedMotion */
    update(dt, rest, reducedMotion = false) {
      t += dt;
      flap = Math.max(0, flap - dt);
      if (flight) {
        flight.t += dt;
        const u = Math.min(1, flight.t / flight.secs), e = u * u * (3 - 2 * u), { from, to } = flight;
        group.position.set(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e + Math.sin(Math.PI * u) * flight.lift, from.z + (to.z - from.z) * e);
        if (u >= 1) flight = null;
      }
      const mode = flight ? 'fly' : rest;
      group.userData.pose = mode;
      const beat = flight || flap > 0 ? (reducedMotion ? 0.4 : Math.sin(t * 22) * 0.9) : null;
      wings.forEach((w, i) => {
        const sx = i ? 1 : -1;
        if (beat !== null) w.rotation.set(0, 0, sx * beat);
        else if (mode === 'alarm' || mode === 'puff') w.rotation.set(0, 0, sx * 0.55);
        else w.rotation.set(0, 0, -sx * 0.25);
      });
      const bob = reducedMotion ? 0 : Math.sin(t * (mode === 'sing' ? 9 : 5));
      head.rotation.x = mode === 'sing' ? -0.6 - 0.12 * bob : mode === 'peck' ? 0.5 + 0.5 * bob : mode === 'alarm' ? 0.2 * bob : 0;
      group.scale.setScalar(LOOKS[kind].scale * (mode === 'puff' ? 1.35 : 1));
    },
  };
}

/** The nest in the oak's limb: a floor, three layers of twigs that grow it, a soft lining, and what is in it. */
export function createNest() {
  const group = new THREE.Group();
  const TWIG = 0x6b4a2c, MOSS = 0x7a8a4a, LINING = 0xb09a70;
  const floor = mesh([shape(new THREE.CircleGeometry(0.3, 11), 0x4a321e, 0, 0.05, 0, -Math.PI / 2), shape(box(0.9, 0.05, 0.05), TWIG, 0.1, 0.0, 0.2, 0, 0.5)]);
  const layers = [0, 1, 2].map((k) => {
    const parts = [];
    for (let i = k; i < 9; i += 3) parts.push(shape(box(0.46, 0.03, 0.03), TWIG, Math.cos(i * 0.7) * 0.3, 0.1 + k * 0.035, Math.sin(i * 0.7) * 0.3, 0.15 * (i % 2), -i * 0.7 + 0.5, 0.2 - 0.08 * (i % 3)));
    if (k === 2) parts.push(shape(new THREE.TorusGeometry(0.32, 0.06, 4, 11), TWIG, 0, 0.16, 0, Math.PI / 2));
    return mesh(parts);
  });
  const lining = mesh([shape(new THREE.CircleGeometry(0.24, 10), LINING, 0, 0.14, 0, -Math.PI / 2), shape(ball(0.07).scale(1.6, 0.4, 1.2), MOSS, 0.12, 0.13, 0.1)]);
  group.add(floor, ...layers, lining);
  const eggs = mesh([-1, 0, 1].map((k) => shape(ball(0.065).scale(0.8, 1, 0.8), 0x8fd0e0, k * 0.11, 0.2, k === 0 ? 0.05 : -0.05)));
  group.add(eggs);
  // four chicks: pink-grey heads with a very wide orange gape that opens when a parent (or she) comes near
  const chicks = [0, 1, 2, 3].map((i) => {
    const c = mesh([shape(ball(0.065), 0xc79a7a), shape(new THREE.ConeGeometry(0.06, 0.1, 5), 0xf0a830, 0, 0.09, -0.01), shape(ball(0.012), 0x2a1a10, 0.04, 0.02, -0.05)]);
    c.position.set(Math.cos(i * 1.6) * 0.14, 0.2, Math.sin(i * 1.6) * 0.12);
    group.add(c);
    return c;
  });
  return {
    group, floor, layers, lining, eggs, chicks,
    /** @param {{ half: boolean, whole: boolean, eggs: boolean, chicks: boolean, grown: number }} look */
    sync(look) {
      const some = look.half || look.whole;
      group.visible = some;
      floor.visible = some;
      layers.forEach((l, i) => { l.visible = look.whole || i < look.grown; });
      lining.visible = look.whole;
      eggs.visible = look.eggs;
      chicks.forEach((c) => { c.visible = look.chicks; });
    },
    /** @param {number} open 0..1 how wide the beaks gape */
    gape(open) { chicks.forEach((c, i) => { c.scale.set(1, 1 + 0.5 * open, 1); c.position.y = 0.2 + 0.05 * open * (i % 2 ? 1 : 0.6); }); },
  };
}

// small things, each one mesh
export const twig = () => mesh([shape(box(0.4, 0.025, 0.025), 0x6b4a2c, 0, 0.02, 0, 0, 0.5, 0.05), shape(box(0.22, 0.02, 0.02), 0x7a5a38, 0.06, 0.03, 0.05, 0, -0.6, 0)]);
export const wool = () => mesh([[0, 0, 0, 0.1], [0.08, 0.05, 0.03, 0.08], [-0.07, 0.04, -0.02, 0.085]].map(([x, y, z, r]) => shape(ball(r), 0xf0ead8, x, 0.08 + y, z)));
export const moss = () => mesh([[0, 0, 0, 0.12], [0.1, 0, 0.04, 0.09], [-0.09, 0, -0.03, 0.08]].map(([x, y, z, r]) => shape(ball(r).scale(1, 0.5, 1), 0x5e9a3c, x, 0.05 + y, z)));
export const grey = () => mesh([shape(ball(0.1).scale(0.35, 0.1, 1.5), 0xb8c4d4, 0, 0.04, 0, 0, 0.3, 0), shape(box(0.012, 0.012, 0.34), 0x8a8e96, 0, 0.045, 0, 0, 0.3, 0)]);
/** the cock's black feather with a gold edge, a little bigger than life: the prize */
export const blackFeather = () => mesh([shape(ball(0.09).scale(0.3, 0.07, 1.6), 0x24242c, 0, 0.05, 0), shape(ball(0.09).scale(0.12, 0.075, 1.62), 0xd9a63a, 0.036, 0.052, 0), shape(box(0.012, 0.012, 0.3), 0x4a3a28, 0, 0.06, 0.08)], 0x1a1408);
export const egg = () => mesh([shape(ball(0.09).scale(0.8, 1, 0.8), 0x8fd0e0, 0, 0.09, 0)]);
export const glint = () => {
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0).scale(0.7, 1.4, 0.7), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.9, depthWrite: false }));
  m.userData.noCast = true;
  m.visible = false;
  return m;
};
export const magpieIcon = () => mesh([shape(ball(0.12).scale(1, 0.9, 1.3), 0x17171c, 0, 0.12, 0), shape(ball(0.09).scale(1, 0.8, 1.1), 0xf4f2ea, 0, 0.09, -0.02), shape(box(0.06, 0.02, 0.3), 0x1f5a63, 0, 0.16, 0.22)]);
