// The Long Dry's Pines chapter (docs/superpowers/plans/2026-12-05-long-dry.md, M5). The swamp has risen over the kits' nests:
// she hears the mother out (with the mentor, when this is her prologue), carries the three kits along the logs from the dry rock
// one at a time, and follows the pale spots to the inlet that is filling the swamp. That is the clan's trust and the clue.
// Nothing but those is saved: a walk left half way starts the chapter again. A step off the logs only sends that kit back to the
// rock. Cat stats only make it easier (Stealth and Agility: wider logs; Senses: a longer scent trail).
import { createChapter, createLadder } from './core.js';
import { createActor } from './actors.js';
import { TERRITORIES, trustBit, clueBit } from './rules.js';
import { pinesWords } from './pineswords.js';
import { FLOOD, ROCK, ROCK_TOP, DRY_END, GATE, INLET, createHighWater, campFlood, kitShape, splash, inFlood, logGap, logMargin } from './pinesground.js';
import { buildCat } from '../../cat/model.js';
import { RANK_KEYS } from '../../wordset.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Point */
/** @typedef {{ rank: string, group: import('three').Object3D }} CampCat */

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
const TALK_R = 2.4;
const TAKE_R = 1.25;
const CAMP_R = 8; // from the flood's middle: the camp, where the story speaks for it
const SCENT = 0xbdf5d8;
const IDS = Object.freeze(['kit1', 'kit2', 'kit3']);

const dist = (/** @type {Point} */ a, /** @type {Point} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// The camp's own kits are the ones on the rock: out of the way (and out of reach) while the story has them.
function createCampKits(/** @type {object} */ session) {
  const away = /** @type {Map<CampCat, number>} */ (new Map());
  return {
    hide() {
      const clan = /** @type {{ clanCats?: { list?: CampCat[] } | null }} */ (session).clanCats?.list ?? [];
      for (const c of clan) {
        if (c.rank !== RANK_KEYS.kit || away.has(c)) continue;
        away.set(c, c.group.position.x);
        c.group.userData.jobHeld = true; // (the camp leaves it where it is put)
        c.group.position.x += 500;
        c.group.visible = false;
      }
    },
    restore() {
      for (const [c, x] of away) {
        delete c.group.userData.jobHeld;
        c.group.position.x = x;
        c.group.visible = true;
      }
      away.clear();
    },
  };
}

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
  const kitCats = createCampKits(host.session);
  kitCats.hide();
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
  const bit = clueBit('pines');

  let stage = /** @type {'meet' | 'carry' | 'inlet' | 'done'} */ ('meet');
  const home = new Set(); // the kits brought in
  let said = 0, clock = 0, sinceScent = 99, sinceCall = 5, shown = true;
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

  function finish() {
    stage = 'done';
    campQuiet.restore();
    mark.visible = false;
    host.part(trustBit('pines'), words.award(), prologue ? { step: 1, slot: [0, TERRITORIES.indexOf('pines') + 1] } : {});
    host.say(words.trust('pines'));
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
      if (ladder.update(dt) >= 3 && dist(cat, ROCK) > 5) scent(cat, dist(cat, GATE) > 3 ? GATE : DRY_END, 4);
      if (sinceCall > 7) { sinceCall = 0; call(0.4); }
      return;
    }
    ladder.progress();
    if (!inFlood(cat)) { delivered(i); return; }
    if (host.session.perched || dist(cat, ROCK) < ROCK.r + 0.2 || logGap(cat) <= margin) return;
    host.removeItem(IDS[i]);
    put(i);
    walk.audio?.waterSplash?.('shake');
    call(0.7);
    host.say(words.splash());
  }

  function meet(/** @type {number} */ dt, /** @type {Point} */ cat) {
    const level = ladder.update(dt);
    const far = dist(MOTHER, cat);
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
    mark.visible = on && stage === 'inlet';
    if (stage === 'carry') IDS.forEach((id, i) => { if (!home.has(i)) { if (on) put(i); else host.removeItem(id); } });
    if (!on) { kitCats.restore(); campQuiet.restore(); }
  };

  // The kit within reach of her mouth, or -1.
  function reachable(/** @type {Point} */ cat) {
    if (stage !== 'carry' || host.jobBusy() || host.session.perched || host.session.carry?.mouth.held) return -1;
    return IDS.findIndex((_, i) => !home.has(i) && dist(cat, WAIT[i]) < TAKE_R);
  }

  return {
    over: () => stage === 'done',
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {import('three').Vector3} */ cat) {
      show(true);
      kitCats.hide();
      if (stage !== 'done') campQuiet.apply();
      clock += dt; sinceScent += dt; sinceCall += dt;
      if (stage === 'meet') meet(dt, cat);
      else if (stage === 'carry') carry(dt, cat);
      else if (stage === 'inlet') {
        scent(cat, INLET.at, 3);
        if (dist(cat, INLET.at) < INLET.reach && host.setFlags(bit)) { host.say(words.clue()); walk.audio?.findChime?.(); finish(); }
      }
      mark.scale.setScalar(host.reducedMotion ? 1 : 1 + Math.sin(clock * 4) * 0.15);
      for (const a of grown) a.animate(dt);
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
      if (stage === 'inlet') { sinceScent = 99; host.say(words.inlet()); }
    },
    paused: () => show(false),
    dispose: () => { kitCats.restore(); campQuiet.restore(); },
  };
}

export const story = createChapter('pines', build, createHighWater);
