// =============================================================================
// PLACE JOBS, THE GREENHOUSE: ACTORS, STEP EFFECT AND THE FINISH SCENE (lazy jobs chunk only). registerGreenhouseActs() is called once, from greenhouse.js.
// THE GARDENER (type 'green-gardener'): the world's own gardener (world/greenhousegardener.js draws her in dots) is DRIVEN, not copied: this actor is an empty marker whose update writes
// areaData.jobFlags.gardener = { on, x, z, fx, fz, walking, hat, arm, ax, az, wave }; she is hatless, walks out toward the shed with her arm up at the roof (stopping to look back when the cat falls
// behind), later waits in the court and waves. No second figure. THE BIRD (type 'green-bird'): one of the world's five birds (the critter list) is taken (critters.js skips it while it is held),
// made bigger, given wings that beat, and sits in the straw hat on the shed roof; it flutters hat in claws from perch to perch to the fern island and lets the hat fall. No bird in the world
// (a bare scene): a bird of the job's own stands in. No text anywhere. Reduced motion: no bob, no beat, the bird hops by perch with a still wing.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { buildItemMesh } from '../itemmeshes.js';
import { THREE, buildCritter, litMaterial } from '../tools.js';
import { bake, boxTris, freeProp } from './docksprops.js';
import { twinkle } from '../../cuemarks.js';
import { burst } from '../../cuesigns.js';
import {
  ROOF, GARDENER_FROM, GARDENER_WAIT, GARDENER_END, GARDENER_DOOR, GARDENER_VIA, GARDENER_BACK, HALL_POINT, GARDENER_SPEED, LEAD_FAR, LEAD_NEAR, BIRD_PATH, BIRD_SCALE, HAT_SCALE, HAT_AT, LAND_VIEW, heightAt,
} from './greenhousedata.js';
/** @typedef {import('../../types/jobs.js').PlacedActor} PlacedActor */
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').WalkTarget} WalkTarget */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').JobNode} JobNode */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */

const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const yawTo = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => Math.atan2(tx - x, tz - z) + Math.PI; // the bird and cat models face -z
const dist2 = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const castOf = (/** @type {JobKit} */ k, /** @type {string} */ who) => k.cast?.actors?.get(who) ?? null;
const unlit = (/** @type {import('three').Object3D} */ root) => root.traverse((/** @type {JobNode} */ o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
const TURN = 8;

// ---- the gardener ------------------------------------------------------------------------------------------------------
// walkTo(to, speed): to may carry { lead: true } (she waits, looking at the cat, when it falls LEAD_FAR behind and goes on when it is within LEAD_NEAR) and { point: {x, y, z} } (her arm is up toward it).
// faceTo(p): turn toward p, arm up when p has a height above 1 (pointing at something high). call(): wave the arm for a moment. setHat(on). placeAt(p).
function makeGardener(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => (actorCtx?.groundY ? actorCtx.groundY(x, z) : 0);
  const own = { on: false, x: 0, z: 0, fx: 0, fz: -1, walking: false, hat: false, arm: 0, ax: 0, az: -1, wave: false }; // (a walk with no greenhouse flags: nothing to drive)
  const flags = () => k?.session?.areaData?.jobFlags?.gardener ?? own;
  const root = new THREE.Group();
  root.name = 'green-gardener';
  root.userData.noMerge = true;
  const at = opts.at ?? GARDENER_FROM;
  root.position.set(at.x, gy(at.x, at.z), at.z);
  const reduced = !!actorCtx?.reducedMotion;
  const s = { queue: /** @type {{ x: number, z: number }[]} */ ([]), final: /** @type {{ x: number, z: number } | null} */ (null), dest: /** @type {{ x: number, z: number } | null} */ (null), speed: GARDENER_SPEED, lead: false, paused: false, point: /** @type {{ x: number, y: number, z: number } | null} */ (null), face: { x: 0, z: -1 }, arm: 0, waveT: 0, walking: false, hat: false, t: 0, disposed: false };
  const catAt = () => k?.session?.cat?.position ?? null;
  const turn = (/** @type {number} */ x, /** @type {number} */ z) => { const l = Math.hypot(x, z); if (l > 1e-6) s.face = { x: x / l, z: z / l }; };
  const actor = {
    group: root, voice: 'call', type: 'gardener',
    get walking() { return s.walking; },
    get arm() { return s.arm; },
    get hat() { return s.hat; },
    lookAt(/** @type {JobPoint} */ p) { if (p) turn(p.x - root.position.x, p.z - root.position.z); },
    faceTo(/** @type {JobPoint} */ p) { if (!p) return; turn(p.x - root.position.x, p.z - root.position.z); if (Number.isFinite(p.y) && /** @type {NonNullable<typeof p.y>} */ (p.y) > 1) s.point = { x: p.x, y: /** @type {number} */ (p.y), z: p.z }; },
    walkTo(/** @type {WalkTarget} */ p, speed = GARDENER_SPEED) { s.queue = (p.via ?? []).map((/** @type {XZ} */ v) => ({ x: v.x, z: v.z })); s.dest = s.queue.shift() ?? { x: p.x, z: p.z }; s.final = { x: p.x, z: p.z }; s.speed = speed; s.lead = !!p.lead; s.paused = false; s.point = /** @type {typeof s.point} */ (p.point ?? null); },
    sit() { s.dest = null; },
    call() { s.waveT = 1.3; },
    act(/** @type {string} */ a) { if (a === 'call' || a === 'hop' || a === 'shoo') actor.call(); },
    setHat(/** @type {boolean} */ on) { s.hat = !!on; },
    placeAt(/** @type {JobPoint} */ p) { root.position.set(p.x, gy(p.x, p.z), p.z); s.dest = null; s.walking = false; s.point = null; },
    update(/** @type {number} */ dt) {
      if (s.disposed) return;
      s.t += dt;
      const f = flags(), p = root.position, cat = catAt();
      s.waveT = Math.max(0, s.waveT - dt);
      s.walking = false;
      if (s.dest) {
        const d = Math.hypot(s.dest.x - p.x, s.dest.z - p.z), dc = cat ? dist2(cat, p) : 0;
        if (s.lead && cat) { if (!s.paused && dc > LEAD_FAR) s.paused = true; else if (s.paused && dc < LEAD_NEAR) s.paused = false; }
        if (s.paused) turn(cat.x - p.x, cat.z - p.z); // she waits and looks back
        else {
          const most = s.speed * dt;
          if (d <= most || d < 1e-6) { p.x = s.dest.x; p.z = s.dest.z; s.dest = s.queue.shift() ?? (s.dest === s.final ? null : s.final); } else { p.x += ((s.dest.x - p.x) / d) * most; p.z += ((s.dest.z - p.z) / d) * most; s.walking = true; turn(s.dest.x - p.x, s.dest.z - p.z); }
        }
      }
      // her arm: up toward what she points at (the roof, the hall), or waving toward the cat; down otherwise (and while she waits for the cat, to look back)
      const pointing = !!s.point; // (still pointing while she waits: the arm is the cue)
      const goal = pointing || s.waveT > 0 ? 1 : 0;
      s.arm += (goal - s.arm) * (reduced ? 1 : Math.min(1, 8 * dt));
      const tgt = pointing ? s.point : cat ?? { x: p.x + s.face.x, z: p.z + s.face.z };
      f.on = true; f.x = p.x; f.z = p.z; f.fx = s.face.x; f.fz = s.face.z; f.walking = s.walking && !reduced; f.hat = s.hat; f.arm = s.arm; f.ax = /** @type {NonNullable<typeof tgt>} */ (tgt).x; f.az = /** @type {NonNullable<typeof tgt>} */ (tgt).z; f.wave = s.waveT > 0 && !pointing && !reduced;
    },
    dispose() { if (s.disposed) return; s.disposed = true; const f = flags(); f.on = false; f.arm = 0; f.hat = false; f.walking = false; f.wave = false; },
  };
  return actor;
}

// ---- the bird ----------------------------------------------------------------------------------------------------------
const WING = 0x6a4a30;
function wingMesh(/** @type {number} */ side) { // a flat wing hinged on the body's side; the pivot is its inner edge
  const m = new THREE.Mesh(bake([{ tris: boxTris(0.16, 0.012, 0.1), color: WING, at: [side * 0.08, 0, 0] }]), litMaterial(0xffffff, { vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
  m.castShadow = false; m.userData.noCast = true;
  const pivot = new THREE.Group();
  pivot.position.fromArray([side * 0.07, 0.15, 0.02]); // (in the bird's own frame: its back)
  pivot.add(m);
  return pivot;
}
const worldBird = (/** @type {JobKit} */ k, /** @type {import('../../types/jobs.js').XZ} */ near) => {
  const list = k?.session?.critters?.list;
  if (!Array.isArray(list)) return null;
  const free = list.filter((e) => e?.type === 'bird' && e.group && !e.hidden && !e.group.userData?.jobHeld);
  free.sort((a, b) => dist2(/** @type {NonNullable<typeof a.group>} */ (a.group).position, near) - dist2(/** @type {NonNullable<typeof b.group>} */ (b.group).position, near));
  return free[0] ?? null;
};
// THE FLIGHT (step 3, carry(true)): the hat turns bright straw, half again as big, hangs in the bird's claws while it flies (it sits in it at a perch) and carries the shared Twinkle
// (cuemarks.js). dropHat(p) then lets it fall to p in an arc, a small burst where it lands; reduced motion: it is simply there, no burst. `landed` says when it is down.
const STRAW = new Map([[0xe6c46a, 0xffd23a], [0xf0d27a, 0xffe066]]), CLAW_HAT = 1.5, CLAWS = 0.28, FALL = 0.9, LIFT = 0.7;
function brighten(/** @type {import('three').Object3D} */ hat) {
  hat.traverse((o) => { const m = /** @type {{ material?: { color?: import('three').Color, emissive?: import('three').Color } }} */ (o).material, to = m?.color && STRAW.get(m.color.getHex()); if (to && m?.color) { m.color.setHex(to); m.emissive?.setHex(0x5a3c00); } });
}
// opts: { at, yaw, hat (it sits in the hat), scale }. walkTo(p, speed) flies; the bird's height follows the perches (data heightAt); call() chirps with a hop; carry(); dropHat(p); flyAway(); placeAt(p).
function makeBird(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const at = opts.at ?? BIRD_PATH[0];
  const entry = worldBird(k, at);
  const scale = opts.scale ?? BIRD_SCALE;
  let group, was = /** @type {{ x: number, y: number, z: number, ry: number, s: number, visible: boolean, held: unknown } | null} */ (null);
  if (entry) {
    group = /** @type {import('three').Object3D} */ (entry.group);
    was = { x: group.position.x, y: group.position.y, z: group.position.z, ry: group.rotation.y, s: group.scale.x, visible: group.visible, held: group.userData.jobHeld };
    entry.hidden = true; // the world's critter code leaves it alone while the job has it (critters.js: `if (c.hidden) continue`)
    group.userData.jobHeld = true;
    group.visible = true;
  } else {
    group = buildCritter('bird', { x: at.x, z: at.z });
    group.name = 'critter-bird';
    actorCtx?.scene?.add(group);
  }
  group.userData.noMerge = true;
  group.scale.setScalar(scale);
  group.position.set(at.x, at.y ?? heightAt(at.x, at.z), at.z);
  group.rotation.y = opts.yaw ?? 0;
  const wings = [wingMesh(-1), wingMesh(1)];
  for (const w of wings) group.add(w);
  const reduced = !!actorCtx?.reducedMotion;
  let hat = /** @type {import('three').Object3D | null} */ (null);
  if (opts.hat !== false) {
    hat = buildItemMesh('hat');
    /** @type {NonNullable<typeof hat>} */ (hat).scale.multiplyScalar(HAT_SCALE);
    unlit(/** @type {import('three').Object3D} */ (hat));
    /** @type {NonNullable<typeof hat>} */ (hat).userData.noMerge = true;
    actorCtx?.scene?.add(/** @type {import('three').Object3D} */ (hat));
  }
  const p = group.position;
  let dest = /** @type {{ x: number, z: number } | null} */ (null), speed = 2, yawGoal = /** @type {number | null} */ (null), t = 0, callT = 0, moving = false, away = false, disposed = false, lookP = /** @type {{ x: number, z: number } | null} */ (null);
  let carrying = false, hang = 0.02, landed = false, star = /** @type {ReturnType<typeof twinkle> | null} */ (null), pop = /** @type {ReturnType<typeof burst> | null} */ (null);
  let fall = /** @type {{ a: { x: number, y: number, z: number }, b: { x: number, y: number, z: number }, s0: number, s1: number, t: number } | null} */ (null);
  const place = () => {
    if (!hat || fall) return; // (a falling hat is placed by its fall)
    hat.position.set(p.x, p.y - hang, p.z); hat.rotation.y = group.rotation.y;
    star?.move({ x: p.x, y: p.y - 0.25, z: p.z }); // (the star sits just over the bird: the sprite is drawn 0.9 m above the point it is given)
  };
  const falling = (/** @type {number} */ dt) => {
    if (!fall || !hat) return;
    fall.t += dt;
    const u = Math.min(1, fall.t / FALL), { a, b } = fall;
    hat.position.set(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u + LIFT * Math.sin(Math.PI * u), a.z + (b.z - a.z) * u);
    hat.rotation.y += 5 * dt; hat.rotation.z = 0.5 * Math.sin(Math.PI * u); hat.scale.setScalar(fall.s0 + (fall.s1 - fall.s0) * u);
    if (u < 1) return;
    freeProp(hat); hat = null; fall = null; landed = true; // the job's own hat lies there now (the carry step's item)
    pop = burst(b, { reduced }); actorCtx?.scene?.add(pop.obj);
  };
  const actor = {
    group, voice: 'squeak', type: 'bird',
    get hasHat() { return !!hat; },
    get moving() { return moving; },
    get landed() { return landed; },
    carry() {
      if (!hat || carrying) return;
      carrying = true;
      brighten(hat); hat.scale.multiplyScalar(CLAW_HAT); hat.name = 'green-hat-claws';
      star = twinkle(p, { reduced, job: true }); actorCtx?.scene?.add(star.obj);
      place();
    },
    lookAt(/** @type {JobPoint} */ q) { if (q) { lookP = { x: q.x, z: q.z }; yawGoal = yawTo(p.x, p.z, q.x, q.z); if (reduced) { group.rotation.y = yawGoal; yawGoal = null; } } },
    faceTo(/** @type {JobPoint} */ q) { actor.lookAt(q); },
    walkTo(/** @type {WalkTarget} */ q, s = 2) { dest = { x: q.x, z: q.z }; speed = s; },
    sit() { dest = null; },
    call() { callT = 0.8; },
    act(/** @type {string} */ a) { if (a === 'hop' || a === 'call' || a === 'shoo') actor.call(); },
    placeAt(/** @type {JobPoint} */ q) { p.x = q.x; p.z = q.z; p.y = heightAt(q.x, q.z); dest = null; place(); },
    dropHat(q = HAT_AT) { // -> whether it falls (a carried hat, motion on); otherwise it is simply gone and the carry step's hat lies at q
      star?.dispose(); star = null;
      if (hat && carrying && !reduced) { fall = { a: hat.position.clone(), b: { x: q.x, y: (actorCtx?.groundY ? actorCtx.groundY(q.x, q.z) : 0) + 0.05, z: q.z }, s0: hat.scale.x, s1: hat.scale.x / (HAT_SCALE * CLAW_HAT), t: 0 }; return true; }
      if (hat) { freeProp(hat); hat = null; }
      landed = true;
      return false;
    },
    flyAway(/** @type {JobPoint} */ to) { away = true; dest = { x: to.x, z: to.z }; speed = 5; },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      callT = Math.max(0, callT - dt);
      moving = false;
      if (dest) {
        const d = Math.hypot(dest.x - p.x, dest.z - p.z), most = speed * dt;
        if (d <= most || d < 1e-6) { p.x = dest.x; p.z = dest.z; dest = null; } else { p.x += ((dest.x - p.x) / d) * most; p.z += ((dest.z - p.z) / d) * most; moving = true; yawGoal = yawTo(p.x, p.z, dest.x, dest.z); }
      }
      if (yawGoal !== null) { const dy = wrap(yawGoal - group.rotation.y), most = TURN * dt; group.rotation.y += Math.abs(dy) <= most ? dy : Math.sign(dy) * most; if (Math.abs(dy) <= most) yawGoal = null; }
      const base = away ? p.y + 3 * dt : heightAt(p.x, p.z) + (hat && !moving ? 0.1 : 0); // sat in the hat, it is a little up in the crown
      const flutter = !reduced && moving ? 0.08 * Math.abs(Math.sin(t * 22)) : 0;
      const hop = !reduced && callT > 0 ? 0.12 * Math.sin((1 - callT / 0.8) * Math.PI) : 0;
      p.y += (base + flutter + hop - p.y) * Math.min(1, 12 * dt);
      const beat = moving || away ? (reduced ? 0.7 : 0.9 * Math.sin(t * 34)) : (!reduced && callT > 0 ? 0.5 * Math.sin(t * 40) : 0.1);
      wings[0].rotation.z = beat; wings[1].rotation.z = -beat; // (a rest: folded a little)
      const hangTo = carrying && moving ? CLAWS : 0.02; // in its claws on the wing; sat in it at a perch
      hang = reduced ? hangTo : hang + (hangTo - hang) * Math.min(1, 10 * dt);
      place();
      falling(dt);
      star?.update(dt);
      if (pop && !pop.update(dt)) { pop.dispose(); pop = null; }
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const w of wings) { w.parent?.remove(w); freeProp(w); }
      if (hat) { freeProp(hat); hat = null; }
      star?.dispose(); star = null; pop?.dispose(); pop = null; fall = null;
      if (entry) {
        group.position.set(/** @type {NonNullable<typeof was>} */ (was).x, /** @type {NonNullable<typeof was>} */ (was).y, /** @type {NonNullable<typeof was>} */ (was).z); group.rotation.y = /** @type {NonNullable<typeof was>} */ (was).ry; group.scale.setScalar(/** @type {NonNullable<typeof was>} */ (was).s); group.visible = /** @type {NonNullable<typeof was>} */ (was).visible;
        if (/** @type {NonNullable<typeof was>} */ (was).held === undefined) delete group.userData.jobHeld; else group.userData.jobHeld = /** @type {NonNullable<typeof was>} */ (was).held;
        entry.hidden = false;
      } else freeProp(group);
      void lookP;
    },
  };
  place();
  return actor;
}

// ---- the choreography, step by step (the step effect 'green-moves') -----------------------------------------------------
// 0: the gardener walks out toward the shed with her arm up at the roof, waiting for the cat; the bird chirps in the hat on the roof.
// 1: the climb: the bird chirps and looks down at the cat.   2: the mover flies the bird (the follow mover drives it); the gardener walks to the hall's south door and points at it.
// 3: the bird has let the hat fall by the fern island; the gardener waits at the Palm House's south door, in view, waving; once the hat is in the cat's mouth she leads the way back to the court. A resumed walk starts at any step: everything is put where that step needs it.
const CHIRP_EVERY = 3.2, WAVE_EVERY = 3;
function enterMoves(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
  const g = castOf(k, 'gardener'), b = castOf(k, 'bird');
  const f = { k, h, g, b, chirp: 0, wave: h.i === 3 ? 0.2 : 1.5, every: 0, falling: false, item: /** @type {{ mesh?: import('three').Object3D, coming?: boolean } | null | undefined} */ (null) };
  const i = h.i;
  const settle = (/** @type {import('../../types/jobs.js').PlacedActor | null} */ a, /** @type {JobPoint} */ q) => { if (a && dist2(a.group.position, q) > 3) a.placeAt(q); }; // (a resumed walk starts a step with everyone elsewhere: put them there; in a normal run they are there already)
  if (i === 0) g?.walkTo({ ...GARDENER_WAIT, lead: true, point: ROOF }, GARDENER_SPEED);
  if (i === 1) { settle(g, GARDENER_WAIT); g?.faceTo(ROOF); }
  if (i === 2) { settle(g, GARDENER_WAIT); g?.walkTo({ x: GARDENER_DOOR.x, z: GARDENER_DOOR.z, via: GARDENER_VIA, point: HALL_POINT }, GARDENER_SPEED); b?.carry?.(); }
  if (i === 3) {
    const flew = !!b?.hasHat;
    settle(g, GARDENER_DOOR); g?.placeAt(g.group.position); settle(b, BIRD_PATH[BIRD_PATH.length - 1]); f.falling = !!b?.dropHat(HAT_AT); b?.lookAt(GARDENER_END);
    if (flew) landLook(k);
  }
  return f;
}
/** @typedef {ReturnType<typeof enterMoves> & { led?: boolean }} MovesState */
// The flight is over: a short look (the job's glance, skipped by any key; never in a co-walk or on a resumed walk) at the hat landing by the island with the gardener waving in the
// south door, where it goes next; then back to her own view. Reduced motion: that view, still.
function landLook(/** @type {JobKit} */ k) {
  const cam = k.camera;
  if (!cam || !k.glance) return;
  if (k.reduced) { k.glance([LAND_VIEW]); return; }
  const d = cam.getWorldDirection ? cam.getWorldDirection(new THREE.Vector3()) : { x: 0, y: 0, z: -1 };
  k.glance([LAND_VIEW, LAND_VIEW, LAND_VIEW, { x: cam.position.x, y: cam.position.y, z: cam.position.z, lookX: cam.position.x + d.x * 8, lookY: cam.position.y + d.y * 8, lookZ: cam.position.z + d.z * 8 }]);
}
function updateMoves(/** @type {MovesState} */ f, /** @type {number} */ dt) {
  const { k, h, g, b } = f;
  f.chirp -= dt; f.wave -= dt; f.every -= dt;
  if (h.i <= 1 && b && f.chirp <= 0) { b.call(); f.chirp = CHIRP_EVERY; }
  if (h.i <= 1 && b) b.lookAt(k.session.cat.position);
  if (h.i === 3 && g && !f.led && k.session?.carry?.mouth?.held?.id === h.itemId) { f.led = true; g.walkTo({ x: GARDENER_END.x, z: GARDENER_END.z, via: GARDENER_BACK, lead: true }, GARDENER_SPEED); } // the hat is in her mouth: she walks back to the court ahead of the cat, waiting when it falls behind
  if (h.i === 3 && f.falling) { // the carry step's hat shows only once the falling one is down
    f.item ??= k.session.carry?.items?.list?.find?.((/** @type {{ id: string }} */ it) => it.id === h.itemId);
    if (f.item?.mesh && k.session.carry?.mouth?.held?.id !== h.itemId) f.item.coming = !(f.item.mesh.visible = !!b?.landed); // (coming: no cue Twinkle yet, cuejob.js)
    if (b?.landed) f.falling = false;
  }
  if (h.i === 3 && g && f.wave <= 0) { g.call(); f.wave = WAVE_EVERY; }
  if (h.i === 3 && g) g.lookAt(k.session.cat.position);
  if (h.i === 0 && b && f.every <= 0) { f.every = 0.6; k.sparkle.show(`step${h.i}`, { x: b.group.position.x, y: b.group.position.y + 0.55, z: b.group.position.z }); }
}

// ---- the finish scene ---------------------------------------------------------------------------------------------------
// The hat she carried is on the gardener's head (the dots' straw hat comes back), her arm waves, a chime, twinkles over her; the bird flaps up and away. Then she goes back to her own day, and the
// seed and watering jobs the job laid down come back. Reduced motion: a still pose (hat on, arm up).
function hatEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues, cast, sparkle } = ctx;
  const flags = session.areaData?.jobFlags;
  const g = cast?.adopt?.('gardener') ?? null, b = cast?.adopt?.('bird') ?? null;
  session.carry?.items?.take?.('green-hat'); // the hat she brought is on the gardener's head now
  g?.placeAt?.(GARDENER_END);
  g?.lookAt?.(session.cat.position);
  b?.lookAt?.(GARDENER_END);
  const here = { x: GARDENER_END.x, y: (ctx.groundY ? ctx.groundY(GARDENER_END.x, GARDENER_END.z) : 0) + 2.4, z: GARDENER_END.z };
  let t = 0, hatted = false, chimed = false, flew = false;
  const putHat = () => { hatted = true; g?.setHat?.(true); g?.call?.(); sparkle?.show?.('green-end', here); };
  if (reduced) putHat();
  let restored = false;
  const restore = () => { if (restored) return; restored = true; /** @type {{ restore?: () => void } | undefined} */ (/** @type {unknown} */ (flags))?.restore?.(); }; // the seed and watering jobs come back
  return {
    // the gardener stays in her hat, waving now and then
    stay: stayWith(ctx, { at: GARDENER_END, actors: [g, b], hold: () => { if (flags?.gardener) { flags.gardener.on = true; flags.gardener.hat = true; } }, settle: () => { sparkle?.hide?.('green-end'); restore(); }, lift: 2.4, dist: 4, height: 2 }),
    update(/** @type {number} */ dt) {
      t += dt;
      if (!hatted && t > 0.4) putHat();
      if (!chimed && t > 0.9) { chimed = true; cues?.play('chime', here, { loop: false, volume: 0.6 }); }
      if (!flew && t > 1.2) { flew = true; b?.flyAway?.({ x: ROOF.x, z: ROOF.z }); }
      g?.update?.(dt);
      b?.update?.(dt);
      return t >= (reduced ? 1.4 : 2.8);
    },
    dispose() {
      sparkle?.hide?.('green-end');
      if (flags?.gardener) { flags.gardener.on = false; flags.gardener.hat = false; flags.gardener.arm = 0; } // she goes back to her own day, with her hat
      restore();
      g?.dispose?.();
      b?.dispose?.();
    },
  };
}

let registered = false;
export function registerGreenhouseActs() {
  if (registered) return;
  registered = true;
  registerActor('green-gardener', makeGardener);
  registerActor('green-bird', makeBird);
  registerStepFx('green-moves', { enter: enterMoves, update: updateMoves, exit() {} });
  registerEnding('green-hat', hatEnding);
}
