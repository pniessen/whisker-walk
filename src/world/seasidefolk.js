// =============================================================================
// THE SEASIDE'S BATHERS (seasideplan.js SEASIDE_FOLK): jointed people from the
// pack's people crowd (src/people/, the Fairground's and the Market's figure),
// in swimwear, at their hand-picked spots. Part of the Seaside's chunk;
// seasidelife.js makes it once a walk when the walk hands it the people
// factory (ctx.people); no factory (the picture pages, the plain tests) means
// nobody.
//
// createSeasideFolk({ people, lodNear, reducedMotion, rung }) ->
//   { group, figures, ball, update(dt, t, catPos), dispose() }
//   group   one Group; the caller adds it to the scene
//   figures [{ id, role, group, person }] the people drawn on this rung
//           (plan rank <= RANK_FOR_RUNG(rung): LOW and LITE draw fewer)
//   ball    the beach ball's mesh (one, vertex-coloured), or null
//
// Poses (the people's own modes, set once or each frame as the role asks):
//   stand / wade   the standing idle (weight shift, breath; none under reduced motion)
//   sit            legs out in front on the towel, hands in the lap, the head
//                  slowly turning toward the sea: set once on the bones, then
//                  only the head (a pure function of time and the person's own phase)
//   kneel          the people's kneel, once
//   toss           both forearms up in front (the people's juggle at t 0),
//                  once; the ball goes between the two on an arc that is a
//                  pure function of time (held in the hands under reduced motion)
//   sit-dig        the sit, bent over the sand, the forearms scooping (her own beat)
//   lie-read       leaning back on the towel, a book held up, a page turned now and then
//   shade-eyes     stand; one hand to the brow, the head slowly turning to the sea
//   throw / catch  the ball players: the thrower winds up and lets go as the ball leaves,
//                  the catcher holds both hands open and closes them as it arrives
//   Every person's idle runs on her own phase (look.seed, from hash01 and her place in the
//   list), so no two neighbours move in step; nothing moves under reduced motion.
//   vendor         stand; waves (the people's wave) while her cat is within
//                  WAVE_NEAR m, and otherwise stands. Nobody ever steps toward
//                  her cat, turns to follow it or blocks it (the stands are
//                  the only solid things, seasideplan.js).
// Each figure is near or far detail by her cat's distance (the walk's rung's
// near distance, hysteresis 1 m, as marketkeeper.js does); one further than
// FAR_POSE metres is not posed that frame. Everything is made inside
// withLocalUuids on the spot's own key, so making them draws nothing from
// Math.random; no clock is read.
// =============================================================================
import * as THREE from 'three';
import { withLocalUuids } from './localuuids.js';
import { litMaterial } from '../render/materials.js';
import { part } from './seasidedecor.js';
import { hash01 } from './hashmath.js';
import { SEASIDE_FOLK, SEASIDE_VENDORS, RANK_FOR_RUNG, footY, SEA_YAW } from './seasideplan.js';

export const WAVE_NEAR = 6;
const FAR_POSE = 32;
const HYSTERESIS = 1;
const TOSS_SECONDS = 2.6;
const SEED_SALT = 41;
const BALL_R = 0.15;
const BALL_COLOURS = [0xe2433a, 0xf4efe4, 0x3d7cc9, 0xf4efe4, 0xf7c93b, 0xf4efe4];

export const NO_FOLK = Object.freeze({ group: null, figures: Object.freeze([]), ball: null, update() {}, hide() {}, dispose() {} });

// Variety within the people kit's own parts (hair style, hats, glasses), by plan id; the
// colours stay the plan's. Every bather keeps a t-shirt (or bare chest), shorts and bare feet.
/** @typedef {{ id: string, role: string, group: THREE.Group, person: import('../types/people.js').Person, x: number, z: number, seed: number, pose: string, neck?: THREE.Object3D, base?: { rot: Float32Array, pel: Float32Array }, tweak?: ((f: Folk, t: number) => void) | null, look?: (f: Folk, t: number) => number }} Folk */
/** @type {Record<string, { hat?: { kind: string, color: number }, glasses?: boolean, hairStyle?: string }>} */
const DRESS = Object.freeze({
  'toss-adult': { hat: { kind: 'cap', color: 0xf4efe4 }, glasses: true, hairStyle: 'crop' },
  'toss-child': { hairStyle: 'ponytail' },
  'kneel-kid': { hairStyle: 'short' },
  'kneel-kid-adult': { glasses: true, hairStyle: 'bun' },
  'sit-a': { glasses: true, hairStyle: 'long' },
  'sit-b': { glasses: true, hairStyle: 'short' },
  wade: { hat: { kind: 'cap', color: 0xe2433a }, hairStyle: 'crop' },
  'edge-stand': { hairStyle: 'ponytail' },
  'shore-stand': { glasses: true, hairStyle: 'bob' },
});
// the pose each plan role is drawn with, by plan id (the roles themselves stay the plan's)
/** @type {Record<string, string>} */
const POSE_OF = Object.freeze({ 'sit-a': 'sit-dig', 'sit-b': 'lie-read', 'edge-stand': 'shade-eyes' });

// what a bather wears: the swim top (the skin itself on a bare chest), shorts,
// bare feet, a sunhat where the plan gives a colour
function swimDef(e, kind, id = '') {
  const v = DRESS[id] ?? {};
  return {
    x: e.x, z: e.z, kind, sex: e.sex, skin: e.skin,
    top: { kind: 'tshirt', color: e.bare ? e.skin : e.top },
    bottom: { kind: 'shorts', color: e.bottom },
    shoes: e.skin,
    hat: e.hat ? { kind: 'sunhat', color: e.hat } : (v.hat ?? null),
    glasses: !!v.glasses,
    ...(v.hairStyle ? { hairStyle: v.hairStyle } : {}),
  };
}

export function createSeasideFolk({ people, lodNear, reducedMotion = false, rung = 0 } = /** @type {any} */ ({})) {
  if (typeof people !== 'function') return NO_FOLK;
  const maxRank = RANK_FOR_RUNG(rung);
  const group = withLocalUuids('seaside-folk-group', () => new THREE.Group());
  group.name = 'seasideFolk';
  const figures = [];
  const crowd = withLocalUuids('seaside-folk-crowd', () => people({ reducedMotion, lodNear }));

  // one person at the spot: the crowd's, the unwanted half of a child's pair freed at once
  function person(def, kind) {
    const spot = crowd.buildSpot(def);
    const keep = kind === 'child' ? spot.people[1] : spot.people[0];
    for (const p of spot.people) {
      if (p === keep) continue;
      crowd.people.splice(crowd.people.indexOf(p), 1);
      p.dispose();
    }
    return keep;
  }
  function add(id, role, def, kind, at, yaw, rank) {
    if (rank > maxRank) return null;
    return withLocalUuids(`seaside-folk:${id}`, () => {
      const p = person(def, kind);
      const g = new THREE.Group();
      g.name = `seasideFolk:${id}`;
      p.figure.rotation.y = Math.PI; // the crowd's figure faces -z; the group's front is +z
      g.add(p.figure);
      g.position.set(at.x, footY(at.x, at.z), at.z);
      g.rotation.y = yaw;
      g.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; m.userData.noCast = true; } });
      p.setDetail('far');
      group.add(g);
      // each person's own beat: spread round the circle by the golden ratio, nudged by the spot's hash,
      // so two neighbours in the list are never in step
      p.look.seed = (figures.length * 0.618034 + 0.25 * hash01(at.x, at.z, SEED_SALT)) % 1;
      /** @type {Folk} */
      const f = { id, role, group: g, person: p, x: at.x, z: at.z, seed: p.look.seed, pose: 'stand' };
      figures.push(f);
      return f;
    });
  }
  // a pose is the crowd's mode, then (where the figure has one) its own arms written over the targets
  const pose = (/** @type {Folk} */ f, /** @type {string} */ mode, /** @type {number} */ t, /** @type {number} */ dt) => {
    crowd.pose(f.person, { mode, t, reducedMotion });
    if (f.tweak) f.tweak(f, t);
    crowd.applyPose(f.person, dt);
    if (f.look && f.neck) f.neck.rotation.y = f.look(f, t);
  };
  const joint = (/** @type {import('../types/people.js').Person} */ pr, /** @type {string} */ n) => pr.skeleton.bones.findIndex((b) => b.name === n) * 3;
  // one arm's three angles on the targets: L or R, the swing forward, the swing out, the elbow
  const arm = (/** @type {import('../types/people.js').Person} */ pr, /** @type {string} */ L, /** @type {number} */ fwd, /** @type {number} */ out, /** @type {number} */ elbow) => {
    const r = pr.target.rot; const j = joint(pr, `upperArm${L}`); const sd = L === 'L' ? -1 : 1;
    r[j] = fwd; r[j + 2] = sd * out; r[joint(pr, `forearm${L}`)] = elbow;
  };
  const wave01 = (/** @type {Folk} */ f, /** @type {number} */ t, /** @type {number} */ rate) => Math.sin(t * rate + f.seed * 6.2832);

  // The arms' own lives, each on the figure's own phase (f.seed): scooping sand,
  // a book held up with a page turned now and then, a hand to the brow, and
  // the ball players' wind-up and open hands.
  const dig = (/** @type {Folk} */ f, /** @type {number} */ t) => {
    for (const L of ['L', 'R']) {
      const w = wave01(f, t + (L === 'L' ? 0 : 1.4), 2.2);
      arm(f.person, L, 0.55 + 0.12 * w, 0.3, 0.5 + 0.4 * Math.max(0, w));
    }
    f.person.target.rot[joint(f.person, 'chest')] = -0.3; // leaning over the sand
  };
  // leaning back on the towel (a positive chest turn is back), the head tipped down to the book
  const read = (/** @type {Folk} */ f, /** @type {number} */ t) => {
    const pr = f.person;
    arm(pr, 'L', 0.7, 0.1, 1.65); arm(pr, 'R', 0.7, 0.1, 1.65 + 0.25 * Math.max(0, wave01(f, t, 0.5)) ** 6);
    pr.target.rot[joint(pr, 'chest')] = 0.8; pr.target.rot[joint(pr, 'neck')] = -0.6;
  };
  const shade = (/** @type {Folk} */ f) => { arm(f.person, 'R', 1.15, -0.25, 2.25); };
  const tossOrder = /** @type {Folk[]} */ ([]);
  const toss = (/** @type {Folk} */ f, /** @type {number} */ t) => {
    const u = reducedMotion ? 0 : t / TOSS_SECONDS;
    const s = u - Math.floor(u);
    const mine = tossOrder[Math.floor(u) % 2] === f;
    f.pose = mine ? 'throw' : 'catch';
    if (mine) {
      const e = Math.min(1, s / 0.3); const k = e * e * (3 - 2 * e);
      arm(f.person, 'R', -0.45 + 2.15 * k * (1 - 0.3 * s), 0.15, 1.9 - 1.7 * k);
      arm(f.person, 'L', 0.5 + 0.5 * (1 - k), 0.25, 0.9);
    } else {
      const close = Math.max(0, (s - 0.7) / 0.3);
      arm(f.person, 'L', 1.35, 0.3 - 0.22 * close, 0.5 + 0.5 * close); arm(f.person, 'R', 1.35, 0.3 - 0.22 * close, 0.5 + 0.5 * close);
    }
  };

  // legs out in front: the rotations set on the targets, kept (f.base) and put back each frame
  // under the figure's own arms; the head turns toward the sea
  function sit(/** @type {Folk} */ f, /** @type {(f: Folk, t: number) => void} */ tweak) {
    const pr = f.person;
    crowd.pose(pr, { mode: 'stand', t: 0, reducedMotion: true });
    const r = pr.target.rot;
    for (const [side, s] of /** @type {any[][]} */ ([['L', -1], ['R', 1]])) {
      r[joint(pr, `thigh${side}`)] = 1.5; r[joint(pr, `thigh${side}`) + 2] = s * 0.12;
      r[joint(pr, `shin${side}`)] = -0.12; r[joint(pr, `foot${side}`)] = 0.05;
      r[joint(pr, `upperArm${side}`)] = 0.42; r[joint(pr, `upperArm${side}`) + 2] = s * 0.1;
      r[joint(pr, `forearm${side}`)] = 1.05;
    }
    r[joint(pr, 'chest')] = -0.06;
    f.base = { rot: r.slice(), pel: pr.target.pelvis.slice() };
    f.tweak = tweak;
    f.neck = pr.bones.neck;
    if (tweak) tweak(f, 0);
    crowd.applyPose(pr, 0);
  }
  const sitFrame = (/** @type {Folk} */ f, /** @type {number} */ t, /** @type {number} */ dt) => {
    const pr = f.person;
    if (!f.base || !f.neck) return;
    pr.target.rot.set(f.base.rot); pr.target.pelvis.set(f.base.pel);
    if (f.tweak) f.tweak(f, t);
    crowd.applyPose(pr, dt);
    f.neck.rotation.y = 0.35 * Math.sin(t * 0.35 + f.seed * 6.2832);
  };

  for (const e of SEASIDE_FOLK) {
    const f = add(e.id, e.role, swimDef(e, e.kind, e.id), e.kind, e, e.yaw, e.rank);
    if (!f) continue;
    f.pose = POSE_OF[e.id] ??(e.role === 'toss' ? 'throw' : e.role);
    if (e.role === 'sit') sit(f, e.id === 'sit-b' ? read : dig);
    else if (e.role === 'kneel') pose(f, 'kneel', 0, 0);
    else if (e.role === 'toss') { tossOrder.push(f); f.tweak = toss; pose(f, 'stand', 0, 0); }
    else {
      if (e.id === 'edge-stand') { f.tweak = shade; f.neck = f.person.bones.neck; f.look = (/** @type {Folk} */ g, /** @type {number} */ t) => 0.3 * Math.sin(t * 0.3 + g.seed * 6.2832); }
      pose(f, 'stand', 0, 0);
    }
    if (e.adultAt) {
      const a = swimDef({ ...e, x: e.adultAt.x, z: e.adultAt.z, top: e.adultTop, bottom: e.adultBottom, skin: e.adultSkin, sex: 'f', bare: false, hat: 0xe8d8a8 }, 'adult', `${e.id}-adult`);
      const toward = Math.atan2(e.x - e.adultAt.x, e.z - e.adultAt.z);
      const af = add(`${e.id}-adult`, 'stand', a, 'adult', e.adultAt, toward, 2);
      if (af) pose(af, 'stand', 0, 0);
    }
  }

  // the two vendors, each behind the counter, facing the boardwalk
  for (const v of SEASIDE_VENDORS) {
    const def = {
      x: v.vendorAt.x, z: v.vendorAt.z, kind: 'adult', sex: v.sex, skin: v.skin,
      top: { kind: 'tshirt', color: v.top }, bottom: { kind: 'trousers', color: v.bottom },
      hat: { kind: v.sex === 'm' ? 'cap' : 'sunhat', color: v.hat }, glasses: false,
    };
    const f = add(`${v.id}-vendor`, 'vendor', def, 'adult', v.vendorAt, v.yaw ?? SEA_YAW, v.rank);
    if (f) pose(f, 'stand', 0, 0);
  }

  // the ball: one mesh, six stripes, thrown from one to the other
  const tossers = figures.filter((f) => f.role === 'toss');
  let ball = /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.Material> | null} */ (null);
  if (tossers.length === 2) {
    ball = withLocalUuids('seaside-folk-ball', () => {
      const geo = part(new THREE.SphereGeometry(BALL_R, 12, 6), 0xffffff, (cx, cz) => BALL_COLOURS[Math.floor(((Math.atan2(cz, cx) / (Math.PI * 2)) + 1) % 1 * 6) % 6]);
      const m = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true }));
      m.name = 'seasideBall';
      m.userData.noCast = true;
      return m;
    });
    group.add(ball);
  }
  const hands = (f) => f.person.look.height * 0.62;
  function placeBall(t) {
    const [a, b] = tossers;
    const u = reducedMotion ? 0 : t / TOSS_SECONDS;
    const k = Math.floor(u); const s = u - k;
    const from = k % 2 === 0 ? a : b; const to = from === a ? b : a;
    const e = s * s * (3 - 2 * s);
    const arc = reducedMotion ? 0 : 4 * s * (1 - s) * 1.1;
    /** @type {NonNullable<typeof ball>} */ (ball).position.set(from.x + (to.x - from.x) * e, footY(from.x, from.z) + hands(from) + (hands(to) - hands(from)) * e + arc, from.z + (to.z - from.z) * e);
    /** @type {NonNullable<typeof ball>} */ (ball).rotation.set(0.3, reducedMotion ? 0 : t * 1.5, 0.2);
  }
  if (ball) placeBall(0);

  function update(dt, t, cat) {
    const n = typeof lodNear === 'function' ? lodNear() : 12;
    const near = Number.isFinite(n) ? n : 12;
    for (const f of figures) {
      const d = Math.hypot(cat.x - f.x, cat.z - f.z);
      const p = f.person;
      if (d >= near + HYSTERESIS) { if (p.detail !== 'far') p.setDetail('far'); } else if (d <= near - HYSTERESIS) { if (p.detail !== 'near') p.setDetail('near'); }
      if (d > FAR_POSE || reducedMotion) continue;
      if (f.role === 'stand' || f.role === 'wade' || f.role === 'toss') pose(f, 'stand', t, dt);
      else if (f.role === 'vendor') pose(f, d < WAVE_NEAR ? 'wave' : 'stand', t, dt);
      else if (f.role === 'sit' && f.base) sitFrame(f, t, dt);
    }
    if (ball) placeBall(t);
  }

  return {
    group, figures, ball, update,
    // PLACE JOBS: a bather the job stands in for is out of sight (by plan id) while it has its own, and back when told so
    hide(id, on = true) { const f = figures.find((q) => q.id === id); if (f) f.group.visible = !on; },
    dispose() {
      group.removeFromParent();
      if (ball) { ball.geometry.dispose(); ball.material.dispose(); }
      crowd.dispose();
      figures.length = 0;
    },
  };
}
