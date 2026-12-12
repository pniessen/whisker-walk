// Mochi Grows Up, slice 1: "She comes along, and she can't get up" (docs/superpowers/specs/2026-12-06-new-arcs-design.md,
// sections 4 and 5). A lazy chunk, fetched by placestory/hook.js unless ?mochi=0 and only in the Neighbourhood and the Park,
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
import { cuesOn } from '../../cues.js';
import { mochiCue } from './cue.js';
import { storyRecord, writePlaceStory } from '../change.js';
import * as F from './follow.js';
import { createLesson, UP_MIN_M, SHOW_RANGE_M } from './lesson.js';
import * as P from './pose.js';
import { createCollar } from './look.js';
import { createMochiLog } from './log.js';
import { createMochiCamera } from './camera.js';
import { FLAG_UP, FLAG_HUSH, HAYLOFT, SLOT_SHELF, mochiShelfDue } from './next.js';
import { makeHusk, BASKET, SHELF } from './corner.js';
import { createPreyWatch, createHayHost, createShelf, lessonPose as lessonPoseOf, findThing as findNear, hushTryPath, hushAsk, createSight, tagOf as tagFor } from './slice2.js';

export const RECORD = 'mochi';
export const STEP_GREETED = 1;
export const STEP_UP = 2;
export { FLAG_UP, FLAG_HUSH }; // flags bit 0: Up is learned, bit 1: Hush (bits 0 to 5 are the six lessons; next.js)
const SLOT_OPEN = 0; // slot[0]: the open lesson (1 = Up, 2 = Hush)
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
const MOUTH_Y = -0.05; // where a cat's mouth is, in her head's space
const CREEP_R = 1.8; // the cat creeps this near to prey: the show counts (errands/stalk.js POUNCE_R)
const HUSH_NOTICE_M = 9; // prey this near the cat: she rushes at it, the first time (her can't)
const VOICE = { pitch: 1.35, rate: 1.3, gain: 0.85 }; // a kitten's (catvoice.js VOICES.ribbonkit)

/** @typedef {{ x: number, y: number, z: number }} V3 */
/** @typedef {import('three').Object3D} Obj */
/** @typedef {{ id: string, type: string, fleeing?: boolean, hidden?: boolean, group?: Obj }} Prey */
/**
 * What the companion reads of the walk's session (game/session.js has the whole list).
 * @typedef {{ cat: Obj, kittenEnc?: { group: Obj | null } | null, kittenPlanKind?: string | null, perched?: { x: number, y: number, z: number, label?: string } | null,
 *   job?: { active?: boolean } | null, fight?: unknown, chasing?: unknown, rest?: unknown, lesson?: { finished?: boolean } | null,
 *   carry?: { items: { list: { id: string, kind: string, onGround: boolean, job?: boolean, story?: boolean, mesh: Obj }[] } } | null }} Sess
 * @typedef {{ scene: import('three').Scene, areaData: { spawn?: { x: number, z: number }, kittenHome?: { x: number, z: number } }, ground: { y(x: number, z: number): number, sameLevel?(ax: number, az: number, bx: number, bz: number): boolean },
 *   camera?: import('three').Camera, player?: { inWater?: boolean, swimming?: boolean, stalking?: boolean }, hud: { setToastHold?(on: boolean): void },
 *   critters?: { list: unknown[] },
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

/** @param {Sess} session @param {Walk} walk @param {{ quiet: () => boolean, place: string, note: (where: string, err: unknown) => void }} extra */
function createMochi(session, walk, extra) {
  const log = createMochiLog();
  const record = () => storyRecord(walk.progression.state, RECORD);
  const write = (/** @type {import('../../types/placestory.js').PlaceStoryChange} */ change) => walk.progression.savePlaceStory((state) => writePlaceStory(state, RECORD, change));
  const start = record();
  const up = createLesson({ halves: start.slot[SLOT_OPEN] === 1 ? start.slot[SLOT_HALVES] : 0, open: start.slot[SLOT_OPEN] === 1, learned: (start.flags & FLAG_UP) !== 0 });
  const hush = createLesson({ halves: start.slot[SLOT_OPEN] === 2 ? start.slot[SLOT_HALVES] : 0, open: start.slot[SLOT_OPEN] === 2, learned: (start.flags & FLAG_HUSH) !== 0 });
  // the lesson in hand: Up first; Hush once the Hayloft is done (or was left open)
  let lesson = up.s.learned && !hush.s.learned && ((start.flags & HAYLOFT.done) !== 0 || start.slot[SLOT_OPEN] === 2) ? hush : up;
  if ((up.s.learned && start.slot[SLOT_OPEN] === 1) || (hush.s.learned && start.slot[SLOT_OPEN] === 2)) write({ slot: [SLOT_OPEN, 0] }); // (a merge can leave a slot that the flags have outgrown)

  const track = F.createTrack();
  const later = /** @type {{ t: number, fn: () => void }[]} */ ([]);
  const kitOf = () => session.kittenEnc?.group ?? null;
  let mine = /** @type {Obj | null} */ (null); // her group, while this holds her
  const own = { scale: new THREE.Vector3(), order: /** @type {import('three').EulerOrder} */ ('XYZ') };
  let collar = /** @type {ReturnType<typeof createCollar> | null} */ (null);
  // slice 2: her corner of the den, the camera that holds both cats in a beat, the Farm's Hayloft (its own lazy chunk), what is in her mouth
  const shelf = extra.place === 'den' ? createShelf(walk, start.slot[SLOT_SHELF], record, write) : null;
  const cam = extra.place === 'den' ? null : createMochiCamera(/** @type {never} */ (walk));
  const camWant = { hold: false, shot: /** @type {{ pos: V3, look: V3 } | null} */ (null) };
  let carrying = /** @type {Obj | null} */ (null);

  let mode = /** @type {'gate' | 'trot' | 'sit' | 'home' | 'circle' | 'follow' | 'look' | 'hay' | 'shelve'} */ ('gate');
  let clock = 0; // the walk's seconds
  let modeT = 0;
  let poseT = 0;
  let follower = /** @type {F.Follower | null} */ (null);
  let gate = /** @type {{ x: number, z: number } | null} */ (null);
  let offered = false; // she has trotted after the cat since it was last near her
  let yaw = 0;
  let prevPerch = /** @type {Sess['perched']} */ (null);
  let tryBase = /** @type {V3 | null} */ (null);
  let tryLand = /** @type {V3 | null} */ (null); let askAt = /** @type {ReturnType<typeof hushAsk>} */ (null);
  let drawn = /** @type {import('./pose.js').Pose} */ (P.rest());
  // the walk's measures (design 6.2), written once when it ends
  const stats = { greeted: false, greetS: 0, metres: 0, putBack: 0, looks: 0, followed: 0 };
  let followS = 0; let nextLook = LOOK_FIRST_S; let lookTarget = /** @type {{ id: string, x: number, z: number } | null} */ (null); let waitS = 0; let lookWait = false; let everMine = false;
  let toastHeld = false;
  const sight = createSight(walk); // (the camera's frustum, for "out of view")

  const say = (/** @type {() => void} */ fn) => { try { fn(); } catch { /* sound is optional */ } };
  const chirp = (/** @type {number} */ p = 1.6) => say(() => walk.audio?.meow?.(0.45, p, VOICE, 'chirp'));
  const cantSound = () => { say(() => walk.audio?.meow?.(0.4, 1.7, VOICE, 'mew')); later.push({ t: 0.35, fn: () => say(() => walk.audio?.meow?.(0.4, 1.3, VOICE, 'mew')) }); };
  const trillSound = () => { say(() => walk.audio?.trill?.(0.8, 1.9)); later.push({ t: 0.3, fn: () => say(() => walk.audio?.trill?.(0.8, 2.3)) }); };
  const mew = () => say(() => walk.audio?.meow?.(0.4, 1.5, VOICE, 'mew'));

  const tagOf = () => tagFor(session, walk, UP_MIN_M);
  const learned = () => new Set(up.s.learned ? ['hop'] : []);

  function take(/** @type {Obj} */ k) {
    mine = k; everMine = true;
    k.userData.jobHeld = true;
    own.scale.copy(k.scale); own.order = k.rotation.order; k.rotation.order = 'YXZ';
    const home = walk.areaData.kittenHome ?? walk.areaData.spawn ?? { x: k.position.x, z: k.position.z };
    gate = extra.place === 'den' ? { x: BASKET.x - 0.2, z: BASKET.z } : { x: home.x + GATE_R, z: home.z }; // (in the den she lives in her basket)
    k.position.set(gate.x, walk.ground.y(gate.x, gate.z), gate.z);
    if (extra.place === 'den' && mochiShelfDue({ kitten: { stage: 2 }, placeStories: { mochi: record() } })) { // a keepsake of hers to put on the shelf: in from the door with it in her mouth
      const door = walk.areaData.spawn ?? { x: 0, z: 4 };
      k.position.set(door.x + 1.2, walk.ground.y(door.x + 1.2, door.z), door.z); mode = 'shelve'; modeT = 0; mouth(makeHusk());
    }
    yaw = k.rotation.y;
    collar = createCollar(k);
    dressCollar();
    if (carrying) mouth(carrying);
  }
  function release() {
    if (!mine) return;
    mine.userData.jobHeld = mine.userData.noNuzzle = false;
    mine.scale.copy(own.scale); mine.rotation.order = own.order; mine.rotation.x = 0; mine.rotation.z = 0;
    collar?.dispose(); collar = null;
    mine = null;
    if (toastHeld) { toastHeld = false; walk.hud.setToastHold?.(false); }
  }
  const dressCollar = () => { collar?.set(beads()); collar?.rim(0, (record().flags & HAYLOFT.clean) !== 0); }; // (a gold rim on the Up bead: the Hayloft done without a tumble)
  const beads = () => ((up.s.learned || (record().flags & FLAG_UP) ? 1 : 0) + (hush.s.learned || (record().flags & FLAG_HUSH) ? 1 : 0));

  // what is in her mouth (the corn-husk mouse): on her head, where a cat's mouth is; null puts it down
  function mouth(/** @type {Obj | null} */ m) {
    carrying?.removeFromParent();
    carrying = m;
    const head = mine?.userData.parts?.head;
    if (m && head) { head.add(m); m.position.set(0, MOUTH_Y, -0.17); m.rotation.y = Math.PI; }
  }

  // ---- the lesson's saved half-steps and the beat's events
  const saveLesson = () => { const [open, halves] = lesson.slots(); write({ slot: [SLOT_OPEN, open && lesson === hush ? 2 : open] }); write({ slot: [SLOT_HALVES, halves] }); };
  const row = (/** @type {string} */ ev) => log.beat({ lesson: lesson === hush ? 'hush' : 'up', ev, secs: Math.round(clock), halves: lesson.s.halves });
  // where she tries from and where she would land: from where she stands when that is near the thing, else a step from it
  function perchBase(/** @type {{ x: number, y: number, z: number }} */ p, /** @type {V3} */ from) {
    const d = dist2(from, p) || 1;
    const ux = (from.x - p.x) / d; const uz = (from.z - p.z) / d;
    tryBase = d <= 2.5 ? { x: from.x, y: 0, z: from.z } : { x: p.x + ux * 1.1, y: 0, z: p.z + uz * 1.1 };
    tryLand = { x: p.x + ux * 0.45, y: p.y, z: p.z + uz * 0.45 };
  }

  // Hush: the nearest prey (critters.js) and whether it has bolted since the cat began to creep up on it
  const { stalk, near: preyNear } = createPreyWatch(walk);
  // the Hush lesson's show (the cat creeps to pouncing range of prey within 8 m of her, clean when nothing bolted) and her can't
  function hushDetect(/** @type {V3} */ cat, /** @type {Obj} */ k) {
    const near = dist2(k.position, cat) <= SHOW_RANGE_M;
    const p = preyNear(cat); askAt = hushAsk(lesson.s, p); // (the mark for the next show)
    if (!p || !near || !walk.player?.stalking) return;
    const at = /** @type {Obj} */ (p.c.group).position;
    if (p.d <= CREEP_R && !p.c.fleeing && lesson.show(!stalk.bolted)) { // a show, in her sight
      saveLesson(); row(stalk.bolted ? 'show-sloppy' : 'show');
      ({ base: tryBase, land: tryLand } = hushTryPath(k.position, at, sight.on ? { view: sight.view, cat } : undefined));
      return;
    }
    if (p.d <= HUSH_NOTICE_M && !p.c.fleeing && lesson.cant()) { saveLesson(); row('cant'); cantSound(); tryBase = null; tryLand = null; } // (rushing at it: she has not learned to be quiet)
  }

  function lessonStep(/** @type {number} */ dt, /** @type {V3} */ cat, /** @type {{ blocked: string | null }} */ res) {
    const k = /** @type {Obj} */ (mine);
    const perch = session.perched ?? null;
    if (lesson === hush) hushDetect(cat, k);
    else {
      const near = dist2(k.position, cat) <= SHOW_RANGE_M;
      if (perch && perch !== prevPerch && perch.y >= UP_MIN_M && near && lesson.show(true)) { // a show: the child hopped up again, in her sight
        saveLesson(); row('show');
        perchBase(perch, k.position);
      }
      if (!lesson.s.learned && perch && res.blocked === 'hop' && near && lesson.cant()) { // she is at the foot of a hop she cannot make
        saveLesson(); row('cant'); cantSound();
        perchBase(perch, k.position);
      }
    }
    prevPerch = perch;
    const ev = lesson.update(dt);
    if (ev === 'try') { row('try'); chirp(); }
    if (ev === 'won' && lesson === hush) { // quiet as a mouse: the trill, a turn, the second bead
      write({ flags: FLAG_HUSH }); saveLesson(); row('learned');
      walk.log.awardOnce('quest', `placestory-${RECORD}-hush`, 'Mochi learned to hush');
      trillSound(); dressCollar();
    } else if (ev === 'won') { // got it: the trill, a turn, the bead
      write({ flags: FLAG_UP, step: STEP_UP }); saveLesson(); row('learned');
      walk.log.awardOnce('quest', `placestory-${RECORD}`, 'Mochi learned to hop up');
      trillSound(); dressCollar();
      if (tryLand && follower) { follower.x = tryLand.x; follower.y = walk.ground.y(tryLand.x, tryLand.z) + tryLand.y; follower.z = tryLand.z; }
    }
    if (ev === 'failed') cantSound();
    const held = lesson.beat();
    if (held !== toastHeld) { toastHeld = held; walk.hud.setToastHold?.(held); } // the walk's own toasts wait for her beat
  }

  const lessonPose = (/** @type {Obj} */ k) => lessonPoseOf(lesson, lesson === hush, { base: tryBase, land: tryLand }, walk.ground, k); // her drawn pose from the lesson's phase; the try also moves her

  const away = () => mode === 'follow' || mode === 'look' || mode === 'circle' || mode === 'hay' || mode === 'shelve'; // (the greeting: none is offered then)
  const prompt = (/** @type {V3} */ cat) => {
    const k = mine;
    if (!k || away()) return null;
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

  const findThing = (/** @type {V3} */ cat) => findNear(session.carry?.items.list ?? [], cat);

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
    const creeping = following && hush.s.learned && !!walk.player?.stalking && !lesson.beat(); // (Hush learned: she goes flat and still when the cat creeps, and never spoils a stalk)
    const res = F.step(f, track, dt, cat, tag, { can: following ? learned() : new Set(), hold: lesson.beat() || creeping, inView: sight.on ? sight.view : undefined });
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
    if (creeping) pose = P.creep(poseT);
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

  // the Hayloft's kit (hayloft.js): the walk, the save, her sounds and rows in the log; the Hush lesson begins when it ends
  function startHush() {
    lesson = hush;
    if (hush.s.learned || !hush.cant()) return;
    write({ slot: [SLOT_OPEN, 2] }); write({ slot: [SLOT_HALVES, 0] }); row('cant'); cantSound();
  }
  const kit = {
    walk, session, write, sound: { chirp, trill: trillSound, cant: cantSound, mew }, startHush, mouth,
    award: () => walk.log.awardOnce('quest', `placestory-${RECORD}-hayloft`, 'Mochi climbed to the hayloft'),
    row: (/** @type {string} */ ev) => log.beat({ lesson: 'hayloft', ev, secs: Math.round(clock), halves: hayHost.hay?.climb.s.total ?? 0 }),
  };
  const hayHost = createHayHost({ extra, kit, upLearned: () => up.s.learned, flags: () => record().flags });

  /** @param {number} dt @param {V3} cat */
  function update(dt, cat) {
    clock += dt; modeT += dt; poseT += dt;
    for (let i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) { const { fn } = later[i]; later.splice(i, 1); fn(); } }
    const k = kitOf();
    const on = !coop.two && session.kittenPlanKind === 'home' && !!k && !(session.lesson && !session.lesson.finished) && !(k.userData.jobHeld && k !== mine);
    if (!on || !k) { release(); return; }
    if (!mine) take(k);
    sight.update();
    const tag = tagOf();
    F.record(track, cat, tag);
    const g = /** @type {{ x: number, z: number }} */ (gate);
    const quiet = extra.quiet() || !!session.job?.active || !!session.fight || !!session.chasing || !!session.rest;
    hayHost.want();
    camWant.shot = null; camWant.hold = false;
    const hay = hayHost.hay;
    if (hay) { // the Hayloft: it holds her through the climb, the pay-off and the want; before and after, she is the follower's
      const r = hay.update(dt, cat, k, { following: mode === 'follow', quiet });
      camWant.shot = r?.shot ?? null; camWant.hold = !!r?.hold;
      if (r?.held) {
        if (mode !== 'hay') enter('hay');
        k.position.set(r.x, r.y, r.z); if (r.yaw !== null) yaw = r.yaw;
        draw(k, r.pose); cam?.update(dt, cat, k.position, camWant);
        return;
      }
      if (mode === 'hay') toFollow(cat, k);
    }
    let pose = P.rest();
    if (mode === 'gate') pose = gateStep(k, cat, dt, quiet, g);
    else if (mode === 'circle') { pose = P.circle(modeT); if (modeT > 1.2) toFollow(cat, k); }
    else if (mode === 'trot' || mode === 'follow') pose = trailStep(k, cat, dt, tag, quiet, g);
    else if (mode === 'sit') { pose = P.sit(); faceCat(k, cat, 5 * dt); if (modeT > SIT_S) enter('home'); }
    else if (mode === 'home') { if (walkTo(k, g.x, g.z, 2.4, dt)) enter('gate'); else pose = P.trot(poseT, 2.4); }
    else if (mode === 'look') pose = lookStep(k, cat, dt);
    else if (mode === 'shelve') { // the den: in from the door with a keepsake, onto her shelf, and home to her basket
      if (walkTo(k, SHELF.front, SHELF.z, 2.8, dt)) { shelf?.put(); mouth(null); trillSound(); enter('home'); pose = P.didIt(0); } else pose = P.trot(poseT, 2.8);
    }
    if (mode === 'gate' || mode === 'shelve' || mode === 'circle' || mode === 'sit' || mode === 'home' || mode === 'look') k.position.y = walk.ground.y(k.position.x, k.position.z);
    draw(k, pose);
    if (cam) { camWant.hold = camWant.hold || lesson.beat(); cam.update(dt, cat, k.position, camWant); }
  }

  function draw(/** @type {Obj} */ k, /** @type {import('./pose.js').Pose} */ pose) {
    drawn = pose; k.userData.noNuzzle = away(); // (the walk's own nuzzle offer too: kitten.js)
    k.position.y += mode === 'follow' && lesson.s.phase === 'try' ? 0 : pose.y; // (the try puts its own lift in)
    k.rotation.y = yaw + pose.yaw;
    k.rotation.x = pose.pitch; k.rotation.z = pose.roll;
    k.scale.set(own.scale.x, own.scale.y * pose.squash, own.scale.z);
  }

  function dispose() {
    hayHost.dispose(); shelf?.dispose();
    release();
    if (everMine && clock > 5) log.walk({ place: extra.place, greeted: stats.greeted, greetS: stats.greetS, metres: Math.round(stats.metres), putBack: stats.putBack, looks: stats.looks, followed: stats.followed });
  }
  const cue = () => (coop.two ? null : mochiCue(mine, mode, stats.greeted, gate, lookTarget, lesson === hush ? askAt : null)); // (for the cue marks, ?cues=1)
  return { update, cue, prompt, interact: greet, dispose, get lesson() { return lesson; }, up, hush, get hay() { return hayHost.hay; }, get mode() { return mode; }, get drawn() { return drawn; } };
}

// What the walk calls on `session.story`: the place's own story (or none) with Mochi beside it.
/** @param {unknown} session @param {import('../../types/placestory.js').StoryLive & { offer?: Function, host?: unknown, cueOpen?: () => boolean } | null} inner @param {Opts} o */
export function joinMochi(session, inner, o) {
  const sess = /** @type {Sess} */ (session);
  const walk = /** @type {Walk} */ (/** @type {unknown} */ (o.walk));
  const mochi = createMochi(sess, walk, { quiet: () => !!inner?.busy?.(), place: o.place, note: o.note });
  let line = /** @type {string | null} */ (null);
  const safe = (/** @type {() => void} */ fn) => { try { fn(); } catch (err) { o.note('area', err); } };
  // ?cues=1: her own marks (the place's story has its own engine; one step at a time shows)
  /** @type {{ update(dt: number, cat: { x: number, z: number }, c: unknown): void, afterCamera(dt: number): void, dispose(): void } | null} */ let cues = null;
  let gone = false;
  if (cuesOn() && walk.scene) import('../cuestory.js').then((m) => { if (!gone) cues = m.createStoryCues(/** @type {never} */ ({ place: 'mochi', session, scene: walk.scene, ground: walk.ground, get cat() { return sess.cat; }, reducedMotion: !!walk.reducedMotion, walk })); }, (err) => o.note('area', err));
  return {
    ...inner, // every hook the place's story has, so the walk never calls one that is not there; those below add Mochi's part or answer with no story
    host: inner?.host,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {import('three').Vector3} */ catPos) {
      inner?.update?.(dt, t, catPos);
      safe(() => mochi.update(dt, catPos));
      if (cues) safe(() => cues?.update(dt, catPos, inner?.cueOpen?.() ? null : mochi.cue()));
    },
    afterCamera(/** @type {number} */ dt) { safe(() => { inner?.afterCamera?.(dt); cues?.afterCamera(dt); }); },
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
    near: (/** @type {import('three').Vector3} */ p) => /** @type {{ near?: (p: unknown) => boolean } | null} */ (inner)?.near?.(p) === true || !!mochi.prompt(p),
    noClimb: () => inner?.noClimb?.() === true,
    softPaws: () => inner?.softPaws?.() === true,
    paw: () => inner?.paw?.() ?? null,
    dispose() { gone = true; safe(() => cues?.dispose()); safe(() => mochi.dispose()); inner?.dispose?.(); },
    mochi,
  };
}
