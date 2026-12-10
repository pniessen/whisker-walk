// The Long Dry's Woods chapter (docs/superpowers/plans/2026-12-05-long-dry.md, M2). The brook is mud and the old cats are
// thirsty: she hears them out (with the mentor, when this is her prologue), follows the scent of damp moss to the south
// spring with the old cats behind her, and touches the tooth-marked stick floating there. That is the clan's trust and the
// clue. Nothing but those is saved: a walk left half way starts the chapter again. Cat stats only make it easier (Senses: a
// longer scent trail; Heart: the old cats keep up better).
import * as THREE from 'three';
import { litMaterial } from '../../render/materials.js';
import { createChapter, createLadder, createClue, createWay } from './core.js';
import { createDryLook } from './water.js';
import { createActor } from './actors.js';
import { catStars } from '../../catstats/held.js';
import { walkedCatId } from '../../walkedcat.js';
import { TERRITORIES, trustBit } from './rules.js';
import { woodsWords } from './woodswords.js';
import { buildCeremony } from './ceremony.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Point */

// The brook and the waters it feeds, drawn low. The spring is left full: that is the water she finds.
const BANKS = /** @type {readonly import('./water.js').Bank[]} */ (Object.freeze([
  { id: 'river-west', edge: 'minZ', from: -62, to: 23, width: 2.3 },
  { id: 'river-west', edge: 'maxZ', from: -62, to: 23, width: 2.3 },
  { id: 'river-north', edge: 'minX', from: -62, to: -14, width: 2.3 },
  { id: 'river-north', edge: 'maxX', from: -62, to: -9, width: 2.3 },
  { id: 'lake', edge: 'maxX', from: -62, to: -34, width: 5 },
  { id: 'lake', edge: 'maxZ', from: -62, to: -14, width: 5 },
  { id: 'pond', width: 3 },
]));

// By the dry brook, on the near side of the log bridge.
const ELDERS = Object.freeze([{ x: -1.6, z: -7.1 }, { x: -0.1, z: -7.6 }]);
const MENTOR = Object.freeze({ x: -2.4, z: -5.6 });
const GREY = Object.freeze({ base: 0x9c948a, belly: 0xd8d2c8, accent: 0x6e665c });
const BROWN = Object.freeze({ base: 0x8c7a66, belly: 0xcdbfa8, accent: 0x5c4c3c });
const TABBY = Object.freeze({ base: 0x7a5b3a, belly: 0xd2b98e, accent: 0x4a3522 });
const TALK_R = 2.4;
// from where the walk starts to the old cats: the sandy path, west
const WAY = Object.freeze([[26, 6], [6, 10], [0, -2], [-1, -6]].map(([x, z]) => Object.freeze({ x, z })));
const MOSS_SCENT = 0xbdf5d8;
const STICK_REACH = 0.95;
const AFLOAT = 0.13; // the sticks' height over the spring's bed

const dist = (/** @type {Point} */ a, /** @type {Point} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// Three sticks bobbing together, pale where something has gnawed them.
function sticks() {
  const group = new THREE.Group();
  group.name = 'longdry:stick';
  const bark = litMaterial(0x7a5634, { emissive: 0x1c1206 });
  const bitten = litMaterial(0xf0d9a8, { emissive: 0x5a4a28 });
  const log = new THREE.CylinderGeometry(0.07, 0.07, 0.8, 7);
  const tip = new THREE.ConeGeometry(0.07, 0.13, 7);
  const mark = new THREE.BoxGeometry(0.05, 0.05, 0.1).translate(0, 0.055, 0); // (proud of the bark's top)
  const float = new THREE.Group();
  for (const [x, z, turn] of [[0, 0, 0.3], [0.1, 0.22, -0.5], [-0.12, -0.18, 1.2]]) {
    const one = new THREE.Group();
    const body = new THREE.Mesh(log, bark);
    body.rotation.z = Math.PI / 2;
    one.add(body);
    for (const end of [-1, 1]) {
      const point = new THREE.Mesh(tip, bitten);
      point.position.x = end * 0.46;
      point.rotation.z = -end * Math.PI / 2;
      one.add(point);
    }
    for (const at of [-0.22, -0.14, 0.08, 0.16, 0.24]) {
      const bite = new THREE.Mesh(mark, bitten);
      bite.position.x = at;
      one.add(bite);
    }
    one.position.x = x;
    one.position.z = z;
    one.rotation.y = turn;
    float.add(one);
  }
  float.position.y = AFLOAT; // (above the group, which stands on the ground)
  group.add(float);
  group.traverse((o) => { o.userData.noCast = true; });
  return { group, float };
}

/** @param {StoryHost} host @param {import('./rules.js').Due} due */
function build(host, due) {
  const waters = /** @type {{ waters?: { id: string, x: number, z: number, r: number }[] }} */ (/** @type {unknown} */ (host.areaData)).waters ?? [];
  const spring = waters.find((w) => w.id === 'spring-south');
  if (!spring) return null; // (the Woods without its south strip, ?grow=0: no chapter, ordinary clan life)
  const pool = /** @type {Point & { r: number }} */ (spring);
  const words = woodsWords();
  const prologue = due.kind === 'prologue';
  const lines = prologue ? words.prologue() : words.visit();
  const walk = /** @type {{ audio?: { meow?: (volume?: number, pitch?: number) => void, findChime?: () => void }, reducedMotion?: boolean }} */ (/** @type {unknown} */ (host.walk));
  const stars = /** @type {{ senses?: number }} */ (host.cat?.userData?.stars ?? {});
  // (Heart does nothing to how she walks, so the walk's own set of stars has none of it: read off the save)
  const heart = Math.max(1, catStars(host.progression.state, walkedCatId(host.progression.state), 'heart'));
  const reach = 5 + (stars.senses ?? 1);
  const pace = 3.4 + 0.25 * (heart - 1);

  const old = [GREY, BROWN].map((coat, i) => createActor(host, { name: `longdry:old${i + 1}`, coat, scale: 0.86, ...ELDERS[i] }));
  const mentor = prologue ? createActor(host, { name: 'longdry:mentor', coat: TABBY, scale: 0.95, ...MENTOR }) : null;
  const all = mentor ? [...old, mentor] : old;

  // the stick floats at the spring's rim, round from where she comes in
  const edge = (/** @type {number} */ angle, /** @type {number} */ r) => ({ x: pool.x + Math.cos(angle) * r, z: pool.z + Math.sin(angle) * r });
  const NORTH = -Math.PI / 2;
  const floating = sticks();
  const stickAt = edge(NORTH + 1.15, pool.r - 0.15);
  const clue = createClue(host, { territory: 'woods', mesh: floating.group, ...stickAt, reach: STICK_REACH });
  const kept = !floating.group.visible;
  floating.group.visible = false;
  const drinks = [edge(NORTH - 0.2, pool.r + 0.3), edge(NORTH - 0.95, pool.r + 0.3)];

  let stage = /** @type {'meet' | 'follow' | 'drink' | 'stick' | 'done'} */ ('meet');
  let said = 0, clock = 0, sinceScent = 99, sinceCall = 6, drinking = 0, shown = true;
  const ladder = createLadder({ ears: 12, steps: 20, scent: 28 });
  const way = createWay([{ x: host.cat.position.x, z: host.cat.position.z }, ...WAY]);

  const call = (volume = 0.6) => walk.audio?.meow?.(volume, 0.75);
  // a run of prints leaving her paws toward `to`, with this story's own random numbers (never the walk's)
  const scent = (/** @type {Point} */ from, /** @type {Point} */ to, every = 2.2) => {
    if (sinceScent < every) return;
    sinceScent = 0;
    const trail = /** @type {{ scent?: { trailTo?: (from: Point, to: Point, opts: object) => unknown } }} */ (/** @type {unknown} */ (host.session)).scent;
    trail?.trailTo?.(from, to, { maxDist: reach, steps: 6, life: 3.5, peak: 0.85, color: MOSS_SCENT, rand: host.rng });
  };
  const nearCats = (/** @type {Point} */ cat) => all.some((a) => dist(a.group.position, cat) < TALK_R);

  function finish() {
    stage = 'done';
    host.say(words.trust('woods'));
    // (paid after the lines, so the award does not take the screen from the clue)
    host.part(trustBit('woods'), words.award(), prologue ? { step: 1, slot: [0, TERRITORIES.indexOf('woods') + 1] } : {});
  }

  function meet(/** @type {number} */ dt, /** @type {Point} */ cat) {
    const level = ladder.update(dt);
    const far = dist(old[0].group.position, cat);
    if (far < 9 || level >= 1) for (const a of all) a.face(cat);
    if (sinceCall > 8 && far < 60 && said === 0) { sinceCall = 0; call(Math.max(0.2, 1 - far / 60)); } // (heard from where the walk starts)
    const guide = mentor ?? old[0];
    const post = mentor ? MENTOR : ELDERS[0];
    if (level >= 2 && said === 0 && far > TALK_R && dist(guide.group.position, post) < 2.5) guide.walkTo(cat, 1.4, dt);
    if (said === 0 && far > 6) scent(cat, way.pointAt(way.along(cat) + reach), 3); // (pale spots from the first step: nothing else shows where they are)
  }

  function follow(/** @type {number} */ dt, /** @type {Point} */ cat) {
    const up = !!host.session.perched;
    old.forEach((a, i) => {
      if (!up) a.crumb(cat);
      a.follow(cat, 1.5 + i * 1.1, pace, dt);
    });
    scent(cat, pool);
    if (dist(cat, pool) < 7 && old.every((a) => dist(a.group.position, pool) < 9)) stage = 'drink';
  }

  function drink(/** @type {number} */ dt) {
    drinking += dt;
    const there = old.map((a, i) => a.walkTo(drinks[i], pace * 0.8, dt));
    if (!there.every(Boolean) && drinking < 8) return;
    for (const a of old) { a.face(pool); a.rest('sniff'); }
    host.say(words.water());
    walk.audio?.findChime?.();
    if (kept) { finish(); return; }
    stage = 'stick';
    floating.group.visible = true;
    host.say(words.stick());
  }

  function stick(/** @type {number} */ dt, /** @type {Point} */ cat) {
    scent(cat, stickAt, 3); // (the camera may be looking the other way)
    if (clue.near(cat) && clue.take()) {
      host.say(words.clue());
      finish();
    }
  }

  const show = (/** @type {boolean} */ on) => {
    if (on === shown) return;
    shown = on;
    for (const a of all) a.group.visible = on;
    floating.group.visible = on && stage === 'stick';
  };

  return {
    over: () => stage === 'done',
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {THREE.Vector3} */ cat) {
      show(true);
      clock += dt; sinceScent += dt; sinceCall += dt;
      if (stage === 'meet') meet(dt, cat);
      else if (stage === 'follow') follow(dt, cat);
      else if (stage === 'drink') drink(dt);
      else if (stage === 'stick') stick(dt, cat);
      if (!walk.reducedMotion && !host.reducedMotion) floating.float.position.y = AFLOAT + Math.sin(clock * 2.2) * 0.035;
      for (const a of all) a.animate(dt);
    },
    // what the open step wants of her, for the cue marks (?cues=1)
    cue() {
      const old0 = old[0].group.position;
      if (stage === 'meet') return { key: 'meet', goal: old0, caller: old0, n: said };
      if (stage === 'follow' || stage === 'drink') return { key: 'follow', goal: pool };
      return stage === 'stick' ? { key: 'stick', goal: stickAt, take: [stickAt] } : null;
    },
    soFar() {
      if (stage === 'meet') return said ? [words.nowListen()] : null;
      if (stage === 'stick') return [words.nowStick()];
      return stage === 'done' ? null : [words.nowFollow()];
    },
    prompt: (/** @type {THREE.Vector3} */ cat) => (stage === 'meet' && nearCats(cat) ? (said ? words.listen() : words.look()) : null),
    interact() {
      if (stage !== 'meet' || !nearCats(host.cat.position)) return;
      if (prologue && said === 0) host.setSlot(0, TERRITORIES.indexOf('woods') + 1); // the home is fixed as the story starts
      call(0.8);
      host.say(lines[said]);
      said += 1;
      if (said === lines.length) { stage = 'follow'; sinceScent = 99; }
    },
    meow(/** @type {THREE.Vector3} */ cat) {
      if (stage === 'meet' && dist(old[0].group.position, cat) < 60) call();
      if (stage === 'follow') { call(); sinceScent = 99; host.say(words.coming()); }
    },
    paused: () => show(false),
  };
}

export const story = createChapter('woods', build, (host) => createDryLook(host, BANKS), undefined, { ceremony: buildCeremony });
