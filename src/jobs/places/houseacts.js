// =============================================================================
// PLACE JOBS, THE OLD HOUSE: ACTORS AND THE FINISH SCENE (lazy jobs chunk only). registerHouseActs() is called once, from house.js.
// MOCHI (type 'house-mochi'): the house's own kitten (src/kitten.js owns her, wandering a circle round the hall's middle). She is found once the walk has made her (the job starts a little
// before that), adopted (the adopt contract of kindslive.js: kitten.js stands still while userData.jobHeld is set), and walks the cat's way up the stairs and back down: a route she follows only
// while the cat is near, stopping to look back when it falls behind. On a walk with no Mochi (a co-walk, or before she has come home) a small calico stands in, so there is never a second one.
// THE OLD DOG (type 'house-dog', and 'house-ward', the watcher's hands on him): the world's own dog (housealive.js, a few points on the parlour rug) is DRIVEN, not replaced: this actor is an empty
// marker in the cast whose update writes areaData.jobFlags.dog = { on, look } (look 0 asleep .. 0.45 chin lifted, the tell .. 1 watching, one eye open), which housealive.js draws on his own points. No second dog, no swap. No text anywhere.
// =============================================================================
import { registerActor } from '../kindslive.js';
import { registerEnding } from '../live.js';
import { createAdoptActor, createCatActor } from '../actors.js';
import { THREE } from '../tools.js';
import { ROUTE_STAIR, ROUTE_UP, ROUTE_DOWN, ROUTE_LEAD, MOCHI_REST, DELIVER, DOG_AT, routeTarget } from './housedata.js';

const ROUTES = { stair: ROUTE_STAIR, up: ROUTE_UP, down: ROUTE_DOWN };
const wrap = (a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const groundAt = (ctx, x, z) => (ctx?.groundY ? ctx.groundY(x, z) : 0);
/** @typedef {{ group: import('three').Object3D, walkTo: (p: { x: number, z: number }, speed?: number) => void, faceTo?: (p: unknown) => void, sit?: () => void, call?: () => void, update: (dt: number) => void, dispose?: () => void }} Mover */

// ---- Mochi ----------------------------------------------------------------------------------------------------------------
// A kitten's proportions on a small calico (kitten.js KITTEN_LOOK): a bigger head, a shorter tail.
function standIn(actorCtx, opts) {
  const a = createCatActor(actorCtx, { breed: 'calico', scale: 0.5, at: opts.at, yaw: opts.yaw ?? 0, name: 'Mochi' });
  const parts = a.group.userData?.parts;
  parts?.head?.scale.multiplyScalar(1.28);
  parts?.tail?.scale.multiplyScalar(0.75);
  return a;
}
// She runs a little to the cat's left of her path (so the camera behind the cat sees her, not the cat's back), hops as she runs, and at each turn stops a moment and looks back.
function makeMochi(actorCtx, opts, k) {
  const holder = new THREE.Group(); // her group until she is found: nothing reads it before then
  let inner = /** @type {Mover | null} */ (null), disposed = false, route = /** @type {ReadonlyArray<{ x: number, z: number }> | null} */ (null), leg = 0, paused = false, hold = 0, t = 0, bob = 0;
  const queue = [];
  const resolve = () => {
    if (inner || disposed) return inner;
    const enc = k?.session?.kittenEnc;
    if (enc === undefined) return null; // the walk has not made her yet (it does a moment after the job starts)
    const real = enc?.group ?? null; // null: no Mochi on this walk (a room, or she has not come home yet)
    inner = real ? createAdoptActor(actorCtx, { find: () => real }, k) : standIn(actorCtx, opts);
    for (const fn of queue.splice(0)) fn(inner);
    return inner;
  };
  const later = (fn) => { const t0 = resolve(); if (t0) fn(t0); else queue.push(fn); };
  const catAt = () => k?.session?.cat?.position ?? null;
  const go = () => { /** @type {Mover} */ (inner).walkTo(routeTarget(route, leg), ROUTE_LEAD.speed); };
  const actor = {
    get group() { return inner?.group ?? holder; },
    voice: 'mew',
    lookAt(p) { if (p) later((x) => x.faceTo?.(p)); },
    faceTo(p) { if (p) later((x) => x.faceTo?.(p)); },
    sit() { route = null; later((x) => x.sit?.()); },
    call() { later((x) => x.call?.()); },
    act(a) { if (a === 'sit') actor.sit(); else if (a === 'hop' || a === 'call' || a === 'shoo') actor.call(); },
    walkTo(to, speed = 1.4) {
      paused = false; hold = 0;
      route = to?.route ? ROUTES[to.route] ?? null : null;
      leg = 0;
      if (route) later(() => go());
      else later((x) => x.walkTo({ x: to.x, z: to.z }, speed));
    },
    update(dt) {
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
function makeDog(actorCtx, opts, k) {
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
    lookAt(p) { target = p ? { x: p.x, y: p.y, z: p.z } : null; },
    faceTo() {}, sit() {}, walkTo() {}, call() { startle = 0.8; },
    act(a) { if (a === 'shoo' || a === 'call' || a === 'hop') startle = 0.8; },
    update(dt) {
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
function makeWard(actorCtx, opts, k) {
  const base = k?.cast?.actors?.get(opts.of);
  if (!base) return null;
  let next = 0; // the soft tail thump while he watches the way (flags.dog.look at its top), none the moment he looks away
  return {
    group: base.group, voice: 'call',
    lookAt: (q) => base.lookAt?.(q), faceTo: () => {}, walkTo: () => {}, sit: () => {}, call: () => base.call?.(), act: (a) => base.act?.(a),
    update(dt) {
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
function napEnding(ctx) {
  const { reduced, session, cues, cast, sparkle } = ctx;
  const flags = session.areaData?.jobFlags;
  const mochi = cast?.adopt?.('mochi') ?? null;
  const dog = cast?.adopt?.('dog') ?? null;
  const here = { x: MOCHI_REST.x, y: groundAt(ctx, MOCHI_REST.x, MOCHI_REST.z), z: MOCHI_REST.z };
  mochi?.faceTo?.({ x: DELIVER.x + 0.4, z: DELIVER.z });
  mochi?.call?.();
  dog?.lookAt?.(null);
  let t = 0, glinted = false, chimed = false;
  return {
    update(dt) {
      t += dt;
      mochi?.update?.(dt);
      dog?.update?.(dt);
      if (!glinted && t > 0.3) { glinted = true; sparkle?.show?.('house-nap', { x: here.x, y: here.y + 0.4, z: here.z }); }
      if (!chimed && t > 1.0) { chimed = true; mochi?.sit?.(); cues?.play('chime', here, { loop: false, volume: 0.5 }); }
      return t >= (reduced ? 1.4 : 2.4);
    },
    dispose() {
      sparkle?.hide?.('house-nap');
      session.carry?.items?.take?.('house-toymouse'); // the one she carried has done its job
      if (flags) { flags.dog.on = false; flags.dog.look = 0; } // the world's dog is on his own again
    },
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
}
