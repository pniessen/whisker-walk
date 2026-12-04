// The magpie: a bird of a few set flights, bigger than life so it reads on a phone. Black with a white belly and shoulders
// and a long blue-green tail. It flies in a straight line with a hop of height, and otherwise sits, preens, lifts its head,
// looks or chatters. group.userData.pose says what it is doing.
// A look is read from across the roofs: it stands tall, holds its wings up and a bright mark flashes over its head.
import * as THREE from 'three';
import { shape, mesh } from './things.js';

/** @typedef {{ x: number, y: number, z: number }} At */

const NECK_Y = 0.26, WING_Y = 0.23, MARK_Y = 0.42; // on the bird, whose group stands on its feet
const BLACK = 0x17171c, WHITE = 0xf4f2ea, SHEEN = 0x1f5a63, BEAK = 0x4a4a52;

const ball = (/** @type {number} */ r) => new THREE.SphereGeometry(r, 8, 5);
const box = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => new THREE.BoxGeometry(x, y, z);

export function createMagpie() {
  const group = new THREE.Group(); // it faces -z, its feet at y 0
  group.add(mesh([
    shape(ball(0.13).scale(0.9, 0.95, 1.5), BLACK, 0, 0.19, 0), shape(ball(0.11).scale(0.95, 0.8, 1.2), WHITE, 0, 0.155, -0.025),
    shape(box(0.09, 0.025, 0.42).translate(0, 0, 0.21), SHEEN, 0, 0.23, 0.14, -0.25),
    ...[-1, 1].map((sx) => shape(box(0.015, 0.09, 0.015), BLACK, sx * 0.045, 0.045, 0)),
  ]));
  const neck = mesh([
    shape(ball(0.085), BLACK, 0, 0.06, -0.04), shape(new THREE.ConeGeometry(0.028, 0.12, 5), BEAK, 0, 0.05, -0.16, -Math.PI / 2),
    ...[-1, 1].map((sx) => shape(ball(0.014), WHITE, sx * 0.065, 0.085, -0.07)),
  ]);
  neck.position.set(0, NECK_Y, -0.13);
  group.add(neck);
  const wings = [-1, 1].map((sx) => {
    const w = mesh([shape(box(0.3, 0.015, 0.17), BLACK, sx * 0.15, 0, 0), shape(box(0.15, 0.019, 0.08), WHITE, sx * 0.1, 0, -0.03)]);
    w.position.set(sx * 0.1, WING_Y, 0);
    group.add(w);
    return w;
  });
  // the watching mark: three bright strokes over its head, big enough to see from the far side of the roof
  const mark = mesh([[-1, 0.19], [0, 0.26], [1, 0.19]].map(([sx, y]) => shape(box(0.06, sx ? 0.2 : 0.27, 0.06), 0xfff2b0, sx * 0.17, y, 0, 0, 0, -sx * 0.55)), 0xffe060);
  mark.name = 'magpie:mark';
  mark.position.set(0, MARK_Y, -0.1);
  mark.visible = false;
  group.add(mark);
  group.scale.setScalar(1.35);
  group.userData.pose = 'sit';

  let t = 0, flap = 0;
  let flight = /** @type {{ from: At, to: At, t: number, secs: number, lift: number } | null} */ (null);
  const face = (/** @type {At} */ to) => {
    const dx = to.x - group.position.x, dz = to.z - group.position.z;
    if (Math.hypot(dx, dz) > 0.05) group.rotation.y = Math.atan2(-dx, -dz);
  };

  return {
    group,
    get flying() { return !!flight; },
    place(/** @type {At} */ p) { flight = null; group.position.set(p.x, p.y, p.z); },
    fly(/** @type {At} */ to, /** @type {number} */ secs, lift = 1.6) {
      face(to);
      flight = { from: { x: group.position.x, y: group.position.y, z: group.position.z }, to: { x: to.x, y: to.y, z: to.z }, t: 0, secs, lift };
    },
    face,
    flap() { flap = 0.8; },
    /** @param {number} dt @param {'sit' | 'preen' | 'rise' | 'look' | 'chatter' | 'alarm'} rest what it does when it is not flying */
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
      const beat = flight || flap > 0 ? (reducedMotion ? 0.35 : Math.sin(t * 17) * 0.9) : null;
      const up = mode === 'look' ? 1 : mode === 'alarm' ? 0.8 : mode === 'rise' ? 0.35 : 0; // how far the wings are held up
      wings.forEach((w, i) => {
        const sx = i ? 1 : -1;
        // (held up, the wing is stood on edge first, so its whole face shows from the side she sneaks on)
        if (beat !== null) w.rotation.set(0, 0, sx * beat, 'XYZ');
        else if (up) w.rotation.set(1.2 * up, 0, sx * 0.75 * up, 'ZYX');
        else w.rotation.set(0, -sx * 1.35, -sx * 0.25, 'XYZ');
        w.scale.x = beat !== null ? 1 : up ? 0.9 + 0.5 * up : 0.7;
      });
      mark.visible = mode === 'look' || mode === 'alarm';
      mark.scale.setScalar(reducedMotion ? 1 : 1 + 0.2 * Math.sin(t * 12));
      // head: down in the feathers, half way up, up and about, or bobbing as it chatters
      neck.rotation.x = mode === 'preen' ? -1.5 : mode === 'rise' ? -0.55 : mode === 'look' ? 0.35 : (mode === 'chatter' || mode === 'alarm') && !reducedMotion ? Math.sin(t * 22) * 0.3 : 0;
      neck.rotation.y = mode === 'preen' ? 0.9 : 0;
      neck.position.y = mode === 'look' ? 0.38 : mode === 'preen' ? 0.22 : NECK_Y;
    },
  };
}
