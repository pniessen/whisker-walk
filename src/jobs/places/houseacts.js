// =============================================================================
// PLACE JOBS, THE OLD HOUSE: ACTORS AND THE FINISH SCENE (lazy jobs chunk only). registerHouseActs() is called once, from house.js.
// MOCHI (type 'house-mochi'): the house's own kitten (src/kitten.js owns her, wandering a circle round the hall's middle). She is found once the walk has made her (the job starts a little
// before that), adopted (the adopt contract of kindslive.js: kitten.js stands still while userData.jobHeld is set), and walks the cat's way up the stairs and back down: a route she follows only
// while the cat is near, stopping to look back when it falls behind. On a walk with no Mochi (a co-walk, or before she has come home) a small calico stands in, so there is never a second one.
// THE OLD DOG (type 'house-dog', and 'house-ward', the watcher's hands on him): the world's dog (housealive.js, a few points) sits out on a job walk (areaData.jobFlags.dogAway), and this
// dog lies in the same spot on the rug: head to the hall, eyes shut, and now and then he lifts his chin (the tell), turns his head and opens one eye. No text anywhere.
// =============================================================================
import { registerActor } from '../kindslive.js';
import { registerEnding } from '../live.js';
import { createAdoptActor, createCatActor } from '../actors.js';
import { boxGeo, prismGeo } from '../itemmeshes.js';
import { THREE, litMaterial } from '../tools.js';
import { ROUTE_STAIR, ROUTE_UP, ROUTE_DOWN, ROUTE_LEAD, MOCHI_REST, DELIVER } from './housedata.js';

const ROUTES = { stair: ROUTE_STAIR, up: ROUTE_UP, down: ROUTE_DOWN };
const wrap = (a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const groundAt = (ctx, x, z) => (ctx?.groundY ? ctx.groundY(x, z) : 0);
const freeTree = (root) => { root.traverse((o) => { o.geometry?.dispose?.(); for (const m of o.material ? [].concat(o.material) : []) m.dispose?.(); }); };
const bit = (g, geo, color, /** @type {number[]} */ at = [0, 0, 0], /** @type {number[]} */ rot = [0, 0, 0]) => {
  const m = new THREE.Mesh(geo, litMaterial(color));
  m.position.set(at[0], at[1], at[2]); m.rotation.set(rot[0], rot[1], rot[2]); m.castShadow = false; m.userData.noCast = true;
  g.add(m);
  return m;
};

// ---- Mochi ----------------------------------------------------------------------------------------------------------------
// A kitten's proportions on a small calico (kitten.js KITTEN_LOOK): a bigger head, a shorter tail.
function standIn(actorCtx, opts) {
  const a = createCatActor(actorCtx, { breed: 'calico', scale: 0.5, at: opts.at, yaw: opts.yaw ?? 0, name: 'Mochi' });
  const parts = a.group.userData?.parts;
  parts?.head?.scale.multiplyScalar(1.28);
  parts?.tail?.scale.multiplyScalar(0.75);
  return a;
}
function makeMochi(actorCtx, opts, k) {
  const holder = new THREE.Group(); // her group until she is found: nothing reads it before then
  let inner = null, disposed = false, route = null, leg = 0, paused = false;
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
  const later = (fn) => { const t = resolve(); if (t) fn(t); else queue.push(fn); };
  const catAt = () => k?.session?.cat?.position ?? null;
  const actor = {
    get group() { return inner?.group ?? holder; },
    voice: 'mew',
    lookAt(p) { if (p) later((t) => t.faceTo?.(p)); },
    faceTo(p) { if (p) later((t) => t.faceTo?.(p)); },
    sit() { route = null; later((t) => t.sit?.()); },
    call() { later((t) => t.call?.()); },
    act(a) { if (a === 'sit') actor.sit(); else if (a === 'hop' || a === 'call' || a === 'shoo') actor.call(); },
    walkTo(to, speed = 1.4) {
      paused = false;
      route = to?.route ? ROUTES[to.route] ?? null : null;
      leg = 0;
      if (route) later((t) => t.walkTo(route[0], ROUTE_LEAD.speed));
      else later((t) => t.walkTo({ x: to.x, z: to.z }, speed));
    },
    update(dt) {
      if (disposed || !resolve()) return;
      if (route) {
        const p = inner.group.position, c = catAt(), d = c ? Math.hypot(c.x - p.x, c.z - p.z) : 0;
        if (!paused && d > ROUTE_LEAD.far) { paused = true; inner.walkTo({ x: p.x, z: p.z }, 1); inner.faceTo?.(c); } // she waits and looks back
        else if (paused && d < ROUTE_LEAD.near) { paused = false; inner.walkTo(route[leg], ROUTE_LEAD.speed); }
        if (!paused && Math.hypot(route[leg].x - p.x, route[leg].z - p.z) < 0.08) {
          if (leg + 1 < route.length) { leg += 1; inner.walkTo(route[leg], ROUTE_LEAD.speed); } else { route = null; if (c) inner.faceTo?.(c); }
        }
      }
      inner.update(dt);
    },
    dispose() { if (disposed) return; disposed = true; queue.length = 0; inner?.dispose?.(); },
  };
  return actor;
}

// ---- the old dog ----------------------------------------------------------------------------------------------------------
// Lies on his tummy, head on his paws: a tan body, a lighter head with dark ears, eyes shut. The head turns on its own pivot to wherever the watcher looks (the body never moves), lifting
// a little with the tell (the watcher's target rises), and the eyes are open while the head is toward the rug's front (where the hall door is) or lifted. The model faces -z.
const COAT = 0xc9a063, HEAD = 0xd8b67a, EAR = 0x7a4f30, DARK = 0x2a2220;
function makeDog(actorCtx, opts) {
  const root = new THREE.Group();
  root.name = 'house-dog';
  bit(root, boxGeo(0.42, 0.28, 0.62), COAT, [0, 0.16, 0.2]); // chest and belly
  bit(root, boxGeo(0.48, 0.3, 0.34), COAT, [0, 0.17, 0.5]); // haunch
  bit(root, boxGeo(0.09, 0.09, 0.32), COAT, [0.14, 0.1, 0.78], [0, -0.5, 0]); // tail, curled round his side
  for (const x of [-0.12, 0.12]) bit(root, boxGeo(0.1, 0.1, 0.3), HEAD, [x, 0.05, -0.34]); // front paws
  const head = new THREE.Group();
  head.position.set(0, 0.18, -0.34);
  root.add(head);
  bit(head, boxGeo(0.3, 0.24, 0.3), HEAD, [0, 0, -0.1]);
  bit(head, boxGeo(0.15, 0.12, 0.2), HEAD, [0, -0.05, -0.32]);
  bit(head, boxGeo(0.06, 0.05, 0.05), DARK, [0, -0.01, -0.43]); // nose
  for (const x of [-0.17, 0.17]) bit(head, boxGeo(0.06, 0.2, 0.12), EAR, [x, -0.02, -0.02], [0, 0, x > 0 ? -0.35 : 0.35]);
  const shut = new THREE.Group(), open = new THREE.Group();
  for (const x of [-0.08, 0.08]) {
    bit(shut, boxGeo(0.07, 0.012, 0.012), DARK, [x, 0.04, -0.255]);
    bit(open, boxGeo(0.07, 0.06, 0.012), 0xfaf6ea, [x, 0.04, -0.255]);
    bit(open, prismGeo(6, 0.018, 0.012), DARK, [x, 0.04, -0.265], [Math.PI / 2, 0, 0]);
  }
  head.add(shut, open);
  root.userData.noMerge = true;
  root.userData.parts = { head, shut, open }; // (the tests read his head and eyes)
  root.position.set(opts.at?.x ?? 0, opts.at?.y ?? groundAt(actorCtx, opts.at?.x ?? 0, opts.at?.z ?? 0), opts.at?.z ?? 0);
  root.rotation.y = opts.yaw ?? 0;
  root.scale.setScalar(1.3); // a big old dog: the child must spot him from the hall door
  if (actorCtx?.scene) actorCtx.scene.add(root);
  const reduced = !!actorCtx?.reducedMotion;
  let target = null, rel = 0, lift = 0, startle = 0, disposed = false;
  const actor = {
    group: root, voice: 'call',
    lookAt(p) { target = p ? { x: p.x, y: p.y, z: p.z } : null; },
    faceTo() {}, sit() {}, walkTo() {}, call() { startle = 0.8; },
    act(a) { if (a === 'shoo' || a === 'call' || a === 'hop') startle = 0.8; },
    update(dt) {
      if (disposed) return;
      startle = Math.max(0, startle - dt);
      let wantRel = -1.2, tell = 0; // asleep: his head turned away, eyes shut
      if (target) {
        const dx = target.x - root.position.x, dz = target.z - root.position.z;
        wantRel = Math.max(-2, Math.min(2, wrap(Math.atan2(dx, dz) + Math.PI - root.rotation.y)));
        tell = Math.max(0, Math.min(1, ((target.y ?? 1) - 1) / 1.2));
      }
      const awake = startle > 0 || (!!target && (tell > 0.4 || Math.abs(wantRel) < 0.6));
      const wantLift = startle > 0 ? 0.5 : tell * 0.4 + (awake ? -0.04 : -0.22);
      const e = reduced ? 1 : Math.min(1, 8 * dt);
      rel += (wantRel - rel) * e;
      lift += (wantLift - lift) * e;
      head.rotation.y = rel;
      head.rotation.x = lift;
      open.visible = awake;
      shut.visible = !awake;
    },
    dispose() { if (disposed) return; disposed = true; root.parent?.remove(root); freeTree(root); },
  };
  actor.update(0);
  return actor;
}
// The sneak step's watcher is a step actor and step actors are freed with the step; the dog lives in the cast. So the watcher gets a stand-in that hands everything to the cast's dog.
function makeWard(actorCtx, opts, k) {
  const base = k?.cast?.actors?.get(opts.of);
  if (!base) return null;
  return {
    group: base.group, voice: 'call',
    lookAt: (q) => base.lookAt?.(q), faceTo: () => {}, walkTo: () => {}, sit: () => {}, call: () => base.call?.(), act: (a) => base.act?.(a),
    update() {}, dispose() { base.lookAt?.(null); }, // the step is over: he goes back to sleep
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
      if (flags) flags.dogAway = false; // the world's dog is back on his rug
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
