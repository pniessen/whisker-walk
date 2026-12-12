// =============================================================================
// PLACE JOBS, THE OLD HOUSE: ACTORS AND THE FINISH SCENE (lazy jobs chunk only). registerHouseActs() is called once, from house.js.
// MOCHI (type 'house-mochi'): the house's own kitten (src/kitten.js owns her, wandering a circle round the hall's middle). She is found once the walk has made her (the job starts a little
// before that), adopted (the adopt contract of kindslive.js: kitten.js stands still while userData.jobHeld is set), and walks the cat's way up the stairs and back down: a route she follows only
// while the cat is near, stopping to look back when it falls behind. On a walk with no Mochi (a co-walk, or before she has come home) a small calico stands in, so there is never a second one.
// THE OLD DOG (type 'house-dog', and 'house-ward', the watcher's hands on him): the world's own dog (housealive.js, a few points on the parlour rug) is DRIVEN, not replaced: this actor is an empty
// marker in the cast whose update writes areaData.jobFlags.dog = { on, look } (look 0 asleep .. 0.45 chin lifted, the tell .. 1 watching, one eye open), which housealive.js draws on his own points. No second dog, no swap. No text anywhere.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { createAdoptActor, createCatActor, createCritterActor } from '../actors.js';
import { buildItemMesh } from '../itemmeshes.js';
import { birdVariant } from '../props.js';
import { THREE } from '../tools.js';
import { glowMesh, fanTris, freeProp } from './docksprops.js';
import { ROUTE_STAIR, ROUTE_UP, ROUTE_DOWN, ROUTE_LEAD, MOCHI_REST, DELIVER, DOG_AT, routeTarget, meetSpot, STAIR_TOP, ROBIN_SILL, ROBIN_OUT, CELLAR_LAMPS, MOUSE_GONE, CHEESE_DELIVER, CHEESE_ID } from './housedata.js';
/** @typedef {import('../../types/jobs.js').PlacedActor} PlacedActor */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').WalkTarget} WalkTarget */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */

const ROUTES = { stair: ROUTE_STAIR, up: ROUTE_UP, down: ROUTE_DOWN };
const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const groundAt = (/** @type {JobActorCtx} */ ctx, /** @type {number} */ x, /** @type {number} */ z) => (ctx?.groundY ? ctx.groundY(x, z) : 0);
/** @typedef {{ group: import('three').Object3D, walkTo: (p: { x: number, z: number }, speed?: number) => void, faceTo?: (p: unknown) => void, sit?: () => void, call?: () => void, update: (dt: number) => void, dispose?: () => void }} Mover */

// ---- Mochi ----------------------------------------------------------------------------------------------------------------
// A kitten's proportions on a small calico (kitten.js KITTEN_LOOK): a bigger head, a shorter tail.
function standIn(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const a = createCatActor(actorCtx, { breed: 'calico', scale: 0.5, at: opts.at, yaw: opts.yaw ?? 0, name: 'Mochi' });
  const parts = a.group.userData?.parts;
  parts?.head?.scale.multiplyScalar(1.28);
  parts?.tail?.scale.multiplyScalar(0.75);
  return a;
}
// She runs a little to the cat's left of her path (so the camera behind the cat sees her, not the cat's back), hops as she runs, and at each turn stops a moment and looks back.
function makeMochi(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const holder = new THREE.Group(); // her group until she is found: nothing reads it before then
  let inner = /** @type {Mover | null} */ (null), disposed = false, route = /** @type {ReadonlyArray<{ x: number, z: number }> | null} */ (null), leg = 0, paused = false, hold = 0, t = 0, bob = 0;
  const queue = /** @type {((a: Mover) => void)[]} */ ([]);
  const resolve = () => {
    if (inner || disposed) return inner;
    const enc = /** @type {{ group?: import('three').Object3D } | null | undefined} */ (k?.session?.kittenEnc);
    if (enc === undefined) return null; // the walk has not made her yet (it does a moment after the job starts)
    const real = enc?.group ?? null; // null: no Mochi on this walk (a room, or she has not come home yet)
    inner = /** @type {Mover} */ (/** @type {unknown} */ (real ? createAdoptActor(actorCtx, { find: () => real }, k) : standIn(actorCtx, opts)));
    if (opts.place) { // the cheese job: she begins in the kitchen, hiding, and looks at the cellar stair (she is put there before the glimpse; she is put back where she was when the job ends)
      if (real) real.position.set(opts.at.x, groundAt(actorCtx, opts.at.x, opts.at.z), opts.at.z);
      /** @type {Mover} */ (inner).faceTo?.(STAIR_TOP);
      /** @type {Mover} */ (inner).sit?.();
    }
    const c = k?.session?.cat?.position;
    if (opts.meet && c) /** @type {Mover} */ (inner).walkTo(meetSpot(c, opts.meet), ROUTE_LEAD.speed); // the toy mouse: she trots in front of the cat, toward the stairs, while the glimpse runs
    for (const fn of queue.splice(0)) fn(inner);
    return inner;
  };
  const later = (/** @type {(a: Mover) => void} */ fn) => { const t0 = resolve(); if (t0) fn(t0); else queue.push(fn); };
  const catAt = () => k?.session?.cat?.position ?? null;
  const go = () => { /** @type {Mover} */ (inner).walkTo(routeTarget(/** @type {NonNullable<typeof route>} */ (route), leg), ROUTE_LEAD.speed); };
  const actor = {
    get group() { return inner?.group ?? holder; },
    voice: 'mew',
    lookAt(/** @type {JobPoint} */ p) { if (p) later((x) => x.faceTo?.(p)); },
    faceTo(/** @type {JobPoint} */ p) { if (p) later((x) => x.faceTo?.(p)); },
    sit() { route = null; later((x) => x.sit?.()); },
    call() { later((x) => x.call?.()); },
    act(/** @type {string} */ a) { if (a === 'sit') actor.sit(); else if (a === 'hop' || a === 'call' || a === 'shoo') actor.call(); },
    walkTo(/** @type {WalkTarget} */ to, speed = 1.4) {
      paused = false; hold = 0;
      route = to?.route ? ROUTES[/** @type {keyof typeof ROUTES} */ (to.route)] ?? null : null;
      leg = 0;
      if (route) later(() => go());
      else later((x) => x.walkTo({ x: to.x, z: to.z }, speed));
    },
    update(/** @type {number} */ dt) {
      if (disposed || !resolve()) return;
      const g = /** @type {Mover} */ (inner).group.position;
      g.y -= bob; // (last frame's hop comes off before she is placed)
      const px = g.x, pz = g.z;
      if (route) {
        const c = catAt(), d = c ? Math.hypot(c.x - g.x, c.z - g.z) : 0;
        if (hold > 0) { hold -= dt; if (hold <= 0) go(); }
        else if (!paused && d > ROUTE_LEAD.far) { paused = true; /** @type {Mover} */ (inner).walkTo({ x: g.x, z: g.z }, 1); /** @type {Mover} */ (inner).faceTo?.(c); } // she waits and looks back
        else if (paused && d < ROUTE_LEAD.near) { paused = false; go(); }
        const to = routeTarget(route, leg);
        if (!paused && hold <= 0 && Math.hypot(to.x - g.x, to.z - g.z) < 0.08) {
          if (leg + 1 < route.length) { leg += 1; hold = ROUTE_LEAD.look; if (c) /** @type {Mover} */ (inner).faceTo?.(c); } else { route = null; if (c) /** @type {Mover} */ (inner).faceTo?.(c); } // a turn: she stops and looks back
        }
      }
      /** @type {Mover} */ (inner).update(dt);
      t += dt;
      const moved = Math.hypot(g.x - px, g.z - pz) > 1e-4;
      bob = moved && !actorCtx?.reducedMotion ? 0.07 * Math.abs(Math.sin(t * 11)) : 0;
      g.y += bob;
    },
    dispose() { if (disposed) return; disposed = true; queue.length = 0; if (inner) inner.group.position.y -= bob; inner?.dispose?.(); },
  };
  return actor;
}

// ---- the old dog ----------------------------------------------------------------------------------------------------------
// Only a driver: the watcher aims it (lookAt a point along his yaw, its height rising with the tell) and it eases the world dog's `look`: toward the hall (west) he watches, the tell lifts his
// chin, anywhere else he sleeps. The marker group sits on the rug so everything that reads the actor's position finds him there.
function makeDog(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  let own = /** @type {{ on: boolean, look: number } | null} */ (null);
  const flagsNow = () => k?.session?.areaData?.jobFlags?.dog ?? (own ??= { on: false, look: 0 }); // (a walk with no house flags: nothing to drive)
  const root = new THREE.Group();
  root.name = 'house-dog';
  root.position.set(opts.at?.x ?? 0, groundAt(actorCtx, opts.at?.x ?? 0, opts.at?.z ?? 0), opts.at?.z ?? 0);
  root.userData.noMerge = true;
  const reduced = !!actorCtx?.reducedMotion;
  let target = /** @type {{ x: number, y: number, z: number } | null} */ (null), startle = 0, disposed = false;
  const actor = {
    group: root, voice: 'call',
    lookAt(/** @type {JobPoint} */ p) { target = p ? { x: p.x, y: /** @type {number} */ (p.y), z: p.z } : null; },
    faceTo() {}, sit() {}, walkTo() {}, call() { startle = 0.8; },
    act(/** @type {string} */ a) { if (a === 'shoo' || a === 'call' || a === 'hop') startle = 0.8; },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      const flags = flagsNow();
      if (!flags.on) { flags.on = true; flags.look = 0; } // (taken over on the first frame)
      startle = Math.max(0, startle - dt);
      let goal = 0;
      if (target) {
        const toward = Math.abs(wrap(Math.atan2(target.x - root.position.x, target.z - root.position.z) - (-Math.PI / 2))) < 0.6; // west: along the rug, to the hall door
        const tell = Math.max(0, Math.min(1, ((target.y ?? 1) - 1) / 1.2));
        goal = startle > 0 || toward ? 1 : tell > 0.4 ? 0.45 : 0;
      } else if (startle > 0) goal = 1;
      flags.look += (goal - flags.look) * (reduced ? 1 : Math.min(1, 8 * dt));
    },
    dispose() { if (disposed) return; disposed = true; const flags = flagsNow(); flags.on = false; flags.look = 0; root.parent?.remove(root); },
  };
  return actor;
}
// The sneak step's watcher is a step actor and step actors are freed with the step; the dog lives in the cast. So the watcher gets a stand-in that hands everything to the cast's dog.
function makeWard(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const base = k?.cast?.actors?.get(/** @type {string} */ (opts.of));
  if (!base) return null;
  let next = 0; // the soft tail thump while he watches the way (flags.dog.look at its top), none the moment he looks away
  return {
    group: base.group, voice: 'call',
    lookAt: (/** @type {JobPoint} */ q) => base.lookAt?.(q), faceTo: () => {}, walkTo: () => {}, sit: () => {}, call: () => base.call?.(), act: (/** @type {string} */ a) => base.act?.(a),
    update(/** @type {number} */ dt) {
      if ((k?.session?.areaData?.jobFlags?.dog?.look ?? 0) < 0.9) { next = 0; return; }
      next -= dt;
      if (next <= 0) { next = 1.1; k?.cues?.play('thump', { x: DOG_AT.x, z: DOG_AT.z }, { loop: false, volume: 0.6 }); }
    },
    dispose() { base.lookAt?.(null); }, // the step is over: he goes back to sleep
  };
}

// ---- the finish scene -----------------------------------------------------------------------------------------------------
// The toy mouse lies at her paws (it is the one she carried, put down at the delivery); Mochi sits by it, hops once and settles; a soft chime; the old dog sleeps on. The world's dog comes back
// with the scene's end.
const over = (/** @type {{ group: { position: { x: number, y: number, z: number } } } | null} */ who, /** @type {import('../../types/jobs.js').JobPoint} */ at) => { const p = who?.group.position ?? at; return { x: p.x, y: (p.y ?? 0) + 0.5, z: p.z }; }; // the hearts go where Mochi is: the other House job may call her away
function napEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues, cast, sparkle } = ctx;
  const flags = session.areaData?.jobFlags;
  const mochi = cast?.adopt?.('mochi') ?? null;
  const dog = cast?.adopt?.('dog') ?? null;
  const here = { x: MOCHI_REST.x, y: groundAt(ctx, MOCHI_REST.x, MOCHI_REST.z), z: MOCHI_REST.z };
  mochi?.faceTo?.({ x: DELIVER.x + 0.4, z: DELIVER.z });
  mochi?.call?.();
  dog?.lookAt?.(null);
  const done = () => {
    sparkle?.hide?.('house-nap');
    session.carry?.items?.take?.('house-toymouse'); // the one she carried has done its job
    if (flags) { flags.dog.on = false; flags.dog.look = 0; } // the world's dog is on his own again
  };
  let t = 0, glinted = false, chimed = false;
  return {
    // Mochi stays curled where she waited, purring
    stay: stayWith(ctx, { at: here, actors: [mochi], settle: done, hearts: () => over(mochi, here), purr: true, lift: 0.5, dist: 2.2, height: 0.9 }),
    update(/** @type {number} */ dt) {
      t += dt;
      mochi?.update?.(dt);
      dog?.update?.(dt);
      if (!glinted && t > 0.3) { glinted = true; sparkle?.show?.('house-nap', { x: here.x, y: here.y + 0.4, z: here.z }); }
      if (!chimed && t > 1.0) { chimed = true; mochi?.sit?.(); cues?.play('chime', here, { loop: false, volume: 0.5 }); }
      return t >= (reduced ? 1.4 : 2.4);
    },
    dispose: done,
  };
}

// ============================================================================================================================
// HOUSE-ROBIN and HOUSE-CHEESE. The robin: a standing bird (props.js birdVariant) that hops after her down the stair and, at the end, hops to the hall window's sill and flies out. The mouse: the critter mouse with
// a cheese wedge on its back; it runs where the recipe sends it, bolts between the cellar's barrels and crates when she is near, and when she has caught it drops the cheese and bolts away, unhurt.
// ============================================================================================================================
const yawTo = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ tx, /** @type {number} */ tz) => Math.atan2(tx - x, tz - z) + Math.PI; // the bird and critter models face -z
const LAST = { mouse: /** @type {{ x: number, z: number } | null} */ (null) };
const ROBIN_SCALE = 3.4;

function makeRobin(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const group = new THREE.Group();
  group.name = 'critter-bird';
  group.userData.noMerge = true;
  const bird = birdVariant({ body: 0x7a5232, belly: 0xe2602a, scale: ROBIN_SCALE });
  group.add(bird);
  actorCtx?.scene?.add(group);
  const at = opts.at ?? { x: 0, z: 0 };
  const reduced = !!actorCtx?.reducedMotion;
  const floor = (/** @type {number} */ x, /** @type {number} */ z) => groundAt(actorCtx, x, z);
  group.position.set(at.x, floor(at.x, at.z), at.z);
  group.rotation.y = opts.yaw ?? 0;
  let dest = /** @type {{ x: number, z: number } | null} */ (null), speed = 1.6, travelled = 0, hopT = 0, t = 0, dead = false, out = /** @type {{ phase: 'hop' | 'fly' | 'back' | 'sing', t: number, from: { x: number, y: number, z: number } } | null} */ (null);
  const face = (/** @type {number} */ x, /** @type {number} */ z) => { group.rotation.y = yawTo(group.position.x, group.position.z, x, z); };
  const actor = {
    group, voice: 'call', type: 'bird',
    lookAt(/** @type {JobPoint} */ p) { if (p) face(p.x, p.z); }, faceTo(/** @type {JobPoint} */ p) { if (p) face(p.x, p.z); },
    walkTo(/** @type {WalkTarget} */ p, s = 1.4) { dest = { x: p.x, z: p.z }; speed = s; },
    sit() { dest = null; },
    call() { hopT = 0.4; },
    act(/** @type {string} */ a) { if (a === 'call' || a === 'hop' || a === 'shoo') hopT = 0.4; },
    // The finish: it hops to the sill, takes a turn out over the lawn and comes back to sit and sing on the sill (there at once under reduced motion).
    leave() {
      if (reduced) { group.position.set(ROBIN_SILL.x, ROBIN_SILL.y, ROBIN_SILL.z); out = { phase: 'sing', t: 0, from: ROBIN_SILL }; return; }
      dest = null;
      out = { phase: 'hop', t: 0, from: { x: group.position.x, y: group.position.y, z: group.position.z } };
    },
    update(/** @type {number} */ dt) {
      if (dead) return;
      t += dt; hopT = Math.max(0, hopT - dt);
      const p = group.position;
      if (out) {
        out.t += dt;
        if (out.phase === 'hop') {
          const u = Math.min(1, out.t / 1.1), e = u * u * (3 - 2 * u);
          p.set(out.from.x + (ROBIN_SILL.x - out.from.x) * e, out.from.y + (ROBIN_SILL.y - out.from.y) * e + 0.12 * Math.abs(Math.sin(u * 14)) * (1 - u), out.from.z + (ROBIN_SILL.z - out.from.z) * e);
          face(ROBIN_SILL.x, ROBIN_SILL.z + 1);
          if (u >= 1) out = { phase: 'fly', t: 0, from: { x: ROBIN_SILL.x, y: ROBIN_SILL.y, z: ROBIN_SILL.z } };
        } else if (out.phase === 'sing') {
          face(ROBIN_SILL.x, ROBIN_SILL.z - 1); // facing into the room
          p.y = ROBIN_SILL.y + (reduced ? 0 : (hopT > 0 ? 0.1 * Math.sin((1 - hopT / 0.4) * Math.PI) : 0) + 0.015 * Math.abs(Math.sin(t * 7)));
        } else {
          const u = Math.min(1, out.t / 1), to = out.phase === 'fly' ? ROBIN_OUT : ROBIN_SILL;
          p.set(out.from.x + (to.x - out.from.x) * u, out.from.y + (to.y - out.from.y) * u, out.from.z + (to.z - out.from.z) * u);
          group.rotation.x = -0.3;
          if (u >= 1) {
            if (out.phase === 'fly') out = { phase: 'back', t: 0, from: ROBIN_OUT };
            else { group.rotation.x = 0; out = { phase: 'sing', t: 0, from: ROBIN_SILL }; }
          }
        }
        return;
      }
      let moving = false;
      if (dest) {
        const d = Math.hypot(dest.x - p.x, dest.z - p.z), most = speed * dt;
        if (d <= most || d < 1e-6) { p.x = dest.x; p.z = dest.z; dest = null; }
        else { p.x += ((dest.x - p.x) / d) * most; p.z += ((dest.z - p.z) / d) * most; travelled += most; moving = true; face(dest.x, dest.z); }
      }
      // it hops along (a small arc every 0.4 m), and flutters up when the recipe calls it
      p.y = floor(p.x, p.z) + (reduced ? 0 : (moving ? 0.07 * Math.abs(Math.sin(travelled * 8)) : 0) + (hopT > 0 ? 0.1 * Math.sin((1 - hopT / 0.4) * Math.PI) : 0));
    },
    dispose() { if (dead) return; dead = true; group.parent?.remove(group); freeProp(group); },
  };
  return actor;
}

// The mouse carries the cheese on its back until she catches it. dropCheese() takes it off; bolt(to) sends it off at a run, and it is gone when it gets there.
function makeMouse(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const inner = createCritterActor(actorCtx, { type: 'mouse', at: opts.at, yaw: opts.yaw ?? 0 });
  let cheese = /** @type {import('three').Object3D | null} */ (null), goneTo = /** @type {{ x: number, z: number } | null} */ (null);
  if (opts.cheese !== false) {
    const wedge = buildItemMesh('cheese') ?? new THREE.Group();
    wedge.scale.setScalar(0.5);
    wedge.traverse((o) => { o.geometry?.translate?.(0, 0.14, 0.02); }); // (on the mouse's back: the offset is in the geometry, not in a height written to a position)
    wedge.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
    inner.group.add(wedge);
    cheese = wedge;
  }
  return {
    ...inner,
    dropCheese() { if (cheese) { freeProp(cheese); cheese = null; } },
    bolt(/** @type {JobPoint} */ to) { goneTo = { x: to.x, z: to.z }; inner.walkTo(to, 3.6); },
    update(/** @type {number} */ dt) {
      inner.update(dt);
      if (goneTo && Math.hypot(inner.group.position.x - goneTo.x, inner.group.position.z - goneTo.z) < 0.15) { inner.group.visible = false; goneTo = null; }
    },
    dispose() { cheese = null; inner.dispose(); },
  };
}

// The cellar's two lamps get a warm pool each, so the room is readable and the mouse is never lost in the dark (these are the job's, not the world's).
/** @typedef {{ pools: import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>[]; }} CellarLightsState */
/** @type {import('../../types/jobs.js').StepFx<CellarLightsState>} */
const cellarLights = {
  enter(/** @type {JobKit} */ k) {
    const disc = fanTris(Array.from({ length: 14 }, (_, i) => [Math.cos((i / 14) * Math.PI * 2) * 3.2, Math.sin((i / 14) * Math.PI * 2) * 3.2])).map((t) => t.map(([x, y]) => [x, y, -1.78])); // (laid flat below: its z becomes the height)
    const pools = CELLAR_LAMPS.map((l) => {
      const m = glowMesh(disc, 0xffc46a, 0.2);
      m.rotation.x = -Math.PI / 2;
      m.position.x = l.x;
      m.position.z = l.z;
      k.scene.add(m);
      return m;
    });
    return { pools };
  },
  exit(f) { for (const m of f.pools) freeProp(m); },
};

// The hunt: a sparkle on the mouse and a squeak (and a ring) each time it bolts; where it was when she caught it.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; every: number; mode: string | null; }} MouseFxState */
/** @type {import('../../types/jobs.js').StepFx<MouseFxState>} */
const mouseFx = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    LAST.mouse = null;
    return { k, h, every: 0, mode: /** @type {string | null} */ (null) };
  },
  update(f, /** @type {number} */ dt) {
    f.every -= dt;
    const s = f.h.moverState;
    if (!s) return;
    LAST.mouse = { x: s.x, z: s.z };
    if (s.mode === 'bolt' && f.mode !== 'bolt') f.k.cues?.play('squeak', { x: s.x, z: s.z }, { loop: false });
    f.mode = s.mode;
    if (f.every <= 0) { f.every = 0.4; f.k.sparkle.show(`step${f.h.i}`, { x: s.x, y: groundAt(f.k, s.x, s.z) + 0.4, z: s.z }); }
  },
  exit() {},
};

// The cheese falls where the mouse was caught; the mouse drops it and bolts off to the far corner, unhurt.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; step: import('../../types/jobs.js').JobStep; h: import('../../types/jobs.js').StepHandle; at: { x: number; z: number; }; placed: boolean; }} CheeseDropState */
/** @type {import('../../types/jobs.js').StepFx<CheeseDropState>} */
const cheeseDrop = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const mouse = k.cast?.actors?.get('mouse');
    const at = LAST.mouse ?? { x: step.itemAt.x, z: step.itemAt.z };
    mouse?.dropCheese?.();
    mouse?.bolt?.(MOUSE_GONE);
    k.cues?.play('squeak', at, { loop: false });
    return { k, step, h, at, placed: false };
  },
  update(f) {
    if (f.placed || !f.h.itemId) return;
    f.placed = true;
    if (f.k.session.carry?.mouth?.held?.id !== f.h.itemId) f.k.session.carry?.items?.placeAt?.(f.h.itemId, f.at.x, f.at.z);
    f.k.sparkle.show(`step${f.h.i}`, { x: f.at.x, y: groundAt(f.k, f.at.x, f.at.z) + 0.3, z: f.at.z });
  },
  exit() {},
};

// ---- the finishes ---------------------------------------------------------------------------------------------------------
// The robin hops to the sill and flies out; a chime from the window.
function exitEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, cues, cast } = ctx;
  const robin = cast?.adopt?.('robin') ?? null;
  robin?.leave?.();
  let t = 0, chimed = false;
  return {
    // it comes back to the sill from its turn round the garden, and sings there
    stay: stayWith(ctx, { at: ROBIN_SILL, actors: [robin], voice: 'chime', every: 4, lift: 0.5, dist: 2.4, height: 0.6 }),
    update(/** @type {number} */ dt) {
      t += dt;
      robin?.update?.(dt);
      if (!chimed && t > 1.0) { chimed = true; cues?.play('chime', { x: ROBIN_SILL.x, z: ROBIN_SILL.z }, { loop: false, volume: 0.5 }); }
      return t >= (reduced ? 1.0 : 2.3);
    },
    dispose() {},
  };
}
// Mochi creeps out to the cheese at her paws, sits by it, and a chime rings; the mouse is long gone.
function munchEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues, cast, sparkle } = ctx;
  const mochi = cast?.adopt?.('mochi') ?? null;
  const here = { x: CHEESE_DELIVER.x + 0.6, y: groundAt(ctx, CHEESE_DELIVER.x, CHEESE_DELIVER.z), z: CHEESE_DELIVER.z };
  mochi?.walkTo?.({ x: here.x, z: here.z }, 1.6);
  let t = 0, glinted = false, chimed = false;
  return {
    // Mochi stays by her cheese, purring
    stay: stayWith(ctx, { at: here, actors: [mochi], settle: () => sparkle?.hide?.('house-munch'), hearts: () => over(mochi, here), purr: true, lift: 0.5, dist: 2.2, height: 0.9 }),
    update(/** @type {number} */ dt) {
      t += dt;
      mochi?.update?.(dt);
      if (!glinted && t > 0.3) { glinted = true; sparkle?.show?.('house-munch', { x: CHEESE_DELIVER.x, y: here.y + 0.5, z: CHEESE_DELIVER.z }); }
      if (!chimed && t > 1.2) { chimed = true; mochi?.sit?.(); cues?.play('chime', here, { loop: false, volume: 0.5 }); }
      return t >= (reduced ? 1.4 : 2.4);
    },
    dispose() {
      sparkle?.hide?.('house-munch');
      session.carry?.items?.take?.(CHEESE_ID); // the one she carried has done its job
    },
  };
}

// "WHAT IS CHIRPING UP THERE?" (blind test: the bird on the landing was a speck from the foot of the stair): while the job's robin is up there it is drawn much bigger, and is its own size again after.
// Side on to her (head on, it was a dark blob) and fluttering up off the floor.
export const ROBIN_BIG = 2.2;
/** @typedef {{ k: import('../../types/jobs.js').JobKit; g: import('three').Object3D | null; body: import('three').Object3D | null; was: number; t: number; }} RobinBigState */
/** @type {import('../../types/jobs.js').StepFx<RobinBigState>} */
const robinBig = {
  enter(/** @type {JobKit} */ k) {
    const g = k.cast?.actors?.get('robin')?.group ?? null;
    const was = g ? g.scale.x : 1;
    g?.scale.setScalar(was * ROBIN_BIG);
    const body = g?.children[0] ?? null;
    if (body) body.rotation.y = Math.PI / 2; // its body lies across the way its group faces (which is toward her)
    return { k, g, body, was, t: 0 };
  },
  update(f, /** @type {number} */ dt) {
    const g = f.g, eye = f.k.camera?.position;
    if (!g) return;
    f.t += dt;
    if (eye) g.rotation.y = yawTo(g.position.x, g.position.z, eye.x, eye.z);
    if (!f.k.reduced) g.position.y += 0.45 * Math.abs(Math.sin(f.t * 3));
  },
  exit(f) { f.g?.scale.setScalar(f.was); if (f.body) f.body.rotation.y = 0; },
};
// The house's own robin and kitchen mouse (world/housealive.js) sit out while the job's is in the house, so she never sees two: the job's actor holds the flag up while it lives (like the
// old dog's, set from update) and takes it down when it is put away (the job done, or the walk ended).
function sittingOut(/** @type {import('../../types/jobs.js').ActorFactory} */ make, /** @type {string} */ flag) {
  return (/** @type {JobActorCtx} */ actorCtx, /** @type {import('../../types/jobs.js').PlaceActorOpts} */ opts, /** @type {JobKit} */ k) => {
    const actor = /** @type {import('../../types/jobs.js').JobActor} */ (make(actorCtx, opts, k));
    const set = (/** @type {boolean} */ on) => { const flags = k?.session?.areaData?.jobFlags; if (flags) /** @type {Record<string, unknown>} */ (flags)[flag] = on; };
    set(true);
    const update = actor.update, end = actor.dispose;
    actor.update = (/** @type {number} */ dt) => { set(true); update.call(actor, dt); };
    actor.dispose = () => { set(false); end.call(actor); };
    return actor;
  };
}

let registered = false;
export function registerHouseActs() {
  if (registered) return;
  registered = true;
  registerActor('house-mochi', makeMochi);
  registerActor('house-dog', makeDog);
  registerActor('house-ward', makeWard);
  registerEnding('house-nap', napEnding);
  registerActor('house-robin', sittingOut(makeRobin, 'robinAway'));
  registerActor('house-mouse', sittingOut(makeMouse, 'mouseAway'));
  registerStepFx('house-cellarlights', cellarLights);
  registerStepFx('house-robinbig', robinBig);
  registerStepFx('house-mousefx', mouseFx);
  registerStepFx('house-cheesedrop', cheeseDrop);
  registerEnding('house-exit', exitEnding);
  registerEnding('house-munch', munchEnding);
}
