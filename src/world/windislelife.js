// =============================================================================
// GULL CRATER ISLE (slice 2: life). THE DRAWING of the isle's ambient animals: Pumice the old grey cat pacing the jetty, two tropicbirds circling the seabird lookout, three gulls padding the cove's shore
// and one crab on the dry sand. Where each IS comes from windislelifemove.js alone, a pure function of the life's one clock T and the cat's spot; under reduced motion T stays at STILL_T, so everything holds still.
// They notice the cat within a radius and turn to her, lift a head, dip lower or sidestep; nothing chases, flees or is solid, and the birds are never hunted or fed. The sound spots play EXISTING sounds only
// (audio.creak, peep, trill), while she stands near one; the wind and water are the area's ambience. Part of the lazy stage (windislestageb.js); nothing here runs at start-up. No random number, no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { paint, place } from './hollowkit.js';
import * as L from './easterislandlifeplan.js';
import * as M from './windislelifemove.js';
import { JETTY } from './easterislandplan.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.SphereGeometry(r, 6, 4), x, y, z, o), hex, 0);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.ConeGeometry(r, h, 5), x, y, z, o), hex, 0);

const GREY = 0x9a9a9e, GREY_DARK = 0x77777c, BLUE = 0x3f6f9f, WHITE = 0xf4f1ea, RED = 0xc8352a, ORANGE = 0xe0902a, SHELL = 0xd8643a;
/** The deck's top: Pumice's feet are on it while she is on the jetty. */
const DECK_Y = 0.08;
const SOUND_OF = /** @type {Record<string, readonly [string, number, number?] | undefined>} */ ({ cove: ['peep', 0.3, 1.2], jetty: ['creak', 0.3], lookout: ['trill', 0.3, 0.8], lake: ['peep', 0.2, 0.7] }); // the hill's wind is the area's ambience
const PERIOD = 11;

/** Pumice: an old grey cat with a blue neckerchief, facing +z; the tail is its own piece. */
const pumiceBody = () => merged([
  ball(0.3, 0, 0.36, -0.05, GREY, { sz: 1.5, sy: 0.9 }), ball(0.2, 0, 0.62, 0.42, GREY), cone(0.07, 0.15, -0.12, 0.8, 0.4, GREY), cone(0.07, 0.15, 0.12, 0.8, 0.4, GREY),
  ball(0.04, -0.07, 0.65, 0.58, 0x1c1410), ball(0.04, 0.07, 0.65, 0.58, 0x1c1410), ball(0.07, 0, 0.5, 0.36, GREY_DARK, { sy: 0.6, sx: 2.2 }),
  paint(place(new THREE.TorusGeometry(0.17, 0.045, 5, 10), 0, 0.5, 0.33, { pitch: Math.PI / 2 }), BLUE, 0), cone(0.1, 0.2, 0, 0.36, 0.5, BLUE, { pitch: -Math.PI / 2 }), // the neckerchief and its point
]);
const pumiceTail = () => paint(place(new THREE.CylinderGeometry(0.04, 0.06, 0.55, 5), 0, 0.27, 0, {}), GREY_DARK, 0);
/** A tropicbird, facing +z: a white body, a coral bill and two long red streamers behind; the wings are their own piece. */
const birdBody = () => merged([ball(0.14, 0, 0, 0, WHITE, { sy: 0.8, sz: 1.8 }), ball(0.08, 0, 0.06, 0.28, WHITE), cone(0.03, 0.14, 0, 0.05, 0.4, ORANGE, { pitch: Math.PI / 2 }), ball(0.02, 0, 0.08, 0.34, 0x1c1410),
  paint(place(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 3), -0.03, 0, -0.7, { pitch: Math.PI / 2 }), RED, 0), paint(place(new THREE.CylinderGeometry(0.008, 0.008, 0.8, 3), 0.03, 0, -0.65, { pitch: Math.PI / 2 }), RED, 0)]);
const birdWings = () => merged([paint(place(new THREE.BoxGeometry(1.1, 0.02, 0.25), 0, 0.02, 0), WHITE, 0), paint(place(new THREE.BoxGeometry(0.3, 0.022, 0.2), 0, 0.02, 0), 0x2a2622, 0)]);
/** A gull, facing +z: white and grey; the head is its own piece (it lifts). */
const gullBody = () => merged([ball(0.14, 0, 0.2, 0, WHITE, { sy: 0.8, sz: 1.6 }), ball(0.12, 0, 0.24, -0.04, GREY, { sy: 0.4, sz: 1.5, sx: 1.2 }), cone(0.05, 0.14, 0, 0.18, -0.3, WHITE, { pitch: -Math.PI / 2 }),
  paint(place(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 3), -0.05, 0.1, 0), ORANGE, 0), paint(place(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 3), 0.05, 0.1, 0), ORANGE, 0)]);
const gullHead = () => merged([ball(0.08, 0, 0, 0.04, WHITE), cone(0.03, 0.12, 0, -0.01, 0.14, 0xe8c040, { pitch: Math.PI / 2 }), ball(0.015, -0.04, 0.02, 0.09, 0x1c1410), ball(0.015, 0.04, 0.02, 0.09, 0x1c1410)]);
/** A crab, facing +z: a low round shell, two stalk eyes, two claws and three legs a side. */
const crabBody = () => merged([ball(0.12, 0, 0.07, 0, SHELL, { sy: 0.5, sx: 1.4 }), ball(0.02, -0.05, 0.14, 0.08, 0x1c1410), ball(0.02, 0.05, 0.14, 0.08, 0x1c1410), ball(0.05, -0.17, 0.08, 0.13, SHELL), ball(0.05, 0.17, 0.08, 0.13, SHELL),
  ...[-1, 1].flatMap((s) => [-0.04, 0.02, 0.08].map((z) => paint(place(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 3), s * 0.17, 0.04, z, { roll: s * 1.2 }), SHELL, 0)))]);

export function createWindisleLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number, pitch?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const group = new THREE.Group();
  group.name = 'windisle:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });

  const gulls = bare ? L.GULLS.slice(0, 2) : L.GULLS;
  const geos = [pumiceBody(), pumiceTail(), birdBody(), birdWings(), gullBody(), gullHead(), crabBody()];
  const [gPumice, gTail, gBird, gWings, gGull, gHead, gCrab] = geos;
  const mesh = (/** @type {THREE.BufferGeometry} */ g, /** @type {string} */ name, /** @type {THREE.Object3D} */ parent = group) => { const m = mark(new THREE.Mesh(g, mat)); m.name = name; parent.add(m); return m; };
  const pumice = mark(new THREE.Group());
  pumice.name = 'windisle:pumice';
  mesh(gPumice, 'windisle:pumice:body', pumice);
  const tail = mesh(gTail, 'windisle:pumice:tail', pumice);
  tail.position.set(0, 0.3, -0.45);
  group.add(pumice);
  const birds = L.TROPICBIRDS.map((_, i) => { const g = mark(new THREE.Group()); g.name = `windisle:tropicbird:${i}`; mesh(gBird, `${g.name}:body`, g); const w = mesh(gWings, `${g.name}:wings`, g); group.add(g); return { g, w }; });
  const gullMeshes = gulls.map((_, i) => { const g = mark(new THREE.Group()); g.name = `windisle:gull:${i}`; mesh(gGull, `${g.name}:body`, g); const h = mesh(gHead, `${g.name}:head`, g); h.position.set(0, 0.34, 0.22); group.add(g); return { g, h }; });
  const crab = mesh(gCrab, 'windisle:crab');

  const pose = { x: 0, z: 0, yaw: 0 }, bp = { x: 0, y: 0, z: 0, yaw: 0, flap: 0, w: 0 }, cp = { x: 0, z: 0, yaw: 0, k: 0 };
  const noticed = { pumice: 0, bird: 0, gull: 0, crab: 0 };
  /** @type {number[]} */ const beat = L.SOUND_SPOTS.map(() => -1);
  let T = M.STILL_T, S = 0, disposed = false, frames = 0;
  /** Yaw: its own way along the route, turned toward the cat by how much it has noticed her. */
  const facing = (/** @type {number} */ own, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ w, /** @type {{ x: number, z: number } | undefined} */ cat) => (cat && w > 0 ? M.turnToward(own, Math.atan2(cat.x - x, cat.z - z), w) : own);

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    const step = Math.min(dt, 0.1);
    S += step;
    if (!still) T += step;
    frames++;
    // ---- Pumice: paces the jetty slowly and stops at its end to watch the weather; turns to the cat, tail up, when she comes near ----
    M.routePose(M.PUMICE_ROUTE, M.SPEED.pumice, T, pose);
    const pn = noticed.pumice = M.notice(pose.x, pose.z, cat, M.NOTICE.pumice);
    pumice.position.set(pose.x, pose.z >= JETTY.deck.minZ ? DECK_Y : 0, pose.z);
    pumice.rotation.y = facing(pose.yaw, pose.x, pose.z, pn, cat);
    tail.rotation.x = -0.3 - pn * 0.9 + (still ? 0 : Math.sin(T * 1.5) * 0.1);
    // ---- the tropicbirds: round their circling line over the lookout; they glide a little lower to look at the cat ----
    let birdN = 0;
    birds.forEach((b, i) => {
      M.birdPose(i, T, cat, bp);
      birdN = Math.max(birdN, bp.w);
      b.g.position.set(bp.x, bp.y, bp.z);
      b.g.rotation.set(-0.08, facing(bp.yaw, bp.x, bp.z, bp.w * 0.6, cat), still ? 0 : Math.sin(T * 0.7 + i) * 0.15);
      b.w.rotation.z = still ? 0 : bp.flap * 0.12 * (1 - bp.w * 0.7); // wings hold nearly flat in a glide
    });
    noticed.bird = birdN;
    // ---- the gulls: pad to and fro along the shore, lift their heads and turn to her; never fed, never startled ----
    let gullN = 0;
    gullMeshes.forEach((q, i) => {
      M.routePose(gulls[i].route, M.SPEED.gull, T, pose, i * 3);
      const w = M.notice(pose.x, pose.z, cat, M.NOTICE.gull);
      gullN = Math.max(gullN, w);
      q.g.position.set(pose.x, still ? 0 : w * Math.abs(Math.sin(T * 5 + i)) * 0.03, pose.z);
      q.g.rotation.y = facing(pose.yaw, pose.x, pose.z, w, cat);
      q.h.rotation.x = 0.3 - w * 0.45; // head down pecking at the sand, up to look at her
    });
    noticed.gull = gullN;
    // ---- the crab: sidesteps along the shore, away from the landing, as she comes near, and edges back when she goes ----
    M.crabPose(cat, cp);
    noticed.crab = cp.k;
    crab.position.set(cp.x, 0, cp.z);
    crab.rotation.y = cp.yaw;
    // ---- the sound spots: while she stands near one, its own small sound every PERIOD seconds (existing sounds only) ----
    L.SOUND_SPOTS.forEach((spot, i) => {
      const k = Math.floor(S / PERIOD + i * 0.37), near = !!cat && Math.hypot(cat.x - spot.x, cat.z - spot.z) < 10;
      if (k === beat[i]) return;
      beat[i] = k;
      const pick = SOUND_OF[spot.kind];
      if (near && pick) audio?.[pick[0]]?.(pick[1], pick[2]);
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it): how strongly each kind has noticed the cat, and the frame count. */
    state: () => ({ frames, noticed: { ...noticed }, pumice: { x: pumice.position.x, z: pumice.position.z, yaw: pumice.rotation.y } }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of geos) g.dispose();
      mat.dispose();
    },
  };
}
