// =============================================================================
// PLACE JOBS, THE DOCKS: ACTORS, STEP EFFECTS AND FINISH SCENES (task 20). Lazy jobs chunk only. registerDocksActs() is called once, from docks.js.
// What the kids see and hear is made here: the gulls over the shed, the fishmonger's yard, the alley's rat holes and rattling can, the shy rats and
// the key rat's glint, the kitten that scrambles down the crates, the barge door and its lantern. No text anywhere: every effect is a picture or a sound.
// =============================================================================
import { registerActor, registerStepFx, atGround } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { createCatActor, createCritterActor, createAdoptActor } from '../actors.js';
import { buildItemMesh } from '../itemmeshes.js';
import { THREE, buildCat, animateCat, aimHead } from '../tools.js';
import { buildRings } from '../fx.js';
import {
  buildCrateStack, buildBarrow, buildSardineCrate, buildHole, buildCan, buildGull, buildBargeDoor, buildBargeInterior, buildBargeLantern, buildCosyBox, glowMesh,
  prismTris, freeProp, BARGE_LANTERN,
} from './docksprops.js';
import {
  YARD_COLLIDERS, MARKET_GOAL, SALTY, CAB, SHED, STACK, BARROW, SARDINE_CRATE, HOLES, CAN, BOX_AT, MOTHER_END, SALTY_COAT, SALTY_SCARS, VILLAGER_HOME, VILLAGER_AWAY,
} from './docksdata.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {ReturnType<typeof buildGull> & { phase: number, r: number, h: number, w: number }} Gull */
/** @typedef {{ x: number, y?: number, z: number }} Pt3 */
/** @typedef {import('three').Object3D} Obj */
/** @typedef {{ id: string, mesh?: Obj }} KItem */
/** @typedef {{ group: Obj, update: (dt: number) => void, dispose: () => void, walkTo: (p: Pt, speed?: number) => void, act: (a: string) => void, lookAt: (p: Pt3 | null) => void, faceTo: (p: Pt) => void, sit?: () => void }} KActor */
/** @typedef {{ list?: KItem[], placeAt?: (id: string, x: number, z: number) => void, take?: (id: string) => void, showAt?: (id: string, x: number, z: number) => void, addHidden?: (o: object) => KItem | null }} KItems */
/** @typedef {{ cat: { position: { x: number, y: number, z: number } }, carry?: { mouth?: { held?: { id?: string } | null }, items?: KItems }, areaData?: { colliders?: object[], boxes?: Pt[] }, race?: { group?: Obj } }} KSession */
/** @typedef {{ session: KSession, scene: Obj, reduced?: boolean, groundY?: (x: number, z: number) => number, cues?: { play: (voice: string, at: Pt, o?: object) => unknown }, sparkle: { show: (id: string, at: Pt3) => void }, actorCtx?: object }} Kctx */
/** @typedef {{ i: number, itemId?: string, actors: Map<string, KActor>, moverState?: { x: number, z: number, stopLeft: number } | null, watcher?: { state: () => { telling?: boolean } } }} KHandle */
/** @typedef {{ itemAt: Pt, where: Pt }} KStep */
/** @typedef {{ group: Obj, pose: (s: string) => void, lookAt: (p: Pt3 | null) => void, face: (p: Pt) => void, update: (dt: number) => void, dispose: () => void, poseT0?: number }} Poser */
/** @typedef {{ scene: Obj, groundY: (x: number, z: number) => number, reduced?: boolean, session: KSession, cues?: Kctx['cues'], sparkle?: Kctx['sparkle'], cast?: { adopt?: (who: string) => { group: Obj, dispose?: () => void } | null } }} EndCtx */

/** @param {number} v */
const clamp01 = (v) => Math.min(1, Math.max(0, v));
/** @param {Pt} from @param {Pt} to */
const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat and critter models face -z
/** @param {Pt} a @param {Pt} b */
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const GULL_C = MARKET_GOAL; // the gulls circle low over the market yard
/** @param {Kctx} k @param {number} x @param {number} z */
const gy = (k, x, z) => (k.groundY ? k.groundY(x, z) : 0);

// What the last hunt left behind: where the rat was caught, so the key drops there (null on a resumed walk: the key lies at the corner).
const LAST = { rat: /** @type {{ x: number, z: number } | null} */ (null) };
export const resetDocksState = () => { LAST.rat = null; };

// ---- actors -----------------------------------------------------------------------------------------------
/** @param {Kctx} k @param {string | undefined} id */
const heldNow = (k, id) => k.session?.carry?.mouth?.held?.id === id;
/** @param {Kctx} k @param {string | undefined} id */
const itemOf = (k, id) => k.session?.carry?.items?.list?.find?.((/** @type {KItem} */ it) => it.id === id) ?? null;

// A rat: a critter a bit bigger than life (it must read from across an alley), a key in its mouth when `key`, a little glint on the key.
//   mode 'shy' (a hole's rat): pops its head out now and then with a squeak while the cat is within a few metres, and dives into its hole when she is close.
//   mode 'peek' (the key rat in its hole): the same, but it never dives: it waits at the hole with the key glinting.
//   any other mode: a plain rat the movers drive.
/** @type {[number, number, number]} */ const IN_MOUTH = [0, 0.09, -0.2]; // the key, in the rat group's own frame: at the snout
/** @param {{ scene?: Obj }} actorCtx @param {{ at?: Pt, yaw?: number, scale?: number, key?: boolean, route?: Pt[], speed?: number, mode?: string, hole?: Pt | null, phase?: number }} opts @param {Kctx} k */
function makeRat(actorCtx, opts, k) {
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
  const runLeg = () => rawWalk(/** @type {Pt[]} */ (route)[leg], opts.speed ?? 6);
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
/** @param {object} actorCtx @param {{ at?: Pt, yaw?: number, route?: (Pt & { y?: number, pause?: number })[], itemId?: string }} opts @param {Kctx} k */
function makeKitten(actorCtx, opts, k) {
  const base = createCatActor(actorCtx, { breed: 'tabby', scale: 0.6, at: opts.at, yaw: opts.yaw ?? 0, name: 'dock-kitten' });
  const route = Array.isArray(opts.route) ? opts.route : null;
  let leg = -1, landed = false;
  const baseWalk = base.walkTo;
  const walkLeg = () => baseWalk(/** @type {Pt[]} */ (route)[leg], 2.4);
  base.walkTo = (p, speed) => { if (!route) baseWalk(p, speed); else if (leg < 0) { base.group.visible = true; leg = 0; walkLeg(); } };
  let pause = 0, paused = false;
  const update = base.update;
  /** @param {boolean} show */
  const settle = (show) => { const it = itemOf(k, opts.itemId); if (it?.mesh && !heldNow(k, opts.itemId)) it.mesh.visible = show; };
  base.update = (dt) => {
    update(dt);
    if (!route || !opts.itemId) return;
    if (!landed) settle(false); // the item waits, unseen, until the kitten has landed
    if (pause > 0) { // halfway down it stops and looks back up at the cat
      pause -= dt;
      base.lookAt(k.session.cat.position); base.faceTo(k.session.cat.position);
      if (pause <= 0) { base.lookAt(null); leg += 1; walkLeg(); }
      return;
    }
    if (leg >= 0 && !landed) {
      const p = base.group.position, to = route[leg];
      if (dist2(p, to) < 0.12 && Math.abs(p.y - (to.y ?? p.y)) < 0.12) {
        if (to.pause && !paused) { paused = true; pause = to.pause; base.sit?.(); return; }
        if (leg + 1 < route.length) { leg += 1; walkLeg(); } else { landed = true; base.group.visible = false; settle(true); }
      }
    }
  };
  const dispose = base.dispose;
  base.dispose = () => { if (route && !landed && opts.itemId) settle(true); dispose(); };
  return base;
}

// ---- step effects -------------------------------------------------------------------------------------------
/** @param {Kctx} k @param {Obj} obj @param {Pt} spot @param {number} [yaw] */
function placeProp(k, obj, spot, yaw = 0) {
  obj.position.set(spot.x, gy(k, spot.x, spot.z), spot.z);
  obj.rotation.y = yaw;
  k.scene.add(obj);
  return obj;
}

// The fish market's yard: the crate stack and the barrow (the fishmonger's hides) and the sardine crate (what the sneak is for).
// They are solid: the walk's movement reads session.areaData.colliders every frame, so the footprints join that list while the props are out and
// leave it with them. (The cosy box is not solid: she sits IN it.)
const yard = {
  /** @param {Kctx} k */
  enter(k) {
    const list = k.session?.areaData?.colliders;
    const mine = Array.isArray(list) ? YARD_COLLIDERS.map((c) => ({ ...c })) : [];
    if (Array.isArray(list)) list.push(...mine);
    return { list, mine, props: [placeProp(k, buildCrateStack(), STACK, 0.35), placeProp(k, buildBarrow(), BARROW, -0.55), placeProp(k, buildSardineCrate(), SARDINE_CRATE, 0.12)] };
  },
  /** @param {{ list: object[], mine: object[], props: Obj[] }} h */
  exit(h) {
    h.props.forEach(freeProp);
    for (const c of h.mine) { const i = h.list.indexOf(c); if (i >= 0) h.list.splice(i, 1); }
  },
};

// Three gulls wheeling over the shed: one picture that says "something is going on at the fish market".
/** @param {{ t: number, reduced: boolean, k: Kctx, list: Gull[] }} h @param {number} dt */
function flyGulls(h, dt) {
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
const gulls = {
  /** @param {Kctx} k */
  enter(k) {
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
  /** @param {{ list: Gull[] }} h */
  exit(h) { h.list.forEach((g) => freeProp(g.group)); },
};

// The alley: three rat holes in the walls and a tin can lying in the middle. In the job's first step the can wobbles and rattles, puffing dust.
const alley = {
  /** @param {Kctx} k @param {KStep} step @param {KHandle} h */
  enter(k, step, h) {
    if (h.i === 0) LAST.rat = null;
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
  /** @param {{ t: number, wobble: boolean, can: Obj, k: Kctx, puffs: { puff: ReturnType<typeof glowMesh>, phase: number }[] }} f @param {number} dt */
  update(f, dt) {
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
  /** @param {{ holes: Obj[], can: Obj, puffs: { puff: Obj }[] }} f */
  exit(f) { [...f.holes, f.can, ...f.puffs.map((p) => p.puff)].forEach(freeProp); },
};

// The key glints on the rat: the job sparkle follows it (a trail of twinkles that goes where it goes), and remembers where the hunt ended.
const ratGlint = {
  /** @param {Kctx} k @param {KStep} step @param {KHandle} h */
  enter(k, step, h) { return { k, h, every: 0, last: null, again: 0, rings: buildRings(k.scene, () => { const s = h.moverState; return s ? { x: s.x, z: s.z } : null; }, { reduced: k.reduced, every: 1e9, lift: 0.3 }) }; },
  /** @param {{ rings: { dispose: () => void } }} f */
  exit(f) { f.rings.dispose(); },
  /** @param {{ every: number, again: number, rings: ReturnType<typeof buildRings>, h: KHandle, k: Kctx }} f @param {number} dt */
  update(f, dt) {
    f.every -= dt;
    f.again -= dt;
    f.rings.update(dt);
    const s = f.h.moverState;
    if (!s) return;
    // at each stop on the way it waits, looking back: it rattles and a ring spreads (a visible "over here")
    if (s.stopLeft > 0 && f.again <= 0) { f.again = 1.2; f.rings.emit(); f.k.cues?.play('rattle', { x: s.x, z: s.z }, { loop: false }); }
    LAST.rat = { x: s.x, z: s.z };
    if (f.every <= 0) { f.every = 0.4; f.k.sparkle.show(`step${f.h.i}`, atGround(f.k, s)); }
  },
};

// The key lands where the rat was caught (and the rat scampers off, unharmed). Until it is picked up the sparkle marks it; once it is in her mouth
// the sparkle moves to the barge.
const keyDrop = {
  /** @param {Kctx} k @param {KStep} step @param {KHandle} h */
  enter(k, step, h) {
    const drop = LAST.rat ?? { x: step.itemAt.x, z: step.itemAt.z };
    const rat = createCritterActor(k.actorCtx, { type: 'rat', at: drop, yaw: yawTo(drop, k.session.cat.position) });
    rat.group.scale.setScalar(2);
    rat.walkTo({ x: drop.x + 3.4, z: drop.z - 4.8 }, 3.2);
    return { k, step, h, drop, rat, placed: false, carried: false, t: 0, base: /** @type {number | undefined} */ (undefined) };
  },
  /** @param {{ k: Kctx, h: KHandle, step: KStep, drop: Pt, rat: { group: Obj, update: (dt: number) => void }, placed: boolean, carried: boolean, t: number, base?: number }} f @param {number} dt */
  update(f, dt) {
    f.t += dt;
    const { k, h } = f;
    f.rat.update(dt);
    if (f.t > 2.2 && f.rat.group.visible) f.rat.group.visible = false;
    if (!f.placed && h.itemId) {
      f.placed = true;
      if (!heldNow(k, h.itemId)) k.session.carry?.items?.placeAt?.(h.itemId, f.drop.x, f.drop.z);
      k.sparkle.show(`step${h.i}`, atGround(k, f.drop));
    }
    const it = itemOf(k, h.itemId);
    if (it?.mesh && !heldNow(k, h.itemId) && f.placed) { // the key floats and turns, shiny, until it is picked up
      f.base ??= it.mesh.position.y;
      it.mesh.position.y = f.base + 0.45 + (k.reduced ? 0 : 0.08 * Math.sin(f.t * 3));
      if (!k.reduced) it.mesh.rotation.y += dt * 1.8;
    }
    const holding = h.itemId && heldNow(k, h.itemId);
    if (holding && !f.carried) { f.carried = true; k.sparkle.show(`step${h.i}`, atGround(k, f.step.where, 0.4)); }
    if (!holding && f.carried) { f.carried = false; k.sparkle.show(`step${h.i}`, atGround(k, f.drop)); } // dropped on the way
  },
  /** @param {{ rat: { dispose: () => void } }} f */
  exit(f) { f.rat.dispose(); },
};

// The fishmonger's tell, made unmissable: a ring spreads from him each time he lifts his chin (the moment before he turns).
const tell = {
  /** @param {Kctx} k @param {KStep} step @param {KHandle} h */
  enter(k, step, h) {
    const rings = buildRings(k.scene, () => h.actors.get('monger')?.group?.position ?? null, { reduced: k.reduced, every: 1e9, lift: 1.6 });
    return { rings, h, was: false };
  },
  /** @param {{ rings: ReturnType<typeof buildRings>, h: KHandle, was: boolean }} f @param {number} dt */
  update(f, dt) {
    const telling = !!f.h.watcher?.state().telling;
    if (telling && !f.was) f.rings.emit();
    f.was = telling;
    f.rings.update(dt);
  },
  /** @param {{ rings: { dispose: () => void } }} f */
  exit(f) { f.rings.dispose(); },
};

// The game's own daily-race hoop can stand right on the key rat's route (a checkpoint at the plank bridge's south end): out of the way for the step.
const hush = {
  /** @param {Kctx} k */
  enter(k) { const g = k.session?.race?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  /** @param {{ g?: Obj, was: boolean | null }} f */
  exit(f) { if (f.g && f.was !== null) f.g.visible = f.was; },
};

// A pool of light under things that must be looked at: see fx.js 'lightpool'.

// The barge, locked: its cabin door is shut and the lantern beside it is dark.
const bargeLocked = {
  /** @param {Kctx} k */
  enter(k) {
    const door = buildBargeDoor();
    const lantern = buildBargeLantern();
    k.scene.add(door, lantern.group);
    return { door, lantern, t: 0, reduced: !!k.reduced };
  },
  /** @param {{ t: number, reduced: boolean, lantern: ReturnType<typeof buildBargeLantern> }} f @param {number} dt */
  update(f, dt) {
    f.t += dt;
    // the destination calls for her: the lantern swells and fades about once a second and the lock glints, so the barge is unmistakable
    const pulse = f.reduced ? 0.7 : 0.5 + 0.5 * Math.sin(f.t * 5);
    f.lantern.lamp.material.opacity = 0.25 + 0.7 * pulse;
    f.lantern.glow.material.opacity = 0.4 * pulse;
  },
  /** @param {{ door: Obj, lantern: ReturnType<typeof buildBargeLantern> }} f */
  exit(f) { freeProp(f.door); freeProp(f.lantern.group); },
};

// ---- the finish scenes ----------------------------------------------------------------------------------------------
// A cat for a finish scene, posed by name ('follow', 'requestPet', 'sniff', 'groom') with its head aimed at a point. Step actors are gone by now.
/** @param {EndCtx} ctx @param {{ coat?: unknown, scars?: unknown, breed?: string, scale?: number, at: Pt3, yaw?: number, t0?: number, pose?: string }} spec @returns {Poser} */
export function poser(ctx, spec) {
  /** @type {{ simple: boolean, style?: unknown, scars?: unknown }} */
  const opts = { simple: true };
  if (spec.coat) opts.style = spec.coat;
  if (spec.scars) opts.scars = spec.scars;
  const group = buildCat(spec.breed ?? 'tabby', undefined, opts);
  group.scale.multiplyScalar(spec.scale ?? 1);
  group.position.set(spec.at.x, spec.at.y ?? ctx.groundY(spec.at.x, spec.at.z), spec.at.z);
  group.rotation.y = spec.yaw ?? 0;
  group.userData.noMerge = true;
  group.traverse((/** @type {Obj & { isMesh?: boolean, castShadow?: boolean }} */ o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
  ctx.scene.add(group);
  let t = spec.t0 ?? 0, state = spec.pose ?? 'follow', look = /** @type {{ x: number, y: number, z: number } | null} */ (null), gone = false;
  return {
    group,
    /** @param {string} s */
    pose(s) { state = s; },
    /** @param {Pt3 | null} p */
    lookAt(p) { look = p ? { x: p.x, y: p.y ?? group.position.y + 0.4, z: p.z } : null; },
    /** @param {Pt} p */
    face(p) { group.rotation.y = yawTo(group.position, p); },
    /** @param {number} dt */
    update(dt) { if (gone) return; t += dt; animateCat(group, state, t, 0, ctx.reduced); aimHead(group, look, dt, state, 0); },
    dispose() { if (gone) return; gone = true; freeProp(group); },
  };
}

// The same, around a cat group a step already has (an adopted cast member): its own actor is no longer ticked, so this drives its pose.
/** @param {EndCtx} ctx @param {{ group: Obj, dispose?: () => void }} actor @returns {Poser} */
export function posedActor(ctx, actor) {
  const group = actor.group;
  let t = 0, state = 'follow', look = /** @type {{ x: number, y: number, z: number } | null} */ (null);
  /** @type {Poser} */
  const w = {
    group,
    pose(s) { state = s; },
    lookAt(p) { look = p ? { x: p.x, y: p.y ?? group.position.y + 0.4, z: p.z } : null; },
    face(p) { group.rotation.y = yawTo(group.position, p); },
    update(dt) { t += dt; animateCat(group, state, t + (w.poseT0 ?? 0), 0, ctx.reduced); aimHead(group, look, dt, state, 0); },
    dispose() { actor.dispose?.(); },
  };
  return w;
}
/** @param {EndCtx} ctx @param {string} who @param {() => Poser} make */
export const castOr = (ctx, who, make) => { const a = ctx.cast?.adopt?.(who); return a ? posedActor(ctx, a) : make(); };

// D1: Old Salty eats the sardine, purrs and gives a slow blink.
/** @param {EndCtx} ctx */
function eatsEnding(ctx) {
  const { reduced, session, cues, scene } = ctx;
  const cat = session.cat.position;
  const salty = castOr(ctx, 'salty', () => poser(ctx, { breed: 'mainecoon', coat: SALTY_COAT, scars: SALTY_SCARS, at: SALTY, yaw: yawTo(SALTY, CAB), pose: 'follow', t0: 10 }));
  salty.pose(reduced ? 'requestPet' : 'sniff');
  const home = { x: salty.group.position.x, y: salty.group.position.y, z: salty.group.position.z }; // wherever he stood at the cab's edge
  salty.group.rotation.y = yawTo(home, CAB);
  salty.poseT0 = 10; // the slow blink falls in the second half of the scene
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
    /** @param {number} dt */
    update(dt) {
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
/** @param {EndCtx} ctx */
function bargeEnding(ctx) {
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
  /** @param {number} u @param {number} lit @param {number} pop */
  const apply = (u, lit, pop) => {
    door.rotation.y = Math.PI - 1.7 * u;
    room.panel.material.opacity = 0.95 * u;
    room.cushion.visible = u > 0.5;
    lantern.lamp.material.opacity = 0.2 + 0.75 * lit;
    lantern.glow.material.opacity = 0.32 * lit;
    const it = items?.list?.find?.((/** @type {KItem} */ i) => i.id === boxId);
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
    /** @param {number} dt */
    update(dt) {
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
/** @param {EndCtx} ctx */
function nuzzleEnding(ctx) {
  const { reduced } = ctx;
  ctx.session.carry?.items?.take?.('docks-kitten'); // the kitten she set down is these two's now
  const cat = ctx.session.cat.position;
  const mother = castOr(ctx, 'mother', () => poser(ctx, { breed: 'calico', scale: 1.3, at: MOTHER_END, yaw: yawTo(MOTHER_END, cat), pose: 'requestPet' }));
  const spot = { x: mother.group.position.x, z: mother.group.position.z }; // wherever she ran to
  mother.pose('requestPet');
  mother.face(cat);
  const to = { x: spot.x + 0.6, z: spot.z + 0.3 };
  const kit = poser(ctx, { breed: 'tabby', scale: 0.6, at: reduced ? to : { x: cat.x, z: cat.z }, yaw: 0, pose: 'follow' });
  const from = { x: kit.group.position.x, z: kit.group.position.z };
  kit.face(spot);
  mother.lookAt({ x: to.x, y: 0.2, z: to.z });
  kit.lookAt({ x: spot.x, y: 0.5, z: spot.z });
  let t = 0;
  if (reduced) mother.pose('groom');
  return {
    /** @param {number} dt */
    update(dt) {
      t += dt;
      if (!reduced) {
        const u = clamp01(t / 0.9);
        kit.group.position.set(from.x + (to.x - from.x) * u, ctx.groundY(to.x, to.z), from.z + (to.z - from.z) * u);
        kit.face(spot);
        if (t > 0.9) mother.pose('groom');
      }
      mother.update(dt); kit.update(dt);
      return t >= 2.4;
    },
    dispose() { mother.dispose(); kit.dispose(); },
  };
}

// The Docks' quest-giving villager, ADOPTED for the kitten job: her mesh walks off the warehouse crates (her spawn definition and her place in critter list are never
// changed), and she is put back where she was found when the job ends or is left. Her E prompt measures from her figure, so it follows her. Null if she is not there.
/** @param {object} actorCtx @param {object} opts @param {Kctx} k */
export function makeVillagerAway(actorCtx, opts, k) {
  const find = () => { let g = /** @type {Obj | null} */ (null); k.scene?.traverse?.((/** @type {Obj & { isGroup?: boolean }} */ o) => { if (!g && o.isGroup && o.userData?.people && Math.hypot(o.position.x - VILLAGER_HOME.x, o.position.z - VILLAGER_HOME.z) < 0.6) g = o; }); return g; };
  const a = createAdoptActor(actorCtx, { find }, k);
  a?.walkTo(VILLAGER_AWAY, 1.6);
  return a;
}

let registered = false;
export function registerDocksActs() {
  if (registered) return;
  registered = true;
  registerActor('dock-rat', makeRat);
  registerActor('dock-kitten', makeKitten);
  registerActor('docks-villager', makeVillagerAway);
  registerStepFx('docks-yard', yard);
  registerStepFx('docks-gulls', gulls);
  registerStepFx('docks-alley', alley);
  registerStepFx('docks-rat-glint', ratGlint);
  registerStepFx('docks-key-drop', keyDrop);
  registerStepFx('docks-barge-locked', bargeLocked);
  registerStepFx('docks-tell', tell);
  registerStepFx('docks-hush', hush);
  registerEnding('docks-eats', eatsEnding);
  registerEnding('docks-barge', bargeEnding);
  registerEnding('docks-nuzzle', nuzzleEnding);
}
