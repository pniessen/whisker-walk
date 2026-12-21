// =============================================================================
// PLACE JOBS, LIGHTHOUSE POINT: ACTORS, STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerLighthouseActs() is called once, from lighthouse.js.
// BISCUIT is the keeper's own cat (lighthousecats.js honours userData.jobHeld), adopted: she is brought to the cove to meet the cat, trots after her while she follows the crab, and
// leads her home up the cliff path (waiting, looking back and calling whenever the cat falls behind). The CRAB is the job's own (a red crab about half a metre wide, holding the glasses up
// in its claws, drawn as big as itself with thick dark rims so it is not just another crab): it scuttles SIDEWAYS, waves its claws when it stops, climbs the ledge, drops the glasses when she
// is up there and slips into the pool. The keeper is a person at the cottage door; she waves while the glasses are on their way, and in the finish they fly from the cat to her face and stay
// there. No text anywhere. Reduced motion: no bob, no rock, no wave, no flight; the crab simply vanishes into the pool and the glasses are simply on her nose.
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
const CRAB_SCALE = 2.8, TURN = 8, GLASS_SCALE = 1.8, LIFT = 0.13; // GLASS_SCALE: held, as wide as the crab; LIFT: how much higher it holds them up
const RIM = 0.034, SAND_SCALE = 2.4, SAND_UP = 0.19, SAND_TILT = -0.9; // the pair's lens ring; lying in the sand: times its own size, off the ground, tipped back
const WAVE_EVERY = 3.5, WAVE_NEAR = 30; // the keeper at her door
const FLY_FROM = 0.3, FLY_FOR = 0.9, FLY_SCALE = 4.5, WORN = 1.9; // the finish: the pair's flight to her face, and how much wider than her eyes it is worn
const HELD_TILT = -1.25; // in her mouth the pair is tipped nearly flat: upright it is edge-on from behind and only the arms show

// ---- the crab's body -------------------------------------------------------------------------------------------------------
const CLAW_AT = { x: 0.14, y: 0.09, z: -0.08 }, HELD_AT = { x: 0, y: 0.3, z: -0.17 }; // in the crab's own frame (it faces -z)
const SHELL = 0xd9482e, BELLY = 0xf0a070, DARKEYE = 0x1b1b1d, FRAME = 0x1c2233, LENS = 0xcdeeff;
function lit(/** @type {import('../../types/jobs.js').MeshPart[]} */ parts) {
  const m = new THREE.Mesh(bake(parts), litMaterial(0xffffff, { vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
  m.castShadow = false; m.userData.noCast = true;
  return m;
}
// The keeper's glasses, bold enough to read across the cove: thick dark rims, pale lenses (none when worn, so her eyes show), arms going back. Lenses face +z, in one mesh.
function glassesPair(/** @type {boolean} */ lenses) {
  const parts = /** @type {import('../../types/jobs.js').MeshPart[]} */ ([]);
  for (const s of [-1, 1]) {
    const x = s * (RIM + 0.004);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; parts.push({ tris: boxTris(0.02, 0.011, 0.012), color: FRAME, at: [x + Math.cos(a) * RIM, Math.sin(a) * RIM, 0], rot: [0, 0, a + Math.PI / 2] }); }
    if (lenses) parts.push({ tris: prismTris(12, RIM - 0.004, 0.006), color: LENS, at: [x, 0, 0], rot: [Math.PI / 2, 0, 0] }, { tris: boxTris(0.008, 0.024, 0.01), color: 0xffffff, at: [x - 0.01, 0.006, 0], rot: [0, 0, -0.6] });
    parts.push({ tris: boxTris(0.009, 0.009, 0.1), color: FRAME, at: [s * (2 * RIM + 0.006), 0, -0.05] });
  }
  parts.push({ tris: boxTris(0.016, 0.009, 0.01), color: FRAME, at: [0, 0.012, 0] });
  const m = lit(parts);
  m.name = 'light-glasses-pair';
  return m;
}
// The job item's thin pair (itemmeshes.js, shared with the Neighborhood) is redrawn bold, for this job only.
function boldGlasses(/** @type {import('three').Object3D} */ item) {
  if (item.userData.bold) return item;
  item.userData.bold = true;
  for (const c of [...item.children]) freeProp(c);
  item.add(glassesPair(true));
  unlit(item);
  return item;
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
    glasses = /** @type {InstanceType<typeof THREE.Group>} */ (boldGlasses(/** @type {import('three').Object3D} */ (buildItemMesh('glasses'))));
    glasses.scale.setScalar(GLASS_SCALE);
    glasses.position.set(HELD_AT.x, HELD_AT.y, HELD_AT.z);
    glasses.rotation.x = 0.5;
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
  let dest = /** @type {{ x: number, z: number } | null} */ (null), speed = 1.5, yawGoal = /** @type {number | null} */ (null), t = 0, waveT = 0, callT = 0, hopT = 0, moving = false, dead = false, sinkT = -1, hasGlasses = !!glasses, held = false, up = 0;
  const actor = {
    group, voice: 'rattle', type: 'crab',
    lookAt(/** @type {JobPoint} */ p) { if (!p) return; yawGoal = yawTo(pos.x, pos.z, p.x, p.z); waveT = 1.4; if (reduced) { group.rotation.y = yawGoal; yawGoal = null; } },
    faceTo(/** @type {JobPoint} */ p) { actor.lookAt(p); },
    walkTo(/** @type {WalkTarget} */ p, s = 1.5) { dest = { x: p.x, z: p.z }; speed = s; },
    sit() { dest = null; },
    holdUp(/** @type {boolean} */ on) { held = on; },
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
      up += ((held && !moving ? 1 : 0) - up) * (reduced ? 1 : Math.min(1, 6 * dt));
      if (glasses) glasses.position.y = HELD_AT.y + LIFT * up;
      claws.forEach((c, i) => { // claws up (holding the glasses, higher when it holds them up for her), or waving
        const lift = hasGlasses ? -0.9 - 0.35 * up : -0.25;
        c.rotation.x = lift + (!reduced && waveT > 0 ? 0.4 * Math.sin(t * 14 + i * Math.PI) : 0);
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
// i 0: it scuttles in from the east to its hole; 1: it leads (the follow mover moves it); 2: it climbs the ledge and holds the glasses up; 3: it drops them (they arc to the sand), then slips
// into the pool. Waiting (0 and 2) it turns to face her with the pair. A glint ('glasses-glint', cuejob.js) rides on the glasses: in its claws, and in her mouth.
const DROP_SECONDS = 0.8;
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; c: import('../../types/jobs.js').PlacedActor | null; step: import('../../types/jobs.js').JobStep; every: number; turn: number; wave: number; t: number; placed: boolean; taken: boolean; mouth: boolean; base: number; from: { x: number; y: number; z: number; } | null; sunk: boolean; }} CrabState */
// With the cue marks the glint is one star that follows each frame; ?cues=0 has the old twinkles, restarted now and then.
function glint(/** @type {CrabState} */ f, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  if (!f.k.cue && f.every > 0) return;
  f.every = 0.4;
  f.k.sparkle.show('glasses-glint', { x, y, z });
}
// The job item, step 3: in her mouth (a glint on it), or lying out (the sand under the ledge, first arcing there from the claws, or wherever she set it down): big, tipped back and turned to
// her. Only the drawing inside the item is tipped and lifted: where the item lies is the game's own.
function showItem(/** @type {CrabState} */ f, /** @type {import('three').Object3D} */ item, /** @type {boolean} */ holding) {
  const { k } = f, mesh = boldGlasses(item), p = mesh.position, pair = mesh.children[0];
  mesh.userData.own ??= mesh.scale.x;
  pair.rotation.x = holding ? HELD_TILT : SAND_TILT;
  pair.position.y = holding ? 0 : SAND_UP / (mesh.userData.own * SAND_SCALE);
  if (holding) { // her own mouth sizes and turns them (carryfit.js): give their own size back first
    if (!f.mouth) { f.mouth = f.taken = true; f.from = null; mesh.scale.setScalar(mesh.userData.own); } // once she has had them they lie where she puts them down: never pulled back to the sand
    glint(f, p.x, p.y - 0.2, p.z);
    return;
  }
  if (f.mouth) { f.mouth = false; k.sparkle.hide('glasses-glint'); }
  const from = f.from;
  if (from) {
    const u = k.reduced ? 1 : clamp01(f.t / DROP_SECONDS);
    p.set(from.x + (DROP.x - from.x) * u, from.y + (f.base - from.y) * u + (k.reduced ? 0 : 0.5 * Math.sin(u * Math.PI)), from.z + (DROP.z - from.z) * u);
  }
  const cat = k.session.cat.position;
  mesh.scale.setScalar(mesh.userData.own * SAND_SCALE);
  mesh.rotation.set(0, Math.atan2(cat.x - p.x, cat.z - p.z), 0);
}
// The keeper waves from her door while the glasses are on their way home.
function wave(/** @type {CrabState} */ f, /** @type {number} */ dt) {
  const keeper = castOf(f.k, 'keeper'), cat = f.k.session.cat.position;
  f.wave -= dt;
  if (!keeper || f.wave > 0 || dist2(cat, KEEPER_AT) > WAVE_NEAR) return;
  f.wave = WAVE_EVERY;
  keeper.faceTo(cat);
  keeper.call();
}
/** @type {import('../../types/jobs.js').StepFx<CrabState>} */
const crab = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const c = castOf(k, 'crab');
    const f = { k, h, c, step, every: 0, turn: 0, wave: 0, t: 0, placed: false, taken: false, mouth: false, base: 0, from: /** @type {{ x: number, y: number, z: number } | null} */ (null), sunk: false };
    if (!c) return f;
    if (h.i === 0) c.walkTo(CRAB_PATH[0], CRAB_SPEED);
    if (h.i === 2) { c.walkTo(LEDGE_TOP, 1.3); /** @type {{ holdUp?: (on: boolean) => void }} */ (/** @type {unknown} */ (c)).holdUp?.(true); }
    if (h.i === 3) { c.walkTo(LEDGE_TOP, 1.3); f.from = { x: c.group.position.x, y: LEDGE.y + 0.5, z: c.group.position.z }; }
    return f;
  },
  update(f, /** @type {number} */ dt) {
    const { k, c, h } = f;
    f.every -= dt; f.t += dt; f.turn -= dt;
    if (h.i < 3) {
      if (!c) return;
      if (h.i !== 1 && f.turn <= 0 && !(/** @type {{ moving?: boolean }} */ (/** @type {unknown} */ (c)).moving)) { f.turn = 1.2; c.lookAt(k.session.cat.position); }
      glint(f, c.group.position.x, c.group.position.y + (h.i === 2 ? 0.95 : 0.65), c.group.position.z);
      return;
    }
    wave(f, dt);
    if (!f.placed && h.itemId) {
      f.placed = true;
      k.sparkle.hide('glasses-glint');
      if (c) { f.from = { x: c.group.position.x, y: c.group.position.y + 0.8, z: c.group.position.z }; c.dropGlasses(); c.act('hop'); k.cues?.play('rattle', DROP, { loop: false }); }
      if (!heldNow(k, h.itemId)) k.session.carry?.items?.placeAt?.(h.itemId, DROP.x, DROP.z);
      f.base = k.groundY ? k.groundY(DROP.x, DROP.z) : 0;
    }
    const it = f.placed ? itemOf(k, h.itemId) : null;
    if (it?.mesh) showItem(f, it.mesh, heldNow(k, h.itemId));
    if (c && f.placed && !f.sunk && f.t > 0.5) { c.walkTo(POOL_RIM, 2.6); if (dist2(c.group.position, POOL_RIM) < 0.3) { f.sunk = true; c.sink(); } }
    f.taken ||= f.placed && !!heldNow(k, h.itemId);
    if (f.taken) k.sparkle.hide(`step${h.i}`); // (put down again: kindslive.js marks the spot)
    else if (f.placed && f.every <= 0) { f.every = 0.5; k.sparkle.show(`step${h.i}`, atGround(k, DROP, 0.1)); }
  },
  exit(f) { f.k.sparkle.hide?.(`step${f.h.i}`); f.k.sparkle.hide?.('glasses-glint'); },
};

// ---- the finish scene -----------------------------------------------------------------------------------------------------
export const KEEPER_DRESS = Object.freeze({ sex: 'f', skin: 0xe8c4a4, hairStyle: 'bob', hair: 0x9e9a94, top: { kind: 'cardigan', color: 0x4a7a7a }, bottom: { kind: 'skirt', color: 0x3a3a52 }, shoes: 0x5a3a2a, glasses: true });
// Where the pair sits on a person: between the eyes, just in front of them, a little wider than they are set -> { at (world), scale }.
function faceSpot(/** @type {{ group: import('three').Object3D, person: import('../../types/people.js').Person }} */ keeper) {
  keeper.group.updateMatrixWorld(true);
  const { eyeL, eyeR } = keeper.person.bones;
  const l = eyeL.getWorldPosition(new THREE.Vector3()), r = eyeR.getWorldPosition(new THREE.Vector3());
  const half = l.distanceTo(r) / 2, yaw = keeper.group.rotation.y;
  l.add(r).multiplyScalar(0.5);
  l.x -= Math.sin(yaw) * 0.045; l.z -= Math.cos(yaw) * 0.045;
  return { at: l, scale: (half / (RIM + 0.004)) * WORN };
}
// The keeper puts her glasses on (they fly up from the cat), reaching her hand up and putting them on with a small weight shift, then waves as she faces the cat; Biscuit sits at her feet and purrs. Reduced motion: both stand still, the glasses already on her nose.
function purrEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues, actorCtx, cast, sparkle, scene } = ctx;
  session.carry?.items?.take?.('light-glasses'); // the pair she carried is on the keeper's nose now
  const keeper = /** @type {ReturnType<typeof createPersonActor>} */ (createPersonActor(actorCtx, { kind: 'adult', at: KEEPER_AT, yaw: yawTo(KEEPER_AT.x, KEEPER_AT.z, KEEPER_FACES.x, KEEPER_FACES.z), dress: { ...KEEPER_DRESS, glasses: false } }));
  const cat = session.cat.position;
  keeper.faceTo(cat);
  const b = cast?.adopt?.('biscuit') ?? null;
  if (b) { b.walkTo(BISC_SIT, 1.6); b.faceTo(DOOR); }
  const at = { x: KEEPER_AT.x, y: (ctx.groundY ? ctx.groundY(KEEPER_AT.x, KEEPER_AT.z) : 0) + 1.5, z: KEEPER_AT.z };
  sparkle?.show?.('light-end', at);
  const pair = glassesPair(false), from = { x: cat.x, y: (cat.y ?? 0) + 0.7, z: cat.z };
  scene.add(pair);
  let t = 0, worn = false, waved = false, purred = false, reaching = false, reached = false;
  const wear = () => {
    const head = keeper.person.bones.head, spot = faceSpot(keeper);
    worn = true;
    reached = true;
    head.add(pair);
    pair.position.copy(head.worldToLocal(spot.at));
    pair.rotation.set(0, Math.PI, 0); // lenses to the front (a person faces -z)
    pair.scale.setScalar(spot.scale);
  };
  const fly = () => {
    const u = clamp01((t - FLY_FROM) / FLY_FOR);
    if (u >= 1) { wear(); return; }
    const spot = faceSpot(keeper);
    pair.position.set(from.x + (spot.at.x - from.x) * u, from.y + (spot.at.y - from.y) * u + 0.5 * Math.sin(u * Math.PI), from.z + (spot.at.z - from.z) * u);
    pair.rotation.y = keeper.group.rotation.y + Math.PI;
    pair.scale.setScalar(FLY_SCALE + (spot.scale - FLY_SCALE) * u * u);
  };
  if (reduced) wear(); else { reaching = true; fly(); }
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      const catDist = Math.hypot(cat.x - keeper.group.position.x, cat.z - keeper.group.position.z);
      keeper.faceTo(cat);
      if (!reached && reaching) fly();
      if (!reduced && reached && !waved && t > FLY_FROM + FLY_FOR + 0.2) { waved = true; keeper.call(); }
      if (t > 1.2 && !purred) { purred = true; b?.sit?.(); cues?.play('mew', { x: BISC_SIT.x, y: at.y - 1.2, z: BISC_SIT.z }, { loop: false, volume: 0.7 }); cues?.play('chime', at, { loop: false, volume: 0.6 }); }
      keeper.update(dt);
      b?.update?.(dt);
      return t >= (reduced ? 1.4 : 3);
    },
    stay: stayWith(ctx, { at: KEEPER_AT, actors: [keeper, b], cheer: () => { keeper.call(); b?.sit?.(); }, purr: true, lift: 1.7, dist: 3.4, height: 1.6 }),
    dispose() { sparkle?.hide?.('light-end'); freeProp(pair); keeper.dispose(); b?.dispose?.(); },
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
