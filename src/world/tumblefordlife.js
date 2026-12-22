// =============================================================================
// TUMBLEFORD (slice 2: life). THE DRAWING of the town's animals: Chaparral the old pony at the corral gate, the herd's one slow walk down Main Street, a calf by the cactus garden, six prairie
// dogs at their burrows, a jackrabbit on the flats, a hawk over the Lookout and the tumbleweeds on the wind. ANIMALS ONLY (no people in this slice). Where each one IS comes from
// tumblefordlifepose.js (from tumblefordlifeplan.js) as a pure function of the life's one clock T; under reduced motion T stays at STILL_T, so everything holds still. They only look at her, duck
// or make room: nothing chases, flees the walk, is fed, hurt or solid. Four things answer a press (E): the pony, the calf, a burrow and a tumbleweed. Nothing is saved.
// The sound spots ring the game's EXISTING sounds only, quietly and only within earshot. Part of the lazy stage (tumblefordstageb.js). No random number, no clock of its own.
// =============================================================================

import * as THREE from 'three';
import { farmAnimalMaterial } from '../farmmodels.js';
import { litMaterial } from '../render/materials.js';
import * as L from './tumblefordlifeplan.js';
import * as Q from './tumblefordlifepose.js';
import * as C from './tumblefordcritters.js';

/** What a press says beside each thing. */
export const PROMPTS = Object.freeze({ pony: 'E — say hello to Chaparral', calf: 'E — say hello to the calf', burrow: 'E — chirp down the burrow', weed: 'E — pounce on the tumbleweed' });
const PONY_SIZE = 1.05, COW_SIZE = 0.9, CALF_SIZE = 0.8, HELLO_S = 3, PEEK_S = 3, BAT_S = 1.1, BAT_M = 4, MOTES = 8;
const TINTS = [[1, 1, 1], [0.72, 0.64, 0.6], [1.15, 1.08, 0.95], [0.9, 0.82, 0.74]];
const SOUND_EVERY = Object.freeze({ 'windmill-creak': 7, 'wind-flats': 9, 'hooves-trail': 1.4, 'calf-bleat': 13 });

/** @typedef {{ x: number, z: number } | undefined} XZ */
/** @typedef {{ x: number, z: number, yaw: number, walking: boolean, step: number }} PonyAt */
/** @typedef {Record<string, ((volume?: number, pitch?: number) => void) | undefined> | null} Sounds */
/** @typedef {{ scene: THREE.Scene, reducedMotion?: boolean, audio?: Sounds, tier?: { bare?: boolean, rung?: number } | null, visits?: number }} Ctx */
/** @typedef {{ group: THREE.Group, mat: THREE.Material, coat: THREE.Material, geos: THREE.BufferGeometry[], still: boolean, bare: boolean }} Kit */

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
function mesh(/** @type {Kit} */ kit, /** @type {THREE.Object3D} */ into, /** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Material} */ m, /** @type {[number, number, number]} */ at = [0, 0, 0]) {
  if (!kit.geos.includes(g)) kit.geos.push(g);
  const o = mark(new THREE.Mesh(g, m));
  o.position.set(...at);
  into.add(o);
  return o;
}
function pool(/** @type {Kit} */ kit, /** @type {string} */ name, /** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Material} */ m, /** @type {number} */ n) {
  kit.geos.push(g);
  const im = /** @type {THREE.InstancedMesh} */ (mark(new THREE.InstancedMesh(g, m, n)));
  im.name = name; im.frustumCulled = false;
  kit.group.add(im);
  return im;
}
const at3 = new THREE.Vector3(), turn = new THREE.Euler(), facing = new THREE.Quaternion(), grow = new THREE.Vector3(), placed = new THREE.Matrix4(); // (scratch: an Object3D here would draw random numbers as the module loads)
/** Sets instance `i` and hands back its matrix (good until the next call). */
function put(/** @type {THREE.InstancedMesh} */ im, /** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ size, roll = 0) {
  placed.compose(at3.set(x, y, z), facing.setFromEuler(turn.set(0, yaw, roll, 'YXZ')), grow.setScalar(size));
  im.setMatrixAt(i, placed);
  return placed;
}

/** Chaparral: stands at the gate, shifts, turns its head to her; a hello makes it lower its head to her and swish its tail. */
function createPony(/** @type {Kit} */ kit) {
  const S = C.ponyShapes(), root = /** @type {THREE.Group} */ (mark(new THREE.Group()));
  root.name = 'tumbleford:pony'; root.scale.setScalar(PONY_SIZE);
  kit.group.add(root);
  mesh(kit, root, S.body, kit.mat);
  const head = mesh(kit, root, S.head, kit.mat, S.neckAt), tail = mesh(kit, root, S.tail, kit.mat, S.tailAt), legs = S.hips.map((h) => mesh(kit, root, S.leg, kit.mat, h));
  return {
    root, head,
    update(/** @type {number} */ T, /** @type {XZ} */ cat, /** @type {number} */ hello, /** @type {PonyAt | null} */ led) {
      const p = led ?? Q.ponyPose(T), still = kit.still;
      root.position.set(p.x, 0, p.z); root.rotation.y = p.yaw;
      const w = Q.notice(p.x, p.z, cat, L.NOTICE.pony);
      const rel = cat ? Q.turnToward(0, Math.atan2(cat.x - p.x, cat.z - p.z) - p.yaw, 1) : 0;
      head.rotation.set(Math.max(0, hello) * 0.75 + (still ? 0 : (1 - w) * 0.06 * Math.sin(T * 0.7)), still && !hello ? 0 : Math.max(-0.9, Math.min(0.9, rel)) * Math.max(w * 0.8, hello), 0, 'YXZ');
      tail.rotation.z = still ? hello * 0.5 : Math.sin(T * 1.3) * 0.12 + hello * Math.sin(T * 11) * 0.45;
      legs.forEach((leg, i) => { leg.rotation.x = p.walking && !still ? Math.sin(p.step + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.3 : 0; });
    },
  };
}

/** The herd: ten longhorns in three pooled draws, on the street once a walk; each steps sideways for her and never turns. */
function createHerd(/** @type {Kit} */ kit) {
  const S = C.herdShapes(kit.coat), n = kit.bare ? 8 : L.LIFE_COUNTS.cattle;
  const bodies = pool(kit, 'tumbleford:herd', S.body, kit.coat, n), fores = pool(kit, 'tumbleford:herd:fore', S.fore, kit.coat, n * 2), hinds = pool(kit, 'tumbleford:herd:hind', S.hind, kit.coat, n * 2);
  const tint = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const t = TINTS[i % TINTS.length];
    tint.setRGB(t[0], t[1], t[2]);
    bodies.setColorAt(i, tint);
    for (const k of [0, 1]) { fores.setColorAt(i * 2 + k, tint); hinds.setColorAt(i * 2 + k, tint); }
  }
  const off = new Float32Array(n), side = new Int8Array(n), at = Array.from({ length: n }, () => ({ x: 0, z: 0, yaw: 0, shown: false }));
  const base = new THREE.Matrix4(), hip = new THREE.Matrix4(), swing = new THREE.Matrix4();
  function cow(/** @type {number} */ i, /** @type {number} */ T, /** @type {XZ} */ cat, /** @type {number} */ dt) {
    const p = Q.cowPose(i, T), want = Q.asideFor(p.x, p.z, p.yaw, cat, side[i]);
    off[i] += Math.max(-dt * 2.6, Math.min(dt * 2.6, want.off - off[i]));
    side[i] = want.side || (Math.abs(off[i]) > 0.05 ? side[i] : 0);
    const z = p.z + off[i], size = p.k * COW_SIZE, bob = kit.still ? 0 : Math.abs(Math.sin(p.s * 2.4 + i)) * 0.02;
    base.copy(put(bodies, i, p.x, bob, z, p.yaw, size));
    S.hips.forEach((h, k) => {
      const a = kit.still ? 0 : Math.sin(p.s * 2.4 + i + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.28;
      hip.makeTranslation(h.x, h.y, h.z).multiply(swing.makeRotationX(a)).premultiply(base);
      (k < 2 ? fores : hinds).setMatrixAt(i * 2 + (k % 2), hip);
    });
    Object.assign(at[i], { x: p.x, z, yaw: p.yaw, shown: p.k > 0.01 });
  }
  return {
    at,
    update(/** @type {number} */ T, /** @type {XZ} */ cat, /** @type {number} */ dt) {
      for (let i = 0; i < n; i++) cow(i, T, cat, dt);
      const any = at.some((c) => c.shown);
      for (const im of [bodies, fores, hinds]) { im.visible = any; im.instanceMatrix.needsUpdate = true; }
    },
    dispose() { for (const im of [bodies, fores, hinds]) im.dispose(); },
  };
}

/** The calf by the cactus garden (its bleat is the sound spot there): it looks up at her, and a hello lifts its head high. */
function createCalf(/** @type {Kit} */ kit) {
  const S = C.calfShapes(kit.coat), spot = L.SOUND_SPOTS.find((s) => s.id === 'calf-bleat') ?? L.SOUND_SPOTS[0], root = /** @type {THREE.Group} */ (mark(new THREE.Group()));
  root.name = 'tumbleford:calf'; root.scale.setScalar(CALF_SIZE); root.position.set(spot.x, 0, spot.z); root.rotation.y = -1.9;
  kit.group.add(root);
  mesh(kit, root, S.body, kit.coat);
  const head = mesh(kit, root, S.head, kit.coat, [S.neckAt.x, S.neckAt.y, S.neckAt.z]);
  return {
    x: spot.x, z: spot.z, head,
    update(/** @type {number} */ T, /** @type {XZ} */ cat, /** @type {number} */ hello) {
      const w = Q.notice(spot.x, spot.z, cat, L.NOTICE.calf), rel = cat ? Q.turnToward(0, Math.atan2(cat.x - spot.x, cat.z - spot.z) - root.rotation.y, 1) : 0;
      head.rotation.set(0.35 * (1 - w) - 0.35 * hello + (kit.still ? 0 : 0.04 * Math.sin(T * 1.1)), Math.max(-0.8, Math.min(0.8, rel)) * (kit.still && !hello ? 0 : Math.max(w, hello)), 0, 'YXZ');
    },
  };
}

/** The six prairie dogs: up to look about, down while she is close; a chirp down a burrow brings that one up to peek. */
function createDogs(/** @type {Kit} */ kit) {
  const spots = L.PRAIRIE_DOG_SPOTS, dogs = pool(kit, 'tumbleford:dogs', C.dogShape(), kit.mat, spots.length), burrows = pool(kit, 'tumbleford:burrows', C.burrowShape(), kit.mat, spots.length);
  spots.forEach((p, i) => put(burrows, i, p.x, 0, p.z, i, 1.35));
  const up = new Float32Array(spots.length);
  return {
    up,
    update(/** @type {number} */ T, /** @type {XZ} */ cat, /** @type {number} */ peeking, /** @type {number} */ peek) {
      spots.forEach((p, i) => {
        const u = up[i] = Math.max(Q.dogUp(i, T, kit.still ? undefined : cat), i === peeking ? peek : 0);
        const toCat = cat ? Math.atan2(cat.x - p.x, cat.z - p.z) : 0, w = i === peeking ? 1 : Q.notice(p.x, p.z, cat, L.NOTICE.dog);
        const yaw = Q.turnToward(i * 1.7 + (kit.still ? 0 : Math.sin(T * 0.6 + i) * 0.7), toCat, kit.still ? 0 : w);
        put(dogs, i, p.x, -1.05 * (1 - u), p.z, yaw, u > 0.02 ? 1.65 : 0);
      });
      dogs.instanceMatrix.needsUpdate = true;
    },
    dispose() { dogs.dispose(); burrows.dispose(); },
  };
}

/** The jackrabbit on the flats and the hawk over the windmill: scenery that goes its own way; the rabbit turns to look when she is near. */
function createWild(/** @type {Kit} */ kit) {
  const rabbit = mesh(kit, kit.group, C.rabbitShape(), kit.mat);
  rabbit.name = 'tumbleford:jackrabbit'; rabbit.scale.setScalar(1.75);
  const H = C.hawkShapes(), hawk = /** @type {THREE.Group} */ (mark(new THREE.Group()));
  hawk.name = 'tumbleford:hawk'; hawk.scale.setScalar(1.6);
  kit.group.add(hawk);
  mesh(kit, hawk, H.body, kit.mat);
  const wings = [1, -1].map((sx) => { const w = mesh(kit, hawk, H.wing, kit.mat); w.scale.x = sx; return w; });
  return {
    rabbit, hawk,
    update(/** @type {number} */ T, /** @type {XZ} */ cat) {
      const r = Q.rabbitPose(T), w = r.hopping || kit.still ? 0 : Q.notice(r.x, r.z, cat, L.NOTICE.rabbit);
      rabbit.position.set(r.x, r.y, r.z);
      rabbit.rotation.y = cat && w > 0 ? Q.turnToward(r.yaw, Math.atan2(cat.x - r.x, cat.z - r.z), w) : r.yaw;
      const h = Q.hawkPose(T);
      hawk.position.set(h.x, h.y, h.z); hawk.rotation.set(0, h.yaw, 0.22, 'YXZ');
      const flap = kit.still ? 0.08 : 0.08 + Math.max(0, Math.sin(T * 0.7)) * 0.3 * Math.sin(T * 7);
      wings.forEach((o, i) => { o.rotation.z = flap * (i ? -1 : 1); });
    },
  };
}

/** The tumbleweeds, rolled by the walk's own wind, and the little seed puff of a swipe. A swiped one leaps on down its lane, spinning. */
function createWeeds(/** @type {Kit} */ kit, /** @type {number} */ seed) {
  const n = kit.bare ? 5 : L.WEED_LANES.length, weeds = pool(kit, 'tumbleford:weeds', C.weedShape(Q.WEED_R), kit.mat, n), wind = Q.windFor(seed);
  const dotMat = litMaterial(0xf0dfae, { roughness: 1 }), dots = pool(kit, 'tumbleford:seeds', new THREE.OctahedronGeometry(0.07), dotMat, MOTES);
  const bonus = new Float32Array(n), at = Array.from({ length: n }, () => ({ x: 0, z: 0, k: 0 }));
  const bat = { i: -1, at: 0, x: 0, z: 0 };
  return {
    at, dotMat,
    swipe(/** @type {number} */ i, /** @type {number} */ S) { Object.assign(bat, { i, at: S, x: at[i].x, z: at[i].z }); bonus[i] += BAT_M; },
    update(/** @type {number} */ T, /** @type {number} */ S) {
      const u = bat.i < 0 ? 1 : (S - bat.at) / BAT_S;
      for (let i = 0; i < n; i++) {
        const left = i === bat.i && u < 1 && !kit.still ? BAT_M * (1 - Q.smooth(u)) : 0, p = Q.weedPose(i, T, wind, bonus[i] - left);
        const hop = p.hop + (left ? Math.sin(Math.PI * u) * 1.1 : 0);
        put(weeds, i, p.x, Q.WEED_R + hop, p.z, 0, p.k, -p.roll);
        Object.assign(at[i], { x: p.x, z: p.z, k: p.k });
      }
      dots.visible = u < 1;
      for (let j = 0; j < MOTES && u < 1; j++) {
        const a = (j / MOTES) * Math.PI * 2, out = kit.still ? 0.6 : 0.2 + u * 1.1;
        put(dots, j, bat.x + Math.cos(a) * out, 0.35 + (kit.still ? 0.3 : u * 0.9) + (j % 3) * 0.14, bat.z + Math.sin(a) * out, a, 1 - u * u);
      }
      weeds.instanceMatrix.needsUpdate = true; dots.instanceMatrix.needsUpdate = true;
    },
    dispose() { weeds.dispose(); dots.dispose(); },
  };
}

/** The four sound spots, each on its own slow beat and only within earshot; the hooves ring only while the herd is on the street. */
function createSounds(/** @type {Sounds} */ audio) {
  const beat = L.SOUND_SPOTS.map(() => -1), played = /** @type {Record<string, number>} */ ({});
  const ring = /** @type {Record<string, () => void>} */ ({ 'windmill-creak': () => audio?.creak?.(0.55), 'wind-flats': () => audio?.zoomWind?.(), 'hooves-trail': () => audio?.step?.(), 'calf-bleat': () => audio?.moo?.(0.3) });
  return {
    played,
    update(/** @type {number} */ S, /** @type {XZ} */ cat, /** @type {boolean} */ herd) {
      L.SOUND_SPOTS.forEach((spot, i) => {
        const k = Math.floor(S / SOUND_EVERY[/** @type {keyof typeof SOUND_EVERY} */ (spot.id)] + i * 0.37);
        if (k === beat[i]) return;
        const first = beat[i] === -1;
        beat[i] = k;
        if (first || !cat || (spot.id === 'hooves-trail' && !herd) || Math.hypot(cat.x - spot.x, cat.z - spot.z) > L.NOTICE.sound) return;
        ring[spot.id]?.();
        played[spot.id] = (played[spot.id] ?? 0) + 1;
      });
    },
  };
}

/** What is within a press of her: the nearest, as a share of each thing's own reach. */
function nearestThing(/** @type {XZ} */ cat, /** @type {{ x: number, z: number }} */ pony, /** @type {{ x: number, z: number }} */ calf, /** @type {{ x: number, z: number, k: number }[]} */ weeds) {
  if (!cat) return null;
  let best = /** @type {{ kind: keyof typeof PROMPTS, i: number } | null} */ (null), share = 1;
  const offer = (/** @type {keyof typeof PROMPTS} */ kind, /** @type {number} */ i, /** @type {{ x: number, z: number }} */ p) => {
    const s = Math.hypot(cat.x - p.x, cat.z - p.z) / L.REACH[kind];
    if (s < share) { share = s; best = { kind, i }; }
  };
  weeds.forEach((w, i) => { if (w.k > 0.5) offer('weed', i, w); });
  offer('pony', 0, pony);
  offer('calf', 0, calf);
  L.PRAIRIE_DOG_SPOTS.forEach((p, i) => offer('burrow', i, p));
  return /** @type {{ kind: keyof typeof PROMPTS, i: number } | null} */ (best);
}

export function createTumblefordLife(/** @type {Ctx} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const group = new THREE.Group();
  group.name = 'tumbleford:life';
  scene.add(group);
  const kit = /** @type {Kit} */ ({ group, mat: litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), coat: farmAnimalMaterial(), geos: [], still, bare: !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7) });
  const pony = createPony(kit), herd = createHerd(kit), calf = createCalf(kit), dogs = createDogs(kit), wild = createWild(kit), weeds = createWeeds(kit, ctx.visits ?? 0), sounds = createSounds(audio);
  // T is the walk's animation clock (still under reduced motion); S always runs, for how long a press's answer lasts
  let T = still ? Q.STILL_T : 0, S = 0, frames = 0, disposed = false, target = /** @type {ReturnType<typeof nearestThing>} */ (null);
  const since = { pony: -99, calf: -99, burrow: -99 };
  let peeking = -1;
  // The place story's hold on the pony and the herd (src/placestory/tumbleford/): null is their own way. The herd's number is seconds since it set off (below 0: not yet).
  let led = /** @type {PonyAt | null} */ (null), herdAt = /** @type {number | null} */ (null);
  const lasting = (/** @type {number} */ from, /** @type {number} */ len) => { const u = S - from; return u < 0 || u >= len ? 0 : still ? 1 : Q.smooth(u / 0.5) * Q.smooth((len - u) / 0.6); };

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {XZ} */ cat) {
    if (disposed) return;
    const step = Math.min(dt, 0.1);
    S += step;
    if (!still) T += step;
    frames++;
    pony.update(T, cat, lasting(since.pony, HELLO_S), led);
    const herdT = herdAt === null ? T : L.HERD_WALK.startS + herdAt;
    herd.update(herdT, cat, step);
    calf.update(T, cat, lasting(since.calf, HELLO_S));
    dogs.update(T, cat, peeking, lasting(since.burrow, PEEK_S));
    wild.update(T, cat);
    weeds.update(T, S);
    sounds.update(S, cat, !still && Q.herdOnStreet(herdT, L.LIFE_COUNTS.cattle));
  }
  update(0, 0, undefined); // the first frame is already drawn

  const answers = /** @type {Record<keyof typeof PROMPTS, (i: number) => void>} */ ({
    pony: () => { since.pony = S; audio?.trill?.(0.6, 0.8); },
    calf: () => { since.calf = S; audio?.moo?.(0.4); },
    burrow: (i) => { since.burrow = S; peeking = i; audio?.peep?.(0.9); },
    weed: (i) => { weeds.swipe(i, S); audio?.pounceWhoosh?.(); },
  });
  return {
    update,
    group,
    story: Object.freeze({ pony: (/** @type {PonyAt | null} */ at) => { led = at; }, herd: (/** @type {number | null} */ s) => { herdAt = s; } }),
    promptAt(/** @type {XZ} */ cat) { target = nearestThing(cat, pony.root.position, calf, weeds.at); return target ? PROMPTS[target.kind] : null; },
    interact() { const t = target; target = null; if (t) answers[t.kind](t.i); return null; },
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({
      frames, T, pony: { x: pony.root.position.x, z: pony.root.position.z, head: pony.head.rotation.x }, herd: herd.at.map((c) => ({ ...c })), calf: { head: calf.head.rotation.x },
      dogs: [...dogs.up], rabbit: { x: wild.rabbit.position.x, z: wild.rabbit.position.z }, hawk: { x: wild.hawk.position.x, y: wild.hawk.position.y, z: wild.hawk.position.z },
      weeds: weeds.at.map((w) => ({ ...w })), sounds: { ...sounds.played },
    }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      herd.dispose(); dogs.dispose(); weeds.dispose();
      for (const g of kit.geos) g.dispose();
      kit.mat.dispose(); kit.coat.dispose(); weeds.dotMat.dispose();
    },
  };
}
