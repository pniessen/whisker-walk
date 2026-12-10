// THE MOONFLOWER, the Greenhouse's bonus story (a lazy chunk on the place story host, docs/story-host.md; the design is episode B of
// docs/superpowers/specs/2026-12-09-bonus-episodes-design.md), only with ?teasel=1 (src/teaselflag.js). A hedgehog, Teasel, waits
// by a Moonflower bud that has stayed shut all year. ONE STAGE A CALENDAR DAY, four days: she follows Teasel to the bud; carries the
// small can to it (softly, or half spills); hops at the seed-fluffs caught in the court's baskets so Teasel can roll in them; and sits
// still beside her while the flower opens. The keepsake is the Moonflower Pin. Saved in the Greenhouse's ordinary story record
// (rules.js: no save change). Nothing in it speaks: no toast, no new button, nothing is lost and nothing can be failed for good; a
// half-done stage starts again. ?moonday=1 makes every walk a new day, for builders.
import * as THREE from 'three';
import * as P from './props.js';
import { BUD, BY_BUD, START, WAYS, CAN_AT, FLUFFS, R } from './spots.js';
import { STEP, dayStamp, moonDayAlways, stageDue, cleanBit, fluffBit, trip, softly, bloomStep, MOVING } from './rules.js';
import { createGlimpse } from '../park/glimpse.js';
import { bloomCue } from './cue.js';
import { cuesOn } from '../../cues.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */
export const AWARD = 'The Moonflower';
const WALK_M = 1.5; // metres a second: Teasel's lead pace
const RUN_M = 2.6; // her trot to a fluff
const FALL_S = 0.8;
const ROLL_S = 1.4;
const NAP_S = 3; // keeping still by the finished flower this long: its chime, once a walk
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
// targets() is read every frame: its lists are made once
const LEADS = WAYS.map((w) => [w]);
const AT_BUD = [BUD], AT_CAN = [CAN_AT], AT_BY_BUD = [BY_BUD];
/** @type {Pt[]} */
const NONE = [];

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, trill?: (v?: number, p?: number) => void, landThump?: () => void }, player?: { speed?: number, stalking?: boolean, inputActive?: boolean, viewYaw?: () => number }, camera?: import('three').Camera, haptics?: { play?(kind: string): void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ fx?: { burst?(at: object, color: number, count?: number): void } }} */ (/** @type {unknown} */ (host.session));
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => host.ground.y(x, z);
  const put = (/** @type {THREE.Mesh} */ o, /** @type {Pt} */ at, lift = 0) => { o.position.set(at.x, gy(at.x, at.z) + lift, at.z); host.add(o); return o; };
  const today = dayStamp();
  const rec0 = host.record();
  let no = stageDue(rec0, today, moonDayAlways());
  const open = no >= 0;
  const cued = cuesOn();
  let sloshed = false, spilled = false, clock = 0, glimpsed = false, napped = 0, chimed = false, trips = 0;
  let lift = 0, bloom = 0;
  let step = host.step(), done = host.isDone(); // (kept: each read of the record is a fresh copy, and only complete() moves them)

  // the world
  const dry = put(P.budDry(), BUD);
  const green = put(P.bud(), BUD);
  const flower = put(P.flower(), BUD);
  const teasel = put(P.teasel(), host.step() === STEP.NEW && open ? START : BY_BUD);
  const here = { x: teasel.position.x, z: teasel.position.z };
  const fluffs = FLUFFS.map((f, i) => {
    const m = P.fluff();
    m.position.set(f.x, f.y, f.z);
    host.add(m);
    return { m, at: f, state: /** @type {'high' | 'fall' | 'down' | 'rolled'} */ (no === 2 ? (host.record().flags & fluffBit(i) ? 'rolled' : 'high') : 'rolled'), t: 0 };
  });
  const glimpse = createGlimpse(walk, host.reducedMotion);
  let canMade = false;

  function look() {
    const s = step;
    dry.visible = s === STEP.NEW;
    green.visible = s >= STEP.LED && s < STEP.BLOOM && bloom < 0.55;
    flower.visible = s >= STEP.BLOOM || bloom > 0.05;
    const k = 0.7 + 0.1 * s + 0.1 * lift + 0.15 * bloom;
    green.scale.setScalar(k);
    dry.scale.setScalar(0.7);
    flower.scale.setScalar(s >= STEP.BLOOM ? 1 : Math.max(0.05, bloom));
    // (a still bud trembles a little when it is ready; not under reduced motion)
    green.rotation.z = s === STEP.FLUFFS && !host.reducedMotion ? Math.sin(clock * 9) * 0.04 : 0;
    for (const f of fluffs) f.m.visible = f.state !== 'rolled';
  }

  // Teasel
  let mode = /** @type {'curl' | 'lead' | 'wait' | 'idle' | 'go' | 'roll'} */ (host.step() === STEP.NEW && open ? 'curl' : 'idle');
  let leg = 0, rollT = 0, aim = /** @type {Pt | null} */ (null), rolling = -1;
  const face = (/** @type {Pt} */ to) => { teasel.rotation.y = Math.atan2(to.x - here.x, to.z - here.z); };
  function walkTo(/** @type {Pt} */ to, /** @type {number} */ speed, /** @type {number} */ dt) {
    const d = dist(here, to);
    if (d < 0.05) return true;
    const s = Math.min(d, speed * dt);
    face(to);
    here.x += ((to.x - here.x) / d) * s;
    here.z += ((to.z - here.z) / d) * s;
    return d - s < 0.05;
  }
  function placeTeasel(/** @type {number} */ bob) {
    teasel.position.set(here.x, gy(here.x, here.z) + bob, here.z);
    const curled = mode === 'curl' || (mode === 'idle' && done);
    teasel.scale.set(curled ? 0.85 : 1, curled ? 0.8 : 1, curled ? 0.85 : 1);
  }

  // the can
  const canId = 'can';
  function makeCan() {
    if (canMade) return;
    canMade = true;
    host.addItem({ id: canId, kind: 'ribbon', label: 'a small watering can', mesh: P.can(), x: CAN_AT.x, z: CAN_AT.z });
  }
  const items = () => host.session.carry?.items;
  const showCan = () => items()?.showAt(`story-greenhouse-${canId}`, CAN_AT.x, CAN_AT.z);
  if (no === 1) { makeCan(); host.removeItem(canId); showCan(); }

  function complete() {
    if (no < 0) return;
    const s = no;
    if (!spilled && cleanBit(s)) host.setFlags(cleanBit(s));
    host.setSlot(0, today);
    host.advance(s + 1);
    if (s === 3) { host.keep(0); host.finish(AWARD); }
    step = host.step(); done = host.isDone();
    walk.audio?.chime?.();
    session.fx?.burst?.({ x: BUD.x, y: gy(BUD.x, BUD.z) + 0.8, z: BUD.z }, 0xfff2b0, 14);
    no = -1;
    mode = 'idle';
    look();
  }

  function knock(/** @type {Pt} */ p) {
    if (no !== 2) return false;
    const f = fluffs.find((x) => x.state === 'high' && dist(p, x.at) <= R.knock);
    if (!f) return false;
    f.state = 'fall';
    f.t = 0;
    walk.audio?.trill?.(0.4, 1.8);
    return true;
  }
  // (every frame: plain loops, one list and one cue input)
  const nearFluff = (/** @type {Pt} */ p) => {
    if (no !== 2) return false;
    for (const x of fluffs) if (x.state === 'high' && dist(p, x.at) <= R.knock) return true;
    return false;
  };
  const allRolled = () => { for (const x of fluffs) if (x.state !== 'rolled') return false; return true; };
  const firstDown = () => { for (let i = 0; i < fluffs.length; i++) if (fluffs[i].state === 'down') return i; return -1; };
  /** @type {typeof FLUFFS[number][]} */ const hanging = [];
  const high = () => {
    let n = 0;
    for (const f of fluffs) if (f.state === 'high') hanging[n++] = f.at;
    hanging.length = n;
    return hanging;
  };
  const asked = { no, teasel: here, ahead: WAYS[0], held: false, high: hanging, trips };

  look();
  const live = {
    targets() {
      if (no === 0) return LEADS[Math.min(leg, WAYS.length - 1)];
      if (no === 1) return host.holding() ? AT_BUD : AT_CAN;
      if (no === 2) return high();
      return no === 3 ? AT_BY_BUD : NONE;
    },
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      clock += dt;
      const sp = walk.player?.speed ?? 0;
      if (!glimpsed) { // the change of the day, seen as it happens
        glimpsed = true;
        if (open && !host.resumed && !cued && no >= 1) glimpse.start({ x: BUD.x, y: 0.5, z: BUD.z });
        if (open) walk.haptics?.play?.('tap');
      }
      let bob = 0;
      if (no === 0) {
        const near = dist(p, here);
        if (mode === 'curl' && near < R.lead) mode = 'lead';
        if (mode === 'lead' || mode === 'wait') {
          mode = near > R.wait ? 'wait' : 'lead';
          if (mode === 'lead') {
            if (walkTo(WAYS[leg], WALK_M, dt)) { if (leg < WAYS.length - 1) leg++; else if (near < R.wait) complete(); }
            bob = host.reducedMotion ? 0 : 0.02 * Math.sin(clock * 9);
          }
        }
      } else if (no === 1) {
        if (host.holding() && !softly(sp, walk.player?.stalking === true)) { sloshed = true; spilled = true; }
      } else if (no === 2) {
        if (allRolled()) complete();
        for (const x of fluffs) {
          if (x.state !== 'fall') continue;
          x.t += dt;
          const k = Math.min(1, x.t / FALL_S);
          x.m.position.set(x.at.x + (x.at.land.x - x.at.x) * k, x.at.y * (1 - k * k) + gy(x.at.land.x, x.at.land.z) + 0.15 * k, x.at.z + (x.at.land.z - x.at.z) * k);
          if (k >= 1) x.state = 'down';
        }
        if (mode === 'idle' || mode === 'go') {
          if (rolling < 0) rolling = firstDown();
          if (rolling >= 0) {
            aim = fluffs[rolling].at.land;
            mode = 'go';
            if (walkTo(aim, RUN_M, dt)) { mode = 'roll'; rollT = 0; }
          }
        }
        if (mode === 'roll') {
          rollT += dt;
          teasel.rotation.x = host.reducedMotion ? 0 : rollT * 8;
          if (rollT >= ROLL_S) {
            teasel.rotation.x = 0;
            fluffs[rolling].state = 'rolled';
            host.setFlags(fluffBit(rolling));
            walk.audio?.chime?.();
            rolling = -1;
            mode = 'idle';
            if (allRolled()) complete();
          }
        }
      } else if (no === 3) {
        bloom = bloomStep(bloom, dt, dist(p, BY_BUD), sp);
        face(p);
        if (bloom >= 1) { bloom = 1; complete(); }
      } else if (done && !chimed) {
        napped = dist(p, BY_BUD) <= R.sit && sp <= MOVING ? napped + dt : 0;
        if (napped >= NAP_S) { chimed = true; walk.audio?.chime?.(); }
      }
      placeTeasel(bob);
      look();
    },
    afterCamera(/** @type {number} */ dt) { glimpse.afterCamera(dt, host.cat.position); },
    prompt(/** @type {Pt} */ p) {
      if (no === 1) {
        if (!host.holding()) return dist(p, CAN_AT) <= R.can && !host.session.carry?.mouth.held ? 'E — pick up the can' : null;
        return dist(p, BUD) <= R.pour ? 'E — water the bud' : null;
      }
      return nearFluff(p) ? 'E — hop up and bat the fluff down' : null;
    },
    interact() {
      const p = host.cat.position;
      if (no === 2) { knock(p); return; }
      if (no !== 1) return;
      if (!host.holding()) {
        if (dist(p, CAN_AT) > R.can || host.session.carry?.mouth.held) return;
        host.removeItem(canId);
        host.hold(canId);
        sloshed = false;
        walk.audio?.trill?.(0.5, 1.6);
        return;
      }
      if (dist(p, BUD) > R.pour) return;
      host.removeItem(canId);
      lift = Math.min(1, lift + trip(sloshed));
      trips++;
      session.fx?.burst?.({ x: BUD.x, y: gy(BUD.x, BUD.z) + 0.5, z: BUD.z }, 0x9fd8ff, 10);
      if (lift >= 0.999) complete();
      else showCan();
    },
    // hopping near a fluff knocks it down; the hop itself goes on as usual
    jump() { knock(host.cat.position); return false; },
    cue() {
      if (no < 0) return null;
      asked.no = no; asked.ahead = WAYS[Math.min(leg, WAYS.length - 1)]; asked.held = !!host.holding(); asked.trips = trips;
      high();
      return bloomCue(asked, host.cat.position);
    },
    dispose() { glimpse.stop(); if (running.now === live) running.now = null; },
    // (for the tests)
    get stageNo() { return no; },
    get teasel() { return here; },
    get bloom() { return bloom; },
    get lift() { return lift; },
    get fluffs() { return fluffs.map((f) => f.state); },
    get sloshed() { return sloshed; },
    get mode() { return mode; },
  };
  running.now = live;
  return live;
}

export const story = { start };
