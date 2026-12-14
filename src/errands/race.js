// RACE (job sets B3.1; spec section 4.1): a flag stands at the place's spot. Touching it puts the day's hoops out and starts the clock; the finish
// pays the errand; walking off takes the hoops in again with nothing lost. The hoops, the clock and the course are src/race.js's.
//
// It wears the same face as the daily race (state, timeMs, currentRing, rings, pad, update, promptAt, begin, dispose), so it IS session.race on such
// a walk: the frame loop (main.js) runs it, shows the ring count, records the best time and calls pay(); the map shows it as ever.
import { createRace } from '../race.js';
import { AWARDS } from '../discoveries.js';
import { payErrand } from './pay.js';
import { createAnswer, errandReact } from './answer.js';
import { clearRings } from '../answers/index.js';
import { cuesOn } from '../cues.js';
import { phrase } from '../clanphrases.js';

export const TOUCH_R = 1.2; // metres: she is at the flag
export const REARM_R = 2.5; // she must leave it this far before touching it starts another
export const LEASH = 25; // metres farther from the next hoop than when she set out for it: she has walked off
export const REST_S = 4; // seconds the finished course stays before the flag is back

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ y: (x: number, z: number) => number, sameLevel: (ax: number, az: number, bx: number, bz: number) => boolean }} Ground */
/** @typedef {{ scene: import('three').Scene, spot: Pt, course: readonly Pt[], ground: Ground, kind?: 'daily'|'climb', dusk?: boolean, blocked?: () => boolean, held?: () => boolean, onAbandon?: () => void } & import('./answer.js').AnswerCtx} RaceCtx */

export function createRaceErrand(/** @type {RaceCtx} */ ctx) {
  const { scene, spot, course, ground, kind = 'daily', dusk = false, blocked = () => false, held = () => false, onAbandon = () => {} } = ctx;
  // createRace sets its pad at spawn + (2, -3): ask for the spawn that puts it on the spot
  const race = createRace(scene, /** @type {Pt[]} */ (course), { x: spot.x - 2, z: spot.z + 3 }, { ground, kind, dusk, flag: true });
  let armed = true;
  let rest = 0;
  let leg = 0; // the hoop she is heading for
  let legFrom = 0; // how far from it she was when she set out
  const answer = createAnswer(ctx, () => race.group.getObjectByName('racePennant'));
  const running = () => race.state === 'running';
  const startMarks = cuesOn() ? { flag: /** @type {import('three').Object3D} */ (race.group.getObjectByName('racePennant')), pad: /** @type {import('three').Object3D} */ (race.group.children.find((o) => o.userData.racePad)) } : null;

  const toRing = (/** @type {Pt} */ cat) => {
    const r = race.rings[race.currentRing - 1];
    return r ? Math.hypot(cat.x - r.x, cat.z - r.z) : 0;
  };
  const toFlag = (/** @type {Pt} */ cat) => Math.hypot(cat.x - spot.x, cat.z - spot.z);

  const self = {
    get group() { return race.group; },
    get state() { return race.state; },
    get timeMs() { return race.timeMs; },
    get currentRing() { return race.currentRing; },
    get rings() { return race.rings; },
    get pad() { return race.pad; },
    get kind() { return kind; },
    get finishLabel() { return race.finishLabel; },
    begin() {
      if (race.state !== 'idle') return;
      race.begin();
      leg = 0;
    },
    start() { self.begin(); },
    abandon() {
      if (race.state !== 'running') return;
      race.reset();
      armed = false;
      onAbandon();
    },
    promptAt: () => null,
    /** @returns {import('./cueerrands.js').ErrandCue} */
    cue: () => (race.state === 'idle' ? { to: spot } : race.state === 'running' ? { to: race.rings[race.currentRing - 1], n: race.currentRing } : {}),
    // main.js's finish: the points when this is the walk's first race (it then counts the feat once), else 0; the repeat is paid all the same
    pay(/** @type {import('./pay.js').PayLog} */ log) {
      return payErrand(log, 'race', kind === 'climb' ? phrase('errand.race.climb') : phrase('errand.race.paid')).first ? AWARDS.errand : 0;
    },
    update(/** @type {number} */ dt, /** @type {Pt} */ cat, /** @type {import('three').Camera | null} */ camera = null) {
      race.update(held() ? 0 : dt, cat, camera); // (a job's glimpse holds her still: the clock waits)
      // a job's step can hide the hoops to have them out of its way: never a race she cannot see (it is put down, nothing lost)
      const hidden = race.group.visible === false;
      if (hidden && race.state === 'running') self.abandon();
      if (race.state === 'idle') {
        const d = toFlag(cat);
        if (d > REARM_R) answer.away();
        if (!armed) armed = d > REARM_R;
        else if (d < TOUCH_R && !hidden && ground.sameLevel(cat.x, cat.z, spot.x, spot.z)) {
          if (blocked()) answer.no({ x: spot.x, y: ground.y(spot.x, spot.z), z: spot.z }, phrase('errand.press.later'));
          else { self.begin(); if (running()) errandReact(ctx, 'accept', { x: spot.x, z: spot.z }, 'answer.accept.race'); }
        }
      } else if (race.state === 'running') {
        const d = toRing(cat);
        if (leg !== race.currentRing) { leg = race.currentRing; legFrom = d; }
        else if (d > legFrom + LEASH) self.abandon();
      } else {
        rest += dt;
        if (rest < REST_S) return race.state;
        rest = 0;
        armed = false;
        race.reset();
      }
      answer.update(dt);
      if (startMarks) { startMarks.pad.visible = false; if (race.state === 'idle') startMarks.flag.visible = false; } // ?cues=1: no start mark of its own, the Pillar shows the way
      return race.state;
    },
    dispose() { race.dispose(); clearRings(scene); },
  };
  return self;
}
