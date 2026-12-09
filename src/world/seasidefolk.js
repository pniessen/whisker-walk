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
//   sit-dig        legs apart on the towel, leaning well forward over a small sand hole, one hand
//                  scooping in it (her own beat), the other hand on the sand, a mound beside the hole
//   lie-read       knees up on the towel, leaning back a little, a small open book held in both
//                  hands at chest height, the head tipped to it (only the head moves, a little)
//   shade-eyes     stand; one hand to the brow, the head slowly turning to the sea
//   throw / catch  the ball players: the thrower winds up and lets go as the ball leaves,
//                  the catcher holds both hands open and closes them as it arrives
//   Every person's idle runs on her own phase (look.seed, from hash01 and her place in the
//   list), so no two neighbours move in step; nothing moves under reduced motion.
//   vendor         stand; waves (the people's wave) while her cat is within
//                  WAVE_NEAR m, and otherwise stands. Nobody ever steps toward
//                  her cat, turns to follow it or blocks it (the stands are
//                  the only solid things, seasideplan.js).
// The book, and the digger's hole and mound, are ONE extra mesh for the whole beach (vertex-coloured,
// one material, placed from the posed hands once): one draw call in all, none per person.
// Each figure is near or far detail by her cat's distance (the walk's rung's
// near distance, hysteresis 1 m, as marketkeeper.js does); one further than
// FAR_POSE metres is not posed that frame. Everything is made inside
// withLocalUuids on the spot's own key, so making them draws nothing from
// Math.random; no clock is read.
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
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

// the reader's two arms (both hands up to the book) and the digger's scooping arm, as arm() takes them
const READ_ARM = Object.freeze({ fwd: 0.5, out: 0.12, elbow: 1.45 });
const DIG_R = Object.freeze({ fwd: 1.4, out: 0.15, elbow: 0.05 });
// how the two sitters' legs lie, over the plain sit: the reader's knees up, the digger's legs apart
const KNEES_UP = Object.freeze({ thigh: 1.95, spread: 0.12, shin: -1.7, foot: 0.3 });
const LEGS_APART = Object.freeze({ thigh: 1.5, spread: 0.5, shin: -0.12, foot: 0.05 });
const SAND = 0xe8d3a0; const SAND_WET = 0x7a5f3a;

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

// A small open book (two page halves on their covers, opening toward the reader) held with its
// middle at `at`, its face toward `eyes`, `span` wide: one geometry, in the beach's own frame.
function bookGeometry(/** @type {THREE.Vector3} */ at, /** @type {THREE.Vector3} */ eyes, /** @type {number} */ span) {
  const z = eyes.clone().sub(at).normalize();
  const x = new THREE.Vector3(0, 1, 0).cross(z).normalize();
  const y = z.clone().cross(x);
  const h = span * 0.8; const open = 0.3;
  const halves = /** @type {THREE.BufferGeometry[]} */ ([]);
  for (const s of [-1, 1]) {
    const hinge = (/** @type {THREE.BufferGeometry} */ g) => { g.translate(s * span / 4, 0, 0); g.rotateY(-s * open); return g; };
    halves.push(hinge(part(new THREE.BoxGeometry(span / 2 + 0.012, h + 0.012, 0.012).translate(0, 0, -0.016), 0x2f8f9d)));
    halves.push(hinge(part(new THREE.BoxGeometry(span / 2, h, 0.022).translate(0, 0, -0.004), 0xf4efe4)));
  }
  const geo = mergeGeometries(halves, false);
  for (const g of halves) g.dispose();
  geo.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(at));
  return geo;
}

// A shallow hole (a dark floor in a ring of heaped sand) at `at` on the sand, and a small mound of sand
// `side` metres along `dir` from it, the heap the digger has made.
function digGeometry(/** @type {THREE.Vector3} */ at, /** @type {number} */ ground, /** @type {THREE.Vector3} */ dir, /** @type {number} */ side) {
  const parts = /** @type {THREE.BufferGeometry[]} */ ([]);
  const floor = part(new THREE.CircleGeometry(0.15, 10).rotateX(-Math.PI / 2).translate(at.x, ground + 0.012, at.z), SAND_WET);
  const rim = part(new THREE.TorusGeometry(0.17, 0.035, 5, 12).rotateX(Math.PI / 2).scale(1, 0.7, 1).translate(at.x, ground + 0.012, at.z), SAND);
  const mound = part(new THREE.SphereGeometry(0.2, 9, 5).scale(1, 0.55, 1).translate(at.x + dir.x * side, ground + 0.01, at.z + dir.z * side), SAND);
  parts.push(floor, rim, mound);
  const geo = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return geo;
}

export function createSeasideFolk({ people, lodNear, reducedMotion = false, rung = 0 } = /** @type {any} */ ({})) {
  if (typeof people !== 'function') return NO_FOLK;
  const maxRank = RANK_FOR_RUNG(rung);
  const group = withLocalUuids('seaside-folk-group', () => new THREE.Group());
  group.name = 'seasideFolk';
  const figures = /** @type {Folk[]} */ ([]);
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
  // lift 0..1: 0 is the scooping hand at the bottom of the hole, 1 is a scoop lifted out of it
  const scoop = (/** @type {Folk} */ f, /** @type {number} */ lift) => {
    arm(f.person, 'R', DIG_R.fwd - 0.2 * lift, DIG_R.out, DIG_R.elbow + 0.3 * lift);
    arm(f.person, 'L', 0.85, 0.3, 0.45); // the other hand on the sand
    f.person.target.rot[joint(f.person, 'chest')] = -0.9; // well forward over the hole
    f.person.target.rot[joint(f.person, 'neck')] = 0.3;
  };
  const dig = (/** @type {Folk} */ f, /** @type {number} */ t) => scoop(f, 0.5 + 0.5 * wave01(f, t, 2.2));
  // knees up, leaning back a little (a positive chest turn is back), both hands holding the book, the head tipped to it
  const read = (/** @type {Folk} */ f) => {
    const pr = f.person;
    arm(pr, 'L', READ_ARM.fwd, READ_ARM.out, READ_ARM.elbow); arm(pr, 'R', READ_ARM.fwd, READ_ARM.out, READ_ARM.elbow);
    pr.target.rot[joint(pr, 'chest')] = 0.2; pr.target.rot[joint(pr, 'neck')] = -0.45;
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
  function sit(/** @type {Folk} */ f, /** @type {(f: Folk, t: number) => void} */ tweak, legs = { thigh: 1.5, spread: 0.12, shin: -0.12, foot: 0.05 }) {
    const pr = f.person;
    crowd.pose(pr, { mode: 'stand', t: 0, reducedMotion: true });
    const r = pr.target.rot;
    for (const [side, s] of /** @type {any[][]} */ ([['L', -1], ['R', 1]])) {
      r[joint(pr, `thigh${side}`)] = legs.thigh; r[joint(pr, `thigh${side}`) + 2] = s * legs.spread;
      r[joint(pr, `shin${side}`)] = legs.shin; r[joint(pr, `foot${side}`)] = legs.foot;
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
    f.neck.rotation.y = (f.pose === 'lie-read' ? 0.08 : 0.35) * Math.sin(t * 0.35 + f.seed * 6.2832); // the reader's eyes stay on the page
  };

  for (const e of SEASIDE_FOLK) {
    const f = add(e.id, e.role, swimDef(e, e.kind, e.id), e.kind, e, e.yaw, e.rank);
    if (!f) continue;
    f.pose = POSE_OF[e.id] ??(e.role === 'toss' ? 'throw' : e.role);
    if (e.role === 'sit') sit(f, e.id === 'sit-b' ? read : dig, e.id === 'sit-b' ? KNEES_UP : LEGS_APART);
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

  // the book and the sand hole: placed once from the posed hands (the sitters are still but for the head and
  // the scooping hand), in one mesh with one material
  /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.Material> | null} */
  let props = null;
  {
    const digger = figures.find((f) => f.id === 'sit-a');
    if (digger) { scoop(digger, 0); crowd.applyPose(digger.person, 0); } // the hole goes where the hand is at its lowest
    group.updateMatrixWorld(true);
    const at =(/** @type {Folk} */ f, /** @type {string} */ bone) => f.person.bones[/** @type {import('../types/people.js').JointName} */ (bone)].getWorldPosition(new THREE.Vector3());
    const reader = figures.find((f) => f.id === 'sit-b');
    const geos = /** @type {THREE.BufferGeometry[]} */ ([]);
    if (reader) {
      const l = at(reader, 'handL'); const r = at(reader, 'handR');
      const mid = l.clone().add(r).multiplyScalar(0.5);
      geos.push(withLocalUuids('seaside-folk:book', () => bookGeometry(mid.add(new THREE.Vector3(0, 0.05, 0)), at(reader, 'head'), l.distanceTo(r) + 0.06)));
    }
    if (digger) {
      const h = at(digger, 'handR');
      const out = h.clone().sub(at(digger, 'pelvis')).setY(0).normalize(); // the heap lies beyond the hole, away from her
      geos.push(withLocalUuids('seaside-folk:hole', () => digGeometry(h, footY(h.x, h.z), out, 0.36)));
    }
    if (geos.length) {
      props = withLocalUuids('seaside-folk-props', () => {
        const geo = mergeGeometries(geos, false);
        for (const g of geos) g.dispose();
        const m = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true }));
        m.name = 'seasideFolkProps';
        m.userData.noCast = true;
        return m;
      });
      group.add(props);
    }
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
      if (props) { props.geometry.dispose(); props.material.dispose(); }
      crowd.dispose();
      figures.length = 0;
    },
  };
}
