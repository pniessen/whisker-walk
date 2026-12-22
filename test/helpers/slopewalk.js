import * as THREE from 'three';
import { animateCat } from '../../src/cat/animator.js';
import { buildCat } from '../../src/cat/model.js';
import { kittenProportions } from '../../src/kitten.js';
import { TILT_MAX } from '../../src/ground.js';

// A cat walked over a plane of a given slope through the real pose code, in the game's order (src/game/avatar.js): she is moved
// (heading, position), animateCat poses her, THEN her lean and height are set from the ground (applyWaterLook). The
// ground is the plane y = gx x + gz z: `up` rises along her nose (world -z at yaw 0), `side` rises toward her +x flank.
export const FPS = 60;
export const DT = 1 / FPS;

/** @param {boolean} [kit] @param {boolean} [off] with slope.js switched off */
export function makeCat(kit = false, off = false) {
  const cat = kit ? kittenProportions(buildCat('calico', undefined, { kitten: true })) : buildCat('tabby');
  if (off) cat.userData.slopeOff = true;
  return cat;
}

/** @param {number} up @param {number} side (rad) @param {boolean} [flat] a map with no ground at all (the walk's FLAT_GROUND); false: a hilly map's level patch */
export function planeGround(up, side, flat = false) {
  const gz = -Math.tan(up), gx = Math.tan(side);
  return {
    flat,
    /** @param {number} x @param {number} z */ y: (x, z) => gx * x + gz * z,
    gradient: (/** @type {number} */ _x, /** @type {number} */ _z, /** @type {{ x: number, z: number }} */ out) => { out.x = gx; out.z = gz; return out; },
  };
}

/** the lean the game draws her with: ground.js groundTilt, capped @param {number} up @param {number} side */
export function lean(up, side) {
  const along = Math.tan(up), across = Math.tan(side);
  return { pitch: Math.max(-TILT_MAX, Math.min(TILT_MAX, Math.atan(along))), roll: Math.max(-TILT_MAX, Math.min(TILT_MAX, Math.atan(across / Math.sqrt(1 + along * along)))) };
}

/**
 * Walk (speed m/s, 0 stands) for `secs` and report each frame's paws: world centre, the paw's distance from the ground it
 * stands on measured as the share the standing paw would have (m, + floating), and whether the gait has it on the ground.
 * @param {THREE.Object3D} cat @param {number} up @param {number} side @param {number} speed @param {number} secs
 * @param {{ reduced?: boolean, on?: (k: number) => void, flat?: boolean }} [o]
 */
export function walkSlope(cat, up, side, speed, secs, o = {}) {
  const ground = planeGround(up, side, o.flat), tl = lean(up, side);
  cat.userData.slopeGround = ground;
  const legs = cat.userData.parts.legs, k = cat.scale.y, v = new THREE.Vector3();
  cat.rotation.order = 'YXZ'; cat.rotation.y = 0;
  cat.position.set(0, 0, 0); cat.rotation.x = tl.pitch; cat.rotation.z = tl.roll;
  const cosS = 1 / Math.sqrt(1 + Math.tan(up) ** 2 + Math.tan(side) ** 2);
  /** @type {{ gap: number[], planted: boolean[], x: number[], z: number[], y: number[], body: number, pitch: number }[]} */
  const frames = [];
  const n = Math.round(secs * FPS), T0 = 100;
  animateCat(cat, 'follow', 0, 0, false); // (hipY0 is remembered by the first pose)
  const h = legs.map((/** @type {THREE.Object3D} */ l) => l.userData.hipY0 === undefined ? 0 : l.userData.hipY0 + l.userData.rest.pos[l.userData.rest.paw].y);
  for (let i = 0; i < n; i++) {
    const t = i * DT;
    cat.position.z -= speed * DT; // her nose is -z
    animateCat(cat, 'follow', T0 + t, speed, o.reduced ?? false);
    cat.rotation.x = tl.pitch; cat.rotation.z = tl.roll; // (the lean and the height are set after the pose, as the game does)
    cat.position.y = ground.y(cat.position.x, cat.position.z);
    cat.updateMatrixWorld(true);
    const gap = [], planted = [], px = [], pz = [], py = [];
    for (let j = 0; j < 4; j++) {
      legs[j].userData.paw.getWorldPosition(v.set(0, 0, 0));
      // the paw centre's height over the ground along the ground's normal, less the standing paw's (it stands `h` over it)
      gap.push((v.y - ground.y(v.x, v.z)) * cosS - k * h[j]);
      const held = cat.userData.plant ? cat.userData.plant.paws[j].s === 0 : true; // planted.js: the paw is held on the ground (not stepping)
      planted.push(speed <= 0.1 ? held : legs[j].userData.stance === 1 && legs[j].userData.stride.w < 0.02);
      px.push(v.x); pz.push(v.z); py.push(v.y);
    }
    frames.push({ gap, planted, x: px, z: pz, y: py, body: cat.userData.parts.body.rotation.x, pitch: cat.userData.slope?.a ?? 0 });
    o.on?.(i);
  }
  return { frames, h };
}
