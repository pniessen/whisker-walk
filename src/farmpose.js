// =============================================================================
// How each Farm animal is posed (split out of farmanimals.js): the sim says
// where an animal is and what it is doing, src/farmlife.js says how a living
// one holds itself doing it, and these turn the model's parts. Nothing here
// writes to the sim. Reached only from farmanimals.js, in the Farm's chunk.
// =============================================================================
import { GOAT } from './farmsim.js';
import {
  step, WALK, TROT, henWalk, HEN_STEP, henIdle, blink, slowBlink, breath, sway, flick, lookYaw, chew, swish, graze, lookBack, moo,
  pant, wag, playBow, rearUp, tailFlick, tilt, bump, hold, nowAndThen,
} from './farmlife.js';
import { COW_RIG, HEN_RIG, LID_OPEN } from './farmmodels.js';

// A goat is drawn this much bigger than modelled (farmanimals.js's SIZE.farmgoat).
export const GOAT_SIZE = 1.25;
// How the models are jointed and how far they may turn (test/farm.contract.test.js
// holds each): a cow's stride and the swing of her legs, how far round a head
// turns to look, where a goat's and a dog's legs hang from.
export const COW_STRIDE = 1.5;     // metres a grown cow walks in one round of her four feet
export const COW_SWING = 0.46;     // radians her legs swing either way
export const COW_LOOK = 1.0;       // her head toward a cat on the ground
export const COW_LOOK_BACK = 2.1;  // and right round, neck and skull together, to one on her back
export const GOAT_LOOK = 0.9;
export const DOG_LOOK = 1.0;
const GOAT_HIP = 0.48;
const DOG_HIP = 0.37;
const DOG_HEAD_Y = 0.6;
const HEN_BOB = (0.75 * HEN_STEP) / 2; // her head holds still for three quarters of a step

/** @param {number} from @param {number} to @param {number} k */
export const ease = (from, to, k) => from + (to - from) * Math.min(1, k);
/** @param {number} a */
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// createFarmPoses(reducedMotion, simCat) -> { poseCow, poseGoat, poseDog, poseHen, poseChick, poseDuckling }
// simCat is the cat as the sim sees her, read each frame (cow, goat and dog look at her).
/** @typedef {{ x: number, z: number }} SimCat */
/** @typedef {{ moving: boolean, walked: number, scale: number, x: number, y: number, z: number, yaw: number, mode?: string, wag?: number | boolean, lookAt?: { x: number, z: number } | null, headDown?: number | boolean, hop?: { t: number } | null, head: number, ridden?: boolean, follow?: boolean, carry?: string | null, buttT?: number }} FarmAnimal */
/** @typedef {import('three').Object3D} Part */
/** @typedef {{ body: Part, head: Part, jaw: Part, skull: Part, torso: Part, tail: Part, trunk: Part, beak: Part, lids: Part, ears: Part, wings: Part, legs: Part[], shins: Part[] }} FarmParts */
/** @typedef {Omit<FarmParts, 'ears'> & { ears: Part[] }} DogParts */
/** @typedef {Omit<FarmParts, 'legs'> & { legs: Part }} HenParts */
/** @template {object} [P=FarmParts] @typedef {{ a: FarmAnimal, parts: P, k: Record<string, number>, seed: number, phase: number }} FarmView */
/** @param {boolean} reducedMotion @param {SimCat} simCat */
export function createFarmPoses(reducedMotion, simCat) {
  const still = reducedMotion;
  // ---- how each kind is posed -------------------------------------------------------
  // The sim says where an animal is and what it is doing; src/farmlife.js says
  // how a living one would hold itself doing it. Nothing here writes to the sim.
  // `still` (the reduced-motion setting) keeps what MEANS something (legs that
  // walk, a head that goes down to graze or turns to look, a wag) and drops
  // every idle movement: breath, blink, sway, flicks, chewing, the head-bob.
  // A lid is drawn only while it is coming down: open, it is folded away under
  // the brow (a lid squashed flat over an open eye read as a frowning brow).
  /** @param {import('three').Object3D} lids @param {number} shut */
  const lidsTo = (lids, shut) => {
    const k = Math.min(1, Math.max(0, shut));
    lids.visible = k > 0.08;
    lids.scale.y = LID_OPEN + (1 - LID_OPEN) * k;
  };

  /** @param {FarmView} v @param {number} t @param {number} dt */
  function poseCow(v, t, dt) {
    const { a, parts, k, seed } = v;
    const calf = a.scale < 1;
    const idle = still ? 0 : 1 - k.stride;
    // her walk: four beats, each foot down for two thirds of its stride and
    // planted while it is; knees and hocks fold as a foot comes forward
    const ph = a.walked / (COW_STRIDE * a.scale);
    // when she came to a stop, and how many stops: she looks back at a rider after most
    if (a.moving) k.stoppedAt = Infinity;
    else if (k.stoppedAt === Infinity || k.stoppedAt === undefined) { k.stoppedAt = t; k.stops = (k.stops ?? 0) + 1; }
    const lean = still ? 0 : sway(t, seed);
    for (let i = 0; i < 4; i++) {
      const s = step(ph + WALK.phase[i], WALK.duty);
      const th = -COW_SWING * s.swing * k.stride;
      const leg = parts.legs[i];
      leg.rotation.x = th;
      leg.position.y = COW_RIG.HIP_Y * Math.cos(th); // the hip sinks as the leg slopes: her hoof stays on the grass
      let fold = s.lift * k.stride * (i < 2 ? 1.05 : -0.8);
      // standing with her weight on one side, she rests the other hind foot on its toe
      if (i >= 2) fold -= 0.32 * idle * Math.max(0, Math.min(1, ((i === 2 ? -lean : lean) - 0.45) / 0.3));
      parts.shins[i].rotation.x = fold;
    }
    const beat = Math.sin(ph * Math.PI * 2);
    // shoulders and hips sway with the walk; standing, her weight goes from side to side
    parts.body.rotation.z = still ? 0 : 0.016 * beat * k.stride + 0.011 * lean * idle;
    parts.body.rotation.y = still ? 0 : 0.018 * Math.sin(ph * Math.PI * 2 + 1.2) * k.stride;
    parts.body.position.y = still ? 0 : 0.004 * (1 + Math.cos(ph * Math.PI * 4)) * k.stride;
    parts.torso.scale.x = still ? 1 : 1 + 0.013 * breath(t, seed, 1.3);

    // her head: down to graze, up to look, nodding as she walks
    const looking = a.mode === 'look' || (a.follow && !a.moving && a.lookAt);
    let neckX = a.headDown ? (calf ? 1.26 : 1.15) : looking ? -0.1 : a.moving ? 0.1 : 0.04;
    let skullX = a.headDown ? -0.45 : looking ? -0.04 : 0;
    let want = 0;
    if (looking && a.lookAt && Math.hypot(a.lookAt.x - a.x, a.lookAt.z - a.z) > 0.6) {
      want = Math.max(-1.0, Math.min(1.0, wrap(Math.atan2(a.lookAt.x - a.x, a.lookAt.z - a.z) - a.yaw)));
    } else if (!a.headDown && !a.ridden) {
      want = lookYaw(a, simCat.x, simCat.z, COW_LOOK, 3.5, 8); // a cat nearby: she watches her go by
    }
    // a cat on her back: now and then she turns right round to look at her
    if (a.ridden && !a.moving && !still) {
      const back = lookBack(t, seed, t - k.stoppedAt, k.stops);
      neckX += (-0.02 - neckX) * back.k;
      skullX += (-0.3 - skullX) * back.k;
      want += (back.side * COW_LOOK_BACK - want) * back.k;
    }
    const m = moo(t - k.mooAt);
    neckX += (-0.32 - neckX) * m;
    skullX += (-0.5 - skullX) * m;
    k.head = ease(k.head ?? neckX, neckX, dt * 2.2);
    k.skull = ease(k.skull ?? skullX, skullX, dt * 2.6);
    k.turn = ease(k.turn ?? 0, want, dt * 2.4);
    let nod = 0, tug = 0, reach = 0;
    if (!still) {
      nod = 0.035 * Math.sin(ph * Math.PI * 4) * k.stride;
      if (a.headDown) { const g = graze(t, seed); tug = g.tug; reach = g.reach; }
    }
    const down = Math.min(1, Math.max(0, k.head)); // how far down her head is: she reaches about only when grazing
    parts.head.rotation.x = k.head + nod;
    parts.head.rotation.y = k.turn * 0.7 + 0.16 * reach * down;
    parts.skull.rotation.x = k.skull - 0.12 * tug * down;
    parts.skull.rotation.y = k.turn * 0.3;
    parts.skull.rotation.z = -k.turn * 0.12;
    // her jaw goes round as she chews; it drops for a moo
    if (still) {
      parts.jaw.rotation.x = 0.3 * m; parts.jaw.rotation.y = 0; parts.jaw.position.x = 0;
      parts.ears.rotation.y = 0; parts.ears.rotation.z = 0;
      lidsTo(parts.lids, 0.06);
      parts.tail.rotation.z = 0; parts.tail.rotation.x = 0.06;
    } else {
      const c = chew(t, seed);
      // chewing the cud: the jaw goes round, mostly from side to side, the lips barely parting
      parts.jaw.rotation.x = 0.035 * c.open * (1 - m) + 0.3 * m;
      parts.jaw.rotation.y = 0.06 * c.side * (1 - m);
      parts.jaw.position.x = 0.006 * c.side * (1 - m);
      parts.ears.rotation.y = 0.5 * flick(t, seed);
      parts.ears.rotation.z = 0.16 * flick(t, seed + 50, 5.3);
      parts.ears.rotation.x = -0.3 * Math.min(1, Math.abs(k.turn) + (looking ? 1 : 0)); // turned to listen
      lidsTo(parts.lids, 0.06 + slowBlink(t, seed));
      const sw = swish(t, seed);
      parts.tail.rotation.z = 0.5 * sw.z + 0.1 * beat * k.stride;
      parts.tail.rotation.x = 0.06 + 0.3 * sw.x;
    }
  }

  /** @param {FarmView} v @param {number} t @param {number} dt */
  function poseGoat(v, t, dt) {
    const { a, parts, k, seed } = v;
    const idle = still ? 0 : 1 - k.stride;
    const ph = (a.walked * 9) / (Math.PI * 2);
    // the little rear-up before the gentle head-butt
    const rear = a.mode === 'butt' ? rearUp((a.buttT ?? 0) / GOAT.BUTT_TIME) : 0;
    const spring = still ? 0 : 0.014 * Math.abs(Math.sin(ph * Math.PI * 2)) * k.stride;
    parts.body.position.y = a.y / GOAT_SIZE + spring + 0.06 * rear; // the group is drawn bigger; its height is in metres
    parts.body.rotation.x = (a.hop ? -0.25 * Math.cos(Math.min(1, a.hop.t) * Math.PI) : 0) - 0.2 * rear; // nose up, then down
    parts.body.rotation.z = still ? 0 : 0.012 * sway(t, seed) * idle;
    for (let i = 0; i < 4; i++) {
      const leg = parts.legs[i];
      if (a.hop) { leg.rotation.x = i < 2 ? -0.7 : 0.7; leg.position.y = GOAT_HIP; continue; }
      const s = step(ph + TROT.phase[i], TROT.duty);
      const th = -0.5 * s.swing * k.stride;
      leg.rotation.x = th + (i < 2 ? 0.55 * rear : 0.2 * rear);
      leg.position.y = GOAT_HIP * Math.cos(th) + 0.035 * s.lift * k.stride;
    }
    parts.torso.scale.x = still ? 1 : 1 + 0.014 * breath(t, seed, 1.9);
    // its head: lowered to butt (the sim's), turned to watch the cat, tilted now and then
    const near = lookYaw(a, simCat.x, simCat.z, GOAT_LOOK, 4, 9);
    k.turn = ease(k.turn ?? 0, a.head > 0.05 ? 0 : near, dt * 3.5);
    parts.head.rotation.x = a.head * 0.95 + (still ? 0 : 0.03 * Math.sin(ph * Math.PI * 4) * k.stride);
    parts.head.rotation.y = k.turn;
    const hat = a.carry === 'hat';
    if (still) {
      parts.head.rotation.z = 0;
      parts.jaw.rotation.x = 0; parts.jaw.position.x = 0;
      parts.ears.rotation.y = 0; parts.ears.rotation.z = 0;
      lidsTo(parts.lids, 0);
      parts.tail.rotation.z = 0; parts.tail.rotation.x = 0;
    } else {
      parts.head.rotation.z = 0.2 * tilt(t, seed) * idle * (1 - a.head);
      const c = chew(t, seed, 7.5);
      parts.jaw.rotation.x = hat ? 0.1 : 0.05 * c.open * idle; // it does not chew the farmer's hat; chewing, its lips barely part
      parts.jaw.position.x = hat ? 0 : 0.005 * c.side * idle;
      parts.ears.rotation.y = 0.55 * flick(t, seed, 2.9);
      parts.ears.rotation.z = 0.2 * flick(t, seed + 50, 4.1);
      lidsTo(parts.lids, blink(t, seed));
      const f = tailFlick(t, seed);
      parts.tail.rotation.z = 0.7 * f;
      parts.tail.rotation.x = -0.3 * Math.abs(f) - 0.25 * k.stride; // up when it trots
    }
  }

  /** @param {FarmView<DogParts>} v @param {number} t @param {number} dt */
  function poseDog(v, t, dt) {
    const { a, parts, k, seed } = v;
    const lying = a.mode === 'lie' ? 1 : 0;
    k.lie = ease(k.lie ?? lying, lying, dt * 4);
    // the play bow he greets her with: elbows down, tail up
    const bowing = a.mode === 'beside' && !a.moving && a.wag && !still ? playBow(t, seed) : 0;
    k.bow = ease(k.bow ?? 0, bowing, dt * 8);
    const up = 1 - k.lie;
    const ph = (a.walked * 10) / (Math.PI * 2);
    const w = a.wag ? wag(t, still) : 0;
    parts.body.position.y = -0.3 * k.lie - 0.075 * k.bow + (still ? 0 : 0.01 * Math.abs(Math.sin(ph * Math.PI * 2)) * k.stride); // belly on the grass
    parts.body.rotation.x = 0.42 * k.bow;
    parts.body.rotation.y = still ? 0 : -0.05 * w * up; // a wag moves his hips
    parts.torso.scale.x = still ? 1 : 1 + 0.016 * breath(t, seed, a.wag || a.moving ? 3.4 : 1.4);
    for (let i = 0; i < 4; i++) {
      const s = step(ph + TROT.phase[i], TROT.duty);
      const th = -0.52 * s.swing * k.stride;
      const leg = parts.legs[i];
      // lying: front paws out ahead, hind legs tucked forward. Bowing: forelegs flat, hind legs upright
      leg.rotation.x = th - (i < 2 ? 1.5 : 1.45) * k.lie - (i < 2 ? 1.16 : 0.42) * k.bow;
      leg.position.y = DOG_HIP * Math.cos(th) + 0.03 * s.lift * k.stride;
    }
    // his tail: low when he is easy, wagging for her, up in a bow, curved round him when he lies
    parts.tail.rotation.z = w * (still ? 0.25 : 0.6) * (1 - 0.5 * k.lie);
    parts.tail.rotation.x = 0.5 * k.lie + 0.3 * (a.wag ? 1 : 0) * up + 1.1 * k.bow - 0.25 * k.stride * (1 - (a.wag ? 1 : 0));
    parts.tail.rotation.y = 1.15 * k.lie;
    // his head: on his paws when he dozes, up and toward her when she is near
    const doze = k.lie * (a.wag ? 0 : 1);
    k.doze = ease(k.doze ?? doze, doze, dt * 3);
    k.turn = ease(k.turn ?? 0, lookYaw(a, simCat.x, simCat.z, DOG_LOOK, 5, 10), dt * 4);
    parts.head.rotation.x = 0.42 * k.doze - 0.38 * k.bow;
    parts.head.position.y = DOG_HEAD_Y - 0.085 * k.doze;
    parts.head.rotation.y = k.turn * (1 - k.doze);
    parts.head.rotation.z = still ? 0 : -0.12 * k.turn + 0.14 * tilt(t, seed) * (a.wag && !a.moving ? 1 : 0) * (1 - k.bow);
    const alert = a.wag ? 1 : 0;
    k.alert = ease(k.alert ?? alert, alert, dt * 5);
    const happy = a.wag || a.moving ? 1 : 0;
    k.pant = ease(k.pant ?? 0, happy, dt * 3);
    if (still) {
      parts.jaw.rotation.x = 0.005 + 0.02 * k.pant;
      parts.ears[0].rotation.x = parts.ears[1].rotation.x = 0.3 - 0.4 * k.alert;
      lidsTo(parts.lids, 0.85 * k.doze);
    } else {
      parts.jaw.rotation.x = 0.005 + (0.015 + 0.025 * pant(t)) * k.pant; // a gentle pant: his lips part on his tongue
      // ears back and easy; pricked toward her when she is near; a flick now and then
      parts.ears[0].rotation.x = 0.3 - 0.4 * k.alert + 0.3 * Math.abs(flick(t, seed, 3.1));
      parts.ears[1].rotation.x = 0.3 - 0.4 * k.alert + 0.3 * Math.abs(flick(t, seed + 9, 4.3));
      lidsTo(parts.lids, 0.85 * k.doze + (k.doze > 0.5 ? 0 : slowBlink(t, seed))); // wide open and soft when awake
    }
  }

  /** @param {FarmView<HenParts>} v @param {number} t @param {number} dt */
  function poseHen(v, t, dt) {
    const { a, parts, k, seed } = v;
    parts.body.position.y = a.y;
    const fluttering = a.mode === 'flutter' ? 1 : 0;
    k.open = ease(k.open ?? 0, fluttering, dt * 14);
    let bend = 0, peck = 0, gaze = 0, scratch = 0, fluff = 0, stretch = 0, bob = 0, feet = 0, lift = 0;
    if (!still) {
      if (a.mode === 'peck') {
        const h = henIdle(t, seed);
        bend = h.bend; peck = h.peck; gaze = h.gaze; scratch = h.scratch; fluff = h.fluff; stretch = h.stretch;
      }
      // the walk: her head holds still while she walks on under it, then jumps forward
      const hw = henWalk(a.walked);
      bob = hw.head * k.stride; feet = hw.feet * k.stride; lift = hw.lift * k.stride;
    } else if (a.mode === 'peck') {
      bend = 0.3; // head down at the grain, and still
    }
    k.bend = ease(k.bend ?? bend, bend, dt * 9);
    parts.trunk.rotation.x = 1.0 * k.bend;
    parts.trunk.rotation.z = 0.05 * feet + 0.07 * Math.sin(t * 31) * fluff;
    const puff = 1 + 0.07 * fluff;
    parts.trunk.scale.set(puff + (still ? 0 : 0.014 * breath(t, seed, 2.4)), puff, puff); // a quick bird's breath
    parts.head.rotation.x = 0.6 * k.bend + 1.0 * peck - 0.15 * fluttering;
    parts.head.rotation.y = 0.65 * gaze;
    parts.head.rotation.z = 0.22 * gaze;
    parts.head.position.z = HEN_RIG.HEAD[2] + HEN_BOB * bob;
    parts.beak.rotation.x = 0.45 * peck + 0.5 * k.open;
    parts.legs.rotation.y = 0.42 * feet + 0.5 * scratch;
    parts.legs.rotation.z = 0.1 * lift;
    // her wings: beating in a flutter, opened slowly in a stretch, hidden while folded
    const spread = Math.max(k.open, stretch);
    parts.wings.visible = spread > 0.02;
    if (parts.wings.visible) {
      parts.wings.scale.x = 0.3 + 0.7 * spread;
      parts.wings.scale.y = k.open > 0.02 && !still ? 0.2 + 0.9 * Math.sin(t * 38) : 0.35;
    }
  }

  /** @param {FarmView} v @param {number} t */
  function poseChick(v, t) {
    const { a, parts, seed } = v;
    const m = parts.body;
    if (still) { m.position.y = a.y; m.rotation.x = 0; m.rotation.z = 0; m.scale.x = 1; return; }
    const patter = a.walked * 34;
    m.position.y = a.y + (a.moving ? Math.abs(Math.sin(patter)) * 0.014 : 0);
    m.rotation.z = a.moving ? Math.sin(patter) * 0.13 : 0; // a waddle
    // standing: a peck at the ground, a look up to peep, a shake of its wing stubs
    const peck = a.moving ? 0 : bump(nowAndThen(t, 2.7, 0.5, seed * 7 + 15));
    const peep = a.moving ? 0 : hold(nowAndThen(t, 4.4, 0.8, seed * 7 + 16), 0.3);
    m.rotation.x = 0.7 * peck - 0.22 * peep;
    m.scale.x = 1 + 0.14 * Math.abs(Math.sin(t * 34)) * bump(nowAndThen(t, 3.3, 0.6, seed * 7 + 17));
  }

  /** @param {FarmView} v @param {number} t */
  function poseDuckling(v, t) {
    const { a, parts, seed } = v;
    const m = parts.body;
    if (still) {
      m.position.y = 0;
      m.rotation.set(0, 0, 0);
      return;
    }
    // bobbing on the water; paddling, its tail goes from side to side; now and then it dabbles
    const paddle = a.moving ? 1 : 0;
    const dab = a.moving ? 0 : hold(nowAndThen(t, 6.1, 1.3, seed * 7 + 18), 0.3);
    m.position.y = Math.sin(t * 2.6 + v.phase) * 0.008 - 0.012 * dab;
    m.rotation.z = Math.sin(t * 2.1 + v.phase) * 0.05 + paddle * Math.sin(a.walked * 24) * 0.07;
    m.rotation.y = paddle * Math.sin(a.walked * 24) * 0.11;
    m.rotation.x = 0.6 * dab + paddle * 0.04 * Math.sin(a.walked * 48);
  }

  return { poseCow, poseGoat, poseDog, poseHen, poseChick, poseDuckling };
}
