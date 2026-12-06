// Mochi Grows Up, slice 1: "She comes along, and she can't get up" (docs/superpowers/specs/2026-12-06-new-arcs-design.md,
// sections 4 and 5). A lazy chunk, fetched by placestory/hook.js only behind ?mochi=1 and only in the Neighbourhood and the Park,
// on a walk alone, once Mochi is home.
//
// It is joined to the place's own story (the Neighbourhood has one) behind the one `session.story`, so the walk has no new lines:
// `joinMochi` returns a story-shaped object that hands everything to the place's story and adds Mochi's. She is the kitten the
// walk already drew (`session.kittenEnc.group`); while this runs she is held (`userData.jobHeld`, as the Old House job holds her).
//
//   gate     she stands where she has always been, faces the cat, bows and chirps. One press beside her (the nuzzle) and
//   circle   she circles the cat once and
//   follow   falls in behind, on the cat's own track (follow.js). Not greeted, she trots after for about ten metres, sits, mews
//            once and goes back to the gate (trot > sit > home). About a minute in she chirps "look!" and
//   look     trots ahead (never over six metres, waiting for the cat) to a small find the cat has not taken.
//
// The Up lesson (lesson.js): the first hop she cannot make. Words: none. `walk.hud.toast` and `host.say` are never called here.
import * as THREE from 'three';
import { coop } from '../../coopseam.js';
import { storyRecord, writePlaceStory } from '../change.js';
import * as F from './follow.js';
import { createLesson, UP_MIN_M, SHOW_RANGE_M } from './lesson.js';
import * as P from './pose.js';
import { createCollar } from './look.js';
import { createMochiLog } from './log.js';

export const RECORD = 'mochi';
export const STEP_GREETED = 1;
export const STEP_UP = 2;
export const FLAG_UP = 1; // flags bit 0: the Up lesson is learned (bits 0 to 5 are the six lessons)
const SLOT_OPEN = 0; // slot[0]: the open lesson (1 = Up)
const SLOT_HALVES = 1; // slot[1]: its step in halves
const GATE_R = 3; // where she stands: kitten.js's circle radius, at its start (so she does not jump on the first frame)
const PROMPT_M = 2;
const OFFER_M = 6; // the cat this far from the gate: she trots after
const TROT_AWAY_M = 10; // ... for this far from the gate
const SIT_S = 3.2;
const LOOK_FIRST_S = 60; // following this long before the first "look!"
const LOOK_EVERY_S = 150;
const LOOK_MAX = 2; // a walk
const LOOK_GIVE_UP_S = 20;
const LOOK_AHEAD_M = 6; // leadwait.js LEAD_AHEAD_M and LEAD_NEAR_M, as numbers (the module is not imported: it would join this chunk to another)
const LOOK_NEAR_M = 3.5;
const TROT_SPEED = 2.5;
const VOICE = { pitch: 1.35, rate: 1.3, gain: 0.85 }; // a kitten's (catvoice.js VOICES.ribbonkit)

/** @typedef {{ x: number, y: number, z: number }} V3 */
/** @typedef {import('three').Object3D} Obj */
/**
 * What the companion reads of the walk's session (game/session.js has the whole list).
 * @typedef {{ cat: Obj, kittenEnc?: { group: Obj | null } | null, kittenPlanKind?: string | null, perched?: { x: number, y: number, z: number, label?: string } | null,
 *   job?: { active?: boolean } | null, fight?: unknown, chasing?: unknown, rest?: unknown, lesson?: { finished?: boolean } | null,
 *   carry?: { items: { list: { id: string, kind: string, onGround: boolean, job?: boolean, story?: boolean, mesh: Obj }[] } } | null }} Sess
 * @typedef {{ scene: import('three').Scene, areaData: { spawn?: { x: number, z: number }, kittenHome?: { x: number, z: number } }, ground: { y(x: number, z: number): number, sameLevel?(ax: number, az: number, bx: number, bz: number): boolean },
 *   camera?: import('three').Camera, player?: { inWater?: boolean, swimming?: boolean }, hud: { setToastHold?(on: boolean): void },
 *   audio?: { meow?(v: number, p: number, voice?: object, kind?: string): void, trill?(v: number, p: number): void },
 *   log: { awardOnce(type: string, key: string, label: string): number }, reducedMotion?: boolean,
 *   progression: { state: import('../../types/save.js').State, savePlaceStory(apply: (state: import('../../types/save.js').State) => boolean): boolean } }} Walk
 * @typedef {{ place: string, resumed?: boolean, note: (where: string, err: unknown) => void, walk: Record<string, unknown> }} Opts
 */

const dist2 = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
// the way the cats are turned (leadwait.js yawToward)
const yawToward = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => Math.atan2(tx - x, tz - z) + Math.PI;
function turn(/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ k) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return from + d * Math.min(1, k);
}

/** @param {Sess} session @param {Walk} walk @param {{ quiet: () => boolean, place: string }} extra */
function createMochi(session, walk, extra) {
  const log = createMochiLog();
  const record = () => storyRecord(walk.progression.state, RECORD);
  const write = (/** @type {import('../../types/placestory.js').PlaceStoryChange} */ change) => walk.progression.savePlaceStory((state) => writePlaceStory(state, RECORD, change));
  const start = record();
  const lesson = createLesson({ halves: start.slot[SLOT_HALVES], open: start.slot[SLOT_OPEN] === 1, learned: (start.flags & FLAG_UP) !== 0 });
  if (lesson.s.learned && start.slot[SLOT_OPEN]) write({ slot: [SLOT_OPEN, 0] }); // (a merge can leave a slot that the flags have outgrown)

  const track = F.createTrack();
  const later = /** @type {{ t: number, fn: () => void }[]} */ ([]);
  const kitOf = () => session.kittenEnc?.group ?? null;
  let mine = /** @type {Obj | null} */ (null); // her group, while this holds her
  const own = { scale: new THREE.Vector3(), order: /** @type {import('three').EulerOrder} */ ('XYZ') };
  let collar = /** @type {ReturnType<typeof createCollar> | null} */ (null);

  let mode = /** @type {'gate' | 'trot' | 'sit' | 'home' | 'circle' | 'follow' | 'look'} */ ('gate');
  let clock = 0; // the walk's seconds
  let modeT = 0;
  let poseT = 0;
  let follower = /** @type {F.Follower | null} */ (null);
  let gate = /** @type {{ x: number, z: number } | null} */ (null);
  let offered = false; // she has trotted after the cat since it was last near her
  let yaw = 0;
  let prevPerch = /** @type {Sess['perched']} */ (null);
  let tryBase = /** @type {V3 | null} */ (null);
  let tryLand = /** @type {V3 | null} */ (null);
  let drawn = /** @type {import('./pose.js').Pose} */ (P.rest());
  // the walk's measures (design 6.2), written once when it ends
  const stats = { greeted: false, greetS: 0, metres: 0, putBack: 0, looks: 0, followed: 0 };
  let followS = 0; let nextLook = LOOK_FIRST_S; let lookTarget = /** @type {{ id: string, x: number, z: number } | null} */ (null); let waitS = 0; let lookWait = false; let everMine = false;
  let toastHeld = false;
  // the camera's frustum, for "out of view"
  const frustum = new THREE.Frustum(); const pv = new THREE.Matrix4(); const ball = new THREE.Sphere(new THREE.Vector3(), 0.5);
  let seeing = false;

  const say = (/** @type {() => void} */ fn) => { try { fn(); } catch { /* sound is optional */ } };
  const chirp = (/** @type {number} */ p = 1.6) => say(() => walk.audio?.meow?.(0.45, p, VOICE, 'chirp'));
  const cantSound = () => { say(() => walk.audio?.meow?.(0.4, 1.7, VOICE, 'mew')); later.push({ t: 0.35, fn: () => say(() => walk.audio?.meow?.(0.4, 1.3, VOICE, 'mew')) }); };
  const trillSound = () => { say(() => walk.audio?.trill?.(0.8, 1.9)); later.push({ t: 0.3, fn: () => say(() => walk.audio?.trill?.(0.8, 2.3)) }); };
  const mew = () => say(() => walk.audio?.meow?.(0.4, 1.5, VOICE, 'mew'));

  const tagOf = () => {
    const p = session.perched;
    if (p && p.y >= UP_MIN_M) return 'hop';
    return walk.player?.inWater === true || walk.player?.swimming === true ? 'swim' : 'walk';
  };
  const learned = () => new Set(lesson.s.learned ? ['hop'] : []);

  function take(/** @type {Obj} */ k) {
    mine = k; everMine = true;
    k.userData.jobHeld = true;
    own.scale.copy(k.scale); own.order = k.rotation.order; k.rotation.order = 'YXZ';
    const home = walk.areaData.kittenHome ?? walk.areaData.spawn ?? { x: k.position.x, z: k.position.z };
    gate = { x: home.x + GATE_R, z: home.z };
    k.position.set(gate.x, walk.ground.y(gate.x, gate.z), gate.z);
    yaw = k.rotation.y;
    collar = createCollar(k);
    collar.set(beads());
  }
  function release() {
    if (!mine) return;
    mine.userData.jobHeld = false;
    mine.scale.copy(own.scale); mine.rotation.order = own.order; mine.rotation.x = 0; mine.rotation.z = 0;
    collar?.dispose(); collar = null;
    mine = null;
    if (toastHeld) { toastHeld = false; walk.hud.setToastHold?.(false); }
  }
  const beads = () => (lesson.s.learned || (record().flags & FLAG_UP) ? 1 : 0);

  // where the camera looks (a frustum, once a frame)
  function lookAtCamera() {
    const cam = walk.camera;
    if (!cam) { seeing = false; return; }
    pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pv);
    seeing = true;
  }
  const view = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { ball.center.set(x, y + 0.2, z); return frustum.intersectsSphere(ball); };

  // ---- the lesson's saved half-steps and the beat's events
  const saveLesson = () => { const [open, halves] = lesson.slots(); write({ slot: [SLOT_OPEN, open] }); write({ slot: [SLOT_HALVES, halves] }); };
  const row = (/** @type {string} */ ev) => log.beat({ lesson: 'up', ev, secs: Math.round(clock), halves: lesson.s.halves });
  // where she tries from and where she would land: from where she stands when that is near the thing, else a step from it
  function perchBase(/** @type {{ x: number, y: number, z: number }} */ p, /** @type {V3} */ from) {
    const d = dist2(from, p) || 1;
    const ux = (from.x - p.x) / d; const uz = (from.z - p.z) / d;
    tryBase = d <= 2.5 ? { x: from.x, y: 0, z: from.z } : { x: p.x + ux * 1.1, y: 0, z: p.z + uz * 1.1 };
    tryLand = { x: p.x + ux * 0.45, y: p.y, z: p.z + uz * 0.45 };
  }

  function lessonStep(/** @type {number} */ dt, /** @type {V3} */ cat, /** @type {{ blocked: string | null }} */ res) {
    const k = /** @type {Obj} */ (mine);
    const perch = session.perched ?? null;
    const near = dist2(k.position, cat) <= SHOW_RANGE_M;
    if (perch && perch !== prevPerch && perch.y >= UP_MIN_M && near && lesson.show(true)) { // a show: the child hopped up again, in her sight
      saveLesson(); row('show');
      perchBase(perch, k.position);
    }
    prevPerch = perch;
    if (!lesson.s.learned && perch && res.blocked === 'hop' && near && lesson.cant()) { // she is at the foot of a hop she cannot make
      saveLesson(); row('cant'); cantSound();
      perchBase(perch, k.position);
    }
    const ev = lesson.update(dt);
    if (ev === 'try') { row('try'); chirp(); }
    if (ev === 'won') { // got it: the trill, a turn, the bead
      write({ flags: FLAG_UP, step: STEP_UP }); saveLesson(); row('learned');
      walk.log.awardOnce('quest', `placestory-${RECORD}`, 'Mochi learned to hop up');
      trillSound(); collar?.set(beads());
      if (tryLand && follower) { follower.x = tryLand.x; follower.y = walk.ground.y(tryLand.x, tryLand.z) + tryLand.y; follower.z = tryLand.z; }
    }
    if (ev === 'failed') cantSound();
    const held = lesson.beat();
    if (held !== toastHeld) { toastHeld = held; walk.hud.setToastHold?.(held); } // the walk's own toasts wait for her beat
  }

  // her drawn pose from the lesson's phase; the try also moves her
  function lessonPose(/** @type {Obj} */ k) {
    const s = lesson.s;
    if (s.phase === 'cant') return P.cant(s.t);
    if (s.phase === 'watch') return P.sit();
    if (s.phase === 'delay') return P.watching(s.t);
    if (s.phase === 'try' && tryBase && tryLand) {
      const p = P.tryPose(s.kind, s.t);
      k.position.x = tryBase.x + (tryLand.x - tryBase.x) * p.u; k.position.z = tryBase.z + (tryLand.z - tryBase.z) * p.u;
      k.position.y = walk.ground.y(k.position.x, k.position.z) + tryLand.y * p.h + p.y;
      return p;
    }
    if (s.phase === 'payoff' && tryLand) { k.position.set(tryLand.x, walk.ground.y(tryLand.x, tryLand.z) + tryLand.y, tryLand.z); return P.didIt(s.t); }
    return P.rest();
  }

  // ---- the greeting
  const prompt = (/** @type {V3} */ cat) => {
    const k = mine;
    if (!k || mode === 'follow' || mode === 'look' || mode === 'circle') return null;
    return dist2(cat, k.position) < PROMPT_M && (walk.ground.sameLevel?.(cat.x, cat.z, k.position.x, k.position.z) ?? true) ? 'E — nuzzle Mochi' : null;
  };
  function greet() {
    if (!mine) return;
    walk.log.awardOnce('pet', 'kitten-nuzzle', 'a nuzzle from Mochi'); // (the walk's own nuzzle, which this press stands in for)
    if (!stats.greeted) { stats.greeted = true; stats.greetS = Math.round(clock); }
    write({ step: STEP_GREETED });
    mode = 'circle'; modeT = 0; poseT = 0;
    chirp(1.8);
  }

  function enter(/** @type {typeof mode} */ m) { mode = m; modeT = 0; if (m !== 'follow' && m !== 'trot') follower = null; }
  const startFollow = (/** @type {V3} */ cat, /** @type {Obj} */ k) => { follower = F.createFollower(track, { x: k.position.x, y: k.position.y, z: k.position.z }, cat); };
  const toFollow = (/** @type {V3} */ cat, /** @type {Obj} */ k) => { startFollow(cat, k); enter('follow'); };

  // a small find lying about that the cat has not taken: the nearest between 5 and 30 m off
  function findThing(/** @type {V3} */ cat) {
    /** @type {NonNullable<Sess['carry']>['items']['list'][number] | null} */ let best = null; let bestD = 30;
    for (const it of session.carry?.items.list ?? []) {
      if (!it.onGround || it.job || it.story) continue;
      const d = dist2(it.mesh.position, cat);
      if (d >= 5 && d < bestD) { best = it; bestD = d; }
    }
    return best ? { id: best.id, x: best.mesh.position.x, z: best.mesh.position.z } : null;
  }

  // ---- one frame of each mode; each gives back her pose
  const faceCat = (/** @type {Obj} */ k, /** @type {V3} */ cat, /** @type {number} */ rate) => { yaw = turn(yaw, yawToward(k.position.x, k.position.z, cat.x, cat.z), rate); };
  // walks her toward (x, z) at `speed`; true on arrival
  function walkTo(/** @type {Obj} */ k, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ speed, /** @type {number} */ dt) {
    const d = dist2(k.position, { x, z });
    if (d < 0.4) return true;
    const m = Math.min(d, speed * dt);
    yaw = turn(yaw, Math.atan2(x - k.position.x, z - k.position.z) + Math.PI, 12 * dt);
    k.position.x += ((x - k.position.x) / d) * m; k.position.z += ((z - k.position.z) / d) * m;
    return false;
  }

  function gateStep(/** @type {Obj} */ k, /** @type {V3} */ cat, /** @type {number} */ dt, /** @type {boolean} */ quiet, /** @type {{ x: number, z: number }} */ g) {
    faceCat(k, cat, 5 * dt);
    if (dist2(cat, g) < 4) offered = false;
    if (!quiet && !offered && dist2(cat, g) > OFFER_M) { offered = true; startFollow(cat, k); enter('trot'); return P.rest(); }
    if (dist2(cat, g) < 14) { if (poseT % 3 < dt) chirp(); return P.bow(poseT); }
    return P.rest();
  }

  function trailStep(/** @type {Obj} */ k, /** @type {V3} */ cat, /** @type {number} */ dt, /** @type {string} */ tag, /** @type {boolean} */ quiet, /** @type {{ x: number, z: number }} */ g) {
    const f = /** @type {F.Follower} */ (follower);
    const following = mode === 'follow';
    const res = F.step(f, track, dt, cat, tag, { can: following ? learned() : new Set(), hold: lesson.beat(), inView: seeing ? view : undefined });
    k.position.set(f.x, f.y, f.z);
    if (res.relocated) { stats.putBack++; yaw = turn(yaw, yawToward(f.x, f.z, cat.x, cat.z), 1); }
    if (res.moving) yaw = turn(yaw, f.heading + Math.PI, 12 * dt);
    else if (!lesson.beat()) faceCat(k, cat, 3 * dt);
    let pose = res.moving ? P.trot(poseT, f.speed) : P.rest();
    if (!following) { // not greeted: about ten metres, then she sits, mews once and goes back
      if (dist2(k.position, g) >= TROT_AWAY_M || dist2(cat, k.position) > 25 || modeT > 15) { enter('sit'); mew(); }
      return pose;
    }
    stats.metres += res.ground; followS += dt;
    lessonStep(dt, cat, res);
    if (lesson.beat() || (lesson.s.phase === 'watch' && !res.moving)) pose = lessonPose(k);
    else if (!quiet && !res.moving && lesson.s.phase === 'idle' && followS >= nextLook && stats.looks < LOOK_MAX) {
      const t = findThing(cat);
      if (t) { lookTarget = t; waitS = 0; lookWait = false; stats.looks++; enter('look'); poseT = 0; chirp(1.9); } else nextLook = followS + 30;
    }
    return pose;
  }

  // "look!": ahead to the find, never over six metres from the cat (it waits until the cat is within three and a half), and back at heel after
  // twenty seconds unfollowed
  function lookStep(/** @type {Obj} */ k, /** @type {V3} */ cat, /** @type {number} */ dt) {
    const t = /** @type {{ id: string, x: number, z: number }} */ (lookTarget);
    const item = session.carry?.items.list.find((i) => i.id === t.id);
    const back = () => { nextLook = followS + LOOK_EVERY_S; toFollow(cat, k); };
    if (!item || !item.onGround) { stats.followed++; trillSound(); back(); return P.didIt(0); } // (the child took it)
    const d = dist2(k.position, cat);
    if (d > LOOK_AHEAD_M) lookWait = true; else if (d <= LOOK_NEAR_M) lookWait = false;
    const arrived = dist2(k.position, t) < 0.5;
    if (arrived || lookWait) { waitS += dt; if (waitS > LOOK_GIVE_UP_S) { back(); return P.rest(); } faceCat(k, cat, 5 * dt); return arrived ? P.lookAt(poseT) : P.rest(); }
    walkTo(k, t.x, t.z, TROT_SPEED, dt);
    k.position.y = walk.ground.y(k.position.x, k.position.z);
    return P.trot(poseT, TROT_SPEED);
  }

  /** @param {number} dt @param {V3} cat */
  function update(dt, cat) {
    clock += dt; modeT += dt; poseT += dt;
    for (let i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) { const { fn } = later[i]; later.splice(i, 1); fn(); } }
    const k = kitOf();
    const on = !coop.two && session.kittenPlanKind === 'home' && !!k && !(session.lesson && !session.lesson.finished) && !(k.userData.jobHeld && k !== mine);
    if (!on || !k) { release(); return; }
    if (!mine) take(k);
    lookAtCamera();
    const tag = tagOf();
    F.record(track, cat, tag);
    const g = /** @type {{ x: number, z: number }} */ (gate);
    const quiet = extra.quiet() || !!session.job?.active || !!session.fight || !!session.chasing || !!session.rest;
    let pose = P.rest();
    if (mode === 'gate') pose = gateStep(k, cat, dt, quiet, g);
    else if (mode === 'circle') { pose = P.circle(modeT); if (modeT > 1.2) toFollow(cat, k); }
    else if (mode === 'trot' || mode === 'follow') pose = trailStep(k, cat, dt, tag, quiet, g);
    else if (mode === 'sit') { pose = P.sit(); faceCat(k, cat, 5 * dt); if (modeT > SIT_S) enter('home'); }
    else if (mode === 'home') { if (walkTo(k, g.x, g.z, 2.4, dt)) enter('gate'); else pose = P.trot(poseT, 2.4); }
    else if (mode === 'look') pose = lookStep(k, cat, dt);
    if (mode === 'gate' || mode === 'circle' || mode === 'sit' || mode === 'home' || mode === 'look') k.position.y = walk.ground.y(k.position.x, k.position.z);
    draw(k, pose);
  }

  function draw(/** @type {Obj} */ k, /** @type {import('./pose.js').Pose} */ pose) {
    drawn = pose;
    k.position.y += mode === 'follow' && lesson.s.phase === 'try' ? 0 : pose.y; // (the try puts its own lift in)
    k.rotation.y = yaw + pose.yaw;
    k.rotation.x = pose.pitch; k.rotation.z = pose.roll;
    k.scale.set(own.scale.x, own.scale.y * pose.squash, own.scale.z);
  }

  function dispose() {
    release();
    if (everMine && clock > 5) log.walk({ place: extra.place, greeted: stats.greeted, greetS: stats.greetS, metres: Math.round(stats.metres), putBack: stats.putBack, looks: stats.looks, followed: stats.followed });
  }
  return { update, prompt, interact: greet, dispose, lesson, get mode() { return mode; }, get drawn() { return drawn; } };
}

// What the walk calls on `session.story`: the place's own story (or none) with Mochi beside it.
/** @param {unknown} session @param {import('../../types/placestory.js').StoryLive & { offer?: Function, host?: unknown } | null} inner @param {Opts} o */
export function joinMochi(session, inner, o) {
  const sess = /** @type {Sess} */ (session);
  const walk = /** @type {Walk} */ (/** @type {unknown} */ (o.walk));
  const mochi = createMochi(sess, walk, { quiet: () => !!inner?.busy?.(), place: o.place });
  let line = /** @type {string | null} */ (null);
  const safe = (/** @type {() => void} */ fn) => { try { fn(); } catch (err) { o.note('area', err); } };
  return {
    host: inner?.host,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {import('three').Vector3} */ catPos) {
      inner?.update?.(dt, t, catPos);
      safe(() => mochi.update(dt, catPos));
    },
    // her nuzzle prompt is offered when the place's own story offers nothing
    offer(/** @type {{ cat: { position: import('three').Vector3 }, prompt: { kind?: string, data?: unknown } | null }} */ s, /** @type {(text: string) => void} */ setPrompt) {
      line = null;
      inner?.offer?.(s, setPrompt);
      if (s.prompt?.kind === 'story' || inner?.busy?.()) return;
      /** @type {string | null} */ let mine = null; safe(() => { mine = mochi.prompt(s.cat.position); });
      if (!mine) return;
      line = mine;
      s.prompt = { kind: 'story', data: this };
      setPrompt(mine);
    },
    interact() { if (line) { line = null; safe(() => mochi.interact()); } else inner?.interact?.(); },
    settled() { inner?.settled?.(); },
    meow(/** @type {import('three').Vector3} */ catPos) { inner?.meow?.(catPos); },
    jump: () => inner?.jump?.() === true,
    busy: () => inner?.busy?.() === true,
    noClimb: () => inner?.noClimb?.() === true,
    softPaws: () => inner?.softPaws?.() === true,
    paw: () => inner?.paw?.() ?? null,
    dispose() { safe(() => mochi.dispose()); inner?.dispose?.(); },
    mochi,
  };
}
