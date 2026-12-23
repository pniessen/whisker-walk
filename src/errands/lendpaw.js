// LEND A PAW (job sets B3.2; spec section 4.6): someone at the start spot needs a small kindness, shown by the quest marker. By what the place has:
//   deliver  touch the parcel, carry it to the one who is waiting
//   fetch    touch the neighbour, find what they lost (the marker moves to it), bring it back
//   greet    stay close to a stray, gently, until it trusts her; rushing makes it start again
// It ends with a heart and one line. No words before that: the marker and the paw-print trail (the quest's own, questscent.js) show the way.
// Walking off ends it with nothing lost. In a room each cat runs her own; nothing is sent. Per walk, not saved. Built on createQuest (quests.js).
import { Vector3 } from 'three';
import { createQuest } from '../quests.js';
import { questTrailStep } from '../questscent.js';
import { mulberry32 } from '../rng.js';
import { villagerPos, questMarkerY } from '../critters.js';
import { placeInMouth, leaveMouth } from '../carrylook.js';
import { markerMesh, itemMesh, catMesh, drop } from './lendprops.js';
import { payErrand } from './pay.js';
import { createAnswer, errandReact } from './answer.js';
import { clearRings } from '../answers/index.js';
import { cuesOn } from '../cues.js';
import { phrase } from '../clanphrases.js';

export const TOUCH_R = 1.2; // metres: she is at a thing
export const PRESS_R = 3; // ...and this near the parcel, E answers (a generous reach)
export const PERSON_R = 2.2; // ...or beside someone
export const REARM_R = 5; // after it ends, she must leave the start this far before it starts again
export const LEASH = 20; // metres farther from where she is going than when she set out: she has walked off
export const REST_S = 6;
export const CARRY_MIN = 6; // a parcel is only handed over this far from where it was picked up (a friend who follows her cannot take it at once)
export const TRUST_S = 3; // seconds close and gentle until the stray trusts her
export const GENTLE = 1.4; // metres a second: sitting, or creeping up
export const RUSH = 2.4; // ...faster than this close by starts the stray's trust again
export const STRAY_FAR = 10;

// who -> the ending line (each id spelled out: test/clanphrases.test.js reads them)
const LINES = {
  neighbor: () => phrase('errand.lend.neighbor'), 'keeper:toys': () => phrase('errand.lend.keeper'), 'reef:marlo': () => phrase('errand.lend.marlo'),
  'crystal:lumi': () => phrase('errand.lend.lumi'), 'jungle:mossy': () => phrase('errand.lend.mossy'), 'treehouse:nutmeg': () => phrase('errand.lend.nutmeg'),
  'snowville:tilly': () => phrase('errand.lend.tilly'), cat: () => phrase('errand.lend.cat'), door: () => phrase('errand.lend.door'),
  stray: () => phrase('errand.lend.stray'), found: () => phrase('errand.lend.found'),
};

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ y: (x: number, z: number) => number, sameLevel: (ax: number, az: number, bx: number, bz: number) => boolean }} Ground */
/** @typedef {{ scene: import('three').Scene, spot: import('./spots.js').ErrandSpot, seed: number, ground: Ground, cat: import('three').Object3D, log: import('./pay.js').PayLog, critters?: { list: { type: string, figure?: import('three').Object3D | null, group: import('three').Object3D }[] } | null, scent?: () => unknown, fx?: () => ({ popup?: (p: Vector3, t: string) => void, burst?: (p: Vector3, c: number, n: number) => void } | null | undefined), audio?: { trill?: (a?: number, b?: number) => void, findChime?: () => void } | null, reducedMotion?: boolean, blocked?: () => boolean, mouthFull?: () => boolean }} LendCtx */

export function createLendErrand(/** @type {LendCtx} */ ctx) {
  const { scene, spot, seed, ground, cat, log, blocked = () => false, mouthFull = () => false } = ctx;
  const rng = mulberry32(seed ^ 0x1e4d);
  const deeds = spot.deeds ?? ['deliver'];
  let deed = deeds[Math.floor(rng() * deeds.length) % deeds.length];
  const who = spot.who ?? 'cat';
  const neighbor = who === 'neighbor' ? (ctx.critters?.list.filter((c) => c.type === 'villager')[1] ?? null) : null;
  if (deed === 'fetch' && !neighbor) deed = 'deliver';

  const made = /** @type {import('three').Object3D[]} */ ([]);
  const add = (/** @type {import('three').Object3D} */ o, /** @type {number} */ x, /** @type {number} */ z, lift = 0) => {
    o.position.set(x, ground.y(x, z) + lift, z);
    scene.add(o);
    made.push(o);
    return o;
  };

  // who is glad at the other end: where they are now (a story character may be walking about), else the spot's own mark
  const friendAt = spot.to ?? spot;
  const friend = deed === 'deliver' && (who === 'cat' || (who === 'neighbor' && !neighbor)) ? add(catMesh(seed >>> 3), friendAt.x, friendAt.z) : null;
  let named = /** @type {import('three').Object3D | null} */ (null);
  let lookIn = 0;
  const v = new Vector3();
  const goal = new Vector3();
  function whereFriend(/** @type {number} */ dt) {
    if (neighbor) return villagerPos(/** @type {never} */ (neighbor), goal);
    if (who.includes(':') && !who.startsWith('keeper:')) {
      lookIn -= dt;
      if (!named && lookIn <= 0) { named = (scene.parent ?? scene).getObjectByName(who) ?? null; lookIn = 1; }
      // (a character's group sits at the world's centre until its first frame places it: use the spot's mark until then)
      if (named?.visible && (named.getWorldPosition(goal).x !== 0 || goal.z !== 0)) return goal;
    }
    return goal.set(friendAt.x, ground.y(friendAt.x, friendAt.z), friendAt.z);
  }
  const markerLift = () => (neighbor ? questMarkerY(/** @type {never} */ (neighbor)) : who === 'door' || who.startsWith('keeper:') ? 2 : 1.2);

  const marker = add(markerMesh(), spot.x, spot.z);
  if (cuesOn()) scene.remove(marker); // ?cues=1: no marker of its own: the Pillar, and a Twinkle on the thing to take (cueerrands.js)
  const answer = createAnswer(ctx, () => (cuesOn() ? item : marker)); // (what shakes for 'not now' is what she can see)
  const strayCat = deed === 'greet' ? add(catMesh(seed), spot.x, spot.z) : null;

  // the quest (quests.js) keeps the state and the target of a thing carried somewhere
  const target = { x: 0, z: 0 };
  const newQuest = () => createQuest(mulberry32((seed ^ 0x51a9) >>> 0), [target]);
  let quest = newQuest();
  const thing = deed === 'deliver' ? 'parcel' : quest.type;
  const item = deed === 'greet' ? null : add(itemMesh(thing), spot.x, spot.z);

  let stage = /** @type {'idle'|'seek'|'carry'|'greet'|'done'} */ ('idle');
  let armed = true;
  let rest = 0;
  let trust = 0;
  let legFrom = Infinity; // her distance to where she is going when she set out
  let sinceTrail = 9;
  let clock = 0;
  let last = /** @type {Pt | null} */ (null);

  const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
  const touching = (/** @type {Pt} */ p, /** @type {number} */ r) => dist(cat.position, p) < r && ground.sameLevel(cat.position.x, cat.position.z, p.x, p.z);

  // everything back as it started: the walk's first time, a repeat, and walking off
  function reset() {
    stage = 'idle';
    trust = 0;
    legFrom = Infinity;
    target.x = 0; target.z = 0;
    quest = newQuest();
    if (item) { leaveMouth(item); item.visible = deed === 'deliver'; item.position.set(spot.x, ground.y(spot.x, spot.z), spot.z); item.rotation.set(0, 0, 0); }
    if (strayCat) { strayCat.visible = true; strayCat.position.set(spot.x, ground.y(spot.x, spot.z), spot.z); }
    marker.visible = true;
  }
  if (item) item.visible = deed === 'deliver';

  function finish() {
    stage = 'done';
    rest = 0;
    marker.visible = false;
    if (item) item.visible = false;
    const heartAt = new Vector3().copy(deed === 'greet' && strayCat ? strayCat.position : whereFriend(0));
    heartAt.y += 0.6;
    ctx.fx?.()?.popup?.(heartAt, '💗');
    ctx.fx?.()?.burst?.(heartAt, 0xff8fb0, 10);
    ctx.audio?.trill?.(0.7, 1.4);
    const key = /** @type {keyof typeof LINES} */ (deed === 'fetch' ? 'found' : deed === 'greet' ? 'stray' : who);
    payErrand(log, 'lend', (LINES[key] ?? LINES.cat)());
  }

  // where she is heading now (null: nowhere yet)
  function heading(/** @type {number} */ dt) {
    if (stage === 'seek') return spot;
    if (stage === 'carry') return whereFriend(dt);
    return null;
  }
  const leave = (/** @type {'seek'|'carry'} */ next, /** @type {Pt} */ to) => { stage = next; if (next === 'carry') ctx.audio?.findChime?.(); legFrom = dist(cat.position, to); sinceTrail = 9; };

  function stepStray(/** @type {number} */ dt, /** @type {number} */ speed) {
    const s = /** @type {import('three').Object3D} */ (strayCat);
    const d = dist(cat.position, s.position);
    if (stage === 'greet' && d > STRAY_FAR) { reset(); return; }
    if (d < 6) s.rotation.y = Math.atan2(cat.position.x - s.position.x, cat.position.z - s.position.z);
    if (d < 3 && speed > RUSH) { // startled: back to its spot, and trust starts again
      trust = 0;
      marker.visible = true;
      s.position.set(spot.x, ground.y(spot.x, spot.z), spot.z);
      return;
    }
    if (!touching(s.position, PERSON_R) || speed > GENTLE) return;
    if (blocked()) { answer.no(s.position); return; }
    if (stage === 'idle') { stage = 'greet'; ctx.audio?.trill?.(0.4, 1.7); }
    trust += dt * (cat.userData.gentle ? 1.5 : 1); // (a queen is gentle: the role quests set this while she wears it)
    marker.visible = false;
    // a little hop of interest with each second of trust (still with reduced motion)
    s.position.y = ground.y(s.position.x, s.position.z) + (ctx.reducedMotion ? 0 : Math.max(0, Math.sin(trust * Math.PI * 2)) * 0.06);
    if (trust >= TRUST_S) finish();
  }

  const self = {
    kind: 'lend',
    deed,
    get state() { return stage === 'idle' ? 'idle' : stage === 'done' ? 'done' : 'running'; },
    get stage() { return stage; },
    /** what the step under way is about (game/stepnear.js), or null */
    point: () => (stage === 'seek' ? spot : stage === 'carry' ? target : stage === 'greet' ? strayCat?.position ?? null : null),
    /** where this one starts, for the words and the map: the one who has lost something, else the spot */
    startSpot() { if (deed !== 'fetch') return spot; const at = whereFriend(0); return { x: at.x, z: at.z, look: 'lost' }; },
    start() {
      if (stage !== 'idle' || deed === 'greet') return;
      if (deed === 'fetch') {
        if (item) item.visible = true;
        leave('seek', spot);
      } else {
        quest.accept();
        leave('carry', whereFriend(0));
      }
    },
    abandon() { if (stage !== 'idle' && stage !== 'done') { armed = false; reset(); } },
    /** @returns {import('./cueerrands.js').ErrandCue} */
    cue() {
      if (stage === 'done') return {};
      if (stage === 'carry') return { to: whereFriend(0), n: 1 };
      if (stage === 'seek') return { to: spot, take: item?.position, n: 0 };
      if (strayCat) return { to: strayCat.position, n: 2 };
      return deed === 'fetch' ? { to: whereFriend(0) } : { to: spot, take: blocked() || mouthFull() ? undefined : item?.position }; // (a star only while she can take it)
    },
    /** The E button by the parcel and its star (errands/index.js offer). { line, run() -> null }: E takes it. { line, note, again() }: it cannot be taken now, and the line says why every time she is by it. */
    offer() {
      if (!cuesOn() || dist(cat.position, spot) >= PRESS_R) return null;
      if (stage === 'seek') return { line: phrase('errand.press.item'), run: () => { if (stage === 'seek') { quest.accept(); leave('carry', whereFriend(0)); } return null; } };
      if (stage !== 'idle' || deed !== 'deliver') return null;
      if (blocked() || mouthFull()) return { line: phrase(blocked() ? 'errand.press.later' : 'errand.press.full'), note: true, again: () => { answer.away(); answer.no(spot); } };
      return { line: phrase('errand.press.parcel'), run: () => { if (!blocked() && !mouthFull()) self.start(); return null; } };
    },
    update(/** @type {number} */ dt) {
      clock += dt;
      const speed = last && dt > 0 ? dist(last, cat.position) / dt : 0;
      last = { x: cat.position.x, z: cat.position.z };
      if (stage === 'done') {
        rest += dt;
        if (rest >= REST_S) { armed = false; reset(); }
        return self.state;
      }
      // something else went into her mouth (a job's thing, or one she picked up): ours is back where it was, nothing lost
      if (stage === 'carry' && mouthFull()) { self.abandon(); return self.state; }
      // the start: the parcel, the neighbour who has lost something, or the stray
      const startAt = deed === 'fetch' ? whereFriend(dt) : spot;
      if (stage === 'idle' && !armed) armed = dist(cat.position, startAt) > REARM_R;
      if (dist(cat.position, startAt) > REARM_R) answer.away();
      answer.update(dt);
      if (strayCat) { if (armed) stepStray(dt, speed); }
      else if (stage === 'idle') {
        // (not with something already in her mouth: one thing at a time there)
        if (armed && touching(startAt, deed === 'fetch' ? PERSON_R : TOUCH_R)) {
          if (blocked() || mouthFull()) answer.no(startAt, phrase(blocked() ? 'errand.press.later' : 'errand.press.full'));
          else { self.start(); if (stage !== 'idle') errandReact(ctx, 'accept', { x: startAt.x, z: startAt.z }, 'answer.accept.errand'); }
        }
      } else if (stage === 'seek') {
        if (touching(spot, TOUCH_R)) { quest.accept(); leave('carry', whereFriend(0)); }
      } else {
        const to = whereFriend(dt);
        target.x = to.x; target.z = to.z;
        if (dist(cat.position, spot) > CARRY_MIN || deed === 'fetch') {
          if (ground.sameLevel(cat.position.x, cat.position.z, to.x, to.z) && quest.tryComplete(cat.position, PERSON_R)) finish();
        }
      }
      // the thing in her mouth, the marker over what is next, and the paw prints that way
      if (stage === 'carry' && item) { item.visible = true; placeInMouth(/** @type {never} */ (item), cat); }
      const to = heading(dt);
      if (to && dist(cat.position, to) > legFrom + LEASH) { self.abandon(); return self.state; }
      const overFriend = stage === 'carry' || (stage === 'idle' && deed === 'fetch');
      const m = overFriend ? whereFriend(dt) : strayCat ? strayCat.position : spot;
      const lift = overFriend ? markerLift() : 0.9;
      v.set(m.x, ground.y(m.x, m.z) + lift + (ctx.reducedMotion ? 0 : Math.sin(clock * 3) * 0.12), m.z);
      marker.position.copy(v);
      sinceTrail += dt;
      if (to) {
        const scent = ctx.scent?.();
        if (questTrailStep({ quest: { state: 'active', target: to }, scent, catPos: cat.position, since: sinceTrail, reducedMotion: ctx.reducedMotion }).laid) sinceTrail = 0;
      }
      return self.state;
    },
    dispose() { for (const o of made.splice(0)) drop(scene, o); clearRings(scene); },
  };
  return self;
}
