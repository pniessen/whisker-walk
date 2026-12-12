// The Long Dry's Pines chapter (docs/superpowers/plans/2026-12-05-long-dry.md, M5). The swamp has risen over the kits' nests:
// she hears the mother out (with the mentor, when this is her prologue), carries the three kits along the logs from the dry rock
// one at a time, and follows the pale spots to the inlet that is filling the swamp. That is the clan's trust and the clue.
// Once the other clans trust her, a Pines walk has the Gathering (gathering.js); once the dam is open, the beavers' lodge stands in
// the swamp instead of the high water. Nothing but those is saved: a walk left half way starts the chapter again. A step off the logs only sends that kit back to the
// rock. Cat stats only make it easier (Stealth and Agility: wider logs; Senses: a longer scent trail).
import * as THREE from 'three';
import { cuesOn } from '../../cues.js';
import { createChapter, createLadder } from './core.js';
import { createActor, createCampHide, createWalker, createPassed, pointer } from './actors.js';
import { buildGathering } from './gathering.js';
import { TERRITORIES, STEP, trustBit, clueBit, readSaga, dryNow } from './rules.js';
import { pinesWords } from './pineswords.js';
import { buildCeremony } from './ceremony.js';
import { damWords } from './damwords.js';
import { FLOOD, ROCK, ROCK_TOP, DRY_END, GATE, INLET, createHighWater, campFlood, kitShape, splash, inFlood, logGap, logMargin, brightSpots } from './pinesground.js';
import { buildCat } from '../../cat/model.js';
import { RANK_KEYS } from '../../wordset.js';
import { stillMotion } from '../../reducedmotion.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Point */

const MOTHER = Object.freeze({ x: -36.3, z: 36.8 });
const MENTOR = Object.freeze({ x: -38.8, z: 36.2 });
const DARK = Object.freeze({ base: 0x3a2c24, belly: 0x54443a, accent: 0xb0682e });
const BLACK = Object.freeze({ base: 0x26262c, belly: 0x34343c, accent: 0x18181c });
const COATS = Object.freeze([
  { base: 0x9a9aa4, belly: 0xd8d8de, accent: 0x6a6a74 },
  { base: 0x2c2c34, belly: 0x44444c, accent: 0x18181c },
  { base: 0xa5703f, belly: 0xe6c79c, accent: 0x6d4622 },
]);
// on the rock, and where each sits once it is safe beside its mother
const WAIT = Object.freeze([{ x: -38.3, z: 40.75 }, { x: -37.8, z: 41.35 }, { x: -37.9, z: 40.5 }]);
const SAFE = Object.freeze([{ x: -35.9, z: 37.4 }, { x: -36.9, z: 36.2 }, { x: -36.2, z: 36.1 }]);
const TALK_R = 3.5; // (passing by is near enough to be asked)
const NEAR_R = 2.2; // of the rock: close enough to be after a kit
const CAMP_R = 8; // from the flood's middle: the camp, where the story speaks for it
const SCENT = 0xbdf5d8;
const IDS = Object.freeze(['kit1', 'kit2', 'kit3']);

const dist = (/** @type {Point} */ a, /** @type {Point} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// While the chapter is open the camp cats offer her no nose touch (their prompt would show whenever no kitten is on offer).
/** @param {object} session */
function createCampQuiet(session) {
  /** @typedef {{ nearest(pos: Point, maxDist: number, opts?: object): unknown }} Clan */
  let taken = /** @type {{ clan: Clan, was: Clan['nearest'], now: Clan['nearest'] } | null} */ (null);
  return {
    apply() {
      const clan = /** @type {{ clanCats?: Clan | null }} */ (session).clanCats;
      if (taken || !clan) return;
      const was = clan.nearest;
      const now = (/** @type {Point} */ pos, /** @type {number} */ maxDist, /** @type {object | undefined} */ opts) => (dist(pos, FLOOD) < CAMP_R ? null : was.call(clan, pos, maxDist, opts));
      clan.nearest = now;
      taken = { clan, was, now };
    },
    restore() {
      if (taken && taken.clan.nearest === taken.now) taken.clan.nearest = taken.was;
      taken = null;
    },
  };
}

/** @param {StoryHost} host @param {import('./rules.js').Due} due */
function build(host, due) {
  const words = pinesWords();
  const prologue = due.kind === 'prologue';
  const lines = prologue ? words.prologue() : words.visit();
  const walk = /** @type {{ audio?: { meow?: (volume?: number, pitch?: number) => void, findChime?: () => void, waterSplash?: (kind: string) => void } }} */ (/** @type {unknown} */ (host.walk));
  const stars = /** @type {{ senses?: number, stealth?: number, agility?: number }} */ (host.cat?.userData?.stars ?? {});
  const margin = logMargin(stars);
  const reach = 5 + (stars.senses ?? 1);

  const mother = createActor(host, { name: 'longdry:mother', coat: DARK, scale: 0.95, ...MOTHER });
  const mentor = prologue ? createActor(host, { name: 'longdry:mentor', coat: BLACK, scale: 1, ...MENTOR }) : null;
  const grown = mentor ? [mother, mentor] : [mother];
  for (const a of grown) a.face(DRY_END);
  const camp = campFlood();
  for (const o of [camp.water, camp.rock, camp.logs]) host.add(o);
  const kitCats = createCampHide(host.session, (c) => c.rank === RANK_KEYS.kit); // (the camp's own kits are the ones on the rock)
  kitCats.hide();
  // and while the chapter is open the rest of the camp steps away: their bodies and name tags hid the kits
  const campCats = createCampHide(host.session, (c) => c.rank !== RANK_KEYS.kit && dist(/** @type {{ group: { position: Point } }} */ (/** @type {unknown} */ (c)).group.position, FLOOD) < CAMP_R);
  const campQuiet = createCampQuiet(host.session);

  const kitCat = (/** @type {number} */ i, /** @type {string} */ name) => kitShape(buildCat('tabby', undefined, { simple: true, style: { ...COATS[i], scale: 1, stripes: i !== 1 } }), name);
  // three kits: waiting (to be looked at), to carry (the walk's own mouth) and safe beside their mother
  const waiting = WAIT.map((at, i) => { const k = kitCat(i, `longdry:waiting${i + 1}`); k.position.set(at.x, host.ground.y(at.x, at.z) + ROCK_TOP + 0.18, at.z); return host.add(k); });
  const safe = SAFE.map((at, i) => { const k = kitCat(i, `longdry:safe${i + 1}`); k.position.set(at.x, host.ground.y(at.x, at.z) + 0.18, at.z); k.visible = false; return host.add(k); });
  const meshes = IDS.map((id, i) => kitCat(i, `longdry:${id}`));
  const put = (/** @type {number} */ i) => {
    if (host.addItem({ id: IDS[i], kind: 'toy', label: words.kit(i), mesh: meshes[i], x: WAIT[i].x, z: WAIT[i].z })) meshes[i].position.y += ROCK_TOP; // (on the rock, not in it)
  };

  const mark = splash();
  mark.position.set(INLET.at.x, host.ground.y(INLET.at.x, INLET.at.z), INLET.at.z);
  mark.visible = false;
  host.add(mark);
  const spots = brightSpots();
  spots.group.visible = false;
  host.add(spots.group);
  const bit = clueBit('pines');
  const arrow = host.add(pointer('longdry:mark-mother'));
  arrow.position.set(MOTHER.x, host.ground.y(MOTHER.x, MOTHER.z) + 1.35, MOTHER.z);
  const passed = createPassed();

  let stage = /** @type {'meet' | 'carry' | 'inlet' | 'done'} */ ('meet');
  const home = new Set(); // the kits brought in
  let said = 0, clock = 0, sinceScent = 99, sinceCall = 5, sinceWet = 99, shown = true;
  const ladder = createLadder({ ears: 3, steps: 8, scent: 12 });

  const call = (volume = 0.6, pitch = 1.6) => walk.audio?.meow?.(volume, pitch);
  // a run of prints leaving her paws toward `to`, with this story's own random numbers (never the walk's)
  const scent = (/** @type {Point} */ from, /** @type {Point} */ to, every = 2.5) => {
    if (sinceScent < every) return;
    sinceScent = 0;
    const trail = /** @type {{ scent?: { trailTo?: (from: Point, to: Point, opts: object) => unknown } }} */ (/** @type {unknown} */ (host.session)).scent;
    trail?.trailTo?.(from, to, { maxDist: reach, steps: 6, life: 3.5, peak: 0.85, color: SCENT, rand: host.rng });
  };
  const nearGrown = (/** @type {Point} */ cat) => grown.some((a) => dist(a.group.position, cat) < TALK_R);
  const held = () => IDS.indexOf(host.holding() ?? '');
  // out of the water: up on something, on the rock or on a log
  const onRock = (/** @type {Point} */ cat) => dist(cat, ROCK) < ROCK.r + 0.2;
  const dry = (/** @type {Point} */ cat) => !!host.session.perched || !inFlood(cat) || onRock(cat) || logGap(cat) <= margin;

  // takes a line of the story's off the screen once it is no longer true
  const unsay = (/** @type {string} */ line) => {
    const box = globalThis.document?.getElementById?.('hud-toasts');
    for (const el of Array.from(box?.children ?? [])) if (el.textContent === line) el.remove();
  };

  function finish() {
    stage = 'done';
    campQuiet.restore();
    campCats.restore();
    mark.visible = false;
    host.say(words.trust('pines'));
    // (paid after the lines, so the award does not take the screen from the clue)
    host.part(trustBit('pines'), words.award(), prologue ? { step: 1, slot: [0, TERRITORIES.indexOf('pines') + 1] } : {});
  }

  function listen() {
    if (prologue && said === 0) host.setSlot(0, TERRITORIES.indexOf('pines') + 1); // the home is fixed as the story starts
    call(0.8, 0.85);
    host.say(lines[said]);
    said += 1;
    if (said < lines.length) return;
    stage = 'carry';
    for (const k of waiting) k.visible = false;
    IDS.forEach((_, i) => put(i));
    host.say(words.go());
    ladder.progress();
  }

  function delivered(/** @type {number} */ i) {
    host.removeItem(IDS[i]);
    home.add(i);
    safe[i].visible = true;
    call(0.8);
    walk.audio?.findChime?.();
    if (home.size === 1) host.say(words.two());
    if (home.size === 2) host.say(words.one());
    if (home.size < IDS.length) return;
    host.say(words.allSafe());
    if (host.hasFlags(bit)) { finish(); return; }
    stage = 'inlet';
    mark.visible = true;
    sinceScent = 99;
  }

  function carry(/** @type {number} */ dt, /** @type {Point} */ cat) {
    const i = held();
    if (i < 0) {
      // by the rock but in the water: no kit is on offer there, so say why (not over and over)
      if (sinceWet > 12 && dist(cat, ROCK) < NEAR_R && !dry(cat)) { sinceWet = 0; host.say(words.wet()); }
      if (reachable(cat) >= 0) unsay(words.wet()); // (up there now: the line is not left beside the pick-up button)
      if (ladder.update(dt) >= 3 && dist(cat, ROCK) > 5) scent(cat, dist(cat, GATE) > 3 ? GATE : DRY_END, 4);
      if (sinceCall > 7) { sinceCall = 0; call(0.4); }
      return;
    }
    ladder.progress();
    if (!inFlood(cat)) { delivered(i); return; }
    if (dry(cat)) return;
    host.removeItem(IDS[i]);
    put(i);
    walk.audio?.waterSplash?.('shake');
    call(0.7);
    host.say(words.splash());
  }

  function meet(/** @type {number} */ dt, /** @type {Point} */ cat) {
    const level = ladder.update(dt);
    const far = dist(MOTHER, cat);
    if (said === 0 && passed(far)) host.say(words.past());
    if (far < 9 || level >= 1) for (const a of grown) a.face(cat);
    if (sinceCall > 6 && far < 60 && said === 0) { sinceCall = 0; call(Math.max(0.25, 1 - far / 60)); } // (the kits, heard from where the walk starts)
    if (level >= 3 && said === 0 && far > TALK_R) scent(cat, dist(cat, GATE) > 3 ? GATE : MOTHER, 3); // (in by the gap)
  }

  const show = (/** @type {boolean} */ on) => {
    if (on === shown) return;
    shown = on;
    for (const o of [...grown.map((a) => a.group), camp.water, camp.rock, camp.logs]) o.visible = on;
    waiting.forEach((k) => { k.visible = on && stage === 'meet'; });
    safe.forEach((k, i) => { k.visible = on && home.has(i); });
    mark.visible = spots.group.visible = on && stage === 'inlet';
    arrow.visible = !cuesOn() && on && stage === 'meet' && said === 0;
    if (stage === 'carry') IDS.forEach((id, i) => { if (!home.has(i)) { if (on) put(i); else host.removeItem(id); } });
    if (!on) { kitCats.restore(); campCats.restore(); campQuiet.restore(); }
  };

  // The kit within reach of her mouth, or -1: from anywhere on the rock, or the end of the log at its edge, the nearest one.
  // Never from the water, and not from the very edge of a log (it would splash at the first step).
  function reachable(/** @type {Point} */ cat) {
    if (stage !== 'carry' || host.jobBusy() || host.session.perched || host.session.carry?.mouth.held) return -1;
    if (!onRock(cat) && !(dist(cat, ROCK) < NEAR_R && logGap(cat) <= margin - 0.15)) return -1;
    let best = -1;
    WAIT.forEach((at, i) => { if (!home.has(i) && (best < 0 || dist(cat, at) < dist(cat, WAIT[best]))) best = i; });
    return best;
  }

  return {
    ownItems: true, // (the walk's own "pick up" offered a kit to a cat in the water)
    over: () => stage === 'done',
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {import('three').Vector3} */ cat) {
      show(true);
      kitCats.hide();
      if (stage !== 'done') { campCats.hide(); campQuiet.apply(); }
      clock += dt; sinceScent += dt; sinceCall += dt; sinceWet += dt;
      arrow.visible = !cuesOn() && stage === 'meet' && said === 0;
      if (stage === 'meet') meet(dt, cat);
      else if (stage === 'carry') carry(dt, cat);
      else if (stage === 'inlet') {
        spots.aim(cat, cat.z > GATE.z + 1 ? GATE : INLET.at, (x, z) => host.ground.y(x, z), host.reducedMotion ? 0 : clock); // (out by the gap first)
        if (dist(cat, INLET.at) < INLET.reach && host.setFlags(bit)) { host.say(words.clue()); walk.audio?.findChime?.(); finish(); }
      }
      mark.scale.setScalar(host.reducedMotion ? 1 : 1 + Math.sin(clock * 4) * 0.15);
      spots.group.visible = stage === 'inlet';
      for (const a of grown) a.animate(dt);
    },
    // what the open step wants of her, for the cue marks (?cues=1)
    cue() {
      if (stage === 'meet') return { key: 'meet', goal: MOTHER, caller: MOTHER, n: said };
      if (stage === 'carry') {
        const lying = WAIT.filter((_, i) => !home.has(i) && held() !== i);
        return held() >= 0 ? { key: `bring${home.size}`, goal: SAFE[0] } : { key: `fetch${home.size}`, goal: ROCK, take: lying };
      }
      return stage === 'inlet' ? { key: 'inlet', goal: INLET.at } : null;
    },
    soFar() {
      if (stage === 'meet') return said ? [words.nowListen()] : null;
      if (stage === 'carry') return [words.nowCarry(IDS.length - home.size)];
      return stage === 'inlet' ? [words.nowInlet()] : null;
    },
    prompt(/** @type {import('three').Vector3} */ cat) {
      if (stage === 'meet') return nearGrown(cat) ? (said ? words.listen() : words.look()) : null;
      const i = reachable(cat);
      return i < 0 ? null : words.take(i);
    },
    interact() {
      if (stage === 'meet') { if (nearGrown(host.cat.position)) listen(); return; }
      const i = reachable(host.cat.position);
      if (i >= 0) host.hold(IDS[i]);
    },
    meow(/** @type {import('three').Vector3} */ cat) {
      if (stage === 'meet' && dist(MOTHER, cat) < 60) call();
      if (stage === 'carry') call();
      if (stage === 'inlet') host.say(words.inlet());
    },
    paused: () => show(false),
    dispose: () => { kitCats.restore(); campCats.restore(); campQuiet.restore(); },
  };
}

// The beavers' lodge in the swamp, on every walk once the dam is open: two grown ones and two kits beside it.
export const LODGE = Object.freeze({ x: -40.5, z: 16, r: 1.25 });
const FAMILY = Object.freeze([[1.7, 0.5, 1], [1.2, -1.4, 1], [2.2, -0.5, 0.55], [2, 1.3, 0.55]]);

/** @param {StoryHost} host */
function createLodge(host) {
  const group = new THREE.Group();
  group.name = 'longdry:lodge';
  group.position.set(LODGE.x, host.ground.y(LODGE.x, LODGE.z), LODGE.z);
  host.add(group);
  host.addCollider({ x: LODGE.x, z: LODGE.z, r: LODGE.r });
  const still = stillMotion(host.reducedMotion);
  const family = FAMILY.map(([dx, dz, scale], i) => {
    const body = new THREE.Group();
    body.name = `longdry:lodger${i + 1}`;
    body.scale.setScalar(scale);
    host.add(body);
    const walker = createWalker(host, body, { x: LODGE.x + dx, z: LODGE.z + dz }, (_rest, clock, speed) => beavers?.animateBeaver(body, clock + i, speed, still));
    walker.face({ x: LODGE.x + 8, z: LODGE.z });
    return walker;
  });
  let beavers = /** @type {typeof import('./beavers.js') | null} */ (null);
  import('./beavers.js').then((m) => {
    beavers = m;
    group.add(m.buildLodge(LODGE.r));
    for (const a of family) a.group.add(m.buildBeaver());
  }).catch(() => {}); // (the chunk did not come: an empty swamp, nothing promised)
  let seen = false;
  return {
    show(/** @type {boolean} */ on) {
      group.visible = on;
      for (const a of family) { a.group.visible = on; if (!host.reducedMotion) a.animate(0.016); }
      const cat = host.cat?.position;
      if (on && !seen && cat && dist(cat, LODGE) < 7) { seen = true; host.say(damWords().lodge()); }
    },
  };
}

const look = (/** @type {StoryHost} */ host) => (readSaga(host.record()).step >= STEP.dam ? createLodge(host) : createHighWater(host));
const lookNow = (/** @type {string} */ area, /** @type {Parameters<typeof readSaga>[0]} */ rec, /** @type {string | null | undefined} */ mine) => readSaga(rec).step >= STEP.dam || dryNow(area, rec, mine);

export const story = createChapter('pines', build, look, lookNow, { gathering: buildGathering, ceremony: buildCeremony });
