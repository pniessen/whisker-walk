// The Long Dry's Moor chapter (docs/superpowers/plans/2026-12-05-long-dry.md, M6). Two lines of cats face each other at the Pines
// border: GaleClan thinks DuskClan took the water. A runner (her mentor, when this is her prologue) waits up the sandy path and
// races her there. She meows beside each leader to talk them down, then hears a slap on the water and finds the rings by a dam of
// sticks. That is the clan's trust and the clue. A late race changes only one line: the cats wait for her. Nothing but trust and
// clue is saved: a walk left half way starts the chapter again. Speed only gives her more time. The dam and its pond (dam.js) are
// drawn whether or not the chapter is due, until the dam is opened (dam.js has that walk too).
import * as THREE from 'three';
import { litMaterial } from '../../render/materials.js';
import { createChapter, createLadder, createClue, createWay } from './core.js';
import { createActor, pointer } from './actors.js';
import { createStandoff } from './cast.js';
import { createDam, damStands, buildDamWalk } from './dam.js';
import { TERRITORIES, trustBit } from './rules.js';
import { moorWords } from './moorwords.js';
import { buildCeremony } from './ceremony.js';
import { turnToward } from './viewturn.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Point */
/** @typedef {import('./cast.js').Side} Side */

// The way there: up the sandy path, along the bridge path past the log bridge's north end, and west on the narrow track.
const WAY = Object.freeze([[45.2, 36], [46, 22], [34, -8], [14, -8], [4, -8], [-30, -12], [-36, -9]].map(([x, z]) => Object.freeze({ x, z })));
const BORDER = Object.freeze({ x: -42, z: -11 }); // between the two lines
const ARRIVE_R = 9;
const TALK_R = 2.4;
const LEADER_R = 2.2;
const LEAD = 9; // the runner waits when this far ahead of her along the way
const RINGS = Object.freeze({ x: -22, z: -3.1 }); // in the shallows of the new pond by the dam, in reach of the bank
const BANK = Object.freeze({ x: -22, z: -4.8 });
const RING_REACH = 2.2;
const RING_LINGER = 8; // seconds
const SCENT = 0xd8c8ff;
const SIDE_OF = Object.freeze(/** @type {Record<string, Side>} */ ({ moor: 'gale', pines: 'dusk' }));
const TABBY = Object.freeze({ base: 0x7a5b3a, belly: 0xd2b98e, accent: 0x4a3522 });
const SANDY = Object.freeze({ base: 0xc08a50, belly: 0xeed7ae, accent: 0x855a2c });

/** Seconds she has to get there with the race still "in time": more with more Speed. @param {number | undefined} speed */
export const raceSeconds = (speed) => 50 + 6 * Math.max(0, (speed ?? 1) - 1);

const dist = (/** @type {Point} */ a, /** @type {Point} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const { along, pointAt } = createWay(WAY);

// Rings spreading on the water where something slapped it.
function rings() {
  const group = new THREE.Group();
  group.name = 'longdry:slap';
  const white = litMaterial(0xf2fbff, { emissive: 0x4a7f96, side: THREE.DoubleSide });
  const spread = [0.3, 0.65, 1].map((r) => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.07, r, 28).rotateX(-Math.PI / 2).translate(0, 0.11, 0), white); // (over the pond's sheet)
    group.add(ring);
    return ring;
  });
  group.traverse((o) => { o.userData.noCast = true; });
  return { group, spread };
}

/** @param {StoryHost} host @param {import('./rules.js').Due} due */
function build(host, due) {
  const words = moorWords();
  const prologue = due.kind === 'prologue';
  const lines = prologue ? words.prologue() : words.visit();
  const walk = /** @type {{ audio?: { meow?: (volume?: number, pitch?: number) => void, findChime?: () => void, waterSplash?: (kind: string) => void, landThump?: () => void }, reducedMotion?: boolean, camera?: Point, player?: object }} */ (/** @type {unknown} */ (host.walk));
  const stars = /** @type {{ speed?: number, senses?: number }} */ (host.cat?.userData?.stars ?? {});
  const limit = raceSeconds(stars.speed);
  const reach = 6 + (stars.senses ?? 1);
  const mine = SIDE_OF[host.progression.state.clanPick?.mine ?? ''] ?? null;
  const home = TERRITORIES.indexOf('moor') + 1;

  const runner = createActor(host, { name: 'longdry:runner', coat: prologue ? TABBY : SANDY, scale: 1, ...WAY[0], yaw: Math.PI });
  const standoff = createStandoff(host, mine);
  const marks = /** @type {Side[]} */ (['gale', 'dusk']).map((side) => ({ side, mesh: host.add(pointer(`longdry:mark-${side}`)) }));
  const all = [runner, ...standoff.all];
  const water = rings();
  const clue = createClue(host, { territory: 'moor', mesh: water.group, ...RINGS, reach: RING_REACH });
  const kept = !water.group.visible;
  water.group.visible = false;

  let stage = /** @type {'meet' | 'race' | 'stand' | 'slap' | 'done'} */ ('meet');
  let said = 0, clock = 0, raced = 0, best = 0, next = 1, halfway = false, sinceScent = 99, sinceCall = 6, sinceSlap = 0, told = false, thud = 0, linger = 0, shown = true;
  const calmed = /** @type {Set<Side>} */ (new Set());
  let ladder = createLadder({ ears: 12, steps: 20, scent: 28 });

  const call = (volume = 0.6) => walk.audio?.meow?.(volume, 0.85);
  // a run of prints from her paws toward `to`, with this story's own random numbers (never the walk's)
  const scent = (/** @type {Point} */ from, /** @type {Point} */ to, every = 3) => {
    if (sinceScent < every) return;
    sinceScent = 0;
    const trail = /** @type {{ scent?: { trailTo?: (from: Point, to: Point, opts: object) => unknown } }} */ (/** @type {unknown} */ (host.session)).scent;
    trail?.trailTo?.(from, to, { maxDist: reach, steps: 6, life: 3.5, peak: 0.85, color: SCENT, rand: host.rng });
  };
  // the home is fixed as her story starts
  const fixHome = () => { if (prologue && host.slot(0) !== home) host.setSlot(0, home); };

  function start() {
    stage = 'race';
    ladder = createLadder({ ears: 6, steps: 8, scent: 10 });
  }

  // the runner goes on along the way, one stretch at a time
  function lead(/** @type {number} */ dt, /** @type {number} */ pace) {
    if (next < WAY.length && runner.walkTo(WAY[next], pace, dt)) next += 1;
  }

  // (the view never turns by itself, and the track runs north-west: once, turned to the waiting cats when she arrives, unless they are in the picture)
  function arrive(/** @type {Point} */ cat) {
    fixHome();
    turnToward(/** @type {never} */ (walk), cat, BORDER);
    if (stage === 'meet' && prologue && said < 2) host.say(lines[1]); // (she ran past her mentor: she is still made one)
    if (stage === 'race') host.say(raced <= limit ? words.intime() : words.late());
    stage = 'stand';
    ladder = createLadder({ ears: 2, steps: 3, scent: 4 }); // (her view may not take in both lines: the prints soon do)
    sinceScent = 99;
    host.say(words.galecross());
    host.say(words.duskcross());
    if (mine) host.say(words.own());
    host.say(words.calmthem());
    call(0.5);
  }

  function meet(/** @type {number} */ dt, /** @type {Point} */ cat) {
    const level = ladder.update(dt);
    const far = dist(runner.group.position, cat);
    if (far < 14 || level >= 1) runner.face(cat);
    if (sinceCall > 8 && far < 40 && said === 0) { sinceCall = 0; call(Math.max(0.25, 1 - far / 40)); }
    if (level >= 2 && said === 0 && far > TALK_R && dist(runner.group.position, WAY[0]) < 2.5) runner.walkTo(cat, 1.4, dt);
    if (level >= 3 && said === 0 && far > TALK_R) scent(cat, runner.group.position);
  }

  function race(/** @type {number} */ dt, /** @type {Point} */ cat) {
    raced += dt;
    const hers = along(cat);
    const theirs = along(runner.group.position);
    if (theirs - hers < LEAD) lead(dt, 4.4);
    else runner.face(cat);
    if (hers > best + 3) { best = hers; ladder.progress(); }
    if (ladder.update(dt) >= 3) scent(cat, pointAt(hers + reach), 4);
    if (!halfway && raced > limit / 2) { halfway = true; host.say(words.half()); }
  }

  function talk(/** @type {Side} */ side) {
    calmed.add(side);
    ladder.progress();
    call(0.8);
    host.say(side === 'gale' ? (mine === side ? words.galeown() : words.galeother()) : (mine === side ? words.duskown() : words.duskother()));
    for (const a of standoff[side]) a.rest('perch');
    if (calmed.size < 2) return;
    host.say(words.calm());
    walk.audio?.findChime?.();
    if (kept) { finish(); return; }
    stage = 'slap';
    water.group.visible = shown;
    sinceScent = 99;
  }

  // the leader she is beside and has not calmed yet, else null
  const leaderBy = (/** @type {Point} */ cat) => {
    if (stage !== 'stand') return null;
    return /** @type {Side[]} */ (['gale', 'dusk']).find((s) => !calmed.has(s) && dist(standoff[s][0].group.position, cat) < LEADER_R) ?? null;
  };

  function stand(/** @type {number} */ dt, /** @type {Point} */ cat) {
    lead(dt, 6);
    if (leaderBy(cat)) return; // (she is there: no prints, no calling)
    const waiting = /** @type {Side[]} */ (['gale', 'dusk']).find((s) => !calmed.has(s));
    if (!waiting || ladder.update(dt) < 1) return;
    const leader = standoff[waiting][0];
    leader.face(cat);
    if (sinceCall > 8) { sinceCall = 0; call(0.5); }
    if (ladder.level >= 3) scent(cat, leader.group.position, 4);
  }

  function finish() {
    stage = 'done';
    if (!kept) linger = RING_LINGER; // (she has only just come up: the rings go on a little for her to see)
    water.group.visible = linger > 0;
    host.say(words.trust('moor'));
    // (paid after the lines, so the award does not take the screen from the clue)
    host.part(trustBit('moor'), words.award(), prologue ? { step: 1, slot: [0, home] } : {});
  }

  function slap(/** @type {number} */ dt, /** @type {Point} */ cat) {
    sinceSlap += dt;
    if (!told && sinceSlap > 2.5) { told = true; host.say(words.slap()); }
    scent(cat, BANK);
    if (clue.near(cat) && clue.take()) {
      host.say(words.clue());
      finish();
    }
  }

  const show = (/** @type {boolean} */ on) => {
    if (on === shown) return;
    shown = on;
    for (const a of all) a.group.visible = on;
    if (!on) for (const { mesh } of marks) mesh.visible = false;
    water.group.visible = on && (stage === 'slap' || linger > 0);
  };

  // two slaps close together, again every few seconds, while the rings spread
  function splash(/** @type {number} */ dt) {
    const was = thud % 3.6;
    thud += dt;
    const now = thud % 3.6;
    const due = (/** @type {number} */ at) => was < at && now >= at;
    if (due(1.5) || due(2.3)) { walk.audio?.waterSplash?.('paddle'); walk.audio?.landThump?.(); }
    if (walk.reducedMotion || host.reducedMotion) return;
    water.spread.forEach((ring, i) => ring.scale.setScalar(0.8 + 0.35 * ((thud * 0.8 + i / 3) % 1)));
  }

  return {
    over: () => stage === 'done',
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {THREE.Vector3} */ cat) {
      show(true);
      clock += dt; sinceScent += dt; sinceCall += dt;
      if ((stage === 'meet' || stage === 'race') && dist(cat, BORDER) < ARRIVE_R) arrive(cat);
      if (stage === 'meet') meet(dt, cat);
      else if (stage === 'race') race(dt, cat);
      else if (stage === 'stand') stand(dt, cat);
      else if (stage === 'slap') { splash(dt); slap(dt, cat); }
      else if (linger > 0) { splash(dt); linger -= dt; if (linger <= 0) water.group.visible = false; }
      for (const a of all) a.animate(dt);
      for (const { side, mesh } of marks) {
        const at = standoff[side][0].group.position;
        mesh.position.set(at.x, at.y + 1.05, at.z);
        mesh.visible = !host.marks && stage === 'stand' && !calmed.has(side);
      }
    },
    // what the open step wants of her, for the cue marks (?cues=1)
    cue() {
      const lead0 = runner.group.position;
      if (stage === 'meet') return { key: 'meet', goal: lead0, caller: lead0, n: said, turn: false }; // (turn: false: this chapter turns the view itself, once, on arrival)
      if (stage === 'race') return { key: 'race', goal: lead0, caller: lead0, turn: false };
      if (stage === 'stand') { const side = /** @type {Side[]} */ (['gale', 'dusk']).find((s) => !calmed.has(s)); const at = side ? standoff[side][0].group.position : null; return { key: `stand${calmed.size}`, goal: at, caller: at, turn: false }; }
      return stage === 'slap' ? { key: 'slap', goal: RINGS, take: [RINGS], turn: false } : null;
    },
    soFar() {
      if (stage === 'meet') return said ? [words.nowListen()] : null;
      if (stage === 'race') return [words.nowRace()];
      if (stage === 'stand') return calmed.size ? [words.nowOne()] : [words.calmthem()];
      return stage === 'slap' ? [words.nowSlap()] : null;
    },
    prompt(/** @type {THREE.Vector3} */ cat) {
      if (stage === 'meet' && dist(runner.group.position, cat) < TALK_R) return said ? words.listen() : words.look();
      return leaderBy(cat) ? words.talk() : null;
    },
    interact() {
      const side = leaderBy(host.cat.position);
      if (side) { talk(side); return; }
      if (stage !== 'meet' || dist(runner.group.position, host.cat.position) >= TALK_R) return;
      fixHome();
      call(0.8);
      host.say(lines[said]);
      said += 1;
      if (said === lines.length) start();
    },
    meow(/** @type {THREE.Vector3} */ cat) {
      const side = leaderBy(cat);
      if (side) talk(side);
      else if (stage === 'stand') { call(0.4); host.say(words.far()); } // (from any distance: silence reads as broken)
      else if (stage === 'race' && dist(runner.group.position, cat) < 30) { call(); host.say(words.way()); sinceScent = 99; }
      else if (stage === 'meet' && dist(runner.group.position, cat) < 40) call();
    },
    paused: () => show(false),
  };
}

export const story = createChapter('moor', build, createDam, damStands, { dam: buildDamWalk, ceremony: buildCeremony });
