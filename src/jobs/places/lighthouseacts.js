// =============================================================================
// PLACE JOBS, LIGHTHOUSE POINT: ACTORS, STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerLighthouseActs() is called once, from lighthouse.js.
// BISCUIT is the keeper's own cat (lighthousecats.js honours userData.jobHeld), adopted: she is brought to the cove to meet the cat, trots after her while she follows the crab, and
// leads her home up the cliff path (waiting, looking back and calling whenever the cat falls behind). The CRAB is the job's own (a red crab about half a metre wide, holding the glasses up
// in its claws): it scuttles SIDEWAYS, waves its claws when it stops, climbs the ledge, drops the glasses when she is up there and slips into the pool. The keeper is a person at the cottage
// door; in the finish she has her glasses on. No text anywhere. Reduced motion: no bob, no rock, no wave; the crab simply vanishes into the pool.
// =============================================================================
import { registerActor, registerStepFx, atGround } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { createAdoptActor, createPersonActor } from '../actors.js';
import { buildItemMesh } from '../itemmeshes.js';
import { THREE, litMaterial } from '../tools.js';
import { bake, boxTris, prismTris, freeProp } from './docksprops.js';
import {
  BISC_FROM, BISC_MEET, BISC_TAG, BISC_FAR, LEAD, BISC_LEAD_SPEED, BISC_SIT, CRAB_PATH, CRAB_SPEED, LEDGE, LEDGE_TOP, DROP, POOL_RIM, KEEPER_AT, KEEPER_FACES, DOOR,
} from './lighthousedata.js';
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

const yawTo = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => Math.atan2(tx - x, tz - z) + Math.PI; // the cat, critter and person models face -z
const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));
const dist2 = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const heldNow = (/** @type {JobKit} */ k, /** @type {string | undefined} */ id) => k.session?.carry?.mouth?.held?.id === id;
const itemOf = (/** @type {JobKit} */ k, /** @type {string | undefined} */ id) => k.session?.carry?.items?.list?.find?.((it) => it.id === id) ?? null;
const unlit = (/** @type {import('three').Object3D} */ root) => root.traverse((/** @type {JobNode} */ o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
const castOf = (/** @type {JobKit} */ k, /** @type {string} */ who) => k.cast?.actors?.get(who) ?? null;
const CRAB_SCALE = 2.8, TURN = 8, GLASS_SCALE = 0.8;

// ---- the crab's body -------------------------------------------------------------------------------------------------------
const CLAW_AT = { x: 0.14, y: 0.09, z: -0.08 }, HELD_AT = { x: 0, y: 0.3, z: -0.17 }; // in the crab's own frame (it faces -z)
const SHELL = 0xd9482e, BELLY = 0xf0a070, DARKEYE = 0x1b1b1d;
function lit(/** @type {import('../../types/jobs.js').MeshPart[]} */ parts) {
  const m = new THREE.Mesh(bake(parts), litMaterial(0xffffff, { vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
  m.castShadow = false; m.userData.noCast = true;
  return m;
}
// Faces -z, stands on y = 0: { root, claws: [right, left] pivots, glasses }
function buildCrabBody(/** @type {boolean} */ withGlasses) {
  const root = new THREE.Group();
  root.add(lit([
    { tris: prismTris(8, 0.11, 0.07), color: SHELL, at: [0, 0.07, 0], scale: [1.35, 1, 1] },
    { tris: prismTris(8, 0.09, 0.03), color: BELLY, at: [0, 0.03, 0], scale: [1.3, 1, 1] },
    ...[-1, 1].flatMap((s) => [
      { tris: boxTris(0.012, 0.06, 0.012), color: SHELL, at: [s * 0.05, 0.14, -0.08] },
      { tris: boxTris(0.02, 0.02, 0.02), color: DARKEYE, at: [s * 0.05, 0.18, -0.09] },
      ...[-0.05, 0, 0.05].map((z) => ({ tris: boxTris(0.12, 0.012, 0.014), color: SHELL, at: [s * 0.2, 0.035, z], rot: [0, 0, s * -0.45] })),
    ]),
  ]));
  const claws = [1, -1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * CLAW_AT.x, CLAW_AT.y, CLAW_AT.z);
    pivot.add(lit([
      { tris: boxTris(0.035, 0.035, 0.12), color: SHELL, at: [0, 0, -0.06] },
      { tris: boxTris(0.085, 0.05, 0.07), color: SHELL, at: [0, 0, -0.15] },
    ]));
    root.add(pivot);
    return pivot;
  });
  let glasses = /** @type {InstanceType<typeof THREE.Group> | null} */ (null);
  if (withGlasses) { // held up between the claws
    glasses = /** @type {InstanceType<typeof THREE.Group>} */ (buildItemMesh('glasses'));
    glasses.scale.setScalar(GLASS_SCALE);
    glasses.position.set(HELD_AT.x, HELD_AT.y, HELD_AT.z);
    glasses.rotation.x = 0.5;
    unlit(glasses);
    root.add(glasses);
  }
  return { root, claws, glasses };
}

// ---- the crab actor ----------------------------------------------------------------------------------------------------
// opts: { at, yaw, glasses }. Moves SIDEWAYS (its body's x axis along the way), on the ground under it and over the ledge's top where it stands on it.
// lookAt(p) turns to face p and waves its claws for a moment (the follow mover calls it whenever it waits for the cat); dropGlasses(); sink() (into the pool).
function makeCrab(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const { root, claws, glasses } = buildCrabBody(opts.glasses !== false);
  const group = new THREE.Group();
  group.name = 'critter-crab';
  group.userData.noMerge = true;
  group.scale.setScalar(opts.scale ?? CRAB_SCALE);
  group.add(root);
  const at = opts.at ?? { x: 0, z: 0 };
  const floor = (/** @type {number} */ x, /** @type {number} */ z) => (k?.groundY ? k.groundY(x, z) : 0) + (Math.hypot(x - LEDGE.x, z - LEDGE.z) < LEDGE.r * 0.9 ? LEDGE.y : 0);
  group.position.set(at.x, floor(at.x, at.z), at.z);
  group.rotation.y = opts.yaw ?? 0;
  actorCtx?.scene?.add(group);
  const reduced = !!actorCtx?.reducedMotion;
  const pos = group.position;
  let dest = /** @type {{ x: number, z: number } | null} */ (null), speed = 1.5, yawGoal = /** @type {number | null} */ (null), t = 0, waveT = 0, callT = 0, hopT = 0, moving = false, dead = false, sinkT = -1, hasGlasses = !!glasses;
  const actor = {
    group, voice: 'rattle', type: 'crab',
    lookAt(/** @type {JobPoint} */ p) { if (!p) return; yawGoal = yawTo(pos.x, pos.z, p.x, p.z); waveT = 1.4; if (reduced) { group.rotation.y = yawGoal; yawGoal = null; } },
    faceTo(/** @type {JobPoint} */ p) { actor.lookAt(p); },
    walkTo(/** @type {WalkTarget} */ p, s = 1.5) { dest = { x: p.x, z: p.z }; speed = s; },
    sit() { dest = null; },
    call() { callT = 0.9; waveT = 1.2; },
    act(/** @type {string} */ a) { if (a === 'hop' || a === 'shoo') hopT = 0.35; else if (a === 'call') actor.call(); },
    dropGlasses() { if (glasses?.parent) { glasses.parent.remove(glasses); freeProp(glasses); } hasGlasses = false; },
    sink() { if (reduced) { group.visible = false; return; } sinkT = 0; },
    get hasGlasses() { return hasGlasses; },
    get moving() { return moving; },
    update(/** @type {number} */ dt) {
      if (dead) return;
      t += dt;
      waveT = Math.max(0, waveT - dt); callT = Math.max(0, callT - dt); hopT = Math.max(0, hopT - dt);
      if (sinkT >= 0) { sinkT += dt; group.scale.setScalar((opts.scale ?? CRAB_SCALE) * Math.max(0.001, 1 - sinkT / 0.5)); if (sinkT >= 0.5) group.visible = false; }
      moving = false;
      if (dest) {
        const d = Math.hypot(dest.x - pos.x, dest.z - pos.z), most = speed * dt;
        if (d <= most || d < 1e-6) { pos.x = dest.x; pos.z = dest.z; dest = null; }
        else {
          pos.x += ((dest.x - pos.x) / d) * most; pos.z += ((dest.z - pos.z) / d) * most; moving = true;
          const a = Math.atan2(-(dest.z - pos.z), dest.x - pos.x); // the body's x axis along the way: it goes sideways, either way round
          yawGoal = Math.abs(wrap(a - group.rotation.y)) <= Math.PI / 2 ? a : a + Math.PI;
        }
      }
      if (yawGoal !== null) {
        const dy = wrap(yawGoal - group.rotation.y), most = TURN * dt;
        group.rotation.y += Math.abs(dy) <= most ? dy : Math.sign(dy) * most;
        if (Math.abs(dy) <= most) yawGoal = null;
      }
      const goal = floor(pos.x, pos.z);
      pos.y += (goal - pos.y) * Math.min(1, 7 * dt);
      const bob = !reduced && moving ? 0.02 * Math.abs(Math.sin(t * 20)) : 0;
      root.position.y = bob + (!reduced && hopT > 0 ? 0.14 * Math.sin((1 - hopT / 0.35) * Math.PI) : 0);
      root.rotation.z = !reduced && moving ? 0.08 * Math.sin(t * 20) : 0;
      claws.forEach((c, i) => { // claws up (holding the glasses), or waving
        const up = hasGlasses ? -0.9 : -0.25;
        c.rotation.x = up + (!reduced && waveT > 0 ? 0.4 * Math.sin(t * 14 + i * Math.PI) : 0);
        c.rotation.z = (i === 0 ? -1 : 1) * (hasGlasses ? 0.35 : 0);
      });
    },
    dispose() { if (dead) return; dead = true; group.parent?.remove(group); freeProp(group); },
  };
  return actor;
}

// ---- Biscuit, adopted -----------------------------------------------------------------------------------------------------
// opts: { at, yaw }. The keeper's cat is put at `at` (the cove) for the job and snapped back to her porch when it ends (the adopt contract). No keeper's cat in the scene: no actor.
function makeBiscuit(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const a = createAdoptActor(actorCtx, { find: () => k.scene?.getObjectByName?.('lighthouse:keeper') ?? null }, k);
  if (!a) return null;
  const at = opts.at ?? BISC_FROM;
  a.group.position.set(at.x, k.groundY ? k.groundY(at.x, at.z) : 0, at.z);
  a.group.rotation.y = opts.yaw ?? 0;
  return a;
}

// Her moves for the step in hand. i 0: she runs out to meet the cat (the handoff's walkTo) and sits looking at the crab; 1 and 2: she trots after the cat, a few metres behind; 3: she leads.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; b: import('../../types/jobs.js').PlacedActor | null; call: number; lead: number; started: boolean; heldOnce: boolean; }} BiscuitState */
/** @type {import('../../types/jobs.js').StepFx<BiscuitState>} */
const biscuit = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const b = castOf(k, 'biscuit');
    return { k, h, b, call: 0, lead: 0, started: false, heldOnce: false };
  },
  update(f, /** @type {number} */ dt) {
    const { k, b, h } = f;
    if (!b) return;
    const cat = k.session.cat.position, p = b.group.position;
    f.call -= dt;
    const gap = dist2(cat, p);
    if (h.i === 0) {
      if (dist2(p, BISC_MEET) < 0.4) { b.lookAt(CRAB_PATH[0]); if (f.call <= 0) { b.call(); f.call = 4; } }
    } else if (h.i < 3) {
      if (gap > BISC_FAR) { const d = gap || 1; b.walkTo({ x: cat.x + ((p.x - cat.x) / d) * BISC_TAG, z: cat.z + ((p.z - cat.z) / d) * BISC_TAG }, 3); }
      else if (gap < BISC_TAG * 0.7) { b.walkTo(p, 1); b.lookAt(cat); }
    } else {
      const holding = heldNow(k, h.itemId);
      if (holding) f.heldOnce = true;
      if (!f.heldOnce) { b.sit(); b.lookAt(DROP); if (f.call <= 0) { b.call(); f.call = 2.6; } return; } // she waits by the ledge, looking at the glasses
      const goal = LEAD[Math.min(f.lead, LEAD.length - 1)];
      if (dist2(p, goal) < 0.7 && f.lead < LEAD.length) f.lead += 1;
      if (f.lead >= LEAD.length) { if (gap > 2.5 && f.call <= 0) { b.call(); f.call = 2.6; } b.faceTo(cat); return; }
      if (gap > BISC_FAR) { b.walkTo(p, 1); b.faceTo(cat); if (f.call <= 0) { b.call(); f.call = 2.6; } } // she has fallen back: wait and look back
      else b.walkTo(LEAD[Math.min(f.lead, LEAD.length - 1)], BISC_LEAD_SPEED);
    }
  },
  exit() {},
};

// ---- the crab's moves, step by step -----------------------------------------------------------------------------------------
// i 0: it scuttles in from the east to its hole; 1: it leads (the follow mover moves it); 2: it climbs the ledge; 3: it drops the glasses (they arc to the sand), then slips into the pool.
// A glint on the glasses from the first step until they are in her mouth, then on the glasses wherever she carries them.
const DROP_SECONDS = 0.8;
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; c: import('../../types/jobs.js').PlacedActor | null; step: import('../../types/jobs.js').JobStep; every: number; t: number; dropped: boolean; placed: boolean; taken: boolean; base: number | null; from: { x: number; y: number; z: number; } | null; sunk: boolean; }} CrabState */
/** @type {import('../../types/jobs.js').StepFx<CrabState>} */
const crab = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const c = castOf(k, 'crab');
    const f = { k, h, c, step, every: 0, t: 0, dropped: false, placed: false, taken: false, base: null, from: /** @type {{ x: number, y: number, z: number } | null} */ (null), sunk: false };
    if (!c) return f;
    if (h.i === 0) c.walkTo(CRAB_PATH[0], CRAB_SPEED);
    if (h.i === 2) c.walkTo(LEDGE_TOP, 1.3);
    if (h.i === 3) { c.walkTo(LEDGE_TOP, 1.3); f.from = { x: c.group.position.x, y: LEDGE.y + 0.5, z: c.group.position.z }; }
    return f;
  },
  update(f, /** @type {number} */ dt) {
    const { k, c, h } = f;
    f.every -= dt; f.t += dt;
    if (h.i < 3) {
      if (c && f.every <= 0) { f.every = 0.4; k.sparkle.show(`step${h.i}`, { x: c.group.position.x, y: c.group.position.y + 0.75, z: c.group.position.z }); }
      return;
    }
    if (!f.placed && h.itemId) {
      f.placed = true;
      if (c) { f.from = { x: c.group.position.x, y: c.group.position.y + 0.8, z: c.group.position.z }; c.dropGlasses(); c.act('hop'); k.cues?.play('rattle', DROP, { loop: false }); }
      if (!heldNow(k, h.itemId)) k.session.carry?.items?.placeAt?.(h.itemId, DROP.x, DROP.z);
      k.sparkle.show(`step${h.i}`, atGround(k, DROP, 0.1));
      f.base = k.groundY ? k.groundY(DROP.x, DROP.z) : 0;
    }
    const it = itemOf(k, h.itemId);
    f.taken ||= f.placed && !!heldNow(k, h.itemId); // once she has had them they lie where she puts them down: never pulled back to the sand
    if (it?.mesh && !f.taken && f.placed) { // the glasses arc from the claws to the sand, then float and turn a little until she picks them up
      const u = clamp01(f.t / DROP_SECONDS);
      const e = k.reduced ? 1 : u;
      it.mesh.position.set(/** @type {NonNullable<typeof f.from>} */ (f.from).x + (DROP.x - /** @type {NonNullable<typeof f.from>} */ (f.from).x) * e, /** @type {NonNullable<typeof f.from>} */ (f.from).y + ((/** @type {NonNullable<typeof f.base>} */ (f.base) + 0.3) - /** @type {NonNullable<typeof f.from>} */ (f.from).y) * e + (k.reduced ? 0 : 0.5 * Math.sin(e * Math.PI)), /** @type {NonNullable<typeof f.from>} */ (f.from).z + (DROP.z - /** @type {NonNullable<typeof f.from>} */ (f.from).z) * e);
      if (u >= 1) { it.mesh.position.y = /** @type {NonNullable<typeof f.base>} */ (f.base) + 0.3 + (k.reduced ? 0 : 0.06 * Math.sin(f.t * 3)); if (!k.reduced) it.mesh.rotation.y += dt * 1.6; }
    }
    if (c && f.placed && !f.sunk && f.t > 0.5) { c.walkTo(POOL_RIM, 2.6); if (dist2(c.group.position, POOL_RIM) < 0.3) { f.sunk = true; c.sink(); } }
    if (f.taken) k.sparkle.hide(`step${h.i}`); // (put down again: kindslive.js marks the spot)
    else if (f.placed && f.every <= 0) { f.every = 0.5; k.sparkle.show(`step${h.i}`, atGround(k, DROP, 0.1)); }
  },
  exit(f) { f.k.sparkle.hide?.(`step${f.h.i}`); },
};

// ---- the finish scene -----------------------------------------------------------------------------------------------------
export const KEEPER_DRESS = { sex: 'f', skin: 0xe8c4a4, top: { kind: 'tshirt', color: 0x2f6f8f }, bottom: { kind: 'skirt', color: 0x3a3a52 }, shoes: 0x5a3a2a, glasses: true };
// The keeper puts her glasses on and waves; Biscuit sits at her feet and purrs. Reduced motion: both stand still.
function purrEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues, actorCtx, cast, sparkle } = ctx;
  session.carry?.items?.take?.('light-glasses'); // the pair she carried is on the keeper's nose now
  const keeper = createPersonActor(actorCtx, { kind: 'adult', at: KEEPER_AT, yaw: yawTo(KEEPER_AT.x, KEEPER_AT.z, KEEPER_FACES.x, KEEPER_FACES.z), dress: KEEPER_DRESS });
  const cat = session.cat.position;
  keeper.faceTo(cat);
  const b = cast?.adopt?.('biscuit') ?? null;
  if (b) { b.walkTo(BISC_SIT, 1.6); b.faceTo(DOOR); }
  const at = { x: KEEPER_AT.x, y: (ctx.groundY ? ctx.groundY(KEEPER_AT.x, KEEPER_AT.z) : 0) + 1.5, z: KEEPER_AT.z };
  sparkle?.show?.('light-end', at);
  let t = 0, waved = false, purred = false;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      if (!reduced && t > 0.4 && !waved) { waved = true; keeper.call(); }
      if (t > 1.2 && !purred) { purred = true; b?.sit?.(); cues?.play('mew', { x: BISC_SIT.x, y: at.y - 1.2, z: BISC_SIT.z }, { loop: false, volume: 0.7 }); cues?.play('chime', at, { loop: false, volume: 0.6 }); }
      keeper.update(dt);
      b?.update?.(dt);
      return t >= (reduced ? 1.4 : 3);
    },
    stay: stayWith(ctx, { at: KEEPER_AT, actors: [keeper, b], cheer: () => { keeper.call(); b?.sit?.(); }, purr: true, lift: 1.7, dist: 3.4, height: 1.6 }),
    dispose() { sparkle?.hide?.('light-end'); keeper.dispose(); b?.dispose?.(); },
  };
}

let registered = false;
export function registerLighthouseActs() {
  if (registered) return;
  registered = true;
  registerActor('light-crab', makeCrab);
  registerActor('light-biscuit', makeBiscuit);
  registerStepFx('light-crab', crab);
  registerStepFx('light-biscuit', biscuit);
  registerEnding('light-purr', purrEnding);
}
