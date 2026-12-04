// THE LIGHTHOUSE TRIAL'S PROPS (docs/superpowers/specs/2026-12-03-skill-trials-design.md §3.4; the plan's Task 7). They
// exist only while a trial runs (hazards.js makes and disposes them) and are scenery: no colliders, no change to any
// Lighthouse world file. The tower's numbers are Lighthouse Point's plan's (src/world/lighthouseplan.js TOWER,
// GALLERY_Y, GALLERY_RAIL), copied so the lazy trial chunk does not pull in the plan; test/trials.hazards.test.js holds
// them equal.
//   wave:  a swell on the Pinnacle's seaward (west) side, rising from the sea. Tell: it rises up the stack's side and
//          spray hangs over it; active: it breaks over the top (the swell tops the stack and foam sweeps the top).
//          A hit washes her out to sea (LIGHTHOUSE_SEAWARD).
//   wind:  a pennant on a post at the railing walk's middle and gust streaks just outside the rail, round the walk.
//          Tell: the pennant flaps up and the streaks show and start to run; active: the pennant stands out and the
//          streaks race along the walk. A hit blows her outward from the tower (onto the plateau, not the gallery).
//   gulls: three gulls on the Pinnacle's top (propkit.js createFlock): they bob in the tell and burst up.
// Lighthouse Point's own gulls (lighthouselife.js) wheel and scatter on their own, so the trial brings its own.
// Reduced motion: every motion at AMP_REDUCED of its size (spec §5: shortened, not removed).

import * as THREE from 'three';
import { createPropKit, createFlock, smooth, AMP_REDUCED } from './propkit.js';

/** @typedef {import('../types/trials.js').HazardSpec} HazardSpec */
/** @typedef {import('../types/trialhazards.js').HazardProp} HazardProp */
/** @typedef {import('../types/trialhazards.js').HazardPropSet} HazardPropSet */
/** @typedef {import('../types/trialhazards.js').HazardPropOpts} HazardPropOpts */
/** @typedef {import('./propkit.js').PropKit} PropKit */

export const TOWER = Object.freeze({ x: -22, z: -20 }); // lighthouseplan.js TOWER's centre
export const RAIL = Object.freeze({ r: 4.3, from: 108, to: 228, y: 13.5 }); // GALLERY_RAIL's circle and arc, at GALLERY_Y
export const LIGHTHOUSE_SEAWARD = Object.freeze({ x: -1, z: 0 }); // west of the Pinnacle is the open sea
const SEA_Y = 0; // the swell rises from here
const STREAKS = 6;

/** @param {PropKit} kit @param {THREE.Object3D} scene @param {HazardSpec} h @param {number} amp @returns {HazardProp} */
function wave(kit, scene, h, amp) {
  const root = kit.root(scene, h.at.x, SEA_Y, h.at.z);
  const rise = h.at.y - SEA_Y; // the stack's height over the sea
  const foamM = kit.mat(0xf2f7fa, { transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  // the swell: a half-round wall on the west side, 2 m out, its top at `top`
  const tall = rise + 2;
  const swellG = kit.geo(new THREE.CylinderGeometry(2, 2.2, tall, 12, 1, true, Math.PI, Math.PI));
  swellG.translate(0, -tall / 2, 0);
  const swell = kit.mesh(swellG, kit.mat(0x4f8fa8, { transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
  // the foam that sweeps the top as it breaks
  const capG = kit.geo(new THREE.CircleGeometry(1.7, 12));
  capG.rotateX(-Math.PI / 2);
  const cap = kit.mesh(capG, foamM, 0, rise + 0.05, 0);
  // the spray hanging over the swell in the tell
  const dropG = kit.geo(new THREE.IcosahedronGeometry(0.22, 0));
  const drops = [[-1.9, -0.4], [-1.6, 0.9], [-1.4, -1.2], [-2.0, 0.3]].map(([x, z]) => {
    const d = kit.mesh(dropG, foamM, x, 0, z);
    root.add(d);
    return d;
  });
  root.add(swell, cap);
  return {
    root,
    pose(p) {
      // the swell's top over the sea: 0.4 m at rest; up the stack's side in the tell; over the top in the break
      let lift = 0, foam = 0, spray = 0;
      if (p.phase === 'tell') { lift = (rise - 0.8) * smooth(p.u); spray = smooth(p.u * 2); }
      else if (p.phase === 'active') { lift = rise - 0.8 + 2 * Math.sin(Math.PI * Math.min(p.u * 1.5, 1)); foam = Math.sin(Math.PI * p.u); spray = 1 - p.u; }
      const top = 0.4 + lift * amp;
      swell.position.y = top;
      cap.visible = foam > 0;
      cap.scale.setScalar(0.3 + 0.7 * foam);
      cap.position.y = rise + 0.05 + 0.3 * foam * amp;
      drops.forEach((d, i) => {
        d.visible = spray > 0;
        d.position.y = top + (0.3 + 0.25 * i) * spray * amp;
      });
    },
    knock(_cat, out) { out.x = LIGHTHOUSE_SEAWARD.x; out.z = LIGHTHOUSE_SEAWARD.z; return out; },
  };
}

/** @param {PropKit} kit @param {THREE.Object3D} scene @param {HazardSpec} _h @param {number} amp @returns {HazardProp} */
function wind(kit, scene, _h, amp) {
  const root = kit.root(scene, TOWER.x, RAIL.y, TOWER.z);
  const mid = (RAIL.from + RAIL.to) / 2;
  const deg = (/** @type {number} */ d) => (d * Math.PI) / 180;
  // the pennant on a post just outside the rail at the walk's middle
  const post = new THREE.Group();
  post.position.set((RAIL.r + 0.35) * Math.cos(deg(mid)), 0, (RAIL.r + 0.35) * Math.sin(deg(mid)));
  post.add(kit.mesh(kit.geo(new THREE.CylinderGeometry(0.025, 0.03, 1.8, 5)), kit.mat(0x6b6f75), 0, 0.9, 0));
  const flagG = kit.geo(new THREE.ConeGeometry(0.16, 0.7, 3));
  flagG.rotateZ(-Math.PI / 2);
  flagG.translate(0.35, 0, 0);
  const flag = kit.mesh(flagG, kit.mat(0xd2483d, { side: THREE.DoubleSide }), 0, 1.65, 0);
  flag.rotation.z = -1.2; // hanging down the post
  post.add(flag);
  // the gust streaks, round the walk just outside the rail
  const streakM = kit.mat(0xffffff, { transparent: true, opacity: 0.55, depthWrite: false });
  const streakG = kit.geo(new THREE.BoxGeometry(0.03, 0.03, 1.1));
  const streaks = Array.from({ length: STREAKS }, (_, i) => {
    const s = kit.mesh(streakG, streakM);
    s.userData.a = RAIL.from + ((RAIL.to - RAIL.from) * (i + 0.5)) / STREAKS;
    s.userData.y = 0.7 + 0.35 * (i % 3);
    root.add(s);
    return s;
  });
  root.add(post);
  const placeStreaks = (/** @type {number} */ run, /** @type {boolean} */ show) => {
    for (const s of streaks) {
      const a = deg(s.userData.a + run);
      const r = RAIL.r + 0.6;
      s.visible = show;
      s.position.set(r * Math.cos(a), s.userData.y, r * Math.sin(a));
      s.rotation.y = -a; // along the walk
    }
  };
  return {
    root,
    pose(p) {
      let up = 0, run = 0;
      if (p.phase === 'tell') { up = 0.5 * smooth(p.u * 2) + 0.12 * Math.sin(p.t * 14); run = 6 * p.u; }
      else if (p.phase === 'active') { up = 1.1 + 0.1 * Math.sin(p.t * 22); run = 6 + 20 * p.u; }
      flag.rotation.z = -1.2 + up * amp;
      flag.rotation.y = 0.3 * up * amp;
      placeStreaks(run * amp, p.phase !== 'idle');
    },
    knock(cat, out) {
      const dx = cat.x - TOWER.x, dz = cat.z - TOWER.z, d = Math.hypot(dx, dz);
      if (d > 1e-6) { out.x = dx / d; out.z = dz / d; }
      return out;
    },
  };
}

/** @param {PropKit} kit @param {THREE.Object3D} scene @param {HazardSpec} h @param {number} amp @returns {HazardProp} */
function gulls(kit, scene, h, amp) {
  const root = kit.root(scene, h.at.x, h.at.y, h.at.z);
  const flock = createFlock(kit, root, {
    body: 0xf2f2ee, wing: 0xa9b0b8, head: 0xf7f7f4, beak: 0xe8b23a, size: 1.4,
    spots: [[-0.35, 0, 1.2], [0.2, -0.3, -0.4], [0.25, 0.35, 2.6]],
  });
  return { root, pose: (p) => flock.pose(p, amp) };
}

/**
 * The Lighthouse course's props, by hazard id (a kind with no prop here draws nothing).
 * @param {THREE.Object3D} scene
 * @param {readonly HazardSpec[]} hazards
 * @param {HazardPropOpts} [opts]
 * @returns {HazardPropSet}
 */
export function createLighthouseProps(scene, hazards, { reducedMotion = false } = {}) {
  const kit = createPropKit();
  const amp = reducedMotion ? AMP_REDUCED : 1;
  /** @type {Map<string, HazardProp>} */
  const props = new Map();
  for (const h of hazards) {
    const make = h.kind === 'wave' ? wave : h.kind === 'wind' ? wind : h.kind === 'gulls' ? gulls : null;
    if (make) props.set(h.id, make(kit, scene, h, amp));
  }
  for (const p of props.values()) p.pose({ phase: 'idle', u: 0, t: 0, burst: -1 });
  return { props, dispose: () => { kit.dispose(); props.clear(); } };
}
