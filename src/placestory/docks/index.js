// "WHERE DOES THE SUPPER GO?", the Docks' story (docs/story-host.md is the host). A lazy chunk. Scraps are left on a plate by the
// last market stall; a thin grey cat takes a piece and slips away. She follows it unseen to an old cat by an upturned rowboat, sits
// still until the old cat trusts her, and fishes the old cat's blanket and supper out of the canal from the punt: it glides straight
// across at one speed, so she must push off at the right moment. Three cats share supper, and the punt is hers.
//
// Saved: only state.placeStories.docks:
//   step    1 followed to the rowboat, 2 the old cat has decided, 3 both things fished out, 4 supper shared
//   flags   rules.js FLAG: the blanket, the supper, the punt is hers
//   keeps   bit 0 the sailor's neck scarf
//   slot 0  corners of the tail passed
// The guidance is in the world (the ear flick, pale lights over what to look at); the story says nothing in cards or toasts.
import * as THREE from 'three';
import { animateCat } from '../../cat/animator.js';
import { statParts, walkedId } from '../../catstats/held.js';
import { starsOf } from '../../catstats/stats.js';
import * as P from './props.js';
import { createRide } from './punt.js';
import { createFraming } from './frame.js';
import { dockCue } from './cue.js';
import { cuesOn } from '../../cues.js';
import { newFollow, stepFollow, newSit, stepSit, SIT_S, coverFor, newDrift, stepDrift, caught, FLAG } from './rules.js';
import { PLATE, PATH, CRATES, deckY, OLD, ROWBOAT, SIT, SUPPER_PLATE, STEPS_X, MOORINGS, DECK, DRIFT, R } from './layout.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {import('./rules.js').Mooring} Mooring */
/** @typedef {import('./rules.js').Thing} Thing */
/** @typedef {{ x: number, y: number, z: number }} At */
/** @typedef {{ meow?(v: number, p: number, voice: object, kind: string): void, purr?(s: number): void, creak?(v: number): void, chime?(): void, landThump?(): void, waterSplash?(k: string): void }} Audio */

export const AWARD = 'Where Does the Supper Go?';
const UPSTREAM = Math.PI / 5; // in portrait the camera turns this far toward the barge, so a thing is seen coming early
const GULL_S = 3.2;
const faceYaw = (/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => Math.atan2(from.x - to.x, from.z - to.z); // the cats face -z
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ player: import('./punt.js').Rider, camera?: THREE.Camera, audio?: Audio }} */ (/** @type {unknown} */ (host.walk));
  const { session } = host;
  const state = host.progression.state;
  const rec = host.record();
  const stars = (/** @type {string} */ stat) => { const s = statParts(state, walkedId(state), stat); return starsOf(s?.start ?? 1, s?.grow ?? 0); };
  const stealth = stars('stealth'), agility = stars('agility');
  const sound = (/** @type {string} */ name) => {
    const a = walk.audio;
    if (name === 'mew') a?.meow?.(0.45, 0.8, {}, 'mew');
    else if (name === 'purr') a?.purr?.(1.6);
    else if (name === 'creak') a?.creak?.(0.6);
    else if (name === 'chime') a?.chime?.();
    else if (name === 'thump') a?.landThump?.();
    else if (name === 'splash') a?.waterSplash?.('shake');
  };

  // a merge of two devices may leave these askew
  if (rec.flags & FLAG.PUNT || rec.done) { host.setFlags(FLAG.PUNT); host.finish(AWARD); host.keep(0); host.advance(4); } else if ((rec.flags & 3) === 3) host.advance(3);

  const gy = (/** @type {number} */ x, /** @type {number} */ z) => host.ground.y(x, z);
  const put = (/** @type {THREE.Object3D} */ o, /** @type {number} */ x, /** @type {number} */ z, lift = 0, yaw = 0) => {
    o.position.set(x, gy(x, z) + lift, z);
    o.rotation.y = yaw;
    return host.add(o);
  };
  // ---- the world ----------------------------------------------------------------
  put(P.plate('plate'), PLATE.x, PLATE.z);
  CRATES.forEach((c, i) => { put(P.crates(i), c.x, c.z, deckY(c.x, c.z)); host.addCollider({ x: c.x, z: c.z, r: 0.4 }); });
  put(P.rowboat(), ROWBOAT.x, ROWBOAT.z, 0, 1.2);
  host.addCollider({ x: ROWBOAT.x - 0.45, z: ROWBOAT.z - 0.18, r: 0.55 });
  host.addCollider({ x: ROWBOAT.x + 0.45, z: ROWBOAT.z + 0.18, r: 0.55 });
  const old = /** @type {THREE.Mesh} */ (put(P.oldCat(), OLD.x, OLD.z, 0, faceYaw(OLD, SIT)));
  host.addCollider({ x: OLD.x, z: OLD.z, r: 0.25 });
  const rug = put(P.mat(), SIT.x, SIT.z);
  put(P.steps(), 0, 0);
  put(P.deck(), DECK.x, DECK.z);
  const find = put(P.find(state.walks?.docks ?? 0), DECK.x, DECK.z, 0.34);
  const boat = put(P.punt(), MOORINGS.north.x, MOORINGS.north.z);
  const things = { blanket: put(P.blanket(), 0, 0), supper: put(P.supper(), 0, 0) };
  const grey = P.greyCat();
  host.add(grey.group);
  const sitter = put(P.greySitter(), SUPPER_PLATE.x, SUPPER_PLATE.z); // (show() seats it)
  const feast = put(P.plate('feast', true), SUPPER_PLATE.x, SUPPER_PLATE.z);
  const bird = put(P.gull(), 36, 9, 2.5);
  const light = host.add(P.glint('light'));

  const follow = host.step() < 1 ? newFollow(host.slot(0)) : null;
  let tailing = follow !== null;
  let sit = newSit();
  let gullT = 0, backT = 0, t = 0, findT = 0;
  let drift = /** @type {import('./rules.js').Drift | null} */ (null);
  let misses = 0, first = true;

  const has = (/** @type {number} */ bits) => host.hasFlags(bits);
  const ride = createRide({
    session: /** @type {import('./punt.js').Sess} */ (/** @type {unknown} */ (session)),
    player: walk.player, camera: walk.camera, boat, ground: host.ground,
    hers: () => has(FLAG.PUNT),
    // fishing: face across, and in portrait a little upstream; at the barge, face what washed up
    aim(at) {
      if (at === 'barge') return Math.PI / 2;
      if (host.step() !== 2) return null;
      const up = (globalThis.innerHeight ?? 0) > (globalThis.innerWidth ?? 0) ? UPSTREAM : 0;
      return at === 'north' ? up : Math.PI - up;
    },
    find() { findT = 1.2; sound('chime'); walk.player.setViewYaw?.(Math.atan2(-8, -2.2)); },
    sound,
  });
  const open = () => host.step() >= 2; // the punt may be used
  const framing = createFraming(walk.player, host.reducedMotion);

  // ---- chapter 1: the tail ---------------------------------------------------------
  function poseGrey(/** @type {number} */ dt) {
    if (!follow) return;
    const g = grey.group;
    g.position.set(follow.x, gy(follow.x, follow.z) + deckY(follow.x, follow.z), follow.z);
    g.rotation.y = follow.mode === 'plate' || follow.mode === 'take' ? faceYaw(follow, PLATE) : follow.mode === 'there' ? faceYaw(follow, OLD) : follow.yaw;
    g.userData = { noMerge: true, mode: follow.mode, passed: follow.passed };
    const pose = follow.mode === 'walk' ? 'follow' : follow.mode === 'take' ? 'sniff' : follow.mode === 'wash' ? 'groom' : 'requestPet';
    animateCat(grey.cat, pose, t, follow.mode === 'walk' ? 1.9 : 0, host.reducedMotion);
    // the warning: one ear flicks, with three little strokes over it
    const flicking = follow.mode === 'flick';
    grey.flick.visible = flicking;
    const ear = grey.cat.userData.parts?.earL;
    if (ear) ear.rotation.x = flicking ? -0.5 * Math.abs(Math.sin(t * 14)) : 0;
    if (flicking) grey.flick.rotation.y += dt * 2;
  }
  function tail(/** @type {number} */ dt, /** @type {At} */ p) {
    if (!follow || !tailing) return;
    const passed = follow.passed;
    if (stepFollow(follow, dt, p, { stealth }) === 'seen') sound('mew');
    if (follow.passed !== passed) host.setSlot(0, follow.passed);
    framing.step(dt, p, follow.mode === 'plate' || follow.mode === 'there' ? null : follow);
    if (follow.mode === 'there' && dist(p, follow) < 9) {
      tailing = false;
      framing.release();
      host.advance(1);
      sound('purr');
    }
  }

  // ---- chapter 2: the old cat ---------------------------------------------------------
  function trust(/** @type {number} */ dt, /** @type {At} */ p) {
    if (host.step() !== 1) return;
    const r = session.perched ? null : stepSit(sit, dt, p);
    if (r === 'back') { backT = 1; sound('mew'); }
    if (r === 'decided') {
      host.advance(2);
      sit = newSit();
      gullT = GULL_S;
      sound('purr');
    }
  }
  function poseOld(/** @type {number} */ dt, /** @type {At} */ p) {
    backT = Math.max(0, backT - dt);
    const step = host.step();
    const near = dist(p, OLD) < 6;
    // she leans in as she decides, and draws back when startled
    const lean = step === 1 ? (sit.still / SIT_S) * 0.45 - Math.sin(Math.min(1, backT) * Math.PI / 2) * 0.35 : 0;
    const to = step >= 4 ? SUPPER_PLATE : near ? p : SIT;
    old.rotation.y = faceYaw(OLD, to);
    old.position.set(OLD.x - Math.sin(old.rotation.y) * lean, gy(OLD.x, OLD.z), OLD.z - Math.cos(old.rotation.y) * lean);
    old.rotation.x = step === 1 ? -0.18 * (sit.still / SIT_S) : 0;
  }
  // the gull tips her things into the canal
  function tipped(/** @type {number} */ dt) {
    if (gullT <= 0) return;
    gullT = Math.max(0, gullT - dt);
    const u = 1 - gullT / GULL_S;
    bird.position.set(36 - 8 * u, 2.6 - 1.5 * Math.sin(Math.PI * Math.min(1, u * 2)) + u, 9 - 5 * u);
    bird.rotation.y = faceYaw({ x: 36, z: 9 }, { x: 28, z: 4 });
    const k = Math.max(0, (u - 0.25) / 0.75);
    [things.blanket, things.supper].forEach((m, i) => m.position.set(OLD.x + (STEPS_X - 2 - i - OLD.x) * k, 0.1 + Math.sin(Math.PI * k) * 2.2, OLD.z + (0.3 - OLD.z) * k));
    if (gullT === 0) sound('splash');
  }

  // ---- chapter 3: fishing -----------------------------------------------------------
  function fish(/** @type {number} */ dt) {
    if (host.step() !== 2 || gullT > 0) { drift = null; return; }
    const kind = /** @type {Thing} */ (has(FLAG.BLANKET) ? 'supper' : 'blanket');
    const punt = ride.punt;
    if (!drift || drift.kind !== kind) drift = newDrift(kind, punt.to ?? punt.at);
    const r = stepDrift(drift, dt, misses);
    if (r === 'round') drift = newDrift(kind, punt.to ?? punt.at);
    else if (r === 'missed' && ride.aboard) misses++;
    if (ride.aboard && punt.to && caught(drift, punt, agility)) {
      host.setFlags(kind === 'blanket' ? FLAG.BLANKET : FLAG.SUPPER);
      session.fx?.burst({ x: drift.x, y: 0.5, z: drift.z }, 0xfff0a0, 12);
      sound('chime');
      misses = 0;
      drift = null;
      if (has(FLAG.BLANKET | FLAG.SUPPER)) { host.advance(3); ride.turnView(); }
    }
  }
  // Where her things are: in the canal, aboard the punt once fished out, and at last with the old cat.
  function placeThings() {
    const step = host.step();
    for (const kind of /** @type {Thing[]} */ (['blanket', 'supper'])) {
      const m = things[kind];
      const out = has(kind === 'blanket' ? FLAG.BLANKET : FLAG.SUPPER);
      m.rotation.set(0, 0, 0);
      if (step >= 4) {
        m.visible = kind === 'blanket';
        m.position.set(OLD.x + 0.1, gy(OLD.x + 0.1, OLD.z + 0.55) + 0.02, OLD.z + 0.55);
      } else if (out) {
        m.visible = true;
        const off = kind === 'blanket' ? 0.7 : -0.7;
        m.position.set(boat.position.x + Math.sin(boat.rotation.y) * off, 0.22, boat.position.z + Math.cos(boat.rotation.y) * off);
      } else if (gullT > 0) m.visible = true;
      else if (drift?.kind === kind && drift.x < DRIFT.to) {
        m.visible = true;
        m.position.set(drift.x, 0.04 + Math.sin(t * 3) * 0.03, drift.z);
        m.rotation.y = t * 0.4;
      } else m.visible = false;
    }
  }

  // ---- the end ------------------------------------------------------------------------
  const giving = (/** @type {At} */ p) => host.step() === 3 && !session.perched && dist(p, OLD) <= R.old;
  function share() {
    host.setFlags(FLAG.PUNT);
    host.advance(4);
    host.keep(0); // the sailor's neck scarf
    host.finish(AWARD);
    session.fx?.burst({ x: SUPPER_PLATE.x, y: 0.6, z: SUPPER_PLATE.z }, 0xffb0c8, 16);
    sound('purr');
    sound('chime');
  }

  // ---- the pale light: what to look at now --------------------------------------------
  let goal = /** @type {{ x: number, z: number } | null} */ (null), crate = /** @type {{ x: number, z: number } | null} */ (null);
  function guide(/** @type {At} */ p) {
    const step = host.step();
    crate = null;
    let at = /** @type {{ x: number, z: number, h: number } | null} */ (null);
    if (step < 1 && follow) {
      if (follow.mode === 'plate') at = { ...PLATE, h: 1.3 };
      else if (follow.mode === 'there') at = { ...OLD, h: 1.3 };
      else {
        const c = CRATES[coverFor(follow)];
        crate = c ?? null;
        if (c && dist(p, c) > 3) at = { ...c, h: 1.4 + deckY(c.x, c.z) };
      }
    } else if (step === 1) at = { ...SIT, h: 0.9 };
    else if (step === 2 && !ride.aboard) at = { x: ride.punt.x, z: ride.punt.z, h: 2.1 };
    else if (step === 2 && drift && drift.x < DRIFT.to && gullT <= 0) at = { x: drift.x, z: drift.z, h: 0.8 }; // aboard: the thing to meet
    else if (step === 3 && !ride.aboard) at = { ...OLD, h: 1.3 };
    goal = at ?? crate; // (the crate to hide behind is still the step's target once she is by it and its light is out)
    light.visible = at !== null && !cuesOn(); // (?cues=1: the shared marks instead)
    if (at) light.position.set(at.x, at.h + (host.reducedMotion ? 0 : Math.sin(t * 2.5) * 0.08), at.z);
  }
  function show() {
    const step = host.step();
    grey.group.visible = step < 1;
    sitter.visible = step >= 1;
    const seat = step >= 4 ? { x: SUPPER_PLATE.x + 0.1, z: SUPPER_PLATE.z - 0.75 } : PATH[PATH.length - 1];
    sitter.position.set(seat.x, gy(seat.x, seat.z), seat.z);
    sitter.rotation.y = faceYaw(seat, step >= 4 ? SUPPER_PLATE : OLD);
    rug.visible = step === 1;
    feast.visible = step >= 4;
    bird.visible = gullT > 0;
    find.visible = has(FLAG.PUNT);
    find.position.y = 0.34 + Math.sin(Math.min(1, findT) * Math.PI) * 0.4;
    find.rotation.y = findT * 5;
  }
  function draw(/** @type {number} */ dt, /** @type {At} */ p) {
    poseGrey(dt);
    poseOld(dt, p);
    show();
    placeThings();
    guide(p);
  }
  draw(0, session.cat.position);

  return {
    // a second cat is on this screen: she is set ashore
    paused() { ride.ashore(false); framing.release(); }, // at once: nothing is stepped while paused
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {At} */ p) {
      t += dt;
      // a walk picked up again may have her on the south bank: the punt waits on her side
      if (first) { first = false; if (host.resumed && p.z < 0 && !ride.aboard) ride.moor('south'); }
      findT = Math.max(0, findT - dt);
      tail(dt, p);
      trust(dt, p);
      ride.step(dt);
      tipped(dt);
      fish(dt);
      draw(dt, p);
    },
    prompt(/** @type {At} */ p) {
      if (giving(p)) return 'E — give the old cat her things';
      return open() ? ride.action(p)?.line ?? null : null;
    },
    interact() {
      const p = session.cat.position;
      if (giving(p)) share();
      else if (open()) ride.action(p)?.run();
    },
    jump: () => ride.jump(),
    cue: () => dockCue({ step: host.step(), follow, tipping: gullT > 0, aboard: ride.aboard, punt: ride.punt, drift, flags: host.record().flags }),
    targets: () => (goal ? [goal] : []),
    dispose() { framing.release(); ride.dispose(); },
  };
}

export const story = { start };
