// =============================================================================
// PLACE JOBS, THE DOCKS: ACTORS, STEP EFFECTS AND FINISH SCENES (task 20). Lazy jobs chunk only. registerDocksActs() is called once, from docks.js.
// What the kids see and hear is made here: the gulls over the shed, the fishmonger's yard, the alley's rat holes and rattling can, the shy rats and
// the key rat's glint, the kitten that scrambles down the crates, the barge door and its lantern. No text anywhere: every effect is a picture or a sound.
// =============================================================================
import { registerActor, registerPersonDress, registerStepFx, atGround } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { reunion } from '../cuddle.js';
import { createCatActor, createCritterActor, createAdoptActor } from '../actors.js';
import { buildItemMesh } from '../itemmeshes.js';
import { THREE, buildCat, animateCat, aimHead } from '../tools.js';
import { buildRings } from '../fx.js';
import {
  buildCrateStack, buildBarrow, buildSardineCrate, buildHole, buildCan, buildGull, buildBargeDoor, buildBargeInterior, buildBargeLantern, buildCosyBox, glowMesh,
  prismTris, freeProp, BARGE_LANTERN, BARGE_DOOR,
} from './docksprops.js';
import {
  YARD_COLLIDERS, MARKET_GOAL, SALTY, CAB, SHED, STACK, BARROW, SARDINE_CRATE, HOLES, CAN, BOX_AT, MOTHER_END, SALTY_COAT, SALTY_SCARS, VILLAGER_HOME, VILLAGER_AWAY,
} from './docksdata.js';
/** @typedef {import('../../types/jobs.js').PlacedActor} PlacedActor */
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').JobNode} JobNode */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */

const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));
const yawTo = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat and critter models face -z
const dist2 = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const GULL_C = MARKET_GOAL; // the gulls circle low over the market yard
const gy = (/** @type {import('../../types/jobs.js').Grounded} */ k, /** @type {number} */ x, /** @type {number} */ z) => (k.groundY ? k.groundY(x, z) : 0);

// What the last hunt left behind: where the rat was caught, so the key drops there (null on a resumed walk: the key lies at the corner); and how far
// the barge door is already open (0 shut, 1 wide) when she arrives with the key, so the ending swings it on from there.
const LAST = { rat: /** @type {{ x: number, z: number } | null} */ (null), door: 0 };
export const resetDocksState = () => { LAST.rat = null; LAST.door = 0; };

// ---- actors -----------------------------------------------------------------------------------------------
const heldNow = (/** @type {JobKit} */ k, /** @type {string | undefined} */ id) => k.session?.carry?.mouth?.held?.id === id;
const itemOf = (/** @type {JobKit} */ k, /** @type {string | undefined} */ id) => k.session?.carry?.items?.list?.find?.((it) => it.id === id) ?? null;

// A rat: a critter a bit bigger than life (it must read from across an alley), a key in its mouth when `key`, a little glint on the key.
//   mode 'shy' (a hole's rat): pops its head out now and then with a squeak while the cat is within a few metres, and dives into its hole when she is close.
//   mode 'peek' (the key rat in its hole): the same, but it never dives: it waits at the hole with the key glinting.
//   any other mode: a plain rat the movers drive.
/** @type {[number, number, number]} */ const IN_MOUTH = [0, 0.09, -0.2]; // the key, in the rat group's own frame: at the snout
function makeRat(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const base = createCritterActor(actorCtx, { type: 'rat', at: opts.at, yaw: opts.yaw ?? 0 });
  base.group.scale.setScalar(opts.scale ?? 2);
  let glint = /** @type {ReturnType<typeof glowMesh> | null} */ (null);
  if (opts.key) {
    const key = /** @type {InstanceType<typeof THREE.Group>} */ (buildItemMesh('key'));
    key.scale.setScalar(2.2); // a big gold key
    key.rotation.y = Math.PI / 2;
    key.position.set(...IN_MOUTH);
    base.group.add(key);
    glint = glowMesh(prismTris(6, 0.09, 0.09), 0xfff2c8, 0.9);
    glint.position.set(IN_MOUTH[0], IN_MOUTH[1] + 0.08, IN_MOUTH[2]);
    base.group.add(glint);
  }
  // a runner (opts.route): dashes along the route when told to walk, with a trail of dust, and is gone at the end
  const route = Array.isArray(opts.route) ? opts.route : null;
  let leg = -1, puffT = 0;
  const trail = route || opts.mode === 'shy' || opts.mode === 'peek' ? [0, 1, 2].map(() => { const p = glowMesh(prismTris(8, 0.16, 0.12), 0xd2bd9a, 0); p.visible = false; actorCtx.scene?.add(p); return { p, age: -1 }; }) : [];
  const rawWalk = base.walkTo;
  const runLeg = () => rawWalk(/** @type {NonNullable<typeof route>} */ (route)[leg], opts.speed ?? 6);
  if (route) base.walkTo = () => { if (leg < 0) { leg = 0; runLeg(); } };
  const mode = opts.mode ?? 'plain';
  const home = { x: base.group.position.x, z: base.group.position.z };
  const hole = opts.hole ?? null; // { x, z } inside the wall: where a shy rat dives to
  let t = (opts.phase ?? 0) * 3, nextPop = 1 + (opts.phase ?? 0) * 2, hidden = false, diving = false;
  const reduced = !!k?.reduced;
  const update = base.update;
  base.update = (dt) => {
    update(dt);
    t += dt;
    if (glint) glint.scale.setScalar(reduced ? 1 : 0.7 + 0.5 * Math.abs(Math.sin(t * 5)));
    if (route && leg >= 0 && base.group.visible) {
      const gp = base.group.position;
      puffT -= dt;
      if (puffT <= 0 && !reduced) { puffT = 0.12; const q = trail.find((x) => x.age < 0); if (q) { q.age = 0; q.p.visible = true; q.p.position.set(gp.x, gp.y + 0.12, gp.z); } }
      if (dist2(gp, route[leg]) < 0.3) { if (leg + 1 < route.length) { leg += 1; runLeg(); } else { base.group.visible = false; leg = route.length; } }
    }
    for (const q of trail) {
      if (q.age < 0) continue;
      q.age += dt;
      if (q.age > 0.9) { q.age = -1; q.p.visible = false; continue; }
      q.p.material.opacity = 0.5 * (1 - q.age / 0.9); q.p.scale.setScalar(1 + q.age * 2.5); q.p.position.y += dt * 0.25;
    }
    if (mode !== 'shy' && mode !== 'peek') return;
    const cat = k?.session?.cat?.position;
    if (!cat || hidden) return;
    const d = dist2(cat, home);
    if (mode === 'shy' && d < 1.9 && !diving) {
      diving = true;
      base.walkTo(hole ?? home, 3);
    }
    if (diving && dist2(base.group.position, hole ?? home) < 0.1) { hidden = true; base.group.visible = false; }
    if (!diving && d < 12 && t >= nextPop) {
      nextPop = t + 3.6 + (opts.phase ?? 0) * 1.5;
      base.act('hop');
      k.cues?.play('squeak', home, { loop: false, volume: 0.7 });
      for (let n = 0; n < 2; n++) { const q = trail.find((x) => x.age < 0); if (q) { q.age = n * 0.2 - 0.0; q.p.visible = true; q.p.position.set(home.x, gy(k, home.x, home.z) + 0.2, home.z); } } // a little puff as it pops out
    }
  };
  const disposeRat = base.dispose;
  base.dispose = () => { for (const q of trail) freeProp(q.p); disposeRat(); };
  return base;
}

// The kitten on the roof: a small cat that sits at the parapet and, when told to walk, scrambles down `route` (fire escape, crates, ground) and
// then is gone: the kitten the cat picks up is the carry item lying where it landed (shown only once it has landed, so there are never two).
function makeKitten(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const base = createCatActor(actorCtx, { breed: 'tabby', scale: 0.6, at: opts.at, yaw: opts.yaw ?? 0, name: 'dock-kitten' });
  const route = Array.isArray(opts.route) ? opts.route : null;
  let leg = -1, landed = false;
  const baseWalk = base.walkTo;
  const walkLeg = () => baseWalk(/** @type {NonNullable<typeof route>} */ (route)[leg], 2.4);
  base.walkTo = (p, speed) => { if (!route) baseWalk(p, speed); else if (leg < 0 && !waiting) { base.group.visible = true; waiting = true; } };
  let pause = 0, paused = false, waiting = false, wait = Number(opts.wait) || 0; // `wait`: it sits on the ledge, seen, looking down at her, before it starts down
  const update = base.update;
  const settle = (/** @type {boolean} */ show) => { const it = itemOf(k, opts.itemId); if (it?.mesh && !heldNow(k, opts.itemId)) it.mesh.visible = show; };
  base.update = (dt) => {
    update(dt);
    if (!route || !opts.itemId) return;
    if (!landed) settle(false); // the item waits, unseen, until the kitten has landed
    if (waiting) {
      base.lookAt(k.session.cat.position);
      if ((wait -= dt) > 0) return;
      base.lookAt(null); waiting = false; leg = 0; walkLeg();
    }
    if (pause > 0) { // halfway down it stops and looks back up at the cat
      pause -= dt;
      base.lookAt(k.session.cat.position); base.faceTo(k.session.cat.position);
      if (pause <= 0) { base.lookAt(null); leg += 1; walkLeg(); }
      return;
    }
    if (leg >= 0 && !landed) {
      const p = base.group.position, to = route[leg];
      if (dist2(p, to) < 0.12 && Math.abs(p.y - (to.y ?? p.y)) < 0.12) {
        if (/** @type {import('../../types/jobs.js').WalkTarget} */ (to).pause && !paused) { paused = true; pause = /** @type {number} */ (/** @type {import('../../types/jobs.js').WalkTarget} */ (to).pause); base.sit?.(); return; }
        if (leg + 1 < route.length) { leg += 1; walkLeg(); } else { landed = true; base.group.visible = false; settle(true); }
      }
    }
  };
  const dispose = base.dispose;
  base.dispose = () => { if (route && !landed && opts.itemId) settle(true); dispose(); };
  return base;
}

// ---- step effects -------------------------------------------------------------------------------------------
function placeProp(/** @type {JobKit} */ k, /** @type {import('three').Object3D} */ obj, /** @type {import('../../types/jobs.js').XZ} */ spot, yaw = 0) {
  obj.position.set(spot.x, gy(k, spot.x, spot.z), spot.z);
  obj.rotation.y = yaw;
  k.scene.add(obj);
  return obj;
}

// The fish market's yard: the crate stack and the barrow (the fishmonger's hides) and the sardine crate (what the sneak is for).
// They are solid: the walk's movement reads session.areaData.colliders every frame, so the footprints join that list while the props are out and
// leave it with them. (The cosy box is not solid: she sits IN it.)
/** @typedef {{ list: (import('../../types/jobs.js').XZ & { r?: number; })[] | undefined; mine: { x: number; z: number; r: number; }[]; props: import('three').Object3D[]; }} YardState */
/** @type {import('../../types/jobs.js').StepFx<YardState>} */
const yard = {
  enter(/** @type {JobKit} */ k) {
    const list = k.session?.areaData?.colliders;
    const mine = Array.isArray(list) ? YARD_COLLIDERS.map((c) => ({ ...c })) : [];
    if (Array.isArray(list)) list.push(...mine);
    return { list, mine, props: [placeProp(k, buildCrateStack(), STACK, 0.35), placeProp(k, buildBarrow(), BARROW, -0.55), placeProp(k, buildSardineCrate(), SARDINE_CRATE, 0.12)] };
  },
  exit(h) {
    h.props.forEach(freeProp);
    for (const c of h.mine) { const i = /** @type {NonNullable<typeof h.list>} */ (h.list).indexOf(c); if (i >= 0) /** @type {NonNullable<typeof h.list>} */ (h.list).splice(i, 1); }
  },
};

// Three gulls wheeling over the shed: one picture that says "something is going on at the fish market".
function flyGulls(/** @type {GullsState} */ h, /** @type {number} */ dt) {
  if (!h.reduced) h.t += dt;
  for (const g of h.list) {
    const a = g.phase + h.t * g.w;
    const x = GULL_C.x + Math.cos(a) * g.r, z = GULL_C.z + Math.sin(a) * g.r;
    g.group.position.set(x, gy(h.k, x, z) + g.h + Math.sin(h.t * 0.9 + g.phase) * 0.3, z);
    const dx = -Math.sin(a) * Math.sign(g.w), dz = Math.cos(a) * Math.sign(g.w);
    g.group.rotation.y = Math.atan2(-dz, dx);
    const flap = h.reduced ? 0.15 : Math.sin(h.t * 6 + g.phase) * 0.5;
    g.left.rotation.x = flap;
    g.right.rotation.x = -flap;
  }
}
/** @typedef {{ list: { group: import('three').Group; left: import('three').Group; right: import('three').Group; phase: number; r: number; h: number; w: number; }[]; t: number; reduced: boolean; k: import('../../types/jobs.js').JobKit; }} GullsState */
/** @type {import('../../types/jobs.js').StepFx<GullsState>} */
const gulls = {
  enter(/** @type {JobKit} */ k) {
    const list = [0, 1, 2].map((i) => {
      const gull = buildGull();
      k.scene.add(gull.group);
      return { ...gull, phase: i * 2.1, r: 2.6 + i * 0.8, h: 2.6 + i * 0.5, w: (0.5 + 0.07 * i) * (i === 1 ? -1 : 1) };
    });
    const h = { list, t: 0, reduced: !!k.reduced, k };
    flyGulls(h, 0);
    return h;
  },
  update: flyGulls,
  exit(h) { h.list.forEach((g) => freeProp(g.group)); },
};

// The alley: three rat holes in the walls and a tin can lying in the middle. In the job's first step the can wobbles and rattles, puffing dust.
/** @typedef {{ holes: import('three').Group[]; can: import('three').Object3D; puffs: { puff: import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>; phase: number; }[]; t: number; wobble: boolean; reduced: boolean; k: import('../../types/jobs.js').JobKit; }} AlleyState */
/** @type {import('../../types/jobs.js').StepFx<AlleyState>} */
const alley = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    if (h.i === 0) { LAST.rat = null; LAST.door = 0; }
    const holes = HOLES.map((o) => { const hole = buildHole(o.yaw); hole.position.set(o.x, gy(k, o.x, o.z), o.z); k.scene.add(hole); return hole; });
    const can = placeProp(k, buildCan(), CAN, 0.6);
    // a column of dust over the can that climbs above the roofs, so the alley shows itself from the other side of the canal
    const puffs = [0, 1, 2, 3, 4, 5].map((i) => {
      const puff = glowMesh(prismTris(8, 0.3, 0.26), 0xd2bd9a, 0);
      puff.position.set(CAN.x, gy(k, CAN.x, CAN.z) + 0.1, CAN.z);
      k.scene.add(puff);
      return { puff, phase: i / 6 };
    });
    return { holes, can, puffs, t: 0, wobble: h.i === 0 && !k.reduced, reduced: !!k.reduced, k };
  },
  update(f, /** @type {number} */ dt) {
    f.t += dt;
    if (f.wobble) {
      f.can.position.y = gy(f.k, CAN.x, CAN.z) + 0.03 * Math.abs(Math.sin(f.t * 11));
      f.can.rotation.y = 0.6 + 0.35 * Math.sin(f.t * 13);
    }
    for (const p of f.puffs) {
      const u = f.wobble ? (f.t * 0.16 + p.phase) % 1 : 0; // six puffs a six-second climb: 9 m high
      p.puff.material.opacity = f.wobble ? 0.6 * Math.sin(u * Math.PI) : 0;
      p.puff.position.y = gy(f.k, CAN.x, CAN.z) + 0.1 + u * 9;
      p.puff.scale.setScalar(1 + u * 6);
    }
  },
  exit(f) { [...f.holes, f.can, ...f.puffs.map((p) => p.puff)].forEach(freeProp); },
};

// The key glints on the rat: the job sparkle follows it (a trail of twinkles that goes where it goes), and remembers where the hunt ended.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; every: number; last: null; again: number; rings: { emit(): void; update(dt: number): void; dispose(): void; }; }} RatGlintState */
/** @type {import('../../types/jobs.js').StepFx<RatGlintState>} */
const ratGlint = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) { return { k, h, every: 0, last: null, again: 0, rings: buildRings(k.scene, () => { const s = h.moverState; return s ? { x: s.x, z: s.z } : null; }, { reduced: k.reduced, every: 1e9, lift: 0.3 }) }; },
  exit(f) { f.rings.dispose(); },
  update(f, /** @type {number} */ dt) {
    f.every -= dt;
    f.again -= dt;
    f.rings.update(dt);
    const s = f.h.moverState;
    if (!s) return;
    // at each stop on the way it waits, looking back: it rattles and a ring spreads (a visible "over here")
    if (/** @type {NonNullable<typeof s.stopLeft>} */ (s.stopLeft) > 0 && f.again <= 0) { f.again = 1.2; f.rings.emit(); f.k.cues?.play('rattle', { x: s.x, z: s.z }, { loop: false }); }
    LAST.rat = { x: s.x, z: s.z };
    if (f.every <= 0) { f.every = 0.4; f.k.sparkle.show(`step${f.h.i}`, atGround(f.k, s)); }
  },
};

// The key lands where the rat was caught (and the rat scampers off, unharmed, with a squeak). It falls from the rat's mouth, bigger than life, and a
// ring spreads where it lands. Until it is picked up the sparkle marks it; once it is in her mouth the sparkle moves to the barge and a glint rides
// on the key itself (as the Fair's ball glint does), so it shows from behind her.
export const KEY_DROP = Object.freeze({ big: 1.8, from: 1.2, fall: 0.5, float: 0.45 }); // times its own size lying; metres it falls from, seconds, metres it floats
const _keyAt = new THREE.Vector3();
/** @typedef {{ k: import('../../types/jobs.js').JobKit; step: import('../../types/jobs.js').JobStep; h: import('../../types/jobs.js').StepHandle; drop: { x: number; z: number; }; rat: ReturnType<typeof createCritterActor>; rings: ReturnType<typeof buildRings>; base?: number; placed: boolean; carried: boolean; landed: boolean; own: number; t: number; fallT: number; }} KeyDropState */
/** @type {import('../../types/jobs.js').StepFx<KeyDropState>} */
const keyDrop = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const drop = LAST.rat ?? { x: step.itemAt.x, z: step.itemAt.z };
    const rat = createCritterActor(k.actorCtx, { type: 'rat', at: drop, yaw: yawTo(drop, k.session.cat.position) });
    rat.group.scale.setScalar(2);
    rat.walkTo({ x: drop.x + 3.4, z: drop.z - 4.8 }, 3.2);
    k.cues?.play('squeak', drop, { loop: false });
    const rings = buildRings(k.scene, () => ({ x: drop.x, y: gy(k, drop.x, drop.z), z: drop.z }), { reduced: k.reduced, every: 1e9, lift: 0.05 });
    return { k, step, h, drop, rat, rings, placed: false, carried: false, landed: !!k.reduced, own: 0, t: 0, fallT: 0 };
  },
  update(f, /** @type {number} */ dt) {
    f.t += dt;
    const { k, h } = f;
    f.rat.update(dt);
    f.rings.update(dt);
    if (f.t > 2.2 && f.rat.group.visible) f.rat.group.visible = false;
    if (!f.placed && h.itemId) {
      f.placed = true;
      if (!heldNow(k, h.itemId)) k.session.carry?.items?.placeAt?.(h.itemId, f.drop.x, f.drop.z);
      k.sparkle.show(`step${h.i}`, atGround(k, f.drop));
    }
    const it = itemOf(k, h.itemId);
    const holding = !!h.itemId && heldNow(k, h.itemId);
    if (it?.mesh) f.own ||= it.mesh.scale.x;
    if (it?.mesh && !holding && f.placed) { // the key falls, then floats and turns, big and shiny, until it is picked up (still under reduced motion)
      f.base ??= it.mesh.position.y;
      it.mesh.scale.setScalar(f.own * KEY_DROP.big);
      const u = f.landed ? 1 : clamp01((f.fallT += dt) / KEY_DROP.fall);
      if (!f.landed && u >= 1) { f.landed = true; f.rings.emit(); }
      it.mesh.position.y = f.base + KEY_DROP.float + KEY_DROP.from * (1 - u * u) + (k.reduced || !f.landed ? 0 : 0.08 * Math.sin(f.t * 3));
      if (!k.reduced) it.mesh.rotation.y += dt * 1.8;
    }
    if (holding) f.base = undefined; // put down again it floats over the ground it is on
    if (it?.mesh && holding) { // in her mouth: its own size (carryfit draws it across her face), and the glint on it
      if (!f.carried) it.mesh.scale.setScalar(f.own);
      it.mesh.getWorldPosition(_keyAt);
      k.sparkle.show('key-glint', { x: _keyAt.x, y: _keyAt.y - 0.2, z: _keyAt.z });
    }
    if (holding && !f.carried) { f.carried = true; k.sparkle.show(`step${h.i}`, atGround(k, f.step.where, 0.4)); }
    if (!holding && f.carried) { f.carried = false; k.sparkle.hide('key-glint'); k.sparkle.show(`step${h.i}`, atGround(k, f.drop)); } // dropped on the way
  },
  exit(f) { f.rat.dispose(); f.rings.dispose(); f.k.sparkle.hide('key-glint'); },
};

// The sardine in her mouth: show it with a glint that rides on it, so it shows from behind her.
const _sardineAt = new THREE.Vector3();
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; own: number; carried: boolean; }} SardineCarriedState */
/** @type {import('../../types/jobs.js').StepFx<SardineCarriedState>} */
const sardineCarried = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    return { k, h, own: 0, carried: false };
  },
  update(f, /** @type {number} */ dt) {
    const { k, h } = f;
    const it = itemOf(k, h.itemId);
    const holding = !!h.itemId && heldNow(k, h.itemId);
    if (it?.mesh) f.own ||= it.mesh.scale.x;
    if (it?.mesh && holding) { // in her mouth: its own size (carryfit draws it across her face), and the glint on it
      if (!f.carried) it.mesh.scale.setScalar(f.own);
      it.mesh.getWorldPosition(_sardineAt);
      k.sparkle.show('sardine-glint', { x: _sardineAt.x, y: _sardineAt.y - 0.1, z: _sardineAt.z });
    }
    if (holding && !f.carried) { f.carried = true; }
    if (!holding && f.carried) { f.carried = false; k.sparkle.hide('sardine-glint'); }
  },
  exit(f) { f.k.sparkle.hide('sardine-glint'); },
};

// The fishmonger's tell, made unmissable: a ring spreads from him each time he lifts his chin (the moment before he turns).
/** @typedef {{ rings: { emit(): void; update(dt: number): void; dispose(): void; }; h: import('../../types/jobs.js').StepHandle; was: boolean; }} TellState */
/** @type {import('../../types/jobs.js').StepFx<TellState>} */
const tell = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const rings = buildRings(k.scene, () => h.actors.get('monger')?.group?.position ?? null, { reduced: k.reduced, every: 1e9, lift: 1.6 });
    return { rings, h, was: false };
  },
  update(f, /** @type {number} */ dt) {
    const telling = !!f.h.watcher?.state().telling;
    if (telling && !f.was) f.rings.emit();
    f.was = telling;
    f.rings.update(dt);
  },
  exit(f) { f.rings.dispose(); },
};

// The game's own daily-race hoop can stand right on the key rat's route (a checkpoint at the plank bridge's south end): out of the way for the step.
/** @typedef {{ g: import('three').Object3D | undefined; was: boolean | null; }} HushState */
/** @type {import('../../types/jobs.js').StepFx<HushState>} */
const hush = {
  enter(/** @type {JobKit} */ k) { const g = k.session?.race?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  exit(f) { if (f.g && f.was !== null) f.g.visible = f.was; },
};

// A pool of light under things that must be looked at: see fx.js 'lightpool'.

// The barge, locked: its cabin door is shut and the lantern beside it is dark. With the key in her mouth the lantern calls bigger, and as she brings it
// near the lock clicks and the door swings ajar on a warm lit doorway: the payoff is seen before the finish line (the ending swings it on from there).
export const DOOR_AJAR = Object.freeze({ far: 7.5, near: 5, most: 0.6 }); // metres from the door where it starts and stops opening; how far (of wide open)
/** @typedef {{ k: import('../../types/jobs.js').JobKit; door: import('three').Group; lantern: ReturnType<typeof buildBargeLantern>; room: ReturnType<typeof buildBargeInterior>; t: number; open: number; clicked: boolean; reduced: boolean; }} BargeLockedState */
/** @type {import('../../types/jobs.js').StepFx<BargeLockedState>} */
const bargeLocked = {
  enter(/** @type {JobKit} */ k) {
    const door = buildBargeDoor();
    const lantern = buildBargeLantern();
    const room = buildBargeInterior();
    k.scene.add(door, lantern.group, room.group);
    LAST.door = 0;
    return { k, door, lantern, room, t: 0, open: 0, clicked: false, reduced: !!k.reduced };
  },
  update(f, /** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
    f.t += dt;
    const holding = heldNow(f.k, 'docks-key');
    // the destination calls for her: the lantern swells and fades about once a second and the lock glints, so the barge is unmistakable
    const pulse = f.reduced ? 0.7 : 0.5 + 0.5 * Math.sin(f.t * 5);
    f.lantern.lamp.material.opacity = 0.25 + 0.7 * pulse;
    f.lantern.glow.material.opacity = (holding ? 0.6 : 0.4) * pulse;
    f.lantern.glow.scale.setScalar(holding ? 2.2 : 1);
    const d = cat ? dist2(cat, BARGE_DOOR) : Infinity;
    const want = holding ? DOOR_AJAR.most * clamp01((DOOR_AJAR.far - d) / (DOOR_AJAR.far - DOOR_AJAR.near)) : 0;
    if (want > 0 && !f.clicked) { f.clicked = true; f.k.cues?.play('chime', BARGE_DOOR, { loop: false }); }
    f.open = f.reduced ? want : f.open + (want - f.open) * Math.min(1, dt * 4);
    LAST.door = f.open;
    f.door.rotation.y = Math.PI - 1.7 * f.open;
    f.room.panel.material.opacity = 0.95 * Math.min(1, f.open * 2.5);
  },
  exit(f) { freeProp(f.door); freeProp(f.lantern.group); freeProp(f.room.group); },
};

// ---- the finish scenes ----------------------------------------------------------------------------------------------
// A cat for a finish scene, posed by name ('follow', 'requestPet', 'sniff', 'groom') with its head aimed at a point. Step actors are gone by now.
export function poser(/** @type {import('../../types/jobs.js').EndingCtx} */ ctx, /** @type {import('../../types/jobs.js').PoseSpec} */ spec) {
  const opts = /** @type {{ simple: boolean, style?: unknown, scars?: unknown }} */ ({ simple: true });
  if (spec.coat) opts.style = spec.coat;
  if (spec.scars) opts.scars = spec.scars;
  const group = buildCat(spec.breed ?? 'tabby', undefined, opts);
  group.scale.multiplyScalar(spec.scale ?? 1);
  group.position.set(spec.at.x, spec.at.y ?? ctx.groundY(spec.at.x, spec.at.z), spec.at.z);
  group.rotation.y = spec.yaw ?? 0;
  group.userData.noMerge = true;
  group.traverse((/** @type {JobNode} */ o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
  ctx.scene.add(group);
  let t = spec.t0 ?? 0, state = spec.pose ?? 'follow', look = /** @type {{ x: number, y: number, z: number } | null} */ (null), gone = false;
  return {
    group,
    pose(/** @type {string} */ s) { state = s; },
    lookAt(/** @type {JobPoint} */ p) { look = p ? { x: p.x, y: p.y ?? group.position.y + 0.4, z: p.z } : null; },
    face(/** @type {JobPoint} */ p) { group.rotation.y = yawTo(group.position, p); },
    update(/** @type {number} */ dt) { if (gone) return; t += dt; animateCat(group, state, t, 0, ctx.reduced); aimHead(group, look, dt, state, 0); },
    dispose() { if (gone) return; gone = true; freeProp(group); },
  };
}

// The same, around a cat group a step already has (an adopted cast member): its own actor is no longer ticked, so this drives its pose.
export function posedActor(/** @type {import('../../types/jobs.js').EndingCtx} */ ctx, /** @type {import('../../types/jobs.js').PlacedActor} */ actor) {
  const group = actor.group;
  let t = 0, state = 'follow', look = /** @type {{ x: number, y: number, z: number } | null} */ (null);
  const w = {
    group,
    pose(/** @type {string} */ s) { state = s; },
    lookAt(/** @type {JobPoint} */ p) { look = p ? { x: p.x, y: p.y ?? group.position.y + 0.4, z: p.z } : null; },
    face(/** @type {JobPoint} */ p) { group.rotation.y = yawTo(group.position, p); },
    update(/** @type {number} */ dt) { t += dt; animateCat(group, state, t + (/** @type {{ poseT0?: number }} */ (/** @type {unknown} */ (w)).poseT0 ?? 0), 0, ctx.reduced); aimHead(group, look, dt, state, 0); },
    dispose() { actor.dispose?.(); },
  };
  return w;
}
export const castOr = (/** @type {import('../../types/jobs.js').EndingCtx} */ ctx, /** @type {string} */ who, /** @type {() => ReturnType<typeof poser>} */ make) => { const a = ctx.cast?.adopt?.(who); return a ? posedActor(ctx, a) : make(); };

// D1: Old Salty eats the sardine, purrs and gives a slow blink.
function eatsEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues, scene } = ctx;
  const cat = session.cat.position;
  const salty = castOr(ctx, 'salty', () => poser(ctx, { breed: 'mainecoon', coat: SALTY_COAT, scars: SALTY_SCARS, at: SALTY, yaw: yawTo(SALTY, CAB), pose: 'follow', t0: 10 }));
  salty.pose(reduced ? 'requestPet' : 'sniff');
  const home = { x: salty.group.position.x, y: salty.group.position.y, z: salty.group.position.z }; // wherever he stood at the cab's edge
  salty.group.rotation.y = yawTo(home, CAB);
  /** @type {{ poseT0?: number }} */ (/** @type {unknown} */ (salty)).poseT0 = 10; // the slow blink falls in the second half of the scene
  salty.lookAt({ x: cat.x, y: cat.y + 0.3, z: cat.z });
  const fish = /** @type {InstanceType<typeof THREE.Group>} */ (buildItemMesh('sardine'));
  const paws = { x: home.x + (CAB.x - home.x) * 0.38, z: home.z + (CAB.z - home.z) * 0.38 };
  fish.scale.setScalar(2);
  fish.position.set(paws.x, home.y + 0.04, paws.z);
  fish.rotation.y = 0.9;
  scene.add(fish);
  ctx.session.carry?.items?.take?.('docks-sardine'); // the sardine she dropped is his now
  let t = 0, purred = false;
  if (reduced) fish.visible = false;
  return {
    // Salty settles by the cab, full, looking at her and purring
    stay: stayWith(ctx, { at: home, actors: [salty], tick: () => { const c = session.cat.position; salty.pose('requestPet'); salty.lookAt({ x: c.x, y: c.y + 0.3, z: c.z }); }, purr: true, lift: 0.6, dist: 2.4, height: 1 }),
    update(/** @type {number} */ dt) {
      t += dt;
      if (!reduced) {
        if (t > 0.35) fish.scale.x = Math.max(0.001, 2 * (1 - clamp01((t - 0.35) / 0.8)));
        if (t > 1.15 && salty) salty.pose('requestPet');
        if (t > 1.2 && !purred) { purred = true; cues?.play('mew', home, { loop: false, volume: 0.6 }); }
        salty.lookAt(t < 1.15 ? { x: paws.x, y: home.y + 0.05, z: paws.z } : { x: cat.x, y: cat.y + 0.3, z: cat.z });
        fish.visible = fish.scale.x > 0.01;
      }
      salty.update(dt);
      return t >= 2.4;
    },
    dispose() { salty.dispose(); freeProp(fish); },
  };
}

// D2: the barge door swings open, the lantern lights, and a cosy box turns up on the quay (it stays for the rest of the walk: she can sit in it).
const ENDING_AJAR = 0.2;
function bargeEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, cues, sparkle, session, scene } = ctx;
  const door = buildBargeDoor();
  const room = buildBargeInterior();
  const lantern = buildBargeLantern();
  scene.add(door, room.group, lantern.group);
  const items = session.carry?.items;
  const boxId = 'docks-cosy-box';
  const boxMesh = buildCosyBox();
  const made = items?.addHidden?.({ id: boxId, kind: 'box', x: BOX_AT.x, z: BOX_AT.z, label: '', mesh: boxMesh });
  if (made && made.mesh !== boxMesh) freeProp(boxMesh); // an earlier walk's ending already made it
  let t = 0, shown = false, chimed = 0;
  const ground = ctx.groundY(BOX_AT.x, BOX_AT.z);
  // it swings on from wherever her coming with the key left it, and is never shut as the finish line shows (a walk picked up again at the barge)
  const from = Math.max(LAST.door, ENDING_AJAR);
  const apply = (/** @type {number} */ s, /** @type {number} */ lit, /** @type {number} */ pop) => {
    const u = from + (1 - from) * s;
    door.rotation.y = Math.PI - 1.7 * u;
    room.panel.material.opacity = 0.95 * Math.min(1, u * 2.5);
    room.cushion.visible = u > 0.5;
    lantern.lamp.material.opacity = 0.2 + 0.75 * lit;
    lantern.glow.material.opacity = 0.32 * lit;
    const it = items?.list?.find?.((/** @type {import('../../types/jobs.js').JobItem} */ i) => i.id === boxId);
    if (pop > 0 && !shown) {
      shown = true;
      items?.showAt?.(boxId, BOX_AT.x, BOX_AT.z);
      const boxes = session.areaData?.boxes;
      if (Array.isArray(boxes) && !boxes.some((b) => b.x === BOX_AT.x && b.z === BOX_AT.z)) boxes.push({ x: BOX_AT.x, z: BOX_AT.z });
      sparkle?.show('end', { x: BOX_AT.x, y: ground, z: BOX_AT.z });
    }
    if (it?.mesh && shown) it.mesh.scale.setScalar(reduced ? 1 : Math.min(1, 0.2 + pop * 0.8 + Math.sin(clamp01(pop) * Math.PI) * 0.18));
  };
  apply(reduced ? 1 : 0, reduced ? 1 : 0, reduced ? 1 : 0);
  return {
    // the lantern burns on, flickering, over the open door and her new box
    stay: stayWith(ctx, { at: { x: BOX_AT.x, z: BOX_AT.z }, tick: (_, s) => apply(1, reduced ? 1 : 0.9 + 0.1 * Math.sin(s * 6), 1), every: 8, lift: 0.7, dist: 4, height: 1.8 }),
    update(/** @type {number} */ dt) {
      t += dt;
      if (!reduced) {
        if (chimed < 1 && t > 0.15) { chimed = 1; cues?.play('chime', { x: -15.95, z: -1.2 }, { loop: false }); }
        if (chimed < 2 && t > 1.0) { chimed = 2; cues?.play('chime', BARGE_LANTERN, { loop: false }); }
        apply(clamp01((t - 0.2) / 1.1), clamp01((t - 0.9) / 0.6), clamp01((t - 1.5) / 0.7));
      }
      return t >= 2.4;
    },
    dispose() {
      freeProp(door); freeProp(room.group); freeProp(lantern.group);
      if (!shown) items?.take?.(boxId);
    },
  };
}

// D3: the mother cat grooms her kitten, who nuzzles in.
function nuzzleEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced } = ctx;
  ctx.session.carry?.items?.take?.('docks-kitten'); // the kitten she set down is these two's now
  const cat = ctx.session.cat.position;
  const mother = castOr(ctx, 'mother', () => poser(ctx, { breed: 'calico', scale: 1.3, at: MOTHER_END, yaw: yawTo(MOTHER_END, cat), pose: 'requestPet' }));
  const spot = { x: mother.group.position.x, z: mother.group.position.z }; // wherever she ran to
  mother.pose('requestPet');
  mother.face(cat);
  const to = { x: spot.x + 0.6, z: spot.z + 0.3 };
  const kit = poser(ctx, { breed: 'tabby', scale: 0.6, at: reduced ? to : { x: cat.x, z: cat.z }, yaw: 0, pose: 'follow' });
  const stay = reunion(ctx, mother, kit, { at: to }); // she licks it, nuzzles it and curls round it, and there they stay (cuddle.js)
  let t = 0;
  return {
    stay,
    update(/** @type {number} */ dt) { t += dt; mother.update(dt); kit.update(dt); stay.tick(dt); return t >= 2.4; },
    dispose() { mother.dispose(); kit.dispose(); },
  };
}

// The Docks' quest-giving villager, ADOPTED for the kitten job: her mesh walks off the warehouse crates (her spawn definition and her place in critter list are never
// changed), and she is put back where she was found when the job ends or is left. Her E prompt measures from her figure, so it follows her. Null if she is not there.
export function makeVillagerAway(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const find = () => { let g = /** @type {import('three').Object3D | null} */ (null); k.scene?.traverse?.((/** @type {JobNode} */ o) => { if (!g && o.isGroup && o.userData?.people && Math.hypot(o.position.x - VILLAGER_HOME.x, o.position.z - VILLAGER_HOME.z) < 0.6) g = o; }); return g; };
  const a = createAdoptActor(actorCtx, { find }, k);
  a?.walkTo(VILLAGER_AWAY, 1.6);
  return a;
}

export const MONGER_DRESS = Object.freeze({
  sex: 'm', top: { kind: 'coat', color: 0x5a6a5a }, bottom: { kind: 'trousers', color: 0x3a4a52 }, shoes: 0x5a3a28, hat: { kind: 'bobble', color: 0x8a7a5a }, glasses: false,
});

let registered = false;
export function registerDocksActs() {
  if (registered) return;
  registered = true;
  registerActor('dock-rat', makeRat);
  registerActor('dock-kitten', makeKitten);
  registerActor('docks-villager', makeVillagerAway);
  registerPersonDress('monger', MONGER_DRESS);
  registerStepFx('docks-yard', yard);
  registerStepFx('docks-gulls', gulls);
  registerStepFx('docks-alley', alley);
  registerStepFx('docks-rat-glint', ratGlint);
  registerStepFx('docks-key-drop', keyDrop);
  registerStepFx('docks-sardine-carried', sardineCarried);
  registerStepFx('docks-barge-locked', bargeLocked);
  registerStepFx('docks-tell', tell);
  registerStepFx('docks-hush', hush);
  registerEnding('docks-eats', eatsEnding);
  registerEnding('docks-barge', bargeEnding);
  registerEnding('docks-nuzzle', nuzzleEnding);
}
