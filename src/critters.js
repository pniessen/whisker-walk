import * as THREE from 'three'; import { deco } from './cues.js';
import { stepCritter, villagerPos } from './crittermove.js';
import { createPeoplePoser } from './critterpeople.js';
// Moved with the code that reads them (review F); still named from here.
export { villagerPos, PREY_NOTICE, PREY_NOTICE_STALKED, HIDE_REACH, PREY_STARTLE, GOAT_NOTICE } from './crittermove.js';
export { SCRATCH_STAY, SCRATCH_MIN, SCRATCH_UP } from './critterpeople.js';
import { litMaterial } from './render/materials.js'; import { freeMesh } from './render/freemaps.js';
import { FLAT_GROUND } from './ground.js';
import { mulberry32, seedFromCode } from './rng.js';
import { standSpot } from './keepout.js';
import { waterClearance } from './world/water.js'; import { noticeScale } from './catstats/effects.js';

const mat = (/** @type {import('three').ColorRepresentation} */ color) => litMaterial(color);
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {import('three').ColorRepresentation} */ color) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));

const CHASEABLE = new Set(['bird', 'squirrel', 'butterfly', 'seagull', 'crab', 'duck', 'firefly']);
// grounded skittish critters that participate in stalk-and-pounce tag
// (bird included per spec even though it flies once fleeing — see markStalked/pounceCatch)
// v18 Task 2.6: 'rat' joins them. It is deliberately STALKABLE but NOT
// CHASEABLE, exactly like 'mouse' — a rat's answer to a cat is to bolt, so it
// has no business in the chase prompt or (via CURIOUS, which is derived from
// CHASEABLE) in the set of critters a Far Call draws toward the caller.
// The Moor's 'rabbit' follows the same rule: it only bolts, so it is STALKABLE
// and PREY but never CHASEABLE, and a Far Call does not draw it.
const STALKABLE = new Set(['squirrel', 'bird', 'mouse', 'rat', 'rabbit', 'frog']);
// v18 Far Call ('far-call') — critters curious enough to come and look when a
// meow carries. Derived from CHASEABLE rather than listed fresh: everything a
// cat can chase, MINUS the two types whose existing meow reaction is to bolt
// (bird and seagull, see reactToMeow). Drawing a critter that the same meow
// scatters would be the game contradicting itself in one frame. Villagers are
// excluded because they are not chaseable, and already answer a meow with a
// wave. (The dog is no critter at all since v21 3b Task 16: it lives in its
// yard, src/yarddog.js, and never comes when called.)
const CURIOUS = new Set([...CHASEABLE].filter((t) => t !== 'bird' && t !== 'seagull'));
// The outer band Far Call reaches, the same 22m straycats.js uses so one meow
// draws one consistent neighbourhood. STANDOFF is how far short of the caller
// a critter settles, and DRAW_TIME is the budget it gets to make the trip —
// the "give up on an unreachable target eventually" role.
const FAR_CALL_RADIUS = 22;
const FAR_CALL_STANDOFF = 2.2;
const FAR_CALL_DRAW_TIME = 12;
const PREY = new Set(['mouse', 'rat', 'squirrel', 'rabbit', 'frog']);
const HIDE_SEARCH = 15;
// Ruling R29 — a still cat is not a threat. A cat moving slower than this
// (horizontal m/s, measured off the positions update() is handed) is noticed
// at PREY_NOTICE_STALKED, like a stalking one, so a touch player who stops with
// the thumb off does not scare a mouse 3.5m away. A creeping cat moves at
// 1.4-2.0 m/s, a trot at 3.2-4.4, so 0.25 means "stopped": player.js's
// velocity lerp brings a released cat under it in about 0.4s.
export const STILL_SPEED = 0.25;
// Above the fastest the cat really moves (the 9 m/s pounce lunge; zoomies top
// out near 6.9), so anything faster is a snap, not movement (see update).
export const CAT_SPEED_CAP = 12;
// It comes on about half the days (owner, 2026-11-01). The date alone decides,
// off its own seeded stream: never walkRng or strayStream, so co-walkers agree.
export const GOAT_DAY_SHARE = 0.5;
export function goatToday(/** @type {string} */ date) {
  return mulberry32(seedFromCode(`${date}-gorge-goat`))() < GOAT_DAY_SHARE;
}
// The walk's goat for `date`: on a no-goat day, the area's critterSpawns and
// moments without the goat and its leap; on a goat day, the very same arrays.
// Its hide stays (nothing else uses it). Draws nothing.
export function goatForDay(/** @type {{ critterSpawns: { type: string }[], moments: { id?: string, type?: string }[] }} */ area, /** @type {string} */ date) {
  const { critterSpawns, moments } = area;
  if (goatToday(date)) return { critterSpawns, moments };
  return {
    critterSpawns: critterSpawns.filter((/** @type {{ type: string }} */ s) => s.type !== 'goat'),
    moments: moments.filter((/** @type {{ id?: string, type?: string }} */ m) => m.id !== 'goat-leap' && m.type !== 'goat'),
  };
}

// An integer hash of a spot (to the centimetre) and a salt, in [0, 1): the
// people's own (src/people/look.js spotHash), kept here because start-up code
// never imports src/people. Pure: the same spot gives the same answer on
// every device, no rng drawn.
function spotHash(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt) {
  let h = Math.imul(Math.round(x * 100) | 0, 0x27d4eb2d) ^ Math.imul(Math.round(z * 100) | 0, 0x165667b1) ^ Math.imul(salt + 1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---- People in town (lifelike people, Task 10) -------------------------------
// createCritters is handed the people kit's factory (opts.people, from the
// place's pack: src/people never rides in start-up) and a villager is a
// jointed person. A spot whose look says "child" is a pair: the grown-up
// stands at the spot's standOff and the child is a second figure in the same
// group, beside them. The group never moves; every movement is a bone.
// Without the kit (a Node test that passes none) a villager is its group
// alone: no figure, no person, no draws but its idle phase and the group's
// uuid. Every walk passes the kit.

// The child stands this far to the grown-up's side (m), on the side whose
// spot is clear of the area's colliders and waters by the child's soft bump
// (0.18 m) and 0.1 m more, else this far behind.
export const PAIR_SIDE = 0.65;
export const PAIR_BEHIND = 0.6;
const CHILD_CLEAR = 0.18 + 0.1;
// The dismayed "oh!" lasts as long as the wave dismayNear starts.
const DISMAY_TIME = 1.5;
// A person carries the quest marker 0.35 m above their own head; a villager
// with no person (no kit) at a fixed height above its group.
const QUEST_MARKER_FIXED = 2.1;
const QUEST_MARKER_ABOVE = 0.35;

// Where a villager's quest marker sits, in its figure's frame (m up).
export function questMarkerY(/** @type {import('./types/nia15c.js').Critter} */ c) {
  return c.people ? c.people[0].look.height + QUEST_MARKER_ABOVE : QUEST_MARKER_FIXED;
}

function clearForChild(/** @type {import('./types/nia15c.js').CritterArea | null=} */ area, /** @type {number} */ x, /** @type {number} */ z) {
  for (const k of area?.colliders ?? []) if (Math.hypot(x - k.x, z - k.z) - k.r < CHILD_CLEAR) return false;
  return waterClearance(area?.waters, x, z) >= CHILD_CLEAR;
}

// The child's place, from the grown-up's (group frame, which is the world's
// axes: a villager's group never turns). The side tried first comes from the
// spot's hash, never a roll, so every device puts the child in one place.
function childOffset(/** @type {import('./types/nia15c.js').CritterDef} */ def, /** @type {number} */ sx, /** @type {number} */ sz, /** @type {import('./types/nia15c.js').CritterArea | null=} */ area) {
  const ax = def.x + sx;
  const az = def.z + sz;
  const first = spotHash(def.x, def.z, 41) < 0.5 ? 1 : -1;
  for (const side of [first, -first]) {
    if (clearForChild(area, ax + side * PAIR_SIDE, az)) return { x: side * PAIR_SIDE, z: 0 };
  }
  return { x: 0, z: PAIR_BEHIND }; // the figure faces -z: behind is +z
}

// A villager as people: the spot's person (or pair) from the kit, standing in
// its rest pose (the walk registers the grown-up with the contact shadows
// before the first pose, so the decal's size is the same on every device).
function buildPeopleVillager(/** @type {import('three').Group} */ g, /** @type {import('./types/nia15c.js').CritterDef} */ def, /** @type {import('./types/nia15c.js').PeopleKit} */ kit, /** @type {import('./types/nia15c.js').CritterArea | null=} */ area) {
  const { people } = kit.buildSpot(def);
  const sx = def.standOff?.x ?? 0;
  const sz = def.standOff?.z ?? 0;
  // (only x and z: each figure's floor is the group's, on the ground)
  people[0].figure.position.x = sx;
  people[0].figure.position.z = sz;
  if (people[1]) {
    const o = childOffset(def, sx, sz, area);
    people[1].figure.position.x = sx + o.x;
    people[1].figure.position.z = sz + o.z;
  }
  for (const p of people) g.add(p.figure);
  g.userData.figure = people[0].figure;
  g.userData.people = people;
}

export function buildCritter(/** @type {string} */ type, def = /** @type {Partial<import('./types/nia15c.js').CritterDef>} */ ({}), kit = /** @type {import('./types/nia15c.js').PeopleKit | null} */ (null), area = /** @type {import('./types/nia15c.js').CritterArea | null} */ (null)) {
  const g = new THREE.Group();
  if (type === 'bird' || type === 'seagull') {
    const s = type === 'seagull' ? 1.6 : 1;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.09 * s, 6, 6), mat(type === 'seagull' ? 0xf0f0f0 : 0x8a5a3a));
    body.position.y = 0.09 * s;
    g.add(body);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03 * s, 0.08 * s, 4), mat(0xf2a04e));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.1 * s, -0.1 * s);
    g.add(beak);
  } else if (type === 'squirrel' || type === 'mouse' || type === 'rat') {
    // Three sizes off one body: squirrel (1), rat (0.75), mouse (0.5).
    const s = type === 'mouse' ? 0.5 : type === 'rat' ? 0.75 : 1;
    const furColor = type === 'mouse' ? 0x8a8a92 : type === 'rat' ? 0x5a5450 : 0xa06a3a;
    const tailColor = type === 'mouse' ? 0x8a8a92 : type === 'rat' ? 0xb08a86 : 0xb87a4a;
    const body = box(0.12 * s, 0.12 * s, 0.22 * s, furColor);
    body.position.y = 0.1 * s;
    g.add(body);
    if (type === 'rat') {
      // The rat reads as a rat rather than a big mouse from its long bare
      // tail and pointed snout, not from its silhouette — a bushy tail sphere
      // (the squirrel/mouse tail below) would make it look like either.
      const tail = box(0.03, 0.03, 0.34, tailColor);
      tail.position.set(0, 0.06, 0.26);
      g.add(tail);
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 5), mat(furColor));
      snout.rotation.x = -Math.PI / 2;
      snout.position.set(0, 0.08, -0.14);
      g.add(snout);
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.CircleGeometry(0.045, 6), mat(tailColor));
        ear.position.set(side * 0.05, 0.14, -0.06);
        g.add(ear);
      }
    } else {
      const tailS = new THREE.Mesh(new THREE.SphereGeometry(0.09 * s, 5, 5), mat(tailColor));
      tailS.position.set(0, 0.2 * s, 0.16 * s);
      g.add(tailS);
    }
  } else if (type === 'rabbit') {
    // Low and long with upright ears and a white scut; under 0.35 m all told.
    const body = box(0.16, 0.14, 0.26, 0x9a8466);
    body.position.y = 0.1;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), mat(0x9a8466));
    head.position.set(0, 0.18, -0.15);
    g.add(head);
    for (const side of [-1, 1]) {
      const ear = box(0.025, 0.12, 0.04, 0x9a8466);
      ear.position.set(side * 0.03, 0.29, -0.15);
      g.add(ear);
    }
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.045, 5, 5), mat(0xf2eee6));
    tail.position.set(0, 0.12, 0.15);
    g.add(tail);
  } else if (type === 'goat') {
    // White-grey and sure-footed: a long body on four legs, a head held high
    // with two small horns swept back. About 0.9 m to the horn tips.
    const coat = 0xd8d6d0;
    const body = box(0.3, 0.45, 0.7, coat);
    body.position.y = 0.55;
    g.add(body);
    for (const sx of [-0.1, 0.1]) {
      for (const sz of [-0.26, 0.26]) {
        const leg = box(0.07, 0.34, 0.07, 0xb8b4ac);
        leg.position.set(sx, 0.17, sz);
        g.add(leg);
      }
    }
    const head = box(0.16, 0.18, 0.24, coat);
    head.position.set(0, 0.74, -0.42);
    g.add(head);
    for (const side of [-1, 1]) {
      const horn = box(0.03, 0.12, 0.03, 0x6a6258);
      horn.geometry.rotateX(0.6).translate(side * 0.05, 0.86, -0.38); // swept back, baked into the geometry as the villager's arm is
      g.add(horn);
    }
  } else if (type === 'frog') {
    // Squat and green, under 0.2 m: eye bumps on top and two folded back legs.
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat(0x5e8a3a));
    body.scale.set(1.2, 0.7, 1.3);
    body.position.y = 0.06;
    g.add(body);
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), mat(0x5e8a3a));
      eye.position.set(side * 0.04, 0.12, -0.06);
      g.add(eye);
      const leg = box(0.05, 0.04, 0.1, 0x5e8a3a);
      leg.position.set(side * 0.1, 0.03, 0.06);
      g.add(leg);
    }
  } else if (type === 'butterfly' || type === 'firefly') {
    const color = type === 'firefly' ? 0x4a3a26 : 0xe070b0; // fireflies: dark beetle wings, the glow does the shining
    for (const side of [-1, 1]) {
      const wing = box(0.08, 0.01, 0.06, color);
      wing.position.x = side * 0.05;
      g.add(wing);
    }
    if (type === 'firefly') {
      // Unlit and over-bright (red/green above 1) so HIGH's bloom catches it.
      // Without bloom or tone mapping it clips to a yellow-green (1, 1, 0.35)
      // rather than white, so blue stays low.
      const glowMat = new THREE.MeshBasicMaterial({ toneMapped: false, fog: true });
      const [r, gr, b] = deco([1.6, 1.9, 0.35], [1.5, 1.75, 1.9]); glowMat.color.setRGB(r, gr, b); // (?cues=1: white)
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), glowMat);
      g.add(glow);
    }
  } else if (type === 'duck') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), mat(0x6a9a4a));
    body.position.y = 0.1;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), mat(0x3a7a3a));
    head.position.set(0, 0.28, -0.1);
    g.add(head);
  } else if (type === 'crab') {
    const body = box(0.2, 0.08, 0.14, 0xe06848);
    body.position.y = 0.06;
    g.add(body);
    for (const side of [-1, 1]) {
      const claw = box(0.06, 0.05, 0.08, 0xe06848);
      claw.position.set(side * 0.14, 0.08, -0.06);
      g.add(claw);
    }
  } else if (type === 'villager' && kit) {
    buildPeopleVillager(g, /** @type {import('./types/nia15c.js').CritterDef} */ (def), kit, area);
  }
  return g;
}

let nextId = 1;

const _vp = new THREE.Vector3();
const _head = new THREE.Vector3();

// The record of one critter (see spawn). Draws its idle phase from motionRng, once.
function critterRecord(/** @type {import('./types/nia15c.js').CritterDef} */ def, /** @type {import('three').Group} */ group, /** @type {string} */ id, /** @type {() => number} */ motionRng) {
  const c = /** @type {import('./types/nia15c.js').Critter} */ ({
    id,
    type: def.type,
    def,
    group,
    figure: group.userData.figure, // villagers only
    spottable: true,
    fleeing: false,
    phase: motionRng() * Math.PI * 2,
    cooldown: 0,
    waved: false,
    meowWaveT: 0,
    // v18 Far Call. Every idle pattern below (the squirrel's patrol line,
    // the duck's circle, the crab's shuffle, the butterfly's hover) is an
    // absolute function of a CENTRE POINT, which used to be def.x/def.z
    // directly. It is now this anchor, which starts on the spawn definition
    // and — with no far call in play — never moves, so every no-skill path
    // is the same motion as before, to the last decimal.
    //
    // A far call retargets the anchor at the caller and update() eases it
    // there and, once the call lapses, home again. Moving the ANCHOR rather
    // than the critter is what keeps this from teleporting: the pattern
    // glides over and glides back, and there is no frame where the idle
    // formula snaps the critter to a position it was never at.
    anchor: new THREE.Vector3(def.x, 0, def.z),
    anchorHome: new THREE.Vector3(def.x, 0, def.z),
    anchorTo: null, // far-call destination while a call is live
    drawT: 0,       // seconds of call left
    // The squirrel/mouse patrol runs from the anchor to anchor+span, so the
    // patrol keeps its own length and heading wherever the anchor goes.
    patrolSpan: new THREE.Vector3((def.x2 ?? def.x + 6) - def.x, 0, (def.z2 ?? def.z) - def.z),
  });
  return c;
}

// One meow, heard by every critter (see api.reactToMeow below).
function meowReaction(/** @type {import('./types/nia15c.js').Critter[]} */ list, /** @type {import('three').Vector3} */ pos, /** @type {boolean} */ far) {
    let count = 0;
    for (const c of list) {
      if (c.hidden) continue; // in cover for the walk: it hears nothing
      const d = c.group.position.distanceTo(pos);
      if (c.type === 'villager' && villagerPos(c, _vp).distanceTo(pos) < 6) c.meowWaveT = 1.5;
      if ((c.type === 'bird' || c.type === 'seagull') && !c.fleeing && d < 5) {
        c.fleeing = true;
        c.cooldown = 18;
      }
      if (!far || !CURIOUS.has(c.type) || d >= FAR_CALL_RADIUS) continue;
      // A fleeing critter is busy getting away, a scripted `moment` runner
      // is on rails, and a trail butterfly already orbits the cat — none of
      // the three has an idle anchor worth retargeting.
      if (c.fleeing || c.moment || c.trail) continue;
      // Approach along the critter's own bearing and stop a body length
      // short, so a called-in group fans out around the caller instead of
      // stacking on one point (the same shape straycats.js uses).
      const away = c.group.position.clone().sub(pos).setY(0);
      if (away.lengthSq() < 0.0001) away.set(0, 0, 1);
      c.anchorTo = pos.clone().setY(0).addScaledVector(away.normalize(), FAR_CALL_STANDOFF);
      c.drawT = FAR_CALL_DRAW_TIME;
      count += 1;
    }
    return count;
}

// The pounce-tag (see api.pounceCatch): the nearest stalkable critter within reach is marked caught.
function pounceTag(/** @type {import('./types/nia15c.js').Critter[]} */ list, /** @type {import('three').Vector3} */ pos, /** @type {number} */ clock, /** @type {(p: import('three').Vector3) => import('three').Vector3 | null} */ nearestHide) {
    let best = /** @type {ReturnType<typeof critterRecord> | null} */ (null);
    let bestD = 0.9;
    for (const c of list) {
      if (!STALKABLE.has(c.type) || c.hidden) continue;
      if (c.caughtUntil && c.caughtUntil > clock) continue;
      const d = c.group.position.distanceTo(pos);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    if (!best) return null;
    const wasStalked = !!best.stalkClose;
    best.caughtUntil = clock + 20;
    best.fleeing = true;
    best.cooldown = best.type === 'bird' ? 18 : 3;
    best.stalkClose = false;
    // A scripted moment runner is on rails and despawns on its own.
    if (PREY.has(best.type) && !best.moment) {
      best.tagged = true;
      best.startleT = 0; // caught mid-startle: it is off at once
      best.hideAt = best.hideAt ?? nearestHide(best.group.position);
    }
    return { type: best.type, def: best.def, wasStalked };
}

export function createCritters(/** @type {import('three').Scene} */ scene, /** @type {readonly import('./types/nia15c.js').CritterDef[]} */ spawns, opts = /** @type {import('./types/nia15c.js').CritterOpts} */ ({})) {
  const fleeScale = opts.fleeScale ?? 1;
  // Injected seeded RNG for anything this builder PLACES in the world. Dusk
  // firefly positions used a bare Math.random(), which meant two co-walkers
  // on the same room seed saw the eight fireflies in different spots — the
  // exact determinism regression the spec calls out. Falls back to
  // Math.random so a caller that passes no rng (and a solo walk, whose
  // walkRng *is* Math.random) behaves precisely as before.
  const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
  // Review S2 (2026-11-19): each critter's idle phase (where in its hop, bob,
  // circle or shuffle it starts) comes from a stream of the critters' OWN,
  // never from `rng` above: rng is walkRng in a walk, and a phase is drawn for
  // every spawn, the crown's trailing butterflies included (only the wearer's
  // device spawns those); a draw there would shift every walkRng draw after
  // it. A walk passes a per-walk stream (game/walk.js); a caller
  // that passes none gets Math.random, which is what every phase used to be.
  // A phase only shapes this device's idle motion; nothing rides the wire.
  const motionRng = typeof opts.motionRng === 'function' ? opts.motionRng : Math.random;
  // Gorge part 1 (R9): the walk's ground. Critters stand, hop and float above
  // it; one that flees or runs for cover slides along a rim and never crosses
  // it; cover on another level is not its cover. Flat: today's lines.
  const ground = opts.ground ?? FLAT_GROUND;
  // A free step from (px, pz) ends here: slid along a rim, stood on the ground.
  const onGround = (/** @type {import('three').Vector3} */ p, /** @type {number} */ px, /** @type {number} */ pz) => {
    if (ground.flat) return;
    ground.slide(px, pz, p);
    p.y = ground.y(p.x, p.z);
  };
  // Task 13: the area's cover, and who to tell when a critter gets away.
  const hides = (Array.isArray(opts.hides) ? opts.hides : [])
    .filter((/** @type {import('./types/nia15c.js').XZ} */ h) => h && Number.isFinite(h.x) && Number.isFinite(h.z))
    .map((/** @type {import('./types/nia15c.js').XZ} */ h) => new THREE.Vector3(h.x, ground.y(h.x, h.z), h.z));
  const onHide = typeof opts.onHide === 'function' ? opts.onHide : null;
  // markStalked's latest isStalking. update() runs before it in the frame
  // (main.js, then game/avatar.js), so it reads last frame's — one frame late,
  // and the cat has been stalking for many frames by the time it is close.
  // R29: where the cat was on the last update, and whether it has stopped.
  // Unknown (first frame) counts as moving. S is shared with stepCritter.
  const S = { catStalking: false, catStill: false, fleeModifier: 1 };
  let lastCat = /** @type {THREE.Vector3 | null} */ (null);
  let lastT = 0;
  let clock = 0; // tracks critters.update's own `t` so pounceCatch can time the 20s catch cooldown without a caller-supplied clock
  const /** @type {import('./types/nia15c.js').Critter[]} */ list = [];
  // The soft bumps (Task 11): { x, z, r } for each person, for player.update.
  // Empty without the kit (no people, no bumps).
  const /** @type {import('./types/nia15c.js').Disc[]} */ bumps = [];

  // Lifelike people (Task 10): one kit per walk, from the factory the place's
  // pack hands over (opts.people; without it a villager is its group alone,
  // see buildCritter). camera: the walk's, for the LOD switch and
  // the view test (none in a Node test: then everyone counts as in view).
  // lodNear: the live rung's switch distance. One pose spec and one gaze
  // options object for every person, every frame: nothing is made per frame.
  const reducedMotion = !!opts.reducedMotion;
  const kit = typeof opts.people === 'function'
    ? opts.people({ camera: opts.camera, reducedMotion, lodNear: typeof opts.lodNear === 'function' ? opts.lodNear : undefined })
    : null;
  let kitDisposed = false;
  const seeAll = !opts.camera;
  const poser = createPeoplePoser(kit, seeAll, reducedMotion);
  function spawn(/** @type {import('./types/nia15c.js').CritterDef} */ def) {
    const group = buildCritter(def.type, def, kit, opts.area);
    group.position.set(def.x, ground.y(def.x, def.z) + (def.type === 'butterfly' || def.type === 'firefly' ? 1 : 0), def.z);
    scene.add(group);
    const c = critterRecord(def, group, `${def.type}-${nextId++}`, motionRng);
    if (group.userData.people) {
      c.people = group.userData.people; // the grown-up first: c.figure is theirs
      c.gazes = (/** @type {import('./types/nia15c.js').Person[]} */ (c.people)).map((/** @type {import('./types/nia15c.js').Person} */ p) => (/** @type {import('./types/nia15c.js').PeopleKit} */ (kit)).createGaze(p.look));
      c.dismayT = 0;
      c.scratch = null; // the head-scratch kneel under way: { t, away, sc, waited }
      c.scratchState = null; // the touch's state on its last frame (stepScratch's)
      c.poseMode = 'stand'; // what the grown-up was last given
      c.childMode = 'stand'; // and the child
    }
    if (c.people) {
      // The soft bumps (Task 11, R30): each person's fixed circles from the
      // kit (figure frame; a grown-up who kneels has three), placed by the
      // spot (a villager's group never moves nor turns, and the figure faces
      // -z, so a circle's world spot is the group's plus the figure's plus
      // its own). Made once, here, never again.
      for (const p of c.people) {
        const f = p.figure;
        for (const b of (/** @type {import('./types/nia15c.js').PeopleKit} */ (kit)).bumpCircles(p.look)) {
          bumps.push({ x: group.position.x + f.position.x + b.x, z: group.position.z + f.position.z + b.z, r: b.r });
        }
      }
    }
    list.push(c);
    return c;
  }

  for (const def of spawns) spawn(def);
  if (opts.spawnFireflies) {
    // Gorge part 2 (G7): each spot goes onto ground a cat can stand on
    // (keepout.js's standSpot, with opts.area), after both its draws, so no
    // draw moves. Untouched on every map without onlyOn.
    for (let i = 0; i < 8; i++) {
      const fx = (rng() - 0.5) * 60;
      const fz = (rng() - 0.5) * 60;
      const { x, z } = standSpot(opts.area, fx, fz);
      spawn({ type: 'firefly', x, z });
    }
  }
  if (opts.trailButterflies) {
    for (let i = 0; i < 2; i++) {
      const c = spawn({ type: 'butterfly', x: 0, z: 0 });
      c.trail = true; // butterfly wander centers on the cat (see update)
    }
  }

  function remove(/** @type {import('./types/nia15c.js').Critter} */ c) {
    scene.remove(c.group); if (!c.people) c.group.traverse(freeMesh); // gone mid-walk, it is past the walk's sweep (people: the kit frees them)
    if (c.figure) c.figure.visible = false; // contactshadows drops the decal
    if (c.people) for (const p of c.people) p.figure.visible = false;
    list.splice(list.indexOf(c), 1);
  }

  // The nearest cover within HIDE_SEARCH of `p` on its own level, or null
  // (G9: the goat never runs at the floor's hides). With none on its level it
  // does its ordinary dash and comes back, so it never runs at a rim all walk.
  // On flat ground every hide is on its level, so the choice is today's.
  function nearestHide(/** @type {import('three').Vector3} */ p) {
    let best = /** @type {import('three').Vector3 | null} */ (null);
    let bestD = Infinity;
    for (const h of hides) {
      const d = Math.hypot(h.x - p.x, h.z - p.z);
      if (d <= HIDE_SEARCH && d < bestD && ground.sameLevel(p.x, p.z, h.x, h.z)) {
        bestD = d;
        best = h;
      }
    }
    return best;
  }

  // Into cover, for good. A caught critter was already paid for, so only one
  // that got away untouched tells the walk.
  function hide(/** @type {import('./types/nia15c.js').Critter} */ c) {
    c.hidden = true;
    c.fleeing = false;
    c.hideAt = null;
    c.spottable = false;
    c.stalkClose = false;
    if (c.type === 'frog' || c.type === 'goat') c.group.position.y = ground.y(c.group.position.x, c.group.position.z); // never left mid-hop
    c.group.visible = false; // contactshadows.js collapses a hidden mover's decal
    if (!c.tagged && onHide) onHide(c);
  }

  const api = {
    list,
    bumps,
    nearest(/** @type {import('three').Vector3} */ pos, /** @type {number} */ maxDist) {
      let best = /** @type {import('./types/nia15c.js').Critter | null} */ (null);
      let bestD = maxDist;
      for (const c of list) {
        if (!CHASEABLE.has(c.type) || c.fleeing || c.hidden) continue;
        const d = c.group.position.distanceTo(pos);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      return best;
    },
    catchAt(/** @type {import('three').Vector3} */ pos) {
      for (const c of list) {
        if (!c.hidden && (c.type === 'butterfly' || c.type === 'firefly') &&
            c.group.position.distanceTo(pos) < 0.8) {
          remove(c);
          return c;
        }
      }
      return null;
    },
    // playMoment(moment) — the scripted "look at that!" dash. The runner used
    // to be hardcoded to a squirrel, which is right for the three original
    // areas and wrong for The Old Docks, where the two moments are both rats
    // and there is not a squirrel in the district. `moment.type` is optional
    // and defaults to 'squirrel', so every existing moment is unchanged.
    playMoment(/** @type {{ type?: string, from: { x: number, z: number }, x: number, z: number }} */ moment) {
      const runner = spawn({ type: moment.type ?? 'squirrel', x: moment.from.x, z: moment.from.z });
      runner.moment = { target: new THREE.Vector3(moment.x, 0, moment.z), t: 0 };
    },
    dismayNear(/** @type {import('three').Vector3} */ pos, /** @type {number} */ range) {
      for (const c of list) {
        if (!c.hidden && c.type === 'villager' && villagerPos(c, _vp).distanceTo(pos) < range) {
          c.meowWaveT = 1.5;
          c.dismayT = DISMAY_TIME; // the people's "oh!" (the wave's timing is unchanged)
        }
      }
    },
    // The head scratch she asked for (interactions.js, the 'scratch' prompt):
    // the villager kneels at their own spot (see posePeople). A villager with
    // no person (no kit) has no kneel, and this does nothing. A fresh state
    // per kneel; a hello while they already kneel keeps the kneel going.
    scratchHello(/** @type {import('./types/nia15c.js').Critter} */ c) {
      if (!c?.people) return false;
      if (!c.scratch) c.scratch = { t: 0, away: 0, sc: (/** @type {import('./types/nia15c.js').PeopleKit} */ (kit)).createScratch(), waited: 0 };
      return true;
    },
    // reactToMeow(pos, { far }) — someone meowed at `pos`. The villager wave
    // and the bird/seagull startle are unchanged and unconditional, so with
    // `far` off (every caller that has not earned Far Call, plus every remote
    // meow arriving over the wire, which carries no skill information and must
    // not) this loop is byte-for-byte the old one.
    //
    // v18 CF-5: the spec says the call draws "strays and critters" and only
    // the stray half shipped. `far` adds the critter half — curious critters
    // out to FAR_CALL_RADIUS come over to see who shouted, mirroring
    // straycats.reactToMeow's outer band.
    //
    // MOVEMENT ONLY. It retargets an idle anchor and nothing else: no
    // spottable flag, no journal sighting, no award, no catch cooldown. That
    // matters — critters.nearest feeds the chase prompt and catchAt/pounceCatch
    // pay out, so a meow that could mark a critter would turn Far Call into a
    // scoring vector that out-farms walking over to one.
    //
    // Every number is derived from POSITIONS (the bearing from caller to
    // critter, its own distance). Nothing here rolls: critters.js takes an
    // injected opts.rng precisely so two co-walkers on one room seed agree,
    // and a bare Math.random() in the draw would reintroduce that divergence.
    // Returns how many critters heard the call.
    reactToMeow(/** @type {import('three').Vector3} */ pos, /** @type {{ far?: boolean }} */ { far = false } = {}) {
      return meowReaction(list, pos, far);
    },
    dispose() {
      for (const c of [...list]) remove(c);
      // the people: both geometries of every person, the skeletons and their
      // bone textures, the shared material (once, however often this runs)
      if (kit && !kitDisposed) {
        kitDisposed = true;
        kit.dispose();
      }
    },
    setFleeModifier(/** @type {number} */ m) {
      S.fleeModifier = m;
    },
    markStalked(/** @type {import('three').Vector3} */ catPos, /** @type {unknown} */ isStalking) {
      S.catStalking = !!isStalking;
      for (const c of list) {
        if (!STALKABLE.has(c.type) || c.hidden) continue;
        const d = c.group.position.distanceTo(catPos);
        if (isStalking && d < 3) c.stalkClose = true;
        else if (!isStalking && d > 6) c.stalkClose = false;
      }
    },
    // tag, not hunting-hunting: no critter is ever removed here — the catch just
    // marks it caught (uncatchable for 20s) and sends it fleeing fast. Task 13:
    // a mouse, rat or squirrel with cover in reach flees to it and hides — the
    // catch still returns exactly what it did, and the caller still pays.
    pounceCatch(/** @type {import('three').Vector3} */ pos) {
      return pounceTag(list, pos, clock, nearestHide);
    },
    // cat: the local cat's object (her head part is what the people look at);
    // null for no look at all. A co-walker's cat is never passed.
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {import('three').Vector3} */ playerPos, /** @type {import('three').Vector3} */ catPos, cat = /** @type {THREE.Object3D | null} */ (null)) {
      clock = t; const quiet = noticeScale(cat?.userData?.stars); // her Stealth: prey notices her that much later
      poser.beginFrame();
      // the people's LOD and view test, once a frame, and her head
      let herHead = null;
      if (kit && kit.people.length) {
        if (!seeAll) kit.update();
        const head = cat?.userData?.parts?.head;
        if (head) herHead = head.getWorldPosition(_head);
      }
      // R29: the cat's ground speed from its last two positions. Timed off
      // `t` (real time, like the cat's own movement) rather than `dt`, which
      // the slow-mo after a perfect sneak shrinks; `dt` only if `t` stalls.
      // A step faster than CAT_SPEED_CAP is not the cat running — it is a
      // perch snap (interactions.js moves the cat onto a perch in one frame)
      // or a respawn — so it keeps the last reading rather than scaring a
      // mouse beside a still touch player who tapped climb.
      if (lastCat) {
        const span = t > lastT ? t - lastT : dt;
        if (span > 0) {
          const speed = Math.hypot(catPos.x - lastCat.x, catPos.z - lastCat.z) / span;
          if (speed <= CAT_SPEED_CAP) S.catStill = speed < STILL_SPEED;
        }
        lastCat.copy(catPos);
      } else {
        lastCat = catPos.clone();
      }
      lastT = t;
      for (let i = 0; i < list.length; i++) { // no copy a frame: only a finished dash is removed, itself (i-- below)
        if (stepCritter(cx, list[i], dt, t, playerPos, catPos, quiet, herHead, cat)) i--;
      }
    },
  };
  const cx = { S, ground, onGround, nearestHide, hide, remove, fleeScale, posePeople: poser.posePeople };
  return api;
}
