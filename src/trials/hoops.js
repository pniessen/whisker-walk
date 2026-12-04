// A TRIAL'S THINGS IN THE WORLD (docs/superpowers/specs/2026-12-03-skill-trials-design.md §3.3, §3.4, §6.3, §6.4): the
// route's hoops, with the race's look, and the soft glowing 🏹 marker at the course's start. The runner (runner.js) makes
// them; everything here is its own geometry and material, taken out of the scene and freed by dispose() (idempotent; safe
// after the walk's own sweep has freed them already: three's dispose() only says so to the renderer).
//
// THE HOOPS reuse src/race.js's candy hoop (its geometry helpers, RING_LOOK and NEAR_FADE; not forked): the next hoop thick
// and candy-striped, the ones after it thin and pale, the passed ones faint. A course hoop's centre is already its surface
// plus race.js RING_Y (coursekit.js HOOP_LIFT), so it sits where a race ring would. The race's rings stand in the XY plane
// and are never turned, because a race is run on the flat in every direction; a course hoop is flown through along its
// route, so each is turned to face along the move that reaches it (from the hoop before it, or from the start), and she
// goes through it, not past its edge. A hoop near the camera fades out of the way, as a race ring does.
//
// THE MARKER: a glowing ring on the ground at the start, a soft disc inside it and, where there is a page to draw on, a 🏹
// floating over it (one small canvas). Bright while the trial is ready, dimmer once the skill is held (a replay, spec §6.3),
// hidden while an attempt runs and when there is nothing to offer. It breathes and bobs, gently; under reduced motion it
// holds still.

/** @typedef {import('../types/trials.js').Course} Course */
/** @typedef {import('../types/trials.js').TrialVec3} TrialVec3 */

import * as THREE from 'three';
import { candyHoopGeometry, thinHoopGeometry, RING_LOOK, RING_RADIUS, NEAR_FADE } from '../race.js';
import { litMaterial } from '../render/materials.js';

const GLOW = 0xffd98a; // the cards' accent (card.js)
export const MARKER_R = 0.8; // m: the glowing ring's outer radius (the offer's radius is the runner's, MARKER_REACH)
const MARKER_LOOK = Object.freeze({ ready: 0.75, replay: 0.32 }); // the ring's opacity; the disc and the 🏹 follow it
const BOB = 0.08; // m
const MARKER_LIFT = 0.04; // m: the ring and disc over the start's surface (the group sits on it), under the hoops
const ARROW_Y = 1.3; // m over the start

/** @typedef {'current' | 'upcoming' | 'passed'} HoopState */

/**
 * The route's hoops, in the scene until dispose().
 * @param {THREE.Object3D} scene
 * @param {Course} course
 */
export function createHoops(scene, course) {
  const group = new THREE.Group();
  group.name = 'trialHoops';
  const thick = candyHoopGeometry();
  const thin = thinHoopGeometry();
  let px = course.start.x, pz = course.start.z;
  const rings = course.hoops.map((h) => {
    const mat = litMaterial(0xffffff, { vertexColors: true, transparent: true, emissive: 0x000000 });
    const mesh = /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>} */ (new THREE.Mesh(thin, mat));
    mesh.position.set(h.x, h.y, h.z);
    const dx = h.x - px, dz = h.z - pz;
    // the hole (the torus's local z) along the move: rotation.y = atan2(dx, dz) turns local +z to (dx, dz)
    if (Math.hypot(dx, dz) > 1e-6) mesh.rotation.y = Math.atan2(dx, dz);
    px = h.x;
    pz = h.z;
    mesh.castShadow = false;
    mesh.userData.noCast = true;
    group.add(mesh);
    return { mesh, mat, stateOpacity: 1, fade: 1 };
  });
  scene.add(group);
  let gone = false;

  /** @param {(typeof rings)[number]} r @param {HoopState} state */
  function paint(r, state) {
    const look = RING_LOOK[state];
    r.mesh.geometry = state === 'current' ? thick : thin;
    r.mat.color.setHex(look.color);
    r.mat.emissive.setHex(look.emissive);
    r.stateOpacity = look.opacity;
    r.mat.opacity = look.opacity * r.fade;
  }

  return {
    group,
    /** Each hoop's look for the next hoop to pass (`next` = the number passed). @param {number} next */
    paint(next) {
      rings.forEach((r, i) => paint(r, i < next ? 'passed' : i === next ? 'current' : 'upcoming'));
    },
    /** A hoop near the camera fades out of the way (race.js NEAR_FADE). @param {{ position: TrialVec3 } | null | undefined} camera */
    fade(camera) {
      if (!camera || gone) return;
      const cp = camera.position;
      for (const r of rings) {
        const p = r.mesh.position, a = r.mesh.rotation.y;
        const wx = cp.x - p.x, qy = cp.y - p.y, wz = cp.z - p.z;
        // the camera in the hoop's own frame (its hole along local z)
        const qx = Math.cos(a) * wx - Math.sin(a) * wz, qz = Math.sin(a) * wx + Math.cos(a) * wz;
        const d = Math.min(Math.hypot(qx, qy, qz), Math.hypot(Math.hypot(qx, qy) - RING_RADIUS, qz));
        const k = Math.min(1, Math.max(0, (d - NEAR_FADE.end) / (NEAR_FADE.start - NEAR_FADE.end)));
        r.fade = NEAR_FADE.min + (1 - NEAR_FADE.min) * k;
        r.mat.opacity = r.stateOpacity * r.fade;
      }
    },
    dispose() {
      if (gone) return;
      gone = true;
      scene.remove(group);
      thick.dispose();
      thin.dispose();
      for (const r of rings) r.mat.dispose();
    },
  };
}

/**
 * The 🏹 drawn on a small canvas, or null where there is no page to draw on (a test).
 * @param {Document | undefined} doc
 * @returns {THREE.CanvasTexture | null}
 */
function arrowTexture(doc) {
  const canvas = /** @type {HTMLCanvasElement | null} */ (doc?.createElement?.('canvas') ?? null);
  const ctx = canvas?.getContext?.('2d');
  if (!canvas || !ctx) return null;
  canvas.width = 128;
  canvas.height = 128;
  ctx.font = '96px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🏹', 64, 70);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * The start marker (see the top of this file), in the scene until dispose().
 * @param {THREE.Object3D} scene
 * @param {TrialVec3} start
 * @param {{ reducedMotion?: boolean, doc?: Document }} [opts]
 */
export function createStartMarker(scene, start, { reducedMotion = false, doc } = {}) {
  const group = new THREE.Group();
  group.name = 'trialMarker';
  group.visible = false; // hidden until setMode says ready or a replay
  group.position.set(start.x, start.y, start.z);
  const ringGeo = new THREE.RingGeometry(MARKER_R - 0.16, MARKER_R, 32);
  const discGeo = new THREE.CircleGeometry(MARKER_R - 0.16, 24);
  const glow = { color: GLOW, transparent: true, depthWrite: false, side: THREE.DoubleSide };
  const ringMat = new THREE.MeshBasicMaterial(glow);
  const discMat = new THREE.MeshBasicMaterial(glow);
  const ring = new THREE.Mesh(ringGeo, ringMat);
  const disc = new THREE.Mesh(discGeo, discMat);
  for (const m of [ring, disc]) {
    m.rotation.x = -Math.PI / 2;
    m.position.y = MARKER_LIFT;
    m.castShadow = false;
    m.userData.noCast = true;
    m.renderOrder = -1;
    group.add(m);
  }
  const tex = arrowTexture(doc);
  const arrowMat = tex ? new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }) : null;
  const arrow = arrowMat ? new THREE.Sprite(arrowMat) : null;
  if (arrow) {
    arrow.scale.set(0.6, 0.6, 0.6);
    arrow.position.y = ARROW_Y;
    group.add(arrow);
  }
  scene.add(group);
  /** @type {'ready' | 'replay' | null} */
  let mode = null;
  let gone = false;

  /** @param {number} t */
  function look(t) {
    if (!mode) return;
    const base = MARKER_LOOK[mode];
    const breathe = reducedMotion ? 1 : 0.85 + 0.15 * Math.sin(t * 2.4);
    ringMat.opacity = base * breathe;
    discMat.opacity = base * 0.3 * breathe;
    if (arrowMat) arrowMat.opacity = Math.min(1, base * 1.25);
    if (arrow) arrow.position.y = ARROW_Y + (reducedMotion ? 0 : BOB * Math.sin(t * 1.7));
  }

  return {
    group,
    get mode() { return mode; },
    /** Ready, a replay (dimmer), or hidden (null). @param {'ready' | 'replay' | null} m */
    setMode(m) {
      if (m === mode || gone) return;
      mode = m;
      group.visible = !!m;
      look(0);
    },
    /** @param {number} t the walk's clock */
    update(t) {
      if (!gone) look(t);
    },
    dispose() {
      if (gone) return;
      gone = true;
      scene.remove(group);
      for (const g of [ringGeo, discGeo]) g.dispose();
      for (const m of [ringMat, discMat, arrowMat]) m?.dispose();
      tex?.dispose();
    },
  };
}
