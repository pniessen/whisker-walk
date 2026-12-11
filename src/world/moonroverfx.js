// =============================================================================
// DOT'S SMALL PARTS (lifted out of moonroverlive.js createRoverLive, a pure refactor): the hint ring, the dust puffs, the other cat's
// events (credit) and the seat's place. Each takes what it needs; none imports moonroverlive.js.
// =============================================================================

import * as THREE from 'three';
import * as P from './moonplan.js';
import { ROVER } from './moonrover.js';
import { DOT_SEATS } from './moonroverparts.js';
import { wayDown } from './moonperch.js';
import { placeBudget, placeArc, gentleHop } from '../placephysics.js';
import { climbArc } from '../climbarc.js';
import { pounceArc } from '../player.js';

export const DUST = Object.freeze({ max: 60, low: 30, every: 0.07, ttl: 1.1, size: 0.42, color: 0x55535a });
export const RING = Object.freeze({ near: 14, inner: 1.9, outer: 2.4 });
const TAU = Math.PI * 2;
const wrap = (/** @type {number} */ a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
const smooth = (/** @type {number} */ k) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
export const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
/** @param {unknown} v @returns {v is number} */
function fin(v) { return typeof v === 'number' && Number.isFinite(v); }

export const SEAT_FRAME = Object.freeze({ camOut: 0.45, camUp: 0.55, camEase: 2.6, lead: 1.4 });
const LOOK_Y = 0.54; // the cat's look height (cat/model.js CAT_LOOK_Y, near enough: the walk's camera has already looked once)

/** The camera, carried with her and eased a little further out and up while she drives, looking a little ahead of Dot (V is scratch). */
export function applyDriveCamera(/** @type {THREE.Camera} */ camera, /** @type {THREE.Vector3} */ c, /** @type {number} */ camW, /** @type {{ yaw: number, speed: number }} */ sim, /** @type {(x: number, z: number) => number} */ gy, /** @type {THREE.Vector3} */ V) {
  V.copy(camera.position).sub(c);
  const out = 1 + SEAT_FRAME.camOut * camW;
  camera.position.set(c.x + V.x * out, c.y + V.y * out + SEAT_FRAME.camUp * camW, c.z + V.z * out);
  const floor = gy(camera.position.x, camera.position.z) + 0.7;
  if (camera.position.y < floor) camera.position.y = floor;
  const lead = SEAT_FRAME.lead * camW * Math.min(1, sim.speed / ROVER.maxSpeed); // a little ahead of Dot at speed
  camera.lookAt(c.x + Math.sin(sim.yaw) * lead, c.y + LOOK_Y, c.z + Math.cos(sim.yaw) * lead);
}

/** The ground's lean: Dot tilts to the slope, eased. */
export function easeTilt(/** @type {{ tilt?: (x: number, z: number, yaw: number, out: { pitch: number, roll: number }) => void }} */ ground, /** @type {{ x: number, z: number, yaw: number }} */ sim, /** @type {{ pitch: number, roll: number }} */ tilt, /** @type {{ pitch: number, roll: number }} */ tiltWant, /** @type {number} */ dt) {
  if (ground.tilt) { ground.tilt(sim.x, sim.z, sim.yaw + Math.PI, tiltWant); } else { tiltWant.pitch = 0; tiltWant.roll = 0; }
  const k = 1 - Math.exp(-8 * dt);
  tilt.pitch += (tiltWant.pitch - tilt.pitch) * k;
  tilt.roll += (tiltWant.roll - tilt.roll) * k;
}

/** The lamp is dim, bright on a honk or when she is driving at dusk (it is always dusk). */
export function setLamp(/** @type {{ lamp: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> }} */ dot, /** @type {number} */ flash, /** @type {number} */ on) {
  dot.lamp.material.color.setScalar(0.5 + 0.5 * on + 0.35 * flash);
}

/** Take parts out of the scene and free their geometry and materials. */
export function removeParts(/** @type {THREE.Scene} */ scene, /** @type {THREE.Object3D[]} */ parts) {
  for (const o of parts) {
    scene.remove(o);
    o.traverse?.((m) => { const mesh = /** @type {THREE.Mesh} */ (m); mesh.geometry?.dispose?.(); if (mesh.material) (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((mm) => mm.dispose?.()); });
  }
}

/** The seat's place in the world (Dot's frame turned by her heading). */
export function seatWorldAt(/** @type {{ x: number, z: number, yaw: number }} */ sim, /** @type {number} */ seat, /** @type {{ x: number, z: number }} */ out) {
  const s = DOT_SEATS[seat];
  const c = Math.cos(sim.yaw);
  const n = Math.sin(sim.yaw);
  out.x = sim.x + s.x * c + s.z * n;
  out.z = sim.z - s.x * n + s.z * c;
  return out;
}

/** The hint ring round Dot while she waits: bright when it is near enough to hop in. */
export function createDotRing(/** @type {THREE.Scene} */ scene) {
  const ringGeo = new THREE.RingGeometry(RING.inner, RING.outer, 40).rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x7ff0dd, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: true, forceSinglePass: true }));
  ring.name = 'moon:dotring';
  ring.visible = false;
  ring.renderOrder = 2;
  ring.frustumCulled = false;
  for (const m of [ring]) { m.castShadow = false; m.receiveShadow = false; m.userData.noMerge = true; m.userData.noCast = true; }
  scene.add(ring);
  return ring;
}

/** Round her while she waits, bright and slow when a press would hop her in (y is the ground under her). */
export function updateDotRing(/** @type {THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>} */ ring, /** @type {{ x: number, z: number }} */ sim, /** @type {{ x: number, z: number }} */ catPos, /** @type {number} */ t, /** @type {number} */ y, /** @type {boolean} */ reducedMotion) {
  const d = dist(catPos, sim);
  const near = Math.max(0, 1 - Math.max(0, d - P.DOT_REACH) / (RING.near - P.DOT_REACH));
  const inReach = d < P.DOT_REACH ? 1 : 0;
  ring.visible = near > 0.01;
  ring.position.set(sim.x, y + 0.1, sim.z);
  const pulse = reducedMotion ? 1 : 0.82 + 0.18 * Math.sin(t * (inReach ? 5 : 2.5));
  ring.material.opacity = (0.25 + 0.5 * inReach) * near * pulse;
  ring.scale.setScalar(reducedMotion ? 1 : 1 + (inReach ? 0.1 : 0.04) * Math.sin(t * 3));
}

/** The dust: a pool of small grey blobs (one InstancedMesh, one draw), none when dustMax is 0 (the lite rung, reduced motion). */
export function createDust(/** @type {THREE.Scene} */ scene, /** @type {number} */ dustMax, /** @type {(x: number, z: number) => number} */ gy) {
  let puffs = /** @type {THREE.InstancedMesh | null} */ (null);
  const pool = /** @type {{ age: number, x: number, y: number, z: number, vx: number, vy: number, vz: number }[]} */ ([]);
  if (dustMax > 0) {
    puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshBasicMaterial({ color: DUST.color }), dustMax);
    puffs.name = 'moon:dotdust';
    puffs.castShadow = false;
    puffs.receiveShadow = false;
    puffs.frustumCulled = false;
    puffs.userData.noMerge = true;
    puffs.userData.noCast = true;
    puffs.userData.noContactShadow = true;
    for (let i = 0; i < dustMax; i++) pool.push({ age: DUST.ttl, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
    scene.add(puffs);
  }
  const M4 = new THREE.Matrix4();
  const Q = new THREE.Quaternion();
  const V = new THREE.Vector3();
  const S = new THREE.Vector3();
  let puffClock = 0;
  let puffNext = 0;
  let puffSide = 1;
  function step(/** @type {number} */ dt, /** @type {boolean} */ riding, /** @type {{ x: number, z: number, yaw: number, speed: number }} */ sim) {
    if (!puffs) return;
    puffClock += dt;
    if (riding && sim.speed > 1.5 && puffClock >= puffNext) {
      puffNext = puffClock + DUST.every;
      puffSide = -puffSide;
      const slot = pool.reduce((best, p, i) => (p.age > pool[best].age ? i : best), 0);
      const p = pool[slot];
      const c = Math.cos(sim.yaw);
      const n = Math.sin(sim.yaw);
      const lx = 0.92 * puffSide;
      const lz = -1.0;
      p.age = 0;
      p.x = sim.x + lx * c + lz * n;
      p.z = sim.z - lx * n + lz * c;
      p.y = gy(p.x, p.z) + 0.15;
      p.vx = -Math.sin(sim.yaw) * sim.speed * 0.12 + puffSide * c * 0.25;
      p.vz = -Math.cos(sim.yaw) * sim.speed * 0.12 - puffSide * n * 0.25;
      p.vy = 0.35;
    }
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      p.age += dt;
      const u = p.age / DUST.ttl;
      if (u >= 1) { S.set(0, 0, 0); } else {
        p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; p.vy *= 0.96; p.vx *= 0.97; p.vz *= 0.97;
        const sz = DUST.size * (0.35 + 0.65 * Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5)) * (1 - smooth((u - 0.55) / 0.45));
        S.set(sz, sz * 0.7, sz);
      }
      V.set(p.x, p.y, p.z);
      M4.compose(V, Q, S);
      puffs.setMatrixAt(i, M4);
    }
    puffs.instanceMatrix.needsUpdate = true;
  }
  return { puffs, pool, step };
}

/**
 * How the second seat hears about the other cat (credit): validated; returns 'in' | 'out' | 'pose' or null.
 * @param {{ kind?: unknown, seat?: unknown, x?: number, z?: number, yaw?: number, speed?: number } | null | undefined} ev
 * @param {{ occupant: (string | null)[], sim: { x: number, z: number, yaw: number, speed: number }, setParked: (on: boolean) => void }} w
 */
export function creditRover(ev, { occupant, sim, setParked }) {
  if (!ev || typeof ev !== 'object' || typeof ev.kind !== 'string') return null;
  const seat = ev.seat === 0 || ev.seat === 1 ? ev.seat : -1;
  if (ev.kind === 'rover-in' && seat >= 0) {
    if (occupant[seat] === 'me') return null; // she is in it: the other cat takes the other seat on its own device
    occupant[seat] = 'friend';
    setParked(false);
    return 'in';
  }
  if (ev.kind === 'rover-out' && seat >= 0) {
    if (occupant[seat] !== 'friend') return null;
    occupant[seat] = null;
    if (!occupant.includes('me') && !occupant.includes('friend')) { sim.speed = 0; setParked(true); }
    return 'out';
  }
  if (ev.kind === 'rover-pose' && occupant[0] === 'friend') {
    const B = P.MOON_BOUNDS;
    if (!fin(ev.x) || !fin(ev.z) || !fin(ev.yaw)) return null;
    if (ev.x < B.minX - 2 || ev.x > B.maxX + 2 || ev.z < B.minZ - 2 || ev.z > B.maxZ + 2) return null;
    if (Math.hypot(ev.x - sim.x, ev.z - sim.z) > 40) return null; // a jump that long is not a drive: ignored
    sim.x = ev.x; sim.z = ev.z; sim.yaw = wrap(ev.yaw);
    sim.speed = fin(ev.speed) ? Math.max(0, Math.min(ROVER.maxSpeed * 1.2, ev.speed)) : 0;
    return 'pose';
  }
  return null;
}

/** @typedef {{ perched?: unknown, perchHold?: unknown, ground?: object, cat?: THREE.Object3D, climbT?: number, reducedMotion?: boolean, fx?: { burst: (p: THREE.Vector3, c: number, n: number) => void } }} HopSession */
/** @typedef {{ perchY?: number, forward?: () => unknown, startClimb?: (arc: ReturnType<typeof climbArc>) => void }} HopPlayer */

/**
 * (the Skip Ridge fix, moonperch.js) the hop to the dust from a perch: downSpot is where a press would take her (null when the ordinary climb
 * takes it), hopDown makes the move and draws it as a jump down, as every hop off a perch is (game/interactactions.js startClimbJump).
 * @param {{ perches?: typeof P.MOON_PERCHES }} ctx
 * @param {{ state?: unknown } | null} progression
 * @param {object} ground
 * @param {object[]} colliders
 * @param {(x: number, z: number) => number} gy
 */
export function createHopDown(ctx, progression, ground, colliders, gy) {
  const downSpot = (/** @type {THREE.Object3D} */ cat, /** @type {HopPlayer} */ player, /** @type {HopSession} */ session) => session?.perched && /** @type {{ x: number, z: number } | null} */ (wayDown({
    perches: ctx.perches ?? P.MOON_PERCHES, perched: session.perched, cat: cat.position, perchY: player.perchY, budget: placeBudget(progression?.state, 'moon'),
    state: progression?.state, ground: session.ground ?? ground, colliders, bounds: P.MOON_BOUNDS, fwd: player.forward?.(),
  }));
  function drawHop(/** @type {THREE.Vector3} */ from, /** @type {THREE.Object3D} */ cat, /** @type {HopPlayer} */ player, /** @type {HopSession} */ session) {
    const breed = session.cat?.userData?.breed;
    const base = placeArc(pounceArc(progression?.state, { reducedMotion: false }), 'moon', breed);
    const g = gentleHop('moon', breed);
    const arc = climbArc(from, cat.position, g ? { ...base, apexMul: g.height, durMul: g.hang } : base);
    player.startClimb?.(arc);
    session.climbT = arc.dur;
  }
  function hopDown(/** @type {THREE.Object3D} */ cat, /** @type {HopPlayer} */ player, /** @type {HopSession} */ session) {
    const spot = /** @type {{ x: number, z: number } | null} */ (downSpot(cat, player, session));
    if (!spot) return false;
    const from = cat.position.clone();
    session.perched = session.perchHold = null;
    player.perchY = 0;
    cat.position.set(spot.x, gy(spot.x, spot.z), spot.z);
    session.fx?.burst(cat.position, 0xcbb8a0, 8);
    if (!session.reducedMotion) drawHop(from, cat, player, session);
    return true;
  }
  return { downSpot, hopDown };
}
