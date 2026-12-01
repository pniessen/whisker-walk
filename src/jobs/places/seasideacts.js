// =============================================================================
// PLACE JOBS, THE SEASIDE: ACTORS, STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerSeasideActs() is called once, from seaside.js.
// The thief: a herring gull (about twice life size, so it reads from the beach) with the little boy's flag in its beak. It sits on the pier's first post (the world's own gull of that
// post sits this walk out, so there is never a second one), turns its head while the cat creeps along the deck, hops down and runs when she gets near, and when she pounces it lets
// go of the flag and flies off, unhurt. It is one actor in the job's cast; the sneak's watcher is a stand-in for it ('seaside-ward'), as the Market's stray has one.
// Also: the fish crates on the deck (the thing to hide behind, solid like the Docks' yard props), the chase's rings and sparkle, the flag where it fell, and the finish: the boy kneels
// at his mound and plants the flag. No text anywhere. Reduced motion: no flap or bob, the gull is simply gone after the pounce.
// =============================================================================
import { registerActor, registerStepFx, atGround } from '../kindslive.js';
import { registerEnding } from '../live.js';
import { createPersonActor } from '../actors.js';
import { buildItemMesh } from '../itemmeshes.js';
import { buildRings } from '../fx.js';
import { THREE, litMaterial } from '../tools.js';
import { bake, boxTris, prismTris, freeProp, buildCrateStack } from './docksprops.js';
import { DECK, DECK_Y, CASTLE, KID_KNEEL, KID_WAVE, STACK, STACK_YAW, STACK_COLLIDERS } from './seasidedata.js';

const yawTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z) + Math.PI; // the cat, critter and person models face -z
const wrap = (a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const onDeck = (x, z) => x >= DECK.minX && x <= DECK.maxX && z >= DECK.minZ && z <= DECK.maxZ;
const floorAt = (k, x, z) => (k?.groundY ? k.groundY(x, z) : 0) + (onDeck(x, z) ? DECK_Y : 0);
const heldNow = (k, id) => k.session?.carry?.mouth?.held?.id === id;
const itemOf = (k, id) => k.session?.carry?.items?.list?.find?.((it) => it.id === id) ?? null;
const unlit = (root) => root.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });

const GULL_SCALE = 2; // about a metre long: it must read from across the beach
const KID_RUN_SPEED = 2.8, KID_TROT = 2.4, KID_WAIT = 6, KID_WAVE_EVERY = 2.6;
const TURN = 6, HOP_SECONDS = 0.55, FLY_SPEED = 4.2, FLY_RISE = 2.4, FLY_SECONDS = 3.2;
// What the last hunt left behind: where the gull was when she caught it (null on a resumed walk: the flag lies at the first bolt-hole).
const LAST = { gull: /** @type {{ x: number, z: number } | null} */ (null) };

// ---- the gull's body ----------------------------------------------------------------------------------------------------
const WHITE = 0xf6f4ef, GREY = 0xa9b0b9, TIP = 0x22252a, YELLOW = 0xf2b522, RED = 0xd9322b, ORANGE = 0xf08a24, DARK = 0x1b1b1d;
function lit(parts) {
  const m = new THREE.Mesh(bake(parts), litMaterial(0xffffff, { vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
  m.castShadow = false; m.userData.noCast = true;
  return m;
}
// Faces -z, stands on y = 0. -> { root, head, wings: [right, left] pivots, flag } (the flag, when the gull has it, is a child of the head).
/** @type {[number, number, number]} */ const HEAD_AT = [0, 0.3, -0.17]; // the neck, in the gull's own frame
/** @type {[number, number]} */ const SHOULDER = [0.27, 0.02]; // a wing's joint: height and z (its x is SHOULDER_X either side)
const SHOULDER_X = 0.085;
function buildGullBody(withFlag) {
  const root = new THREE.Group();
  root.add(lit([
    { tris: prismTris(7, 0.075, 0.4), color: WHITE, at: [0, 0.2, 0], rot: [Math.PI / 2, 0, 0], scale: [1.15, 1, 1] },
    { tris: boxTris(0.17, 0.02, 0.26), color: GREY, at: [0, 0.285, 0.04] },
    { tris: boxTris(0.1, 0.02, 0.14), color: WHITE, at: [0, 0.21, 0.28] },
    ...[-1, 1].flatMap((s) => [
      { tris: boxTris(0.015, 0.15, 0.015), color: ORANGE, at: [s * 0.04, 0.075, 0] },
      { tris: boxTris(0.05, 0.01, 0.07), color: ORANGE, at: [s * 0.04, 0.005, -0.02] },
    ]),
  ]));
  const head = new THREE.Group();
  head.position.set(...HEAD_AT);
  head.add(lit([
    { tris: prismTris(6, 0.056, 0.11), color: WHITE, at: [0, 0.04, -0.03] },
    { tris: boxTris(0.032, 0.028, 0.11), color: YELLOW, at: [0, 0.03, -0.14] },
    { tris: boxTris(0.014, 0.014, 0.02), color: RED, at: [0, 0.012, -0.17] },
    ...[-1, 1].map((s) => ({ tris: boxTris(0.012, 0.012, 0.012), color: DARK, at: [s * 0.046, 0.055, -0.06] })),
  ]));
  let flag = /** @type {import('three').Object3D | null} */ (null);
  if (withFlag) {
    flag = buildItemMesh('flag'); // gripped by its foot in the beak, the red flag up over the head
    /** @type {NonNullable<typeof flag>} */ (flag).scale.setScalar(1.2);
    /** @type {NonNullable<typeof flag>} */ (flag).position.set(0, 0.03 + 0.17, -0.2);
    unlit(flag);
    head.add(/** @type {NonNullable<typeof flag>} */ (flag));
  }
  root.add(head);
  const wings = [1, -1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * SHOULDER_X, SHOULDER[0], SHOULDER[1]);
    const w = lit([
      { tris: boxTris(0.5, 0.012, 0.24), color: GREY, at: [s * 0.25, 0, 0.02] },
      { tris: boxTris(0.12, 0.012, 0.2), color: TIP, at: [s * 0.56, 0, 0.04] },
    ]);
    pivot.add(w);
    root.add(pivot);
    return pivot;
  });
  return { root, head, wings, flag };
}
function foldWings(wings, k, flap = 0) { // k 1 folded along the body, 0 spread; flap in radians (spread only)
  wings.forEach((p, i) => {
    const s = i === 0 ? 1 : -1;
    p.rotation.set(0, -s * (Math.PI / 2) * k, s * flap * (1 - k));
    p.scale.x = 0.55 + 0.45 * (1 - k);
  });
}

// ---- the gull actor ------------------------------------------------------------------------------------------------------
// opts: { at: { x, z, y? } (y: the post's top), yaw, flag (in its beak) }. The usual actor API, plus dropFlag() and flyAway(from).
//  - perched (at.y given): it stays on the post, turning to face what it is told to, until something moves it: the mover puts it at its first bolt-hole (the deck below) and it HOPS down there;
//  - on the ground it walks and runs at the pace it is told (a waddle), always on the floor under it (the pier's deck is 0.25 above the sand);
//  - flyAway(from): wings out, up and away from `from`, gone after a few seconds (at once when motion is reduced).
function makeGull(actorCtx, opts, k) {
  const { root, head, wings, flag } = buildGullBody(!!opts.flag);
  const group = new THREE.Group();
  group.name = 'critter-seagull';
  group.userData.noMerge = true;
  group.scale.setScalar(opts.scale ?? GULL_SCALE);
  group.add(root);
  const at = opts.at ?? { x: 0, z: 0 };
  const perch = Number.isFinite(at.y) ? { x: at.x, y: at.y, z: at.z } : null;
  group.position.set(at.x, perch ? perch.y : floorAt(k, at.x, at.z), at.z);
  group.rotation.y = opts.yaw ?? 0;
  actorCtx?.scene?.add(group);
  const reduced = !!actorCtx?.reducedMotion;
  const pos = group.position;
  let dest = /** @type {{ x: number, z: number } | null} */ (null), speed = 1.5, yawGoal = /** @type {number | null} */ (null), perched = !!perch, hop = /** @type {{ t: number, from: { x: number, y: number, z: number }, to: { x: number, z: number } } | null} */ (null), fly = /** @type {{ dx: number, dz: number, t: number, y0: number } | null} */ (null), hasFlag = !!flag;
  let t = 0, callT = 0, hopT = 0, moving = false, dead = false;
  foldWings(wings, 1);
  const face = (x, z) => { yawGoal = yawTo(pos.x, pos.z, x, z); if (reduced) { group.rotation.y = yawGoal; yawGoal = null; } };
  const actor = {
    group, voice: 'gull', type: 'seagull',
    lookAt(p) { if (p) face(p.x, p.z); },
    faceTo(p) { if (p) face(p.x, p.z); },
    walkTo(p, s = 1.5) { dest = { x: p.x, z: p.z }; speed = s; },
    sit() { dest = null; },
    call() { callT = 0.9; },
    act(a) { if (a === 'shoo' || a === 'hop') hopT = 0.35; else if (a === 'call') actor.call(); },
    dropFlag() { if (flag?.parent) { flag.parent.remove(flag); freeProp(flag); } hasFlag = false; },
    flyAway(from) {
      if (reduced) { group.visible = false; return; }
      const dx = pos.x - from.x, dz = pos.z - from.z, d = Math.hypot(dx, dz) || 1;
      fly = { dx: dx / d, dz: dz / d, t: 0, y0: pos.y };
      dest = null; perched = false; hop = null;
      group.rotation.y = yawTo(0, 0, /** @type {NonNullable<typeof fly>} */ (fly).dx, /** @type {NonNullable<typeof fly>} */ (fly).dz);
    },
    get hasFlag() { return hasFlag; },
    update(dt) {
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
        hop = { t: 0, from: { ...perch }, to: { x: pos.x, z: pos.z } };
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

// The sneak's watcher is a step actor, and step actors are freed when the step ends; the gull lives in the cast. So the watcher gets a stand-in that hands everything to the cast's gull and frees nothing.
function makeWard(actorCtx, opts, k) {
  const base = k?.cast?.actors?.get(opts.of);
  if (!base) return null;
  return {
    group: base.group, voice: 'gull',
    lookAt: (q) => base.lookAt?.(q), faceTo: (q) => base.faceTo?.(q), walkTo: (q, s) => base.walkTo?.(q, s), sit: () => base.sit?.(), call: () => base.call?.(), act: (a) => base.act?.(a),
    update() {}, dispose() {},
  };
}

// ---- step effects -------------------------------------------------------------------------------------------------
// The fish crates on the deck: where the cat hides from the gull. Solid like the Docks' yard props (their footprints join the walk's colliders while the props are out).
const crates = {
  enter(k) {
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
    for (const c of f.mine) { const i = f.list.indexOf(c); if (i >= 0) f.list.splice(i, 1); }
  },
};

// The chase: a sparkle on the gull, and a ring spreads and it squawks each time it bolts (a visible "over here"); remembers where it was last.
const chase = {
  enter(k, step, h) {
    LAST.gull = null;
    return { k, h, every: 0, mode: null, rings: buildRings(k.scene, () => { const s = h.moverState; return s ? { x: s.x, y: DECK_Y, z: s.z } : null; }, { reduced: k.reduced, every: 1e9, lift: 0.5 }) };
  },
  exit(f) { f.rings.dispose(); },
  update(f, dt) {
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
  enter(k) { k.cast?.actors?.get('kid')?.walkTo?.(KID_WAVE, KID_RUN_SPEED); return {}; },
  exit() {},
};

// The flag falls where the gull was caught, and the gull flies off, unharmed. Until it is picked up the sparkle marks it; once it is in her mouth the sparkle goes to the boy.
const drop = {
  enter(k, step, h) {
    const cast = k.cast?.actors?.get('gull');
    const at = LAST.gull ?? { x: step.itemAt.x, z: step.itemAt.z };
    const cat = k.session.cat.position;
    if (cast) { cast.group.visible = true; cast.group.position.set(at.x, floorAt(k, at.x, at.z), at.z); cast.dropFlag(); cast.flyAway({ x: cat.x, z: cat.z }); }
    k.cues?.play('gull', at, { loop: false });
    const kid = k.cast?.actors?.get('kid') ?? null;
    kid?.walkTo?.(KID_WAVE, KID_RUN_SPEED);
    return { k, step, h, at, placed: false, carried: false, t: 0, base: null, kid, wave: 0, trot: false };
  },
  update(f, dt) {
    f.t += dt;
    const { k, h } = f;
    if (!f.placed && h.itemId) {
      f.placed = true;
      if (!heldNow(k, h.itemId)) k.session.carry?.items?.placeAt?.(h.itemId, f.at.x, f.at.z);
      k.sparkle.show(`step${h.i}`, { x: f.at.x, y: floorAt(k, f.at.x, f.at.z) + 0.1, z: f.at.z });
    }
    const it = itemOf(k, h.itemId);
    if (it?.mesh && !heldNow(k, h.itemId) && f.placed) { // the flag floats and turns a little until it is picked up
      f.base ??= floorAt(k, f.at.x, f.at.z);
      it.mesh.position.y = f.base + 0.3 + (k.reduced ? 0 : 0.06 * Math.sin(f.t * 3));
      if (!k.reduced) it.mesh.rotation.y += dt * 1.6;
    }
    const holding = h.itemId && heldNow(k, h.itemId);
    boyActs(f, dt, holding);
    if (holding && !f.carried) { f.carried = true; k.sparkle.show(`step${h.i}`, atGround(k, f.step.where, 0.4)); }
    if (!holding && f.carried) { f.carried = false; k.sparkle.show(`step${h.i}`, { x: f.at.x, y: floorAt(k, f.at.x, f.at.z) + 0.1, z: f.at.z }); } // dropped on the way
  },
  exit() {},
};

// The boy waves at the pier's landward end until she has the flag; then he trots back to his castle ahead of her, and waits (looking back, waving) whenever she falls behind: following him is the step.
function boyActs(f, dt, holding) {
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
function plantEnding(ctx) {
  const { reduced, session, cues, scene, actorCtx, cast } = ctx;
  const kid = cast?.adopt?.('kid') ?? createPersonActor(actorCtx, { kind: 'child', at: KID_KNEEL, yaw: yawTo(KID_KNEEL.x, KID_KNEEL.z, CASTLE.x, CASTLE.z) });
  const p = kid.group.position;
  if (Math.hypot(p.x - KID_KNEEL.x, p.z - KID_KNEEL.z) > 1.2) { p.x = KID_KNEEL.x; p.z = KID_KNEEL.z; } // a resumed walk: he was elsewhere
  kid.faceTo(CASTLE);
  kid.sit(); // kneels
  session.carry?.items?.take?.('seaside-flag'); // the one she carried is planted now
  const flag = buildItemMesh('flag');
  /** @type {NonNullable<typeof flag>} */ (flag).scale.setScalar(1.7);
  unlit(flag);
  scene.add(flag);
  const top = { x: CASTLE.x - 0.05, y: 0.2 + 0.1 * 1.4 * 1.7, z: CASTLE.z }; // the mound's top, and the pole's half length above it
  const hand = { x: KID_KNEEL.x, y: 0.45, z: KID_KNEEL.z - 0.35 };
  const put = (u) => /** @type {NonNullable<typeof flag>} */ (flag).position.set(hand.x + (top.x - hand.x) * u, hand.y + (top.y - hand.y) * u + (reduced ? 0 : 0.18 * Math.sin(u * Math.PI)), hand.z + (top.z - hand.z) * u);
  put(reduced ? 1 : 0);
  let t = 0, waved = false, rang = false;
  return {
    update(dt) {
      t += dt;
      if (!reduced) {
        if (t > 0.3 && !waved) { waved = true; kid.call(); }
        put(clamp01((t - 0.5) / 1.0));
        if (t > 1.5 && !rang) { rang = true; cues?.play('chime', { x: CASTLE.x, y: 0.3, z: CASTLE.z }, { loop: false, volume: 0.7 }); }
      }
      kid.update(dt);
      return t >= (reduced ? 1.2 : 2.3);
    },
    dispose() {
      freeProp(flag);
      kid.dispose();
      session.areaData?.jobFlags?.restoreFolk?.(); // the world's own boy and gull are back for the rest of the walk
    },
  };
}

let registered = false;
export function registerSeasideActs() {
  if (registered) return;
  registered = true;
  registerActor('seaside-gull', makeGull);
  registerActor('seaside-ward', makeWard);
  registerStepFx('seaside-crates', crates);
  registerStepFx('seaside-chase', chase);
  registerStepFx('seaside-drop', drop);
  registerStepFx('seaside-boy', boyRuns);
  registerEnding('seaside-plant', plantEnding);
}
