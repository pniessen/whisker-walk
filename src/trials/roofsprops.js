// THE ROOFTOPS TRIAL'S OWN PROPS (docs/superpowers/specs/2026-12-03-skill-trials-design.md §3.4; the plan's Task 7). They
// exist only while a trial runs (hazards.js makes and disposes them) and are scenery: no colliders, nothing in
// src/world/ changes. Placed from each hazard's own point (src/trials/longleap-roofs.js):
//   washing: a line on two poles on the extension roofs either side of its gap, 0.7 m behind the side returns' leaps
//            (z 18) and 1.6 m up, with a sheet and two shirts over the gap. Tell: a gust bellies them out toward the
//            leaps; active: they swing right out over the leaps' line and back. A hit knocks her the way they swing.
//   sleeper: a dozing cat on a small stone sill on the terrace's back wall, beside the climb up from out-10. The
//            hazard's point is 0.6 m over out-10's roof; the sill is drawn a little higher (1 m over that roof, under the
//            terrace's eave, 1.3 m east of the climb at x 17), so she never walks into it, as the Rooftops' own
//            sleepers sit out of her reach (roofsplan.js ROOFS_SLEEPERS). Tell: an ear flicks, then the head lifts;
//            active: head up, eyes open.
//   flock:   four pigeons on the landing (propkit.js createFlock): they bob and coo in the tell and burst up.
// The Rooftops' own wandering flock (roofsflock.js) is left alone: its birds move about, so the trial brings its own.
// Reduced motion: every motion at AMP_REDUCED of its size (spec §5: shortened, not removed).

import * as THREE from 'three';
import { createPropKit, createFlock, smooth, AMP_REDUCED } from './propkit.js';

/** @typedef {import('../types/trials.js').HazardSpec} HazardSpec */
/** @typedef {import('../types/trials.js').TrialVec3} TrialVec3 */
/** @typedef {import('../types/trialhazards.js').HazardProp} HazardProp */
/** @typedef {import('../types/trialhazards.js').HazardPose} HazardPose */
/** @typedef {import('../types/trialhazards.js').HazardPropSet} HazardPropSet */
/** @typedef {import('../types/trialhazards.js').HazardPropOpts} HazardPropOpts */
/** @typedef {import('./propkit.js').PropKit} PropKit */

/** The washing line for a washing hazard at `at` (over the middle of its gap, 1 m up): its two poles' x, its z and height. @param {TrialVec3} at */
export function washingLine(at) {
  return { x0: at.x - 1.35, x1: at.x + 1.35, z: at.z - 0.7, y: at.y + 0.6 };
}
/** The dozing cat's sill top for a sleeper at `at`. @param {TrialVec3} at */
export function sleeperSill(at) {
  return { x: at.x, y: at.y + 0.4, z: at.z };
}

/** @param {PropKit} kit @param {THREE.Object3D} scene @param {HazardSpec} h @param {number} amp @returns {HazardProp} */
function washing(kit, scene, h, amp) {
  const line = washingLine(h.at);
  const root = kit.root(scene, h.at.x, line.y, line.z);
  const poleG = kit.geo(new THREE.CylinderGeometry(0.03, 0.035, 1.6, 5));
  const wood = kit.mat(0x8a6a48);
  const half = (line.x1 - line.x0) / 2;
  for (const side of [-1, 1]) root.add(kit.mesh(poleG, wood, side * half, -0.8, 0));
  const cord = kit.mesh(kit.geo(new THREE.CylinderGeometry(0.008, 0.008, 2 * half, 4)), kit.mat(0xe8e4da), 0, 0, 0);
  cord.rotation.z = Math.PI / 2;
  root.add(cord);
  // the cloths hang from a pivot on the cord; rotation.x < 0 swings their hems toward +z (the leaps)
  const swing = new THREE.Group();
  root.add(swing);
  const cloth = (/** @type {number} */ w, /** @type {number} */ hgt, /** @type {number} */ x, /** @type {number} */ color) => {
    const g = kit.geo(new THREE.PlaneGeometry(w, hgt));
    g.translate(0, -hgt / 2, 0);
    swing.add(kit.mesh(g, kit.mat(color, { side: THREE.DoubleSide }), x, 0, 0));
  };
  cloth(0.7, 0.75, -0.25, 0xf4efe2); // a sheet over the gap's middle
  cloth(0.35, 0.4, -0.85, 0x7fa6c9); // a shirt
  cloth(0.35, 0.4, 0.4, 0xd98c7a); // another
  return {
    root,
    pose(p) {
      let a = 0;
      if (p.phase === 'tell') a = (0.35 * smooth(p.u / 0.6) + 0.06 * Math.sin(p.t * 15)) * amp; // bellying in the gust
      else if (p.phase === 'active') a = (0.35 + 0.85 * Math.sin(Math.PI * p.u)) * amp; // right out over the leaps
      swing.rotation.x = -a;
    },
    knock(_cat, out) { out.x = 0; out.z = 1; return out; },
  };
}

/** @param {PropKit} kit @param {THREE.Object3D} scene @param {HazardSpec} h @param {number} amp @returns {HazardProp} */
function sleeper(kit, scene, h, amp) {
  const sill = sleeperSill(h.at);
  const root = kit.root(scene, sill.x, sill.y, sill.z);
  root.add(kit.mesh(kit.geo(new THREE.BoxGeometry(0.9, 0.08, 0.34)), kit.mat(0xc9c0b0), 0, -0.04, 0.02));
  const fur = kit.mat(0x5b5f66), pale = kit.mat(0xd9d4c8), dark = kit.mat(0x202020);
  const body = kit.mesh(kit.geo(new THREE.SphereGeometry(0.13, 7, 5)), fur, 0.05, 0.1, 0.05);
  body.scale.set(1.8, 0.75, 0.95);
  const tail = kit.mesh(kit.geo(new THREE.CylinderGeometry(0.03, 0.025, 0.36, 5)), fur, 0.33, 0.04, 0.12);
  tail.rotation.z = Math.PI / 2;
  const head = new THREE.Group();
  head.position.set(-0.22, 0.1, 0.07);
  head.add(kit.mesh(kit.geo(new THREE.SphereGeometry(0.095, 7, 5)), fur, 0, 0, 0));
  head.add(kit.mesh(kit.geo(new THREE.SphereGeometry(0.045, 5, 4)), pale, -0.02, -0.03, 0.07));
  const earG = kit.geo(new THREE.ConeGeometry(0.035, 0.08, 4));
  const ears = [-1, 1].map((side) => {
    const e = kit.mesh(earG, fur, 0.01, 0.09, side * 0.05);
    head.add(e);
    return e;
  });
  const eyeG = kit.geo(new THREE.SphereGeometry(0.016, 5, 4));
  const eyes = [-0.03, 0.03].map((z) => {
    const e = kit.mesh(eyeG, dark, -0.07, 0.02, 0.06 + z);
    e.scale.y = 0.15; // shut
    head.add(e);
    return e;
  });
  root.add(body, tail, head);
  return {
    root,
    pose(p) {
      let flick = 0, lift = 0, open = 0;
      if (p.phase === 'tell') {
        flick = p.u < 0.35 ? Math.sin((p.u / 0.35) * Math.PI * 3) : 0; // an ear flicks...
        lift = smooth((p.u - 0.3) / 0.5); // ...then the head lifts
        open = 0.3 * lift;
      } else if (p.phase === 'active') {
        lift = 1;
        open = 1;
      }
      ears[1].rotation.x = 0.6 * flick * amp;
      head.position.y = 0.1 + 0.09 * lift * amp;
      head.rotation.z = -0.5 * lift * amp; // her chin comes up off her paws
      for (const e of eyes) e.scale.y = 0.15 + 0.85 * open;
      tail.rotation.y = 0.4 * lift * amp;
    },
  };
}

/** @param {PropKit} kit @param {THREE.Object3D} scene @param {HazardSpec} h @param {number} amp @returns {HazardProp} */
function pigeons(kit, scene, h, amp) {
  const root = kit.root(scene, h.at.x, h.at.y, h.at.z);
  const flock = createFlock(kit, root, {
    body: 0x8d93a0, wing: 0x6d7280, head: 0x5e6b78, beak: 0xd8b48a, size: 1,
    spots: [[-0.2, -0.15, 0.4], [0.15, -0.05, -0.6], [0.05, 0.25, 2.2], [0.35, 0.2, 1.4]],
  });
  return { root, pose: (p) => flock.pose(p, amp) };
}

/**
 * The Rooftops course's props, by hazard id (a kind with no prop here draws nothing).
 * @param {THREE.Object3D} scene
 * @param {readonly HazardSpec[]} hazards
 * @param {HazardPropOpts} [opts]
 * @returns {HazardPropSet}
 */
export function createRoofsProps(scene, hazards, { reducedMotion = false } = {}) {
  const kit = createPropKit();
  const amp = reducedMotion ? AMP_REDUCED : 1;
  /** @type {Map<string, HazardProp>} */
  const props = new Map();
  for (const h of hazards) {
    const make = h.kind === 'washing' ? washing : h.kind === 'sleeper' ? sleeper : h.kind === 'flock' ? pigeons : null;
    if (make) props.set(h.id, make(kit, scene, h, amp));
  }
  for (const p of props.values()) p.pose({ phase: 'idle', u: 0, t: 0, burst: -1 });
  return { props, dispose: () => { kit.dispose(); props.clear(); } };
}
