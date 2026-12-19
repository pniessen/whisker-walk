// =============================================================================
// PLACE JOBS, THE SEASIDE: ACTORS, STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerSeasideActs() is called once, from seaside.js.
// The thief: a herring gull (about twice life size, so it reads from the beach) with the little boy's flag in its beak. It sits on the pier's first post (the world's own gull of that
// post sits this walk out, so there is never a second one), turns its head while the cat creeps along the deck, hops down and runs when she gets near, and when she pounces it lets
// go of the flag and flies off, unhurt. It is one actor in the job's cast; the sneak's watcher is a stand-in for it ('seaside-ward'), as the Market's stray has one.
// Also: the fish crates on the deck (the thing to hide behind, solid like the Docks' yard props), the chase's rings and sparkle, the flag where it fell, and the finish: the boy kneels
// at his mound and plants the flag. No text anywhere. Reduced motion: no flap or bob, the gull is simply gone after the pounce.
// =============================================================================
import { registerActor, registerPersonDress, registerStepFx, atGround } from '../kindslive.js';
import { registerEnding, makeStandIn } from '../shared.js';
import { stayWith } from '../stay.js';
import { createPersonActor } from '../actors.js';
import { buildItemMesh } from '../itemmeshes.js';
import { buildRings } from '../fx.js';
import { THREE, litMaterial } from '../tools.js';
import { freeProp, buildCrateStack } from './docksprops.js';
import { GULL_JOINTS, gullPieces, gullBlend, gullGeometry } from '../../world/gullshape.js';
import { DECK, DECK_Y, CASTLE, KID_KNEEL, KID_WAVE, STACK, STACK_YAW, STACK_COLLIDERS, LUNCH_BAG, BAG_BOB, FISHER, BALL_REST, BALL_REACH, BALL_SPEED, BALL_R, KIDS_RUN_SPEED, TOSS_IDS } from './seasidedata.js';
import { buildBall } from './seasideprops.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').WalkTarget} WalkTarget */
/** @typedef {import('../../types/jobs.js').JobNode} JobNode */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */

const yawTo = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => Math.atan2(tx - x, tz - z) + Math.PI; // the cat, critter and person models face -z
const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));
const onDeck = (/** @type {number} */ x, /** @type {number} */ z) => x >= DECK.minX && x <= DECK.maxX && z >= DECK.minZ && z <= DECK.maxZ;
const floorAt = (/** @type {JobKit} */ k, /** @type {number} */ x, /** @type {number} */ z) => (k?.groundY ? k.groundY(x, z) : 0) + (onDeck(x, z) ? DECK_Y : 0);
const heldNow = (/** @type {JobKit} */ k, /** @type {string | undefined} */ id) => k.session?.carry?.mouth?.held?.id === id;
const itemOf = (/** @type {JobKit} */ k, /** @type {string | undefined} */ id) => k.session?.carry?.items?.list?.find?.((it) => it.id === id) ?? null;
const unlit = (/** @type {import('three').Object3D} */ root) => root.traverse((/** @type {JobNode} */ o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });

const GULL_SCALE = 2; // about a metre long: it must read from across the beach
const KID_RUN_SPEED = 2.8, KID_TROT = 2.4, KID_WAIT = 6, KID_WAVE_EVERY = 2.6;
const TURN = 6, HOP_SECONDS = 0.55, FLY_SPEED = 4.2, FLY_RISE = 2.4, FLY_SECONDS = 3.2;
// What the last hunt left behind: where the gull was when she caught it (null on a resumed walk: the flag lies at the first bolt-hole).
const LAST = { gull: /** @type {{ x: number, z: number } | null} */ (null), ball: /** @type {{ x: number, z: number } | null} */ (null) };

// ---- the fisherman's look ----
export const FISHER_DRESS = Object.freeze({
  kind: 'older', sex: 'm', hairColor: 'grey', skin: 0xcf9d74,
  top: { kind: 'jumper', color: 0x5a7a9a }, bottom: { kind: 'trousers', color: 0x6a5a42 },
  hat: { kind: 'cap', color: 0x8a7a5a }, glasses: true, shoes: 0x5a3a28,
});

// ---- the castle-kneeling boy's look ----
export const CASTLE_KID_DRESS = Object.freeze({
  sex: 'm', skin: 0xefcfb4, top: { kind: 'tshirt', color: 0x4a9ad0 }, bottom: { kind: 'shorts', color: 0xe2433a }, shoes: 0xefcfb4, hat: { kind: 'sunhat', color: 0xe8b83a }, glasses: false,
});

// ---- the gull's body ----------------------------------------------------------------------------------------------------
// gullshape.js's gull, turned to face -z. Stands on y = 0. -> { root, head, wings: [right, left] pivots, flag } (the flag, when the gull has it, is a child of the head).
const behind = (/** @type {readonly number[]} */ p) => /** @type {[number, number, number]} */ ([-p[0], p[1], -p[2]]); // a joint, in the turned gull's frame
/** @type {WeakMap<import('three').Object3D, { piece: import('../../world/gullshape.js').GullPiece, geo: import('three').BufferGeometry }>} */ const WINGS = new WeakMap();
function lit(/** @type {import('three').BufferGeometry} */ geo) {
  const m = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
  m.castShadow = false; m.userData.noCast = true;
  return m;
}
function buildGullBody(/** @type {boolean} */ withFlag) {
  const [body, neck, wingR, wingL, legR, legL] = gullPieces();
  const root = new THREE.Group();
  root.add(lit(gullGeometry(THREE, [body, legR, legL], { turn: true })));
  const head = new THREE.Group();
  head.position.set(...behind(GULL_JOINTS.head));
  head.add(lit(gullGeometry(THREE, [neck], { turn: true, origin: GULL_JOINTS.head })));
  let flag = /** @type {import('three').Object3D | null} */ (null);
  if (withFlag) {
    flag = buildItemMesh('flag'); // gripped by its foot in the beak, the red flag up over the head
    /** @type {NonNullable<typeof flag>} */ (flag).scale.setScalar(1.2);
    /** @type {NonNullable<typeof flag>} */ (flag).position.set(0, 0.04 + 0.17, -0.155);
    unlit(/** @type {import('three').Object3D} */ (flag));
    head.add(/** @type {NonNullable<typeof flag>} */ (flag));
  }
  root.add(head);
  // the turned gull's left wing is the one on +x, its right wing here
  const wings = [[wingL, GULL_JOINTS.wingL], [wingR, GULL_JOINTS.wingR]].map(([piece, joint]) => {
    const w = /** @type {import('../../world/gullshape.js').GullPiece} */ (piece), at = /** @type {number[]} */ (joint);
    const pivot = new THREE.Group();
    pivot.position.set(...behind(at));
    const geo = gullGeometry(THREE, [w], { turn: true, origin: at });
    pivot.add(lit(geo));
    root.add(pivot);
    WINGS.set(pivot, { piece: w, geo });
    return pivot;
  });
  return { root, head, wings, flag };
}
function foldWings(/** @type {import('three').Object3D[]} */ wings, /** @type {number} */ k, flap = 0) { // k 1 folded along the body, 0 spread; flap in radians (spread only)
  wings.forEach((p, /** @type {number} */ i) => {
    const s = i === 0 ? 1 : -1;
    p.rotation.set(0, 0, s * flap * (1 - k));
    const { piece, geo } = /** @type {NonNullable<ReturnType<typeof WINGS.get>>} */ (WINGS.get(p));
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    gullBlend(piece, k, /** @type {Float32Array} */ (pos.array), /** @type {Float32Array} */ (nor.array), 0, { turn: true, origin: [-p.position.x, p.position.y, -p.position.z] });
    pos.needsUpdate = true; nor.needsUpdate = true;
    geo.computeBoundingSphere();
  });
}

// ---- the gull actor ------------------------------------------------------------------------------------------------------
// opts: { at: { x, z, y? } (y: the post's top), yaw, flag (in its beak) }. The usual actor API, plus dropFlag() and flyAway(from).
//  - perched (at.y given): it stays on the post, turning to face what it is told to, until something moves it: the mover puts it at its first bolt-hole (the deck below) and it HOPS down there;
//  - on the ground it walks and runs at the pace it is told (a waddle), always on the floor under it (the pier's deck is 0.25 above the sand);
//  - flyAway(from): wings out, up and away from `from`, gone after a few seconds (at once when motion is reduced).
function makeGull(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const { root, head, wings, flag } = buildGullBody(!!opts.flag);
  const group = new THREE.Group();
  group.name = 'critter-seagull';
  group.userData.noMerge = true;
  group.scale.setScalar(opts.scale ?? GULL_SCALE);
  group.add(root);
  const at = opts.at ?? { x: 0, z: 0 };
  const perch = Number.isFinite(at.y) ? { x: at.x, y: at.y, z: at.z } : null;
  group.position.set(at.x, perch ? /** @type {number} */ (perch.y) : floorAt(k, at.x, at.z), at.z);
  group.rotation.y = opts.yaw ?? 0;
  actorCtx?.scene?.add(group);
  const reduced = !!actorCtx?.reducedMotion;
  const pos = group.position;
  let dest = /** @type {{ x: number, z: number } | null} */ (null), speed = 1.5, yawGoal = /** @type {number | null} */ (null), perched = !!perch, hop = /** @type {{ t: number, from: { x: number, y: number, z: number }, to: { x: number, z: number } } | null} */ (null), fly = /** @type {{ dx: number, dz: number, t: number, y0: number } | null} */ (null), hasFlag = !!flag;
  let t = 0, callT = 0, hopT = 0, moving = false, dead = false;
  foldWings(wings, 1);
  const face = (/** @type {number} */ x, /** @type {number} */ z) => { yawGoal = yawTo(pos.x, pos.z, x, z); if (reduced) { group.rotation.y = yawGoal; yawGoal = null; } };
  const actor = {
    group, voice: 'gull', type: 'seagull',
    lookAt(/** @type {JobPoint} */ p) { if (p) face(p.x, p.z); },
    faceTo(/** @type {JobPoint} */ p) { if (p) face(p.x, p.z); },
    walkTo(/** @type {WalkTarget} */ p, s = 1.5) { dest = { x: p.x, z: p.z }; speed = s; },
    sit() { dest = null; },
    call() { callT = 0.9; },
    act(/** @type {string} */ a) { if (a === 'shoo' || a === 'hop') hopT = 0.35; else if (a === 'call') actor.call(); },
    dropFlag() { if (flag?.parent) { flag.parent.remove(flag); freeProp(flag); } hasFlag = false; },
    flyAway(/** @type {JobPoint} */ from) {
      if (reduced) { group.visible = false; return; }
      const dx = pos.x - from.x, dz = pos.z - from.z, d = Math.hypot(dx, dz) || 1;
      fly = { dx: dx / d, dz: dz / d, t: 0, y0: pos.y };
      dest = null; perched = false; hop = null;
      group.rotation.y = yawTo(0, 0, /** @type {NonNullable<typeof fly>} */ (fly).dx, /** @type {NonNullable<typeof fly>} */ (fly).dz);
    },
    get hasFlag() { return hasFlag; },
    update(/** @type {number} */ dt) {
      if (dead) return;
      t += dt;
      callT = Math.max(0, callT - dt);
      hopT = Math.max(0, hopT - dt);
      if (fly) {
        fly.t += dt;
        const u = clamp01(fly.t / FLY_SECONDS);
        pos.x += fly.dx * FLY_SPEED * dt; pos.z += fly.dz * FLY_SPEED * dt;
        pos.y = fly.y0 + FLY_RISE * (fly.t * 1.6) * (1 - 0.3 * u);
        foldWings(wings, 0, 0.7 * Math.sin(fly.t * 18));
        root.rotation.x = -0.25;
        if (fly.t >= FLY_SECONDS) group.visible = false;
        return;
      }
      if (perched && perch && Math.hypot(pos.x - perch.x, pos.z - perch.z) > 0.05) { // the mover put it on the deck below: it hops down there
        perched = false;
        hop = { t: 0, from: /** @type {{ x: number, y: number, z: number }} */ ({ ...perch }), to: { x: pos.x, z: pos.z } };
        if (reduced) { hop = null; pos.y = floorAt(k, pos.x, pos.z); }
      }
      if (hop) {
        hop.t += dt;
        const u = clamp01(hop.t / HOP_SECONDS);
        const e = u * u * (3 - 2 * u);
        const gx = hop.to.x, gz = hop.to.z;
        pos.x = hop.from.x + (gx - hop.from.x) * e; pos.z = hop.from.z + (gz - hop.from.z) * e;
        pos.y = hop.from.y + (floorAt(k, gx, gz) - hop.from.y) * u + 0.35 * Math.sin(u * Math.PI);
        foldWings(wings, 1 - Math.sin(u * Math.PI) * 0.9, 0.5 * Math.sin(hop.t * 30));
        if (u >= 1) { hop = null; foldWings(wings, 1); }
        return;
      }
      moving = false;
      if (dest && !perched) {
        const d = Math.hypot(dest.x - pos.x, dest.z - pos.z), most = speed * dt;
        if (d <= most || d < 1e-6) { pos.x = dest.x; pos.z = dest.z; dest = null; }
        else { pos.x += ((dest.x - pos.x) / d) * most; pos.z += ((dest.z - pos.z) / d) * most; moving = true; yawGoal = yawTo(pos.x, pos.z, dest.x, dest.z); }
      }
      if (yawGoal !== null) {
        const dy = wrap(yawGoal - group.rotation.y), most = TURN * dt;
        group.rotation.y += Math.abs(dy) <= most ? dy : Math.sign(dy) * most;
        if (Math.abs(dy) <= most) yawGoal = null;
      }
      if (!perched) pos.y = floorAt(k, pos.x, pos.z) + (!reduced && moving ? 0.012 * Math.abs(Math.sin(t * 16)) * 4 : 0) + (!reduced && hopT > 0 ? 0.15 * Math.sin((1 - hopT / 0.35) * Math.PI) : 0);
      root.rotation.z = !reduced && moving ? 0.07 * Math.sin(t * 9) : 0;
      head.rotation.x = !reduced && callT > 0 ? -0.5 * Math.abs(Math.sin(t * 14)) : 0; // the squawk: the beak lifts
    },
    dispose() {
      if (dead) return;
      dead = true;
      group.parent?.remove(group);
      freeProp(group);
    },
  };
  return actor;
}

// ---- step effects -------------------------------------------------------------------------------------------------
// The fish crates on the deck: where the cat hides from the gull. Solid like the Docks' yard props (their footprints join the walk's colliders while the props are out).
/** @typedef {{ list: (import('../../types/jobs.js').XZ & { r?: number; })[] | undefined; mine: { x: number; z: number; r: 0.45; }[]; prop: import('three').Group; }} CratesState */
/** @type {import('../../types/jobs.js').StepFx<CratesState>} */
const crates = {
  enter(/** @type {JobKit} */ k) {
    const list = k.session?.areaData?.colliders;
    const mine = Array.isArray(list) ? STACK_COLLIDERS.map((c) => ({ ...c })) : [];
    if (Array.isArray(list)) list.push(...mine);
    const prop = buildCrateStack();
    prop.position.set(STACK.x, DECK_Y, STACK.z);
    prop.rotation.y = STACK_YAW;
    k.scene.add(prop);
    return { list, mine, prop };
  },
  exit(f) {
    freeProp(f.prop);
    for (const c of f.mine) { const i = /** @type {NonNullable<typeof f.list>} */ (f.list).indexOf(c); if (i >= 0) /** @type {NonNullable<typeof f.list>} */ (f.list).splice(i, 1); }
  },
};

// The chase: a sparkle on the gull, and a ring spreads and it squawks each time it bolts (a visible "over here"); remembers where it was last.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; every: number; mode: string | null; rings: { emit(): void; update(dt: number): void; dispose(): void; }; }} ChaseState */
/** @type {import('../../types/jobs.js').StepFx<ChaseState>} */
const chase = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    LAST.gull = null;
    return { k, h, every: 0, mode: null, rings: buildRings(k.scene, () => { const s = h.moverState; return s ? { x: s.x, y: DECK_Y, z: s.z } : null; }, { reduced: k.reduced, every: 1e9, lift: 0.5 }) };
  },
  exit(f) { f.rings.dispose(); },
  update(f, /** @type {number} */ dt) {
    f.every -= dt;
    f.rings.update(dt);
    const s = f.h.moverState;
    if (!s) return;
    LAST.gull = { x: s.x, z: s.z };
    if (s.mode === 'bolt' && f.mode !== 'bolt') { f.rings.emit(); f.k.cues?.play('gull', { x: s.x, z: s.z }, { loop: false }); }
    f.mode = s.mode;
    if (f.every <= 0) { f.every = 0.4; f.k.sparkle.show(`step${f.h.i}`, { x: s.x, y: DECK_Y + 0.7, z: s.z }); }
  },
};

// The boy runs from wherever he stands to the pier's landward end while she hunts, so he is in sight when it ends.
const boyRuns = {
  enter(/** @type {JobKit} */ k) { k.cast?.actors?.get('kid')?.walkTo?.(KID_WAVE, KID_RUN_SPEED); return {}; },
  exit() {},
};

const _flagAt = new THREE.Vector3();
const flagCarry = {
  enter(/** @type {JobKit} */ k) { return { k, o: 0, c: false }; },
  update(f) {
    const it = f.k.session?.carry?.items?.list?.find?.((i) => i.id === 'seaside-flag') ?? null;
    const h = !!it && f.k.session?.carry?.mouth?.held?.id === 'seaside-flag';
    if (it?.mesh) f.o ||= it.mesh.scale.x;
    if (it?.mesh && h) {
      if (!f.c) it.mesh.scale.setScalar(f.o);
      it.mesh.getWorldPosition(_flagAt);
      f.k.sparkle.show('flag-glint', { x: _flagAt.x, y: _flagAt.y - 0.1, z: _flagAt.z });
    }
    if (h && !f.c) f.c = true;
    if (!h && f.c) { f.c = false; f.k.sparkle.hide('flag-glint'); }
  },
  exit(f) { f.k.sparkle.hide('flag-glint'); },
};

// The flag falls where the gull was caught, and the gull flies off, unharmed. Until it is picked up the sparkle marks it; once it is in her mouth the sparkle goes to the boy.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; step: import('../../types/jobs.js').JobStep; h: import('../../types/jobs.js').StepHandle; at: { x: number; z: number; }; placed: boolean; carried: boolean; t: number; base: number | null; kid: import('../../types/jobs.js').PlacedActor | null; wave: number; trot: boolean; }} DropState */
/** @type {import('../../types/jobs.js').StepFx<DropState>} */
const drop = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const cast = k.cast?.actors?.get('gull');
    const at = LAST.gull ?? { x: step.itemAt.x, z: step.itemAt.z };
    const cat = k.session.cat.position;
    if (cast) { cast.group.visible = true; cast.group.position.set(at.x, floorAt(k, at.x, at.z), at.z); cast.dropFlag(); cast.flyAway({ x: cat.x, z: cat.z }); }
    k.cues?.play('gull', at, { loop: false });
    const kid = k.cast?.actors?.get('kid') ?? null;
    kid?.walkTo?.(KID_WAVE, KID_RUN_SPEED);
    return { k, step, h, at, placed: false, carried: false, t: 0, base: null, kid, wave: 0, trot: false };
  },
  update(f, /** @type {number} */ dt) {
    f.t += dt;
    const { k, h } = f;
    if (!f.placed && h.itemId) {
      f.placed = true;
      if (!heldNow(k, h.itemId)) k.session.carry?.items?.placeAt?.(h.itemId, f.at.x, f.at.z);
      k.sparkle.show(`step${h.i}`, { x: f.at.x, y: floorAt(k, f.at.x, f.at.z) + 0.1, z: f.at.z });
    }
    const it = itemOf(k, h.itemId);
    if (it?.mesh && !heldNow(k, h.itemId) && f.placed) { // the flag floats and turns a little until it is picked up
      f.base ??= floorAt(k, it.mesh.position.x, it.mesh.position.z);
      it.mesh.position.y = f.base + 0.3 + (k.reduced ? 0 : 0.06 * Math.sin(f.t * 3));
      if (!k.reduced) it.mesh.rotation.y += dt * 1.6;
    }
    const holding = h.itemId && heldNow(k, h.itemId);
    boyActs(f, dt, /** @type {boolean} */ (holding));
    if (holding) f.base = null; // put down again it floats over the ground it is on
    if (holding && !f.carried) { f.carried = true; k.sparkle.show(`step${h.i}`, atGround(k, f.step.where, 0.4)); }
    if (!holding && f.carried) { f.carried = false; k.sparkle.hide(`step${h.i}`); } // dropped on the way (kindslive.js marks where)
  },
  exit() {},
};

// The boy waves at the pier's landward end until she has the flag; then he trots back to his castle ahead of her, and waits (looking back, waving) whenever she falls behind: following him is the step.
function boyActs(/** @type {DropState} */ f, /** @type {number} */ dt, /** @type {boolean} */ holding) {
  const kid = f.kid;
  if (!kid) return;
  const cat = f.k.session.cat.position, p = kid.group.position;
  if (holding) f.trot = true;
  if (f.trot) {
    if (Math.hypot(cat.x - p.x, cat.z - p.z) > KID_WAIT) { kid.walkTo({ x: p.x, z: p.z }, KID_TROT); kid.faceTo(cat); } // she has fallen back: he waits for her
    else kid.walkTo(KID_KNEEL, KID_TROT);
  }
  const stopped = f.trot ? Math.hypot(cat.x - p.x, cat.z - p.z) > KID_WAIT : Math.hypot(p.x - KID_WAVE.x, p.z - KID_WAVE.z) < 0.5;
  if (stopped && !f.trot) kid.faceTo(cat);
  f.wave -= dt;
  if (f.wave <= 0) { if (stopped) { kid.call(); f.wave = KID_WAVE_EVERY; } else f.wave = 0.5; }
}

// ---- the finish scene -----------------------------------------------------------------------------------------------
// The boy kneels at his mound and plants the flag on it: it rises from his hands to the top of the castle, and a bell rings. Reduced motion: the flag simply stands there.
function plantEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues, scene, actorCtx, cast } = ctx;
  const kid = cast?.adopt?.('kid') ?? createPersonActor(actorCtx, { kind: 'child', at: KID_KNEEL, yaw: yawTo(KID_KNEEL.x, KID_KNEEL.z, CASTLE.x, CASTLE.z), dress: CASTLE_KID_DRESS });
  const p = kid.group.position;
  if (Math.hypot(p.x - KID_KNEEL.x, p.z - KID_KNEEL.z) > 1.2) { p.x = KID_KNEEL.x; p.z = KID_KNEEL.z; } // a resumed walk: he was elsewhere
  kid.faceTo(CASTLE);
  kid.sit(); // kneels
  session.carry?.items?.take?.('seaside-flag'); // the one she carried is planted now
  const flag = buildItemMesh('flag');
  /** @type {NonNullable<typeof flag>} */ (flag).scale.setScalar(1.7);
  unlit(/** @type {import('three').Object3D} */ (flag));
  scene.add(/** @type {import('three').Object3D} */ (flag));
  const top = { x: CASTLE.x - 0.05, y: 0.2 + 0.1 * 1.4 * 1.7, z: CASTLE.z }; // the mound's top, and the pole's half length above it
  const hand = { x: KID_KNEEL.x, y: 0.45, z: KID_KNEEL.z - 0.35 };
  const put = (/** @type {number} */ u) => /** @type {NonNullable<typeof flag>} */ (flag).position.set(hand.x + (top.x - hand.x) * u, hand.y + (top.y - hand.y) * u + (reduced ? 0 : 0.18 * Math.sin(u * Math.PI)), hand.z + (top.z - hand.z) * u);
  put(reduced ? 1 : 0);
  const cat = session.cat.position;
  let t = 0, waved = false, rang = false, glanced = false;
  return {
    // he kneels on by his castle and its flag, and cheers now and then
    stay: stayWith(ctx, { at: CASTLE, actors: [kid], folk: true, lift: 1.5 }),
    update(/** @type {number} */ dt) {
      t += dt;
      if (!reduced) {
        if (t > 0.15 && !glanced) { glanced = true; kid.lookAt(cat); }
        if (t > 0.3 && !waved) { waved = true; kid.call(); }
        put(clamp01((t - 0.5) / 1.0));
        if (t > 1.5 && !rang) { rang = true; cues?.play('chime', { x: CASTLE.x, y: 0.3, z: CASTLE.z }, { loop: false, volume: 0.7 }); }
      }
      kid.update(dt);
      return t >= (reduced ? 1.2 : 2.3);
    },
    dispose() {
      freeProp(/** @type {import('three').Object3D} */ (flag));
      kid.dispose();
      session.areaData?.jobFlags?.restoreFolk?.(); // the world's own boy and gull are back for the rest of the walk
    },
  };
}


// ============================================================================================================================
// THE LUNCH (seaside-lunch): gulls wheel over the floating bag, the bag bobs, the fisherman cheers. THE BALL (seaside-ball): the kids' own pair and ball stand in for the beach's
// tossing pair and ball (which sit out), the ball hops from snag to snag and wobbles when stalked, a gust takes it to the towels, the kids run to it.
// ============================================================================================================================

// A gull gliding in a circle over the water, never diving: a cast actor (it is one of the gulls of the lunch job). opts: { cx, cz, radius, height, speed (turns a second), phase (radians) }.
function makeGlider(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const { root, wings } = buildGullBody(false);
  const group = new THREE.Group();
  group.name = 'critter-seagull';
  group.userData.noMerge = true;
  group.scale.setScalar(opts.scale ?? 1.5);
  group.add(root);
  actorCtx?.scene?.add(group);
  const reduced = !!actorCtx?.reducedMotion;
  const turn = (opts.speed ?? 0.12) * Math.PI * 2, phase = opts.phase ?? 0, dir = turn < 0 ? -1 : 1;
  let t = 0, dead = false;
  const place = () => {
    const a = phase + t * turn;
    group.position.set(/** @type {NonNullable<typeof opts.cx>} */ (opts.cx) + Math.cos(a) * /** @type {NonNullable<typeof opts.radius>} */ (opts.radius), (opts.height ?? 3.5) + (reduced ? 0 : 0.25 * Math.sin(t * 0.9 + phase)), /** @type {NonNullable<typeof opts.cz>} */ (opts.cz) + Math.sin(a) * /** @type {NonNullable<typeof opts.radius>} */ (opts.radius));
    group.rotation.y = Math.atan2(-Math.sin(a) * dir, Math.cos(a) * dir) + Math.PI; // along the circle
    root.rotation.z = -dir * 0.25; // banked into the turn
    foldWings(wings, 0, reduced ? 0 : 0.3 * Math.sin(t * 5 + phase));
  };
  place();
  return {
    group, voice: 'gull', type: 'seagull',
    lookAt() {}, faceTo() {}, walkTo() {}, sit() {}, call() {}, act() {},
    update(/** @type {number} */ dt) { if (dead) return; if (!reduced) t += dt; place(); },
    dispose() { if (dead) return; dead = true; group.parent?.remove(group); freeProp(group); },
  };
}

// The kids and the fisherman are the people kit's figures. A kid of the tossing pair stands with her arms up, as the beach's pair does.
function makeKid(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const a = createPersonActor(actorCtx, opts);
  a.act('juggle');
  return a;
}

// The bobbing lunch bag: drawn on the waves from the first step (the world's sandwich item is only made at the carry), then the item's own drawing is bobbed until she lifts it.
/** @typedef {{ mesh: import('three').Group; t: number; k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; }} LunchBagState */
/** @type {import('../../types/jobs.js').StepFx<LunchBagState>} */
const lunchBag = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const mesh = buildItemMesh('sandwich') ?? new THREE.Group();
    mesh.scale.setScalar(2.8);
    unlit(mesh);
    mesh.position.set(LUNCH_BAG.x, BAG_BOB, LUNCH_BAG.z);
    k.scene.add(mesh);
    return { mesh, t: 0, k, h };
  },
  update(f, /** @type {number} */ dt) {
    f.t += dt;
    const it = itemOf(f.k, f.h.itemId), held = !!f.h.itemId && heldNow(f.k, f.h.itemId);
    const real = it?.mesh && !held ? it.mesh : null;
    f.mesh.visible = !real && !held;
    const y = BAG_BOB + (f.k.reduced ? 0 : 0.05 * Math.sin(f.t * 2.2));
    f.mesh.position.y = y;
    if (real) { real.position.y = y; if (!f.k.reduced) real.rotation.y += dt * 0.6; }
  },
  exit(f) { freeProp(f.mesh); },
};

// ---- the ball ------------------------------------------------------------------------------------------------------------
const stash = (/** @type {import('three').Scene} */ scene, /** @type {string} */ name) => { const o = scene?.getObjectByName?.(name) ?? null; return o ? { o, was: o.visible } : null; };
// A ball that hops along the sand (an arc every couple of metres, rolling), sits still and wobbles when she stalks near it, and stands in for the world's tossing pair's ball: while it is in the job the
// beach's own pair and ball are out of sight (found in the scene by the names seasidefolk.js gives them), and back when it is freed.
function makeBall(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const g = buildBall(BALL_R);
  const group = new THREE.Group();
  group.name = 'job-ball-actor';
  group.userData.noMerge = true;
  group.add(g);
  const at = opts.at ?? { x: 0, z: 0 };
  const floor = (/** @type {number} */ x, /** @type {number} */ z) => (actorCtx?.groundY ? actorCtx.groundY(x, z) : 0);
  group.position.set(at.x, floor(at.x, at.z) + BALL_R, at.z);
  actorCtx?.scene?.add(group);
  const sc = k?.scene ?? actorCtx?.scene;
  const hidden = [...TOSS_IDS.map((id) => `seasideFolk:${id}`), 'seasideBall'].flatMap((n) => stash(sc, n) ?? []);
  for (const h of hidden) h.o.visible = false;
  const reduced = !!actorCtx?.reducedMotion;
  let dest = /** @type {{ x: number, z: number } | null} */ (null), speed = BALL_SPEED, travelled = 0, t = 0, wobble = 0, dead = false;
  return {
    group, voice: 'rattle', type: 'ball',
    lookAt() {}, faceTo() {}, sit() { dest = null; },
    walkTo(/** @type {WalkTarget} */ p, s = BALL_SPEED) { dest = { x: p.x, z: p.z }; speed = s > 2 ? s : BALL_SPEED; }, // (a recipe's own slow walk is the beach's gust: always at ball speed)
    call() { wobble = 0.9; },
    act(/** @type {string} */ a) { if (a === 'call' || a === 'hop' || a === 'shoo') wobble = 0.9; },
    update(/** @type {number} */ dt) {
      if (dead) return;
      t += dt;
      wobble = Math.max(0, wobble - dt);
      const p = group.position;
      let moving = false;
      if (dest) {
        const d = Math.hypot(dest.x - p.x, dest.z - p.z), most = speed * dt;
        if (d <= most || d < 1e-6) { p.x = dest.x; p.z = dest.z; dest = null; }
        else { p.x += ((dest.x - p.x) / d) * most; p.z += ((dest.z - p.z) / d) * most; travelled += most; moving = true; g.rotation.x += (most / BALL_R); }
      }
      const base = floor(p.x, p.z) + BALL_R;
      p.y = base + (moving && !reduced ? 0.55 * Math.abs(Math.sin(travelled * 1.3)) : 0);
      const cat = k?.session?.cat?.position;
      const near = cat ? Math.hypot(cat.x - p.x, cat.z - p.z) < 5 : false;
      g.rotation.z = !moving && !reduced && (near || wobble > 0) ? 0.22 * Math.sin(t * 11) : 0; // she stalks it: it wobbles, ready to skip
    },
    dispose() {
      if (dead) return;
      dead = true;
      group.parent?.remove(group);
      freeProp(group);
      for (const h of hidden) h.o.visible = h.was;
    },
  };
}

// The hunt's sparkle on the ball and a rattle (and a ring) each time it skips away; remembers where it was when she caught it.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; every: number; mode: string | null; rings: { emit(): void; update(dt: number): void; dispose(): void; }; }} BallfxState */
/** @type {import('../../types/jobs.js').StepFx<BallfxState>} */
const ballfx = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    LAST.ball = null;
    return { k, h, every: 0, mode: null, rings: buildRings(k.scene, () => { const s = h.moverState; return s ? { x: s.x, y: 0.1, z: s.z } : null; }, { reduced: k.reduced, every: 1e9, lift: 0.4 }) };
  },
  exit(f) { f.rings.dispose(); },
  update(f, /** @type {number} */ dt) {
    f.every -= dt;
    f.rings.update(dt);
    const s = f.h.moverState;
    if (!s) return;
    LAST.ball = { x: s.x, z: s.z };
    if (s.mode === 'bolt' && f.mode !== 'bolt') { f.rings.emit(); f.k.cues?.play('rattle', { x: s.x, z: s.z }, { loop: false }); }
    f.mode = s.mode;
    if (f.every <= 0) { f.every = 0.4; f.k.sparkle.show(`step${f.h.i}`, { x: s.x, y: 0.9, z: s.z }); }
  },
};

// The gust: the ball skips on to the towels and stays there, and the kids run down the sand after it.
const gust = {
  enter(/** @type {JobKit} */ k) {
    const ball = k.cast?.actors?.get('ball');
    ball?.walkTo?.(BALL_REST, BALL_SPEED);
    const from = LAST.ball ?? ball?.group?.position ?? BALL_REST;
    k.cues?.play('rattle', { x: from.x, z: from.z }, { loop: false });
    k.cast?.actors?.get('adult')?.walkTo?.({ x: BALL_REACH.x + 1.6, z: BALL_REACH.z - 1.8 }, KIDS_RUN_SPEED);
    k.cast?.actors?.get('kid')?.walkTo?.({ x: BALL_REACH.x + 2.6, z: BALL_REACH.z - 0.6 }, KIDS_RUN_SPEED);
    return {};
  },
  exit() {},
};

// ---- the finishes ------------------------------------------------------------------------------------------------------
// The cast takes a bow: the ones named cheer (a wave), a chime, a glint, 2.4 s (1.4 reduced). The item she brought (if any) is put away at the end.
function cheerEnding(/** @type {string[]} */ whos, /** @type {import('../../types/jobs.js').JobPoint} */ where, /** @type {string | null} */ itemId = null) {
  return (/** @type {import('../../types/jobs.js').EndingCtx} */ ctx) => {
    const { reduced, session, cues, sparkle, cast } = ctx;
    const crew = whos.map((/** @type {string} */ w) => cast?.adopt?.(w)).filter(Boolean);
    for (const a of crew) /** @type {NonNullable<typeof a>} */ (a).call?.();
    let t = 0, glinted = false, chimed = false;
    return {
      // they stay out, cheering
      stay: stayWith(ctx, { at: where, actors: crew, folk: true, lift: 1.5, dist: 4.5, height: 2 }),
      update(/** @type {number} */ dt) {
        t += dt;
        for (const a of crew) /** @type {NonNullable<typeof a>} */ (a).update?.(dt);
        if (!glinted && t > 0.3) { glinted = true; sparkle?.show?.('seaside-cheer', { x: where.x, y: (where.y ?? 0) + 0.8, z: where.z }); }
        if (!chimed && t > 0.9) { chimed = true; cues?.play('chime', { x: where.x, z: where.z }, { loop: false, volume: 0.6 }); }
        return t >= (reduced ? 1.4 : 2.4);
      },
      dispose() {
        sparkle?.hide?.('seaside-cheer');
        if (itemId) session.carry?.items?.take?.(itemId);
      },
    };
  };
}

let registered = false;
export function registerSeasideActs() {
  if (registered) return;
  registered = true;
  registerActor('seaside-gull', makeGull);
  registerActor('seaside-ward', makeStandIn); // the sneak's watcher: the cast's gull, handed to a step
  registerStepFx('seaside-crates', crates);
  registerStepFx('seaside-chase', chase);
  registerStepFx('seaside-drop', drop);
  registerStepFx('seaside-boy', boyRuns);
  registerStepFx('seaside-flag-carry', flagCarry);
  registerEnding('seaside-plant', plantEnding);
  registerActor('seaside-glider', makeGlider);
  registerActor('seaside-kid', makeKid);
  registerActor('seaside-ball', makeBall);
  registerPersonDress('fisher', FISHER_DRESS);
  registerStepFx('seaside-bag', lunchBag);
  registerStepFx('seaside-ballfx', ballfx);
  registerStepFx('seaside-gust', gust);
  registerEnding('seaside-cheer', cheerEnding(['fisher', 'g0', 'g1', 'g2'], { ...FISHER, y: DECK_Y }, 'seaside-lunch'));
  registerEnding('seaside-toss', cheerEnding(['adult', 'kid', 'ball'], BALL_REST));
}
