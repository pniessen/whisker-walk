// The beaver dam on the Moor's river and the new pond behind it, drawn from the start of the story until the dam is opened; and
// the dam walk (docs/superpowers/plans/2026-12-05-long-dry.md, M7). No water footprint changes. The pond and its puddles are a
// look; the dam itself is solid across the river, so a cat with Sea Legs cannot swim through a wall of sticks, and the banks at
// its ends stay open. On the dam walk she finds the beaver family on the near bank, leads them west to the Pines' edge, where
// clan cats carry sticks for a new lodge (step 3 is saved there), and comes back to see the old dam give way (it waits until the camera is on it:
// the camera never turns by itself, so she is asked to drag). A walk left before
// the swamp saves nothing. Lazy, with the Moor chapter.
import * as THREE from 'three'; import { cuesOn } from '../../cues.js';
import { litMaterial } from '../../render/materials.js';
import { TERRITORIES, STEP, readSaga } from './rules.js';
import { createLadder, createWay } from './core.js';
import { createActor, createWalker, createPassed, pointer } from './actors.js';
import { damWords } from './damwords.js';
import { stillMotion } from '../../reducedmotion.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */

/** @param {string} _area @param {Parameters<typeof readSaga>[0]} rec @param {string | null | undefined} mine */
export function damStands(_area, rec, mine) {
  const saga = readSaga(rec);
  return TERRITORIES.includes(/** @type {string} */ (mine)) && !saga.done && saga.step < STEP.dam;
}

// river-west runs z -4..1; the dam crosses it here, and holds the water on its east (upstream) side
const DAM_X = -24;
const POND = Object.freeze({ minX: -23.7, maxX: -9, minZ: -3.95, maxZ: 0.95 });
const POND_Y = 0.065;
const PUDDLES = Object.freeze([[-21.5, -4.8, 1], [-17.2, -5, 0.7], [-26.4, -5.1, 0.9], [-18.5, 1.9, 1.1], [-12.5, 1.7, 0.75], [-23, 1.8, 0.8]]);

const wobble = (/** @type {number} */ i) => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };

function sticks(/** @type {StoryHost['ground']} */ ground) {
  const group = new THREE.Group();
  group.name = 'longdry:dam';
  const stick = new THREE.CylinderGeometry(0.03, 0.085, 1.15, 5);
  const bark = litMaterial(0x6a4a2c, { emissive: 0x140c04 });
  const pale = litMaterial(0x9a7a4e, { emissive: 0x201608 });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  for (const [material, from] of /** @type {[THREE.Material, number][]} */ ([[bark, 0], [pale, 100]])) {
    const mesh = new THREE.InstancedMesh(stick, material, 26);
    for (let i = 0; i < mesh.count; i++) {
      const n = from + i;
      p.set(DAM_X + (wobble(n) - 0.5) * 0.9, ground.y(DAM_X, -1.5) + 0.1 + wobble(n + 1) * 0.28, -3.5 + (i / (mesh.count - 1)) * 4 + (wobble(n + 2) - 0.5) * 0.2);
      e.set((wobble(n + 3) - 0.5) * 0.5, wobble(n + 4) * 3, (wobble(n + 5) - 0.5) * 2.2);
      mesh.setMatrixAt(i, m.compose(p, q.setFromEuler(e), one));
    }
    group.add(mesh);
  }
  const mud = litMaterial(0x4e3a26);
  const heap = new THREE.SphereGeometry(0.5, 8, 5);
  for (let i = 0; i < 6; i++) {
    const lump = new THREE.Mesh(heap, mud);
    lump.position.set(DAM_X + (wobble(i + 40) - 0.5) * 0.3, ground.y(DAM_X, -1.5) + 0.02, -3.4 + i * 0.76);
    lump.scale.set(1, 0.5, 0.95);
    group.add(lump);
  }
  return group;
}

// The pond: brighter water brimming over the river, shallow puddles on both banks, a few drowned posts and a floating log.
function pond(/** @type {StoryHost['ground']} */ ground) {
  const group = new THREE.Group();
  group.name = 'longdry:pond';
  const water = litMaterial(0x7fc4dc, { emissive: 0x16384a, transparent: true, opacity: 0.55 });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(POND.maxX - POND.minX, POND.maxZ - POND.minZ).rotateX(-Math.PI / 2), water);
  const midX = (POND.minX + POND.maxX) / 2, midZ = (POND.minZ + POND.maxZ) / 2;
  sheet.position.set(midX, ground.y(midX, midZ) + POND_Y, midZ);
  group.add(sheet);
  const disc = new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2);
  for (const [x, z, r] of PUDDLES) {
    const puddle = new THREE.Mesh(disc, water);
    puddle.position.set(x, ground.y(x, z) + 0.045, z);
    puddle.scale.set(r * 1.25, 1, r);
    group.add(puddle);
  }
  const bark = litMaterial(0x5c4128);
  const post = new THREE.CylinderGeometry(0.07, 0.1, 0.7, 6);
  for (const [x, z] of [[-20.5, -2.6], [-18, -0.4], [-14.5, -1.8], [-11, -3]]) {
    const one = new THREE.Mesh(post, bark);
    one.position.set(x, ground.y(x, z) + 0.28, z);
    one.rotation.z = (x % 1) * 0.3 + 0.12;
    group.add(one);
  }
  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.8, 8).rotateZ(Math.PI / 2), bark);
  log.position.set(-16, ground.y(-16, -1) + 0.1, -1);
  log.rotation.y = 0.5;
  group.add(log);
  return group;
}

const SOLID_Z = Object.freeze([-3.5, -2.7, -1.9, -1.1, -0.3, 0.5]); // across river-west (z -4..1), no gap a cat fits
const GIVE_WAY = 7; // seconds the dam takes to go

/** @param {StoryHost} host */
export function createDam(host) {
  const parts = [sticks(host.ground), pond(host.ground)];
  for (const part of parts) {
    part.traverse((o) => { o.userData.noCast = true; });
    host.add(part);
  }
  const solid = SOLID_Z.map((z) => ({ x: DAM_X, z, r: 0.5, longdry: 'dam' }));
  for (const c of solid) host.addCollider(c);
  // solid exactly while it is drawn
  let standing = true;
  const block = (/** @type {boolean} */ on) => {
    if (on === standing) return;
    standing = on;
    const colliders = host.areaData.colliders ?? [];
    for (const c of solid) {
      const i = colliders.indexOf(c);
      if (on && i < 0) colliders.push(c);
      if (!on && i >= 0) colliders.splice(i, 1);
    }
  };
  let going = -1; // seconds since it began to give way; -1 it stands
  return {
    show(/** @type {boolean} */ on) {
      const drawn = on && going < GIVE_WAY;
      for (const part of parts) part.visible = drawn;
      block(on && going < 0);
    },
    open() { if (going < 0) { going = 0; block(false); } },
    // the sticks float off downstream (west) and sink, and the pond drains away
    update(/** @type {number} */ dt) {
      if (going < 0 || going >= GIVE_WAY) return;
      going += dt;
      parts[0].position.x -= dt * 0.45;
      parts[0].position.y -= dt * 0.07;
      parts[1].position.y -= dt * 0.025;
      if (going >= GIVE_WAY) for (const part of parts) part.visible = false;
    },
  };
}

// --- the dam walk --------------------------------------------------------------

/** @typedef {{ x: number, z: number }} Point */
const points = (/** @type {number[][]} */ list) => Object.freeze(list.map(([x, z]) => Object.freeze({ x, z })));
// the way there from where the walk starts: the sandy path, past the log bridge's north end, west along the river
export const FIND_WAY = points([[45.2, 36], [46, 22], [34, -8], [14, -8], [4, -8], [-18, -7]]);
/** where the swamp begins to show, short of the map's edge */
export const EDGE = Object.freeze({ x: -43, z: -11 });
export const LEAD_WAY = Object.freeze([Object.freeze({ x: -30, z: -12 }), EDGE]);
const BY_DAM = Object.freeze({ x: -24, z: -5.5 });
// the family on the near bank: the mother, the father, two kits
const FAMILY = Object.freeze([[-22.4, -5.5, 1], [-23.8, -6, 1], [-21.1, -5.8, 0.55], [-20.4, -5, 0.55]]);
// (north of where she arrives: ahead of a camera that still faces the way the walk started)
const SETTLE = Object.freeze([[-44.2, -14], [-42.4, -14.6], [-43.6, -15.4], [-41.6, -13.6]]);
const CARRIERS = Object.freeze([
  { x: -33, z: -13.5, base: 0xcbb386, belly: 0xefe2c4, accent: 0x8f7448 },
  { x: -36, z: -8.6, base: 0x2b2a30, belly: 0x5a5760, accent: 0x151419 },
  { x: -38.5, z: -13, base: 0xc08a50, belly: 0xeed7ae, accent: 0x855a2c },
]);
const TALK_R = 3.5; // (the river path runs a few steps off them: passing by is near enough)
const LOOK = 1.5; // seconds she sees it standing before it goes
const TURN_AFTER = 4; // seconds of looking elsewhere beside it
const SEEN_FROM = 7; // metres from the camera along the ground
const TURN_EVERY = 5; // seconds between turns of the view to it, while she is by it and the picture is elsewhere
const GIVE_UP = 12; // turns that did not bring it into the picture (a view that cannot be turned): it goes all the same
const MIDDLE = new THREE.Vector3(DAM_X, 0, -1.5);
const SCENT = 0xd8c8ff;

// a stick across a cat's mouth
function mouthStick() {
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.75, 6).rotateZ(Math.PI / 2).translate(0, 0.36, -0.46), litMaterial(0x8a6438, { emissive: 0x181008 }));
  stick.userData.noCast = true;
  return stick;
}

/** @param {StoryHost} host @param {unknown} _due @param {ReturnType<typeof createDam>} dam */
export function buildDamWalk(host, _due, dam) {
  const words = damWords();
  const lines = words.talk();
  const walk = /** @type {{ audio?: { findChime?: () => void, waterSplash?: (kind: string) => void, landThump?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const stars = /** @type {{ heart?: number, senses?: number }} */ (host.cat?.userData?.stars ?? {});
  const pace = 3.4 + 0.25 * ((stars.heart ?? 1) - 1);
  const reach = 6 + (stars.senses ?? 1);

  let beavers = /** @type {typeof import('./beavers.js') | null} */ (null);
  const still = stillMotion(host.reducedMotion);
  const family =FAMILY.map(([x, z, scale], i) => {
    const body = new THREE.Group();
    body.name = `longdry:beaver${i + 1}`;
    body.scale.setScalar(scale);
    host.add(body);
    return createWalker(host, body, { x, z, yaw: Math.PI / 2 }, (_rest, clock, speed) => beavers?.animateBeaver(body, clock + i, speed, still));
  });
  import('./beavers.js').then((m) => {
    beavers = m;
    for (const a of family) a.group.add(m.buildBeaver());
  }).catch(() => {}); // (the chunk did not come: nobody to talk to this walk, and nothing is saved)
  const carriers = /** @type {{ cat: ReturnType<typeof createActor>, from: Point, to: Point, stick: THREE.Object3D, out: boolean }[]} */ ([]);

  const there = createWay([{ x: host.cat.position.x, z: host.cat.position.z }, ...FIND_WAY]);
  const west = createWay([BY_DAM, ...LEAD_WAY]);
  const home = createWay([EDGE, LEAD_WAY[0], BY_DAM]);
  let stage = /** @type {'meet' | 'follow' | 'back' | 'open' | 'done'} */ ('meet');
  let said = 0, best = 0, sinceScent = 99, sinceCall = 5, waited = 0, seen = 0, unseen = 0, asked = false, turned = 0, far = false, shown = true;
  const ladder = createLadder({ ears: 4, steps: 8, scent: 12 });
  const overBeavers = host.add(pointer('longdry:mark-beavers'));
  overBeavers.position.set(FAMILY[0][0], host.ground.y(FAMILY[0][0], FAMILY[0][1]) + 1.35, FAMILY[0][1]);
  const overDam = host.add(pointer('longdry:mark-dam'));
  overDam.scale.setScalar(4.2); // (seen from 9 m: a little cone would not be)
  overDam.position.set(DAM_X, host.ground.y(DAM_X, -1.5) + 2.4, -1.5);
  if (cuesOn()) overBeavers.visible = overDam.visible = false; // (the story's cue marks show the way)
  const passedBeavers = createPassed(), passedDam = createPassed({ away: 6 });

  const near = (/** @type {Point} */ a, /** @type {Point} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
  const slap = () => { walk.audio?.waterSplash?.('paddle'); walk.audio?.landThump?.(); };
  const nearBeaver = (/** @type {Point} */ cat) => family.some((a) => a.group.children.length && near(a.group.position, cat) < TALK_R);
  // prints along `way` from where she is: the camera may be looking anywhere
  const scent = (/** @type {Point} */ from, /** @type {ReturnType<typeof createWay>} */ way, every = 4) => {
    if (sinceScent < every) return;
    sinceScent = 0;
    const trail = /** @type {{ scent?: { trailTo?: (from: Point, to: Point, opts: object) => unknown } }} */ (/** @type {unknown} */ (host.session)).scent;
    trail?.trailTo?.(from, way.pointAt(way.along(from) + reach), { maxDist: reach, steps: 6, life: 3.5, peak: 0.85, color: SCENT, rand: host.rng });
  };

  function meet(/** @type {number} */ dt, /** @type {Point} */ cat) {
    const far = near(BY_DAM, cat);
    if (!said && passedBeavers(far)) host.say(words.past());
    if (far < 9) for (const a of family) a.face(cat);
    const at = there.along(cat);
    if (at > best + 3) { best = at; ladder.progress(); }
    const level = ladder.update(dt);
    if (said || far < TALK_R * 2) return;
    if (level >= 1 && sinceCall > 8) { sinceCall = 0; slap(); } // (heard from along the river)
    if (level >= 3) scent(cat, there);
  }

  function listen() {
    host.say(lines[said]);
    said += 1;
    walk.audio?.landThump?.();
    if (said < lines.length) return;
    stage = 'follow';
    sinceScent = 99;
  }

  function arrive() {
    stage = 'back';
    host.advance(STEP.dam); // the water is back from now on, whatever happens to this walk
    host.say(words.arrived());
    host.say(words.sticks());
    host.say(words.back());
    walk.audio?.findChime?.();
    CARRIERS.forEach((c, i) => {
      const cat = createActor(host, { name: `longdry:carrier${i + 1}`, coat: c, scale: 1, x: c.x, z: c.z });
      const stick = mouthStick();
      cat.group.add(stick);
      carriers.push({ cat, from: { x: c.x, z: c.z }, to: { x: -45.5 + i * 2.2, z: -17 }, stick, out: true });
    });
    sinceScent = 99;
  }

  function follow(/** @type {number} */ dt, /** @type {Point} */ cat) {
    const up = !!host.session.perched;
    family.forEach((a, i) => {
      if (!up) a.crumb(cat);
      a.follow(cat, 1.3 + i * 0.8, pace, dt);
    });
    scent(cat, west);
    // the marked spot, or anywhere at the west end of this bank (a child leading "west" walks to the map's edge)
    const atEnd = cat.x < EDGE.x + 2 && cat.z < -3;
    if ((atEnd || near(cat, EDGE) < 4) && family.every((a) => near(a.group.position, atEnd ? cat : EDGE) < 10)) arrive();
  }

  // the beavers settle, and the cats go to and fro with sticks
  function build(/** @type {number} */ dt) {
    family.forEach((a, i) => a.walkTo({ x: SETTLE[i][0], z: SETTLE[i][1] }, pace * 0.6, dt));
    for (const c of carriers) {
      if (!c.cat.walkTo(c.out ? c.to : c.from, 2.2, dt)) continue;
      c.out = !c.out;
      c.stick.visible = c.out;
    }
  }

  // is the dam in the picture? (no camera to ask: yes)
  const ahead = new THREE.Vector3(), toDam = new THREE.Vector3();
  const watching = () => {
    const camera = /** @type {{ camera?: THREE.Camera }} */ (/** @type {unknown} */ (host.walk)).camera;
    if (!camera?.getWorldDirection) return true;
    camera.getWorldDirection(ahead).setY(0).normalize();
    toDam.subVectors(MIDDLE, camera.position).setY(0);
    // (nearer than this the wall is under the picture's bottom edge, behind the buttons)
    return toDam.length() >= SEEN_FROM && ahead.dot(toDam.normalize()) > 0.96; // (a phone held upright sees little to the sides)
  };

  const turnTo = (/** @type {Point} */ cat) => {
    /** @type {{ player?: { setViewYaw?: (yaw: number) => void } }} */ (/** @type {unknown} */ (host.walk)).player?.setViewYaw?.(Math.atan2(cat.x - MIDDLE.x, cat.z - MIDDLE.z));
  };

  function giveWay(/** @type {number} */ dt, /** @type {Point} */ cat) {
    waited += dt;
    if (stage === 'back') {
      if (passedDam(near(cat, BY_DAM))) host.say(words.past());
      // (never off screen: far away it waits, with the way home scented)
      far = near(cat, BY_DAM) >= 10;
      if (far) { unseen = 0; scent(cat, home); return; }
      const looking = watching();
      seen = looking ? seen + dt : 0;
      if (seen < LOOK) {
        if (!looking && !asked) { asked = true; host.say(words.watch()); }
        // The dam is south of her and the camera may face north, so it and its arrow are behind the picture: if she has not
        // dragged round by herself the view is turned to it, and again each time she looks away, until it is in the picture.
        unseen = looking ? 0 : unseen + dt;
        if (unseen > (turned ? TURN_EVERY : TURN_AFTER)) { turned += 1; unseen = 0; turnTo(cat); }
        if (turned < GIVE_UP) return;
      }
      stage = 'open';
      waited = 0;
      dam.open();
      host.say(words.open());
      slap();
      walk.audio?.findChime?.();
      return;
    }
    if (stage === 'open' && waited > GIVE_WAY) { stage = 'done'; host.say(words.full()); host.say(words.home(host.progression.state.clanPick?.mine ?? '')); }
  }

  const show = (/** @type {boolean} */ on) => {
    if (on === shown) return;
    shown = on;
    for (const a of [...family, ...carriers.map((c) => c.cat)]) a.group.visible = on;
    overBeavers.visible = !cuesOn() && on && stage === 'meet' && said === 0;
    overDam.visible = !cuesOn() && on && stage === 'back';
  };

  return {
    over: () => stage !== 'meet' && stage !== 'follow',
    // (the dam has still to give way after the step is saved; while she is far from it nothing of the story is on her screen)
    busy: () => stage !== 'done' && !(stage === 'back' && far),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {THREE.Vector3} */ cat) {
      show(true);
      sinceScent += dt; sinceCall += dt;
      if (stage === 'meet') meet(dt, cat);
      else if (stage === 'follow') follow(dt, cat);
      else { build(dt); giveWay(dt, cat); }
      dam.update(dt);
      overBeavers.visible = !cuesOn() && stage === 'meet' && said === 0;
      overDam.visible = !cuesOn() && stage === 'back';
      for (const a of family) a.animate(dt);
      for (const c of carriers) c.cat.animate(dt);
    },
    // what the open step wants of her, for the cue marks (?cues=1)
    cue() {
      if (stage === 'meet') return { key: 'meet', goal: BY_DAM, caller: BY_DAM, n: said };
      return stage === 'follow' || stage === 'back' ? { key: stage, goal: MIDDLE } : null;
    },
    soFar() {
      if (stage === 'meet') return said ? [words.nowListen()] : null;
      if (stage === 'follow') return [words.nowLead()];
      if (stage === 'back') return [words.nowBack()];
      return stage === 'open' ? [words.nowOpen()] : null;
    },
    prompt: (/** @type {THREE.Vector3} */ cat) => (stage === 'meet' && nearBeaver(cat) ? (said ? words.listen() : words.look()) : null),
    interact() { if (stage === 'meet' && nearBeaver(host.cat.position)) listen(); },
    meow(/** @type {THREE.Vector3} */ cat) {
      if (stage === 'meet') { slap(); sinceScent = 99; if (!nearBeaver(cat)) scent(cat, there); }
      else if (stage === 'follow') { sinceScent = 99; host.say(words.coming()); }
      else if (stage === 'back') sinceScent = 99;
    },
    paused: () => show(false),
  };
}
