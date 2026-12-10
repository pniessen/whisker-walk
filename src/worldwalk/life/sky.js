// The map's sky: six soft clouds that drift east over it, and a flock of four gulls going round. The clouds show only from far
// off (they fade in as the camera pulls back, so the close view is never veiled); a slow device gets no birds. Each shape is
// built once; after that only places, turns, sizes and one opacity change. (Only three.js classes start-up already uses.)
import { Mesh, Group, MeshLambertMaterial } from 'three';
import { Soup } from '../soup.js';
import { phaseOf } from './parts.js';

const TAU = Math.PI * 2;
export const CLOUDS = 6;
export const BIRDS = 4;
export const CLOUD_FROM = 0.25; // zoomT: no cloud closer than this
export const CLOUD_FULL = 0.75; // and this far out they are as thick as they get
const CLOUD_OPACITY = 0.6; // a place under one still shows through
const WEST = -30, SPAN = 250; // the clouds' way, west to east, then round again from the west
const EDGE = 25; // they grow in at one end and shrink away at the other, so none pops
const DRIFT = 0.9; // units a second
const FLOCK_AT = [92, 24, 46], FLOCK_RX = 62, FLOCK_RZ = 27, FLOCK_TURN = TAU / 95;

/** A cloud: four puffs' tops (nobody sees under them). */
function cloudShape() {
  const s = new Soup();
  for (const [x, y, z, r] of [[0, 0, 0, 3.6], [3.4, -0.2, 0.6, 2.6], [-3.3, -0.3, 0.2, 2.8], [0.8, 0.2, -1.9, 2.4]]) s.ball(x, y, z, r, [1, 1, 1], 4, 8, true, 0.6);
  return s.geometry();
}

/** A gull flying toward +x: two broad wings with their tips up (scaling y flaps them), big enough to read from far off. */
function birdShape() {
  const s = new Soup();
  const white = [0.98, 0.98, 0.96], tip = [0.16, 0.18, 0.24];
  for (const k of [-1, 1]) {
    s.sheet([0.9, 0, 0], [-0.7, 0, 0], [-0.8, 0.35, 1.4 * k], [0.35, 0.35, 1.4 * k], white);
    s.tri([0.35, 0.35, 1.4 * k], [-0.8, 0.35, 1.4 * k], [-1, 0.5, 2.5 * k], tip);
    s.tri([-0.8, 0.35, 1.4 * k], [0.35, 0.35, 1.4 * k], [-1, 0.5, 2.5 * k], tip);
  }
  return s.geometry();
}

/** @param {{ lite?: boolean }} [o] */
export function createSky({ lite = false } = {}) {
  const group = new Group();
  const cloudGeo = cloudShape();
  const cloudMat = new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false });
  cloudMat.emissive.setRGB(0.12, 0.13, 0.16); // (their shaded sides stay soft)
  const clouds = Array.from({ length: CLOUDS }, (_, i) => {
    const mesh = new Mesh(cloudGeo, cloudMat), r = phaseOf(`cloud${i}`), q = phaseOf(`puff${i}`);
    mesh.visible = false;
    group.add(mesh);
    return { mesh, from: ((i + r * 0.7) / CLOUDS) * SPAN, y: 27 + q * 6, z: -4 + ((i * 5) % CLOUDS) * 19 + r * 8, size: 0.75 + q * 0.6 };
  });
  const birdGeo = lite ? null : birdShape();
  const birdMat = lite ? null : new MeshLambertMaterial({ vertexColors: true });
  const flock = new Group();
  const birds = birdGeo && birdMat ? Array.from({ length: BIRDS }, (_, i) => {
    const mesh = new Mesh(birdGeo, birdMat);
    const rank = Math.ceil(i / 2), side = i % 2 ? 1 : -1; // a loose V behind the first
    mesh.position.x = -rank * 4.2;
    mesh.position.z = i ? side * rank * 3.8 : 0;
    flock.add(mesh);
    return { mesh, p: phaseOf(`gull${i}`) };
  }) : [];
  if (birds.length) group.add(flock);
  let shown = 0;

  /** The clouds' places at this time. */
  function drift(/** @type {number} */ t) {
    for (const c of clouds) {
      const along = (c.from + t * DRIFT) % SPAN;
      const grow = Math.max(0.01, Math.min(1, along / EDGE, (SPAN - along) / EDGE));
      c.mesh.position.set(WEST + along, c.y, c.z);
      c.mesh.scale.set(c.size * grow, c.size * grow, c.size * grow);
    }
  }
  /** The flock's place on its round, and its wings. */
  function fly(/** @type {number} */ t) {
    if (!birds.length) return;
    const a = t * FLOCK_TURN + 2.2;
    flock.position.set(FLOCK_AT[0] + Math.cos(a) * FLOCK_RX, FLOCK_AT[1] + Math.sin(a * 3) * 1.5, FLOCK_AT[2] + Math.sin(a) * FLOCK_RZ);
    flock.rotation.y = Math.atan2(-Math.cos(a) * FLOCK_RZ, -Math.sin(a) * FLOCK_RX);
    for (const b of birds) {
      b.mesh.scale.y = 0.9 + Math.sin(t * 7 + b.p * TAU) * 0.75;
      b.mesh.position.y = Math.sin(t * 1.3 + b.p * TAU) * 0.35;
    }
  }
  drift(0);
  fly(0);

  return {
    group,
    /** The camera is this far out (camera.js zoomT); true when what is on screen changed. */
    fade(/** @type {number} */ zoomT) {
      const u = Math.max(0, Math.min(1, (zoomT - CLOUD_FROM) / (CLOUD_FULL - CLOUD_FROM)));
      const to = u * u * (3 - 2 * u) * CLOUD_OPACITY;
      if (Math.abs(to - shown) < 0.004 && (to > 0) === (shown > 0)) return false;
      shown = to;
      cloudMat.opacity = to;
      for (const c of clouds) c.mesh.visible = to > 0;
      return true;
    },
    /** Everything where it is at time t. */
    pose(/** @type {number} */ t) { drift(t); fly(t); },
    /** Birds in the air, or not (a still picture has none: a bird hanging there would look wrong). */
    setBirds(/** @type {boolean} */ on) { flock.visible = on; },
    dispose() { cloudGeo.dispose(); cloudMat.dispose(); birdGeo?.dispose(); birdMat?.dispose(); },
  };
}
