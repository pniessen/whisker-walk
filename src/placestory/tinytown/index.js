// CLACK'S GRAND OPENING (Tiny Town's story, design section 6; a lazy chunk on the place story host, docs/story-host.md; behind ?tinytown=1 with the place). Nobody speaks: Clack, the wind-up engine, clacks and shows a picture bubble
// (a key, a lump of coal, a flag, a lever, a lamp). She pats him, fetches his brass key from the toy forest and winds him, brings three lumps of coal to his bunker (any order), puts the signal flag on its post, pulls the points lever
// (the short way lights in gold-white dots) and follows his lap: at each of four stations she lights the lamp (or he rings it himself). Then the whole table lights, the toy people cheer and confetti falls.
// WALK-SCOPED: nothing is saved (no record, no step, no keepsake; the reserved place id is never written), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing. It cannot stall:
// ninety seconds without a step forward and the story takes the next step itself, and on his lap Clack waits for her, then lights the lamp himself. No random number, no clock (the caller's dt).
// (The ridable train, the lever's real switch and the Town roof's steps are not built yet: Clack runs the lap himself and she follows on foot; the flag lies on the Town platform. See docs/superpowers/specs/2026-12-08-tinytown-design.md.)
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, NUGGETS, NUDGE_S, WIND_S, COUGH_S, SPEED, DWELL_S, WAIT_S, CLOSE, GO_S, TOLD_S, REACH, CLACK_AT, KEY_AT, BUNKER, COAL_AT, COAL_ID, FLAG_AT, POST, LEVER, LAMPS, STOPS, SHORT_WAY, LEGS, lengthOf, along, dist, nearestNugget } from './beats.js';
import { keyMesh, coalMesh, flagMesh, tipperTruck, bunker, signalPost, lever, beacon, dots, lampPost, rimLights, bubble } from './props.js';
import { tinytownCue } from './cue.js';
import { TINYTOWN_BOUNDS } from '../../world/tinytownplan.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ story?: { clack(p: { x: number, z: number, yaw: number, rock?: number } | null): void } }} TinyLife */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };
const CONFETTI = Object.freeze([0xffffff, 0xff6a5a, 0x6ab8ff, 0x7fe08a, 0xff9ad0, 0xffa94d]); // white and many colours (never gold stars)
const coalLine = (/** @type {number} */ n) => (n === 1 ? phrase('tinytown.story.coal1') : n === 2 ? phrase('tinytown.story.coal2') : phrase('tinytown.story.coal3'));
const lampLine = (/** @type {number} */ i) => (i === 0 ? phrase('tinytown.story.lamp1') : i === 1 ? phrase('tinytown.story.lamp2') : i === 2 ? phrase('tinytown.story.lamp3') : phrase('tinytown.story.lamp4'));

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { tick?: (v?: number) => void, creak?: (v?: number) => void, rideBell?: (v?: number) => void, chime?: () => void, findChime?: () => void, peep?: (v?: number) => void, trill?: (v?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ areaLife?: TinyLife, fx?: { burst(at: { x: number, y: number, z: number }, color: number, count?: number): void } }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const at = (/** @type {Pt} */ p, up = 0) => ({ x: p.x, y: gy(p) + up, z: p.z });
  const life = () => (session.areaLife?.story ? session.areaLife : null);
  const burst = (/** @type {Pt} */ p, /** @type {number} */ color, n = 10, up = 0.8) => session.fx?.burst(at(p, up), color, n);
  const place = (/** @type {import('three').Object3D} */ o, /** @type {Pt} */ p, up = 0) => { o.position.set(p.x, gy(p) + up, p.z); return host.add(o); };

  // ---- the things in the world ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  place(tipperTruck(), { x: COAL_AT[0].x + 1.4, z: COAL_AT[0].z - 0.4 }).rotation.y = -0.6;
  const bun = bunker();
  place(bun.group, BUNKER).rotation.y = Math.PI / 2;
  const post = signalPost();
  place(post.group, POST);
  const lv = lever();
  place(lv.group, LEVER);
  const beam = beacon();
  host.add(beam);
  const way = dots(SHORT_WAY, (x, z) => host.ground.y(x, z));
  host.add(way.group);
  const lamps = LAMPS.map((p) => { const l = lampPost(); place(l.group, p); return l; });
  const rim = rimLights(TINYTOWN_BOUNDS, (x, z) => host.ground.y(x, z));
  host.add(rim.group);
  const bub = bubble();
  host.add(bub.group);

  // ---- the story's state (in memory only) -------------------------------------------------------------------------------------------------------------------------------------------------------
  /** @type {number} */ let beat = BEAT.HELLO;
  let idle = 0, clock = 0, windT = -1, leverT = -1, toldT = -1, told = false, stop = 0, legD = 0, waitT = 0, dwellT = 0, goT = 0, tickAt = 0, creakAt = 4;
  /** @type {'wait' | 'dwell' | 'go' | 'leg'} */ let phase = 'wait';
  let keyOut = false, flagOut = false;
  const lying = [false, false, false]; // a nugget lies in the world, by nugget
  const delivered = [false, false, false];
  const lit = [false, false, false, false]; // the station lamps
  const cl = { x: CLACK_AT.x, z: CLACK_AT.z, yaw: Math.PI / 2, rock: 0.3 }; // where Clack is, which way he faces, how much he rocks
  const progress = () => { idle = 0; };
  const nDelivered = () => delivered.filter(Boolean).length;
  const nLit = () => lit.filter(Boolean).length;
  const drive = () => life()?.story?.clack(cl);
  const clackAt = () => ({ x: cl.x, z: cl.z });
  const turnTo = (/** @type {Pt} */ p, /** @type {number} */ d) => {
    if (dist(p, cl) < 0.01) return;
    const want = Math.atan2(p.x - cl.x, p.z - cl.z);
    let diff = want - cl.yaw;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    cl.yaw += reduced ? diff : Math.max(-4 * d, Math.min(4 * d, diff));
  };

  // ---- the steps ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function patClack() {
    if (beat !== BEAT.HELLO) return;
    beat = BEAT.KEY; progress();
    host.addItem({ id: 'key', kind: 'ribbon', label: phrase('tinytown.item.key'), mesh: keyMesh(), x: KEY_AT.x, z: KEY_AT.z });
    keyOut = true;
    walk.audio?.creak?.(0.5);
    say('look', at(KEY_AT, 0.4), { line: phrase('tinytown.story.hello') });
  }
  function wind() {
    if ((beat !== BEAT.KEY && beat !== BEAT.WIND) || windT >= 0) return;
    host.removeItem('key'); keyOut = false;
    beat = BEAT.WIND; windT = 0; progress();
    cl.rock = 2.5;
    walk.audio?.tick?.(0.6);
  }
  function deliver(/** @type {number} */ i) {
    if (delivered[i] || beat !== BEAT.COAL) return;
    host.removeItem(COAL_ID[i]);
    lying[i] = false; delivered[i] = true; progress();
    const n = nDelivered();
    bun.lit(n);
    walk.audio?.findChime?.();
    burst(BUNKER, 0xffd070, 10, 1);
    if (n < NUGGETS) { say('give', at(BUNKER, 1), { line: coalLine(n) }); return; }
    beat = BEAT.FLAG; cl.rock = 1;
    burst(cl, 0xffffff, 14, 1.2);
    host.addItem({ id: 'flag', kind: 'ribbon', label: phrase('tinytown.item.flag'), mesh: flagMesh(), x: FLAG_AT.x, z: FLAG_AT.z });
    flagOut = true;
    say('success', at(BUNKER, 1), { line: coalLine(3) });
  }
  /** Puts the coal she holds in the bunker: the press that answers with a chime, a puff of light and a line. */
  function deliverHeld() {
    const i = COAL_ID.indexOf(/** @type {string} */ (held()));
    if (i >= 0) deliver(i);
  }
  function plant() {
    if (beat !== BEAT.FLAG) return;
    host.removeItem('flag'); flagOut = false;
    post.plant(true); beat = BEAT.POINTS; progress();
    walk.audio?.findChime?.();
    burst(POST, 0xff6a5a, 10, 1.8);
    say('give', at(POST, 1.8), { line: phrase('tinytown.story.flag') });
  }
  function pull() {
    if (beat !== BEAT.POINTS) return;
    beat = BEAT.RUN; leverT = 0; progress();
    stop = 0; phase = 'wait'; waitT = 0;
    walk.audio?.creak?.(0.8);
    say('success', at(LEVER, 1), { line: phrase('tinytown.story.points') });
  }
  function lightLamp(/** @type {number} */ i, /** @type {boolean} */ own) {
    if (beat !== BEAT.RUN || lit[i] || stop !== i || (phase !== 'dwell' && phase !== 'wait')) return;
    lit[i] = true; lamps[i].lightUp(true); phase = 'go'; goT = 0; progress();
    walk.audio?.rideBell?.(own ? 0.8 : 1);
    burst(LAMPS[i], 0xfff0a0, 12, 1.4);
    say('give', at(LAMPS[i], 1.4), { line: lampLine(i) });
  }
  const held = () => host.holding();
  /** Ninety seconds with nothing done: the story takes the next step itself, so no walk can stall. */
  function nudge() {
    idle = 0;
    if (beat === BEAT.HELLO) patClack();
    else if (beat === BEAT.KEY) wind();
    else if (beat === BEAT.COAL) { const i = held()?.startsWith('coal') ? COAL_ID.indexOf(/** @type {string} */ (held())) : nearestNugget(host.cat.position, lying); if (i >= 0) deliver(i); }
    else if (beat === BEAT.FLAG) plant();
    else if (beat === BEAT.POINTS) pull();
  }

  // ---- what she is offered ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    const h = held();
    if (beat === BEAT.HELLO && dist(p, cl) <= REACH) return { text: phrase('tinytown.prompt.pat'), run: patClack };
    if ((beat === BEAT.KEY || beat === BEAT.WIND) && h === 'key' && windT < 0 && dist(p, cl) <= REACH) return { text: phrase('tinytown.prompt.wind'), run: wind };
    if (beat === BEAT.COAL && h?.startsWith('coal') && dist(p, BUNKER) <= REACH) return { text: phrase('tinytown.prompt.coal'), run: deliverHeld };
    if (beat === BEAT.FLAG && h === 'flag' && dist(p, POST) <= REACH) return { text: phrase('tinytown.prompt.flag'), run: plant };
    if (beat === BEAT.POINTS && dist(p, LEVER) <= REACH) return { text: phrase('tinytown.prompt.lever'), run: pull };
    if (beat === BEAT.RUN && !lit[stop] && (phase === 'dwell' || phase === 'wait') && dist(p, LAMPS[stop]) <= REACH) return { text: phrase('tinytown.prompt.lamp'), run: () => lightLamp(stop, false) };
    return null;
  }
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  let gone = false;
  const cueNow = () => tinytownCue({ beat, cat: host.cat.position, clack: clackAt(), holding: held(), keyLying: keyOut && held() !== 'key', lying: lying.map((v, i) => v && held() !== COAL_ID[i]), delivered: nDelivered(), flagLying: flagOut && held() !== 'flag', lamp: Math.min(stop, 3), winding: windT >= 0, dwelling: phase === 'dwell' || phase === 'wait' });

  // ---- the lap ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function lap(/** @type {number} */ d, /** @type {Pt} */ p) {
    if (phase === 'wait') {
      waitT += d;
      cl.rock = 1; turnTo(p, d);
      if (dist(p, cl) <= CLOSE || waitT >= WAIT_S) { phase = 'dwell'; dwellT = 0; }
    } else if (phase === 'dwell') {
      dwellT += d; turnTo(p, d);
      if (dwellT >= DWELL_S) lightLamp(stop, true);
    } else if (phase === 'go') {
      goT += d;
      if (goT >= GO_S) { phase = 'leg'; legD = 0; }
    } else {
      const leg = LEGS[stop], total = lengthOf(leg);
      legD = reduced ? total : legD + SPEED * d;
      const q = along(leg, legD);
      cl.x = q.x; cl.z = q.z; cl.yaw = q.yaw; cl.rock = 1;
      if (legD >= total) {
        walk.audio?.rideBell?.(0.8);
        if (stop === 3) { beat = BEAT.TOLD; toldT = 0; cl.x = CLACK_AT.x; cl.z = CLACK_AT.z; return; }
        stop++; phase = 'wait'; waitT = 0; dwellT = 0;
        cl.x = STOPS[stop].x; cl.z = STOPS[stop].z;
      }
    }
  }
  function celebrate() {
    rim.on(); walk.audio?.peep?.(0.5); walk.audio?.trill?.(0.5);
    const spots = [...LAMPS, BUNKER, CLACK_AT, LEVER];
    spots.forEach((s, i) => burst(s, CONFETTI[i % CONFETTI.length], 14, 2.2 + (i % 3) * 0.6));
    CONFETTI.forEach((c, i) => burst({ x: CLACK_AT.x + 2 + i, z: CLACK_AT.z - 3 + i * 1.2 }, c, 12, 3));
    say('success', at(CLACK_AT, 1.6), { line: phrase('tinytown.story.told') });
  }

  host.say(phrase('tinytown.story.look'));
  drive();
  const live = {
    targets: () => { const c = cueNow(); return c?.goal ? [{ x: c.goal.x, z: c.goal.z }] : []; },
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d; idle += d;
      // Clack: he clacks, slower and slower, until she pats him (a creak now and then, never loud)
      if (beat === BEAT.HELLO) { turnTo(p, d); if (clock >= creakAt && dist(p, cl) < 14) { walk.audio?.creak?.(0.35); creakAt = clock + 3 + clock * 0.05; } }
      if (beat === BEAT.KEY || beat === BEAT.COAL || beat === BEAT.FLAG || beat === BEAT.POINTS) turnTo(p, d);
      if (windT >= 0 && beat === BEAT.WIND) {
        windT += d;
        if (windT < WIND_S && clock >= tickAt) { walk.audio?.tick?.(0.5); tickAt = clock + 0.35; }
        if (windT >= WIND_S && windT - d < WIND_S) { burst(cl, 0xffffff, 16, 1.4); walk.audio?.peep?.(0.4); }
        if (windT >= WIND_S + COUGH_S) {
          cl.rock = 0; beat = BEAT.COAL; progress();
          COAL_AT.forEach((q, i) => { lying[i] = true; host.addItem({ id: COAL_ID[i], kind: 'ribbon', label: phrase('tinytown.item.coal'), mesh: coalMesh(), x: q.x, z: q.z }); });
          say('look', at(BUNKER, 1), { line: phrase('tinytown.story.wind') });
        }
      }
      if (leverT >= 0 && leverT < 2) { leverT += d; lv.pull(reduced ? 1 : leverT / 0.5); way.reveal(reduced ? 1 : Math.max(0, (leverT - 0.3) / 1.6)); if (leverT >= 2) { way.reveal(1); lv.pull(1); } }
      { const at0 = beat === BEAT.FLAG && flagOut && held() !== 'flag' ? FLAG_AT : beat === BEAT.POINTS ? LEVER : null; beam.visible = !!at0; if (at0) beam.position.set(at0.x, gy(at0), at0.z); }
      if (beat === BEAT.RUN) { idle = 0; lap(d, p); }
      if (beat === BEAT.TOLD) {
        idle = 0; toldT += d; turnTo(p, d);
        if (!told && toldT >= 0.4) { told = true; celebrate(); }
        if (toldT >= TOLD_S) { life()?.story?.clack(null); cl.x = CLACK_AT.x; cl.z = CLACK_AT.z; } else drive();
      } else drive();
      if (idle >= NUDGE_S && !told) nudge();
      // the bubble floats over Clack, showing what he wants now
      const pic = beat === BEAT.HELLO || beat === BEAT.KEY ? 'key' : beat === BEAT.WIND || beat === BEAT.COAL ? 'coal' : beat === BEAT.FLAG ? 'flag' : beat === BEAT.POINTS ? 'lever' : beat === BEAT.RUN ? 'lamp' : toldT < TOLD_S + 4 ? 'heart' : null;
      bub.show(windT >= 0 && beat === BEAT.WIND ? 'key' : pic);
      bub.group.position.set(cl.x, gy(cl) + 2.1 + (reduced ? 0 : 0.07 * Math.sin(clock * 2.2)), cl.z);
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = told ? null : act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Clack only clacks, rings and points)
    cue: () => cueNow(),
    dispose() {
      gone = true;
      life()?.story?.clack(null);
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get state() { return { beat, windT, lit: [...lit], delivered: [...delivered], lying: [...lying], keyOut, flagOut, stop, phase, told, idle, clack: { ...cl } }; },
  };
  running.now = live;
  return live;
}

export const story = { start };
