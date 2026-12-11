import * as THREE from 'three';
import { buildCat, catStyle } from '../cat/model.js';
import { animateCat } from '../cat/animator.js';
import { kittenProportions } from '../kitten.js';
import { leanOnGround } from '../ground.js';
import { inWater } from './water.js';
import { hash01 } from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { phrase } from '../clanphrases.js';
import { jobGate } from '../jobgate.js';
import { words } from '../wordset.js';
import { bus } from '../events.js';
import { KEEPER_DOOR, KEEPER_PACE, KITTEN_SPOTS } from './lighthouseplan.js';
import { noteFinish } from '../jobs/jobsave.js';
import { cuesOn } from '../cues.js';
import { note } from '../diagnostics.js';

// =============================================================================
// THE KEEPER'S CAT AND HER KITTEN (milestone 3: the kitten job). Made once a walk by world/lighthouselife.js;
// update(dt, catPos) every frame. Part of the place's chunk.
//
// THE KEEPER'S CAT ("Biscuit", a ginger tabby, until the owner's daughter picks a name) paces on the porch of the
// cottage and sits looking down at the shore: a loop of walk seconds (PACE), never a random draw. Her kitten
// ("Pebble", grey, smaller) waits in one of three hiding places: a pool ledge, the cave's back nook, or beside the
// upturned boat. WHICH one comes from hash01 and LIGHT_KITTEN_SALT of the room's seed (a solo walk: how many
// times she has walked here), so two screens in one room agree and each walk is different.
//
// THE JOB (the Farm's rules: no clock, no failure, per device, nothing sent):
//   * a paw-print trail runs the last few metres to the kitten from where the shore opens (KITTEN_SPOTS[].from);
//   * within HEAR_R of her, until she is found, the kitten mews now and then (sound) and the walk says so once;
//   * the keeper's cat looking at the shore is the offer: within OFFER_R of her the walk says so once;
//   * within PROMPT_R of the kitten (on her level) the prompt is "say hello": E and the kitten follows;
//   * the kitten follows the way she walked (her footprints, never a straight line through a cliff), hurrying up to
//     CATCH_MAX when she falls behind a running cat, waiting when she is far, never running off and never failing. She stops following when the cat is on the stair or a perch
//     (the trail only takes her paws on the ground) and catches up where she next stands;
//   * with the kitten within HOME_R of the porch's door and she within HOME_R of it, the job pays
//     AWARDS.lighthousejob once a walk (log.awardOnce under KITTEN_KEY) under the line "home safe", the kitten
//     goes in and Mum purrs.
// A walk picked up again that already has the pay finds the kitten home and the keeper's cat content.
//
// Both cats are the game's own cat model (cat/model.js), 29 meshes and 8,750 triangles each: they are drawn only
// within SHOW_R of her, and only the keeper's cat or the kitten may be drawn at once when she is far from the
// cottage. They cast no shadow. Draws no random number and reads no clock.
// =============================================================================

export const LIGHT_KITTEN_SALT = 0x1170c3;
export const KITTEN_KEY = 'lighthouse-job-kitten';
export const HEAR_R = 14;
export const MEW_EVERY = 6; // walk seconds between mews
export const OFFER_R = 7;
export const PROMPT_R = 2.2;
export const HOME_R = 4;
export const SHOW_R = 48;
export const FOLLOW_SPEED = 2.6;
export const CATCH_MAX = 5.2; // m/s: a gap in her path of more than FOLLOW_GAP makes her hurry, up to this, so she keeps up with a running cat
export const CATCH_GAIN = 1.0; // m/s for each metre of gap over FOLLOW_GAP
export const FOLLOW_GAP = 1.5; // m of her path she keeps between them
export const CRUMB_EVERY = 0.6;
export const LEVEL_TOL = 1.2; // m: she only follows footprints on her own level (a stair or a ledge is left to the cat)
export const SNAP_R = 6; // a crumb further than this from the last was a leap or a drop: the kitten catches up
export const PACE = Object.freeze({ cycle: 16, walkA: 3, sitB: 4, walkB: 3, speed: 0.9 });
const PRINT = Object.freeze({ every: 1.3, reach: /** @type {number} */ (16), stop: /** @type {number} */ (2.4), side: 0.13, r: 0.07, y: 0.03 });

/** @typedef {{ y: (x: number, z: number) => number }} Ground */
/** @typedef {{ x: number, z: number, r: number }} Collider */
/** @typedef {import('./waterends.js').Water} Water */
/** @typedef {{ ground: Ground, colliders?: Collider[], waters?: Water[], reach?: number, stop?: number }} TrailOpts */

/** @typedef {{ x: number, y: number, z: number }} Pos */
/** @typedef {{ scene: import('three').Object3D, ground: Ground, colliders?: Collider[], waters?: Water[], sound?: { purr: () => void, mew: () => void } | null, log?: { count: (k: string) => number, awardOnce: (a: string, k: string, p: string) => number } | null, progression?: { state?: object, addPoints?: (n: number) => unknown, recordSighting?: (k: string) => void } | null, roomSeed?: unknown, visits?: number, reducedMotion?: boolean, jobActive?: boolean, audio?: unknown }} CatsCtx */

// Which of the three places (0, 1, 2) the kitten hides in. Pure: the seed or the walk count and the salt.
export function kittenSpotIndex(/** @type {unknown} */ roomSeed, visits = 0) {
  const solo = roomSeed === undefined || roomSeed === null;
  const a = solo ? Number(visits) || 0 : Number(roomSeed) % 9973;
  const b = solo ? 3 : (Number(roomSeed) >>> 4) % 7919;
  const i = Math.floor(hash01(a, b, LIGHT_KITTEN_SALT) * KITTEN_SPOTS.length);
  return Number.isFinite(i) ? Math.min(KITTEN_SPOTS.length - 1, Math.max(0, i)) : 0; // (a seed that is not a number is the first place)
}

const YAW = (/** @type {number} */ dx, /** @type {number} */ dz) => Math.atan2(dx, dz) + Math.PI; // the model faces -z: player.js turns a cat by atan2(v.x, v.z) + PI
const GINGER = Object.freeze({ ...catStyle('tabby'), base: 0xc27a3e, belly: 0xf1e2c4, accent: 0x8a4c20 });
const GREY = Object.freeze({ ...catStyle('tabby'), base: 0x8c909a, belly: 0xe6e6ea, accent: 0x5a5d68 });

// The paw prints: one mesh of small flat discs, pairs along the last PRINT.reach m before PRINT.stop m short of the kitten.
// Prints that would land in water, in a wall or off the kitten's level are left out.
// `reach` and `stop` are the story's (placestory/lighthouse/), whose trail runs all the way from the porch to the lip.
export function trailPrints(/** @type {{ x: number, z: number, from: { x: number, z: number } }} */ spot, /** @type {TrailOpts} */ { ground, colliders = [], waters = [], reach = PRINT.reach, stop = PRINT.stop }) {
  const dx = spot.x - spot.from.x;
  const dz = spot.z - spot.from.z;
  const len = Math.hypot(dx, dz);
  const ux = dx / len; const uz = dz / len;
  const startAt = Math.max(0, len - reach);
  const level = ground.y(spot.x, spot.z);
  const out = [];
  let side = 1;
  for (let d = startAt; d <= len - stop; d += PRINT.every) {
    const x = spot.from.x + ux * d - uz * PRINT.side * side;
    const z = spot.from.z + uz * d + ux * PRINT.side * side;
    side = -side;
    if (inWater(waters, x, z) || Math.abs(ground.y(x, z) - level) > 0.1) continue;
    if (colliders.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + 0.15)) continue;
    out.push({ x, z });
  }
  return out;
}

function printsMesh(/** @type {{ x: number, z: number }[]} */ points, /** @type {Ground} */ ground) {
  const seg = 8;
  const pos = [];
  for (const p of points) {
    const y = ground.y(p.x, p.z) + PRINT.y;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2; const a1 = ((i + 1) / seg) * Math.PI * 2;
      pos.push(p.x, y, p.z, p.x + Math.cos(a0) * PRINT.r, y, p.z + Math.sin(a0) * PRINT.r, p.x + Math.cos(a1) * PRINT.r, y, p.z + Math.sin(a1) * PRINT.r);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x3a2a1c, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.name = 'lighthouse:prints';
  m.castShadow = false;
  m.receiveShadow = false;
  m.frustumCulled = false;
  m.userData.noCast = true;
  return m;
}

const say = (/** @type {string} */ key, /** @type {string} */ label) => bus.emit('discovery', { type: 'lighthousenote', key, label, points: 0, repeat: false });

// createKeeperCats(ctx) → { update, promptAt, interact, state, spot, meshes, dispose }.
// ctx: { scene, ground, colliders, waters, sound, log, progression, roomSeed, visits, reducedMotion }.
export function createKeeperCats(/** @type {CatsCtx} */ ctx) {
  const { scene, ground, sound, log, progression, reducedMotion = false } = ctx;
  // ?cues=1 (lighthousecues.js, fetched only then: a lazy chunk of its own); with it off nothing of this exists. Until it has loaded the errand is as it is today.
  let cue = /** @type {ReturnType<typeof import('./lighthousecues.js').createKeeperCues> | null} */ (null);
  let cm = /** @type {typeof import('./lighthousecues.js') | null} */ (null);
  const wantCues = cuesOn();
  if (wantCues) void import('./lighthousecues.js').then((mod) => { if (disposed) return; cm = mod; cue = mod.createKeeperCues({ scene, ground, audio: ctx.audio ?? null, reducedMotion }); }, (err) => note('area', err));
  let runAt = -1; let wait = 0; // the cue offer's run to the gate (the walk second it began), and how far she has gone to wait at the door (0..1)
  const colliders = ctx.colliders ?? [];
  const waters = ctx.waters ?? [];
  const index = kittenSpotIndex(ctx.roomSeed, ctx.visits ?? 0);
  const spot = KITTEN_SPOTS[index];
  const done0 = !!log && log.count(KITTEN_KEY) > 0;
  // PLACE JOBS (src/jobs/places/lighthouse.js): on a job walk the kitten job is quiet ('quiet': Pebble and her trail out of sight, no prompt, no mew, no offer) until restore() says the job did not start after all.
  let state = done0 ? 'home' : ctx.jobActive ? 'quiet' : 'hidden'; // hidden -> following -> tumbling -> home
  let t = 0;
  let mewAt = 0;
  let heard = false;
  let offered = done0;
  let tumbleLeft = 0;
  const crumbs = /** @type {Pos[]} */ ([]);
  let lastCrumb = /** @type {{ x: number, y: number, z: number } | null} */ (null);
  let disposed = false;
  const gate = jobGate('lighthouse-kitten'); // one job at a time (jobgate.js)
  let best = Infinity; // her nearest to the door so far while the kitten follows: getting nearer keeps the claim fresh
  let trail = /** @type {ReturnType<typeof printsMesh> | null} */ (null);

  const made = withLocalUuids('lighthouse-cats', () => {
    const m = buildCat('tabby', undefined, { style: GINGER });
    m.name = 'lighthouse:keeper';
    const k = kittenProportions(buildCat('tabby', undefined, { style: GREY, kitten: true }));
    k.name = 'lighthouse:kitten';
    for (const c of [m, k]) c.traverse((/** @type {import('three').Object3D} */ o) => { o.castShadow = false; });
    return [m, k];
  });
  const [mother, kitten] = made;
  const y0 = (/** @type {number} */ x, /** @type {number} */ z) => ground.y(x, z);
  mother.position.set(KEEPER_PACE.b.x, y0(KEEPER_PACE.b.x, KEEPER_PACE.b.z), KEEPER_PACE.b.z);
  kitten.position.set(spot.x, y0(spot.x, spot.z), spot.z);
  if (done0 || state === 'quiet') kitten.visible = false;
  scene.add(mother, kitten);
  if (!done0) {
    const pts = trailPrints(spot, { ground, colliders, waters });
    if (pts.length) { trail = withLocalUuids('lighthouse-prints', () => printsMesh(pts, ground)); /** @type {NonNullable<typeof trail>} */ (trail).visible = state !== 'quiet'; scene.add(/** @type {NonNullable<typeof trail>} */ (trail)); }
  }

  const pose = { x: 0, z: 0, walking: false, speed: 0, yaw: 0 }, here = { x: 0, z: 0 }, ahead = { x: 0, z: 0 }; // the cue pose and the run's two points, filled anew each frame
  const posed = (/** @type {number} */ x, /** @type {number} */ z, /** @type {boolean} */ walking, /** @type {number} */ speed, /** @type {number} */ yaw) => { pose.x = x; pose.z = z; pose.walking = walking; pose.speed = speed; pose.yaw = yaw; return pose; };
  // ?cues=1: the keeper's cat acts out the want. On the offer she runs from her pacing spot to the gate and back (once); while the kitten follows she waits at the open door, facing the cat.
  function cueMother(/** @type {number} */ dt, /** @type {{ x: number, z: number, walking: boolean, yaw: number, speed?: number }} */ m, /** @type {{ x: number, z: number }} */ catPos) {
    if (!cm) return m;
    wait = Math.min(1, Math.max(0, wait + (state === 'following' ? 1 : -1) * (dt > 0 ? dt : 0) / 1.5));
    if (runAt >= 0 && state === 'hidden') {
      const u = (t - runAt) / cm.RUN_SECONDS;
      if (u < 1) {
        const k = cm.runK(u); cm.runPoint(m, k, here); cm.runPoint(m, Math.min(1, Math.max(0, k + (u < 0.5 ? 0.02 : -0.02))), ahead);
        return posed(here.x, here.z, true, cm.RUN_SPEED, YAW(ahead.x - here.x, ahead.z - here.z));
      }
      runAt = -1;
    }
    if (wait <= 0) return m;
    const e = wait * wait * (3 - 2 * wait);
    const x = m.x + (cm.WAIT.x - m.x) * e; const z = m.z + (cm.WAIT.z - m.z) * e;
    return posed(x, z, wait < 1, PACE.speed, wait < 1 ? YAW(cm.WAIT.x - m.x, cm.WAIT.z - m.z) : YAW(catPos.x - x, catPos.z - z));
  }

  function motherAt(/** @type {number} */ time) {
    const { cycle, walkA, sitB, walkB } = PACE;
    const p = ((time % cycle) + cycle) % cycle;
    const { a, b } = KEEPER_PACE;
    const lerp = (/** @type {number} */ k) => ({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k });
    if (p < walkA) return { ...lerp(p / walkA), walking: true, yaw: YAW(b.x - a.x, b.z - a.z) };
    if (p < walkA + sitB) return { ...b, walking: false, yaw: YAW(1, 0) };
    if (p < walkA + sitB + walkB) return { ...lerp(1 - (p - walkA - sitB) / walkB), walking: true, yaw: YAW(a.x - b.x, a.z - b.z) };
    return { ...a, walking: false, yaw: YAW(1, 0) };
  }

  // A step toward (tx, tz) over her own ground. Straight lines between footprints the cat walked (never a wall in
  // the way) and from where she was found to the first of them, so there is no sliding along rims: she is put on
  // the ground under each step.
  function stepKitten(/** @type {number} */ dt, /** @type {number} */ tx, /** @type {number} */ tz, /** @type {number} */ speed) {
    const dx = tx - kitten.position.x;
    const dz = tz - kitten.position.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) return false;
    const step = Math.min(d, speed * dt);
    kitten.position.x += (dx / d) * step;
    kitten.position.z += (dz / d) * step;
    kitten.position.y = ground.y(kitten.position.x, kitten.position.z);
    kitten.rotation.y = YAW(dx, dz);
    leanOnGround(kitten, ground);
    return d > 0.08;
  }

  const onTheGround = (/** @type {{ x: number, y: number, z: number }} */ p) => Math.abs(p.y - ground.y(p.x, p.z)) < 0.35;

  function complete() {
    gate.drop();
    noteFinish(progression, 'lighthouse', 'lighthouse-kitten', 'lighthouse');
    state = 'tumbling';
    tumbleLeft = 4;
    crumbs.length = 0;
    const paid = log?.awardOnce('lighthousejob', KITTEN_KEY, phrase('lighthouse.kitten.home')) ?? 0;
    if (paid > 0) progression?.recordSighting?.('lhjobkitten');
    sound?.purr();
  }

  let before = state;
  return {
    get state() { return state; },
    // THE GULL ROCK STORY (src/placestory/lighthouse/) takes both cats: no kitten job while it runs (state 'story') and the
    // keeper's cat is placed by it (userData.jobHeld). release(true): the kitten is indoors, her mother on the porch again.
    takeOver() {
      if (state !== 'story') before = state;
      gate.drop();
      state = 'story';
      offered = true;
      crumbs.length = 0;
      if (trail) trail.visible = false;
      return { mother, kitten };
    },
    release(/** @type {boolean} */ home) {
      if (state !== 'story') return;
      state = home ? 'home' : before;
      mother.userData.jobHeld = false;
      mother.userData.jobSpeed = 0;
      kitten.visible = !home && state !== 'quiet';
      if (!home) { kitten.position.set(spot.x, y0(spot.x, spot.z), spot.z); if (trail) trail.visible = state === 'hidden'; }
    },
    storyTrail(/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) {
      const pts = trailPrints({ x: to.x, z: to.z, from }, { ground, colliders, waters, reach: Infinity, stop: 0.6 });
      if (!pts.length) return null;
      const m = withLocalUuids('lighthouse-story-prints', () => printsMesh(pts, ground));
      m.material.opacity = 0.85; // a long trail to follow, also at dusk
      m.name = 'lighthouse:storyprints';
      return m;
    },
    get spot() { return spot; },
    get index() { return index; },
    get meshes() { return { mother, kitten, trail }; },
    restore() { if (state === 'quiet') { state = 'hidden'; if (trail) trail.visible = true; } }, // the job did not start: the kitten job is back
    // the line for the action button, or null
    promptAt(/** @type {Pos} */ catPos) {
      if (state !== 'hidden' || disposed || !gate.free()) return null;
      const near = Math.hypot(catPos.x - kitten.position.x, catPos.z - kitten.position.z) < PROMPT_R;
      return near && Math.abs(catPos.y - kitten.position.y) < 1.2 ? phrase('lighthouse.kitten.prompt') : null;
    },
    interact() {
      if (state !== 'hidden' || !gate.take()) return null;
      best = Infinity;
      state = 'following';
      lastCrumb = null;
      if (trail) trail.visible = false;
      say('lighthouse-kitten-found', phrase('lighthouse.kitten.found'));
      return 'found';
    },
    update(/** @type {number} */ dt, /** @type {Pos} */ catPos, session = /** @type {unknown} */ (null), camera = /** @type {import('three').Camera | null} */ (null)) {
      if (disposed) return;
      gate.see(session);
      t += dt > 0 ? dt : 0;
      const far = (/** @type {import('three').Object3D} */ o) => Math.hypot(catPos.x - o.position.x, catPos.z - o.position.z) > SHOW_R;

      // the keeper's cat: a loop of walk seconds on the porch (a place job that has adopted her, userData.jobHeld, places and turns her and says how fast she walks)
      const m = /** @type {{ x: number, z: number, walking: boolean, yaw: number, speed?: number }} */ (cue && !mother.userData.jobHeld ? cueMother(dt, motherAt(t), catPos) : motherAt(t));
      if (mother.userData.jobHeld) {
        const sp = mother.userData.jobSpeed || 0;
        animateCat(mother, sp ? 'follow' : 'requestPet', t, sp, reducedMotion);
      } else {
        mother.position.set(m.x, y0(m.x, m.z), m.z);
        mother.rotation.y = m.yaw;
        mother.visible = !far(mother);
        if (mother.visible) animateCat(mother, m.walking ? 'follow' : 'requestPet', t, m.walking ? m.speed ?? PACE.speed : 0, reducedMotion);
      }
      if (!offered && state === 'hidden' && gate.free() && Math.hypot(catPos.x - mother.position.x, catPos.z - mother.position.z) < OFFER_R) {
        offered = true;
        if (wantCues) runAt = t; // ?cues=1: she runs to the gate and back, so the want is acted out
        say('lighthouse-kitten-offer', phrase('lighthouse.kitten.offer', words().OUTSIDE_WORDS.house));
      }

      if (state === 'hidden') {
        const d = Math.hypot(catPos.x - kitten.position.x, catPos.z - kitten.position.z);
        kitten.visible = d < SHOW_R;
        if (d < HEAR_R && t >= mewAt && gate.free()) {
          mewAt = t + MEW_EVERY;
          if (cue) cue.mew(kitten.position); else sound?.mew(); // ?cues=1: from where it is
          if (!heard) { heard = true; say('lighthouse-kitten-hear', phrase('lighthouse.kitten.hear')); }
        }
        if (d < 8) kitten.rotation.y = YAW(catPos.x - kitten.position.x, catPos.z - kitten.position.z);
        if (kitten.visible) animateCat(kitten, 'requestPet', t, 0, reducedMotion);
      } else if (state === 'following') {
        // her footprints, only where her paws are on the ground
        // (and on her own level: the gallery's floor is ground too, but she waits at the stair's foot)
        if (onTheGround(catPos) && Math.abs(catPos.y - (lastCrumb ? lastCrumb.y : kitten.position.y)) <= LEVEL_TOL) {
          if (!lastCrumb || Math.hypot(catPos.x - lastCrumb.x, catPos.z - lastCrumb.z) >= CRUMB_EVERY) {
            const ref = lastCrumb ?? kitten.position; // the first footprint counts from where she was found
            const jump = Math.hypot(catPos.x - ref.x, catPos.z - ref.z) > SNAP_R;
            if (jump) { // a leap or a drop: she catches up where the cat stands now
              kitten.position.set(catPos.x, ground.y(catPos.x, catPos.z), catPos.z);
              crumbs.length = 0;
            }
            lastCrumb = { x: catPos.x, z: catPos.z, y: catPos.y };
            crumbs.push(lastCrumb);
          }
        }
        // she follows the oldest footprint while more than FOLLOW_GAP of her path lies between them
        let moving = false;
        let speed = FOLLOW_SPEED;
        if (crumbs.length) {
          let gap = Math.hypot(crumbs[0].x - kitten.position.x, crumbs[0].z - kitten.position.z);
          for (let i = 1; i < crumbs.length; i++) gap += Math.hypot(crumbs[i].x - crumbs[i - 1].x, crumbs[i].z - crumbs[i - 1].z);
          if (gap > FOLLOW_GAP) {
            speed = Math.min(CATCH_MAX, FOLLOW_SPEED + CATCH_GAIN * (gap - FOLLOW_GAP));
            moving = stepKitten(dt, crumbs[0].x, crumbs[0].z, speed);
            if (Math.hypot(crumbs[0].x - kitten.position.x, crumbs[0].z - kitten.position.z) < 0.12 && crumbs.length > 1) crumbs.shift();
          }
        }
        animateCat(kitten, moving ? 'follow' : 'requestPet', t, moving ? speed : 0, reducedMotion);
        // home: she is at the porch's door and the kitten is nearly there
        const catHome = Math.hypot(catPos.x - KEEPER_DOOR.x, catPos.z - KEEPER_DOOR.z) < HOME_R;
        const kitHome = Math.hypot(kitten.position.x - KEEPER_DOOR.x, kitten.position.z - KEEPER_DOOR.z) < HOME_R;
        const toDoor = Math.hypot(catPos.x - KEEPER_DOOR.x, catPos.z - KEEPER_DOOR.z);
        if (toDoor < best - 3 && gate.take()) best = toDoor;
        if (catHome && kitHome && gate.take()) complete();
      } else if (state === 'tumbling') {
        tumbleLeft -= dt;
        const moving = stepKitten(dt, KEEPER_DOOR.x - 0.4, KEEPER_DOOR.z, 3);
        animateCat(kitten, moving ? 'follow' : 'requestPet', t, moving ? 3 : 0, reducedMotion);
        if (tumbleLeft <= 0 || !moving) { state = 'home'; kitten.visible = false; }
      }
      cue?.update(dt, state === 'following', state === 'following' || state === 'tumbling' || state === 'home', catPos, camera);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(mother, kitten);
      cue?.dispose();
      if (trail) { scene.remove(trail); trail.geometry.dispose(); trail.material.dispose(); }
      for (const c of [mother, kitten]) c.traverse((/** @type {import('three').Mesh} */ o) => { o.geometry?.dispose(); for (const mt of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) mt.dispose(); });
    },
  };
}
