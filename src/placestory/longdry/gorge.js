// The Long Dry's Gorge chapter (docs/superpowers/plans/2026-12-05-long-dry.md, M3). Three CliffClan cats sit across the foot of
// the climb; when she has heard them out they let her by, one of them goes up ahead of her, and the old cat on the Lookout
// Ledge listens. The clue is the view: from the ledge's edge a new pond shines far out on the Moor, seen through the Narrows.
// (In her prologue it is her own mentor at the foot, and nobody is in the way.) Nothing but the trust and the clue is saved:
// a walk left half way starts the chapter again. Cat stats only make it easier (Agility: the guide climbs quicker; Courage:
// the guide goes farther ahead before it waits); the way up is the same for every cat.
import * as THREE from 'three';
import { litMaterial } from '../../render/materials.js';
import { createChapter, createLadder } from './core.js';
import { createActor } from './actors.js';
import { TERRITORIES, trustBit, clueBit } from './rules.js';
import { gorgeWords } from './gorgewords.js';
import { buildCeremony } from './ceremony.js';
import { createClimbView } from './climbview.js';
import { turnToward } from './viewturn.js';
import { ROUND, WAIT, FOOT, NEAR_WAIT, besideLip, belowClimb } from './gorgeway.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Point */

// Across the foot of the climb (leg A, x 2.4..5.4, rising north from z 34): three bodies and no way between or round (two left a
// gap that looked wide enough to slip through). The middle one leads; the other two step aside onto the floor.
const GUARDS = Object.freeze([{ x: 3.9, z: 33.4 }, { x: 2.95, z: 33.4 }, { x: 4.85, z: 33.4 }]);
const GUARD_R = 0.55;
const ASIDE = Object.freeze([{ x: 0.9, z: 35.4 }, { x: 0.2, z: 36.5 }]);
const MENTOR = Object.freeze({ x: 3.4, z: 33.4 });
const UP = Object.freeze([{ x: 3.9, z: 32 }, { x: 3.9, z: -1.6 }, { x: 6.2, z: -3 }]); // the guide's way up
// The way to the foot from where a walk starts, for the scent.
const WAY = Object.freeze([[-44, -11], [-11, -11], [-6, -11], [-3, 10], [-1, 30], [0.5, 36], [3.9, 36], [3.9, 34.6]].map(([x, z]) => Object.freeze({ x, z })));
const ELDER = Object.freeze({ x: 7.4, z: -3.8 });
const ELDER_EDGE = Object.freeze({ x: 3.2, z: -5 });
const EDGE = Object.freeze({ x: 3, z: -6 }); // where the prints lead her to look out from
const STONES = Object.freeze({ x: -8.75, z: -11 }); // the stepping stones (world/gorge.js STEPPING_STONES)
// Far past the map's west edge (x -50), in line with the Narrows' gap in the rock.
const POND = Object.freeze({ x: -61, z: -11 });
const RISE_H = 2.2, FACE_AT = 4.8, WET = 0.08; // the pond's own heights: its rise, its tipped face, the water on it
const HIGH = 3.2; // up on the ledge (y 4)
const JAMMED = 2; // metres along the ground: the camera nearer than this is pressed against her
const WEST_YAW = Math.PI / 2; // (the camera to her east, where the open ledge is)
const TALK_R = 2.4;
const SCENT = 0xbfe6ff;
const GREY = Object.freeze({ base: 0x8d8f96, belly: 0xd6d6da, accent: 0x5b5d66 });
const SAND = Object.freeze({ base: 0xb08a5e, belly: 0xe3cda6, accent: 0x7a5a38 });
const BROWN = Object.freeze({ base: 0x7d6450, belly: 0xc4ad92, accent: 0x4f3c2c });
const OLD = Object.freeze({ base: 0xb9b2a8, belly: 0xe6e0d6, accent: 0x857d72 });
const TABBY = Object.freeze({ base: 0x7a5b3a, belly: 0xd2b98e, accent: 0x4a3522 });

const dist = (/** @type {Point} */ a, /** @type {Point} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// The next point of the way for a cat at `p`: the far end of the stretch of it she is nearest.
export function ahead(/** @type {Point} */ p) {
  if (besideLip(p)) return ROUND;
  let best = 0, near = Infinity;
  for (let i = 0; i + 1 < WAY.length; i++) {
    const a = WAY[i], b = WAY[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz);
    if (d < near - 0.01) { near = d; best = i; }
  }
  return dist(p, WAY[best + 1]) < 2.5 && WAY[best + 2] ? WAY[best + 2] : WAY[best + 1];
}

// The new pond on the Moor: a heathery rise with water lying on its face, the sticks that hold it, and glints on it. It is
// scenery far outside the map, drawn only while she is up high (from the floor it would look like somewhere to walk to).
function pond() {
  const group = new THREE.Group();
  group.name = 'longdry:pond';
  const flat = (/** @type {number} */ colour, /** @type {number} */ glow) => {
    const m = litMaterial(colour, { emissive: glow, side: THREE.DoubleSide });
    m.fog = false;
    return m;
  };
  const heather = flat(0x8f8a63, 0x1e1c10);
  const rise = new THREE.Mesh(new THREE.CylinderGeometry(5, 8, RISE_H, 14), heather);
  rise.position.y = RISE_H / 2;
  group.add(rise);
  const face = new THREE.Group(); // tipped toward the gorge, so it shows from a long way off
  face.position.y = FACE_AT;
  face.rotation.z = -0.62;
  const bank = new THREE.Mesh(new THREE.CircleGeometry(5.2, 24).rotateX(-Math.PI / 2), heather);
  const water = new THREE.Mesh(new THREE.CircleGeometry(4.2, 24).rotateX(-Math.PI / 2), flat(0x59c3f0, 0x2a6f9a));
  water.name = 'longdry:pondwater';
  water.position.y = WET;
  face.add(bank, water);
  const bark = flat(0x6a4526, 0x1c1006);
  const log = new THREE.CylinderGeometry(0.22, 0.22, 2.6, 6).rotateX(Math.PI / 2);
  for (let i = 0; i < 7; i++) {
    const stick = new THREE.Mesh(log, bark);
    stick.position.set(3.9 - Math.abs(i - 3) * 0.28, 0.25 + (i % 2) * 0.22, (i - 3) * 1.05);
    stick.rotation.y = (i % 3 - 1) * 0.35;
    face.add(stick);
  }
  group.add(face);
  const shine = flat(0xffffff, 0xcfefff);
  const spark = new THREE.OctahedronGeometry(0.28);
  const glints = [[-1.6, 5.6, -1.8], [0.4, 4.7, 1.2], [-0.4, 5.1, 2.9], [1.5, 4.2, -2.6], [-2.4, 5.9, 0.9]].map(([x, y, z]) => {
    const g = new THREE.Mesh(spark, shine);
    g.position.set(x, y, z);
    group.add(g);
    return g;
  });
  group.traverse((o) => { o.userData.noCast = true; });
  return { group, glints };
}

/** @param {StoryHost} host @param {import('./rules.js').Due} due */
function build(host, due) {
  const words = gorgeWords();
  const prologue = due.kind === 'prologue';
  const lines = prologue ? words.prologue() : words.visit();
  const walk = /** @type {{ audio?: { meow?: (volume?: number, pitch?: number) => void, findChime?: () => void }, player?: { setViewYaw?: (yaw: number) => void }, camera?: { position: Point }, reducedMotion?: boolean }} */ (/** @type {unknown} */ (host.walk));
  const stars = /** @type {{ agility?: number, courage?: number, senses?: number }} */ (host.cat?.userData?.stars ?? {});
  const pace = 2.4 + 0.3 * ((stars.agility ?? 1) - 1);
  const lead = 4 + (stars.courage ?? 1);

  const guide = createActor(host, prologue ? { name: 'longdry:mentor', coat: TABBY, scale: 1, ...MENTOR, yaw: Math.PI } : { name: 'longdry:cliff1', coat: GREY, scale: 1.1, ...GUARDS[0], yaw: Math.PI });
  const others = prologue ? [] : [SAND, BROWN].map((coat, i) => createActor(host, { name: `longdry:cliff${i + 2}`, coat, scale: 1.1, ...GUARDS[i + 1], yaw: Math.PI }));
  const elder = createActor(host, { name: 'longdry:oldcat', coat: OLD, scale: 0.95, ...ELDER });
  elder.face(UP[1]);
  const guards = prologue ? [] : [guide, ...others];
  const all = [guide, ...others, elder];

  // their bodies across the way: solid only while they refuse her and she is below them
  const bodies = guards.map((_, i) => ({ ...GUARDS[i], r: GUARD_R }));
  let barred = false;
  const bar = (/** @type {boolean} */ on) => {
    if (on === barred) return;
    barred = on;
    const list = /** @type {object[]} */ (host.areaData.colliders ?? []);
    for (const body of bodies) {
      if (on) host.addCollider(body);
      else if (list.includes(body)) list.splice(list.indexOf(body), 1);
    }
  };

  const far = pond();
  far.group.position.set(POND.x, host.ground.y(POND.x, POND.z), POND.z);
  far.group.visible = false;
  host.add(far.group);

  // A walk from the usual start faces the rock of the Narrows: turn her and the view east, down to the stepping stones. After
  // the walk has placed her (a microtask), and never on a walk picked up again or begun anywhere else.
  if (!host.resumed) queueMicrotask(() => {
    const cat = host.cat;
    if (cat.position.x > -30 || Math.abs(cat.position.z - STONES.z) > 5) return;
    const yaw = Math.atan2(cat.position.x - STONES.x, cat.position.z - STONES.z);
    cat.rotation.y = yaw;
    walk.player?.setViewYaw?.(yaw);
  });

  let stage = /** @type {'meet' | 'climb' | 'view' | 'done'} */ ('meet');
  let said = 0, leg = 0, clock = 0, sinceScent = 99, sinceCall = 6, sinceTurn = 9, shown = true;
  let ladder = createLadder({ ears: 3, steps: 6, scent: 8 });
  let turned = false, turnedUp = false;

  const call = (volume = 0.6) => walk.audio?.meow?.(volume, 0.85);
  const scent = (/** @type {Point} */ from, /** @type {Point} */ to, every = 3) => {
    if (sinceScent < every) return;
    sinceScent = 0;
    const trail = /** @type {{ scent?: { trailTo?: (from: Point, to: Point, opts: object) => unknown } }} */ (/** @type {unknown} */ (host.session)).scent;
    trail?.trailTo?.(from, to, { maxDist: 4 + (stars.senses ?? 1), steps: 6, life: 3.5, peak: 0.85, color: SCENT, rand: host.rng });
  };
  const next = (/** @type {typeof stage} */ to) => { stage = to; sinceScent = 99; ladder = createLadder({ ears: 3, steps: 6, scent: 8 }); };
  const up = (/** @type {{ y: number }} */ cat) => cat.y > HIGH;
  const nearGuide = (/** @type {Point} */ cat) => (guards.length ? guards : [guide]).some((a) => dist(a.group.position, cat) < TALK_R);
  const nearElder = (/** @type {THREE.Vector3} */ cat) => up(cat) && dist(elder.group.position, cat) < TALK_R;
  // anywhere along the ledge's west edge (one corner of it puts the camera in the rock)
  const atEdge = (/** @type {THREE.Vector3} */ cat) => up(cat) && cat.x < 4.8 && cat.z > -8.2 && cat.z < -3.4;

  // Solid only from below, never while the climb race is on (its rings go up this way), and never dropped on top of her.
  function guarding(/** @type {THREE.Vector3} */ cat) {
    const race = /** @type {{ race?: { state?: string } | null }} */ (/** @type {unknown} */ (host.session)).race?.state === 'running';
    const below = cat.y < 0.5;
    if (stage !== 'meet' || race || !below) bar(false);
    else if (bodies.every((b) => dist(b, cat) > b.r + 0.6)) bar(true);
  }

  function meet(/** @type {number} */ dt, /** @type {THREE.Vector3} */ cat) {
    const level = ladder.update(dt);
    const away = dist(guide.group.position, cat);
    if (away < 12) for (const a of guards.length ? guards : [guide]) a.face(cat);
    if (sinceCall > 8 && away < 70 && said === 0) { sinceCall = 0; call(Math.max(0.2, 1 - away / 70)); }
    if (level >= 3 && away > 6) scent(cat, ahead(cat));
  }

  function climb(/** @type {number} */ dt, /** @type {THREE.Vector3} */ cat) {
    others.forEach((a, i) => a.walkTo(ASIDE[i], 1.8, dt));
    const at = guide.group.position;
    // Not yet on the climb (she was let pass west of its lip): the guide waits at the south end, facing her, and the prints lead her
    // round it from where she stands, at once. Once she is on the climb the guide goes up ahead again.
    const low = !up(cat) && belowClimb(cat);
    if (low) {
      leg = 0;
      if (guide.walkTo(dist(cat, WAIT) < NEAR_WAIT || cat.z > 34.6 ? FOOT : WAIT, pace, dt)) guide.face(cat); // (waits at the south end; leads on to the foot once she is round it)
      scent(cat, ahead(cat), 1.6);
      if (besideLip(cat) && !turned && dist(cat, ROUND) > 7) { turned = true; walk.player?.setViewYaw?.(Math.atan2(cat.x - WAIT.x, cat.z - WAIT.z)); } // (once: the view turns to the waiting guide)
      // (round the south end and at the foot, the way on is NORTH up the climb: the view, still towards the guide, turns once so that stick up goes up it)
      if (!turnedUp && dist(cat, FOOT) < 2.5) turnedUp = turnToward(/** @type {never} */ (walk), cat, UP[0]);
      return;
    }
    // up ahead of her, waiting when it has drawn too far in front (north is up the climb)
    if (leg < UP.length) {
      if (cat.z - at.z < lead || up(cat)) { if (guide.walkTo(UP[leg], pace, dt)) leg += 1; }
      else guide.face(cat);
    } else guide.face(cat);
    // (up the climb; off it, round by its foot)
    const onClimb = cat.x >= 2.4 && cat.z <= 34;
    if (!up(cat) && ladder.update(dt) >= 3 && dist(at, cat) > 4) scent(cat, onClimb ? { x: 3.9, z: Math.max(-2, cat.z - 5) } : ahead(cat));
    if (up(cat)) elder.face(cat);
  }

  const climbView = createClimbView(/** @type {never} */ (walk)); // the camera never in the rock, anywhere on this walk
  // At the north end, where she is to look, a view pressed against the crag is also turned the way she is to look.
  function unjam(/** @type {THREE.Vector3} */ cat) {
    const camera = walk.camera?.position;
    if (!camera || !up(cat) || cat.x > 6 || cat.z < -8.2 || cat.z > -2 || sinceTurn < 3 || dist(camera, cat) >= JAMMED) return;
    sinceTurn = 0;
    walk.player?.setViewYaw?.(WEST_YAW);
  }

  function view(/** @type {number} */ dt, /** @type {THREE.Vector3} */ cat) {
    unjam(cat);
    if (elder.walkTo(ELDER_EDGE, 1.6, dt)) elder.face(POND);
    if (up(cat) && !atEdge(cat)) scent(cat, EDGE, 2.5);
  }

  function look() {
    host.setFlags(clueBit('gorge'));
    walk.player?.setViewYaw?.(Math.atan2(EDGE.x - POND.x, EDGE.z - POND.z)); // (the view turns west with her)
    walk.audio?.findChime?.();
    host.say(words.clue());
    next('done');
    host.say(words.trust('gorge'));
    // (paid after the lines, so the award does not take the screen from the clue)
    host.part(trustBit('gorge'), words.award(), prologue ? { step: 1, slot: [0, TERRITORIES.indexOf('gorge') + 1] } : {});
  }

  const show = (/** @type {boolean} */ on) => {
    if (on === shown) return;
    shown = on;
    for (const a of all) a.group.visible = on;
    if (!on) { bar(false); far.group.visible = false; }
  };

  const offered = (/** @type {THREE.Vector3} */ cat) => {
    if (stage === 'meet' && nearGuide(cat)) return said ? words.listen() : prologue ? words.look() : words.ask();
    if (stage === 'climb' && nearElder(cat)) return words.tell();
    return stage === 'view' && atEdge(cat) ? words.west() : null;
  };

  return {
    over: () => stage === 'done',
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {THREE.Vector3} */ cat) {
      show(true);
      clock += dt; sinceScent += dt; sinceCall += dt; sinceTurn += dt;
      guarding(cat);
      if (stage === 'meet') meet(dt, cat);
      else if (stage === 'climb') climb(dt, cat);
      else if (stage === 'view') view(dt, cat);
      far.group.visible = (stage === 'view' || stage === 'done') && up(cat);
      if (far.group.visible && !walk.reducedMotion && !host.reducedMotion) far.glints.forEach((g, i) => g.scale.setScalar(0.7 + 0.5 * Math.abs(Math.sin(clock * 2 + i * 1.7))));
      for (const a of all) a.animate(dt);
      climbView.update(cat, dt); // (last: after unjam has read where the walk put the camera)
    },
    settled: () => climbView.update(host.cat.position, 0),
    // what the open step wants of her, for the cue marks (?cues=1)
    cue() {
      const gp = guide.group.position;
      if (stage === 'meet') return { key: 'meet', goal: gp, caller: gp, n: said, turn: false }; // (turn: false: this chapter turns the view itself, at the foot of the climb)
      if (stage === 'climb') return { key: 'climb', goal: up(host.cat.position) ? elder.group.position : gp, caller: gp, turn: false };
      return stage === 'view' ? { key: 'view', goal: EDGE, turn: false } : null;
    },
    soFar() {
      if (stage === 'meet') return said ? [words.nowListen()] : null;
      if (stage === 'climb') return [words.nowClimb()];
      return stage === 'view' ? [words.nowView()] : null;
    },
    prompt: offered,
    interact() {
      const cat = host.cat.position;
      if (!offered(cat)) return;
      if (stage === 'meet') {
        if (prologue && said === 0) host.setSlot(0, TERRITORIES.indexOf('gorge') + 1); // the home is fixed as the story starts
        call(0.8);
        host.say(lines[said]);
        said += 1;
        if (said === lines.length) { bar(false); next('climb'); }
      } else if (stage === 'climb') {
        call(0.8);
        host.say(words.heard());
        host.say(words.edge());
        next('view');
      } else look();
    },
    meow(/** @type {THREE.Vector3} */ cat) {
      if (stage === 'meet' && dist(guide.group.position, cat) < 70) { call(); sinceScent = 99; scent(cat, ahead(cat)); }
      if (stage === 'climb') { call(); sinceScent = 99; host.say(words.coming()); }
    },
    paused: () => show(false),
  };
}

export const story = createChapter('gorge', build, undefined, undefined, { ceremony: buildCeremony });
