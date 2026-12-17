// =============================================================================
// PLACE JOBS, THE MARKET SQUARE: ACTORS, STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerMarketActs() is called once, from market.js.
// The runaway cheese (a truckle that rolls, spinning, and bumps the fountain), the cheese seller (a person who trots home by his own route and keeps waving), the fishmonger's stray
// (in the cast, so it sits by the fish stall from the glimpse on) and the proxy that lets the sneak's watcher drive that very stray, and the finish: the cheese is back on the counter.
// No text anywhere: every effect is a picture or a sound.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { createCatActor, createPersonActor } from '../actors.js';
import { buildItemMesh } from '../itemmeshes.js';
import { THREE } from '../tools.js';
import { CHEESE_REST, STRAY_AT, SELLER_MEET_ROUTE, SELLER_HOME, LEAD_FAR, LEAD_NEAR, CHEESE_R, FOUNTAIN, STRAY_COAT, COUNTER_AT, COUNTER_Y } from './marketdata.js';
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').WalkTarget} WalkTarget */
/** @typedef {import('../../types/jobs.js').JobNode} JobNode */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */

const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const groundAt = (/** @type {JobActorCtx} */ ctx, /** @type {number} */ x, /** @type {number} */ z) => (ctx?.groundY ? ctx.groundY(x, z) : 0);
const freeTree = (/** @type {import('three').Object3D} */ root) => { root.traverse((/** @type {JobNode} */ o) => { o.geometry?.dispose?.(); for (const m of o.material ? /** @type {import('three').Material[]} */ ([]).concat(o.material) : []) m.dispose?.(); }); };

// ---- the cheese ---------------------------------------------------------------------------------------------------------
// A big truckle (the carried cheese's own mesh, bigger) standing on its edge: it rolls toward wherever it is told to go, spinning at exactly the speed the ground goes by, turns to its
// way of travel, and when it stops against the fountain's basin it bumps it (a hop and a rattle). The group's origin is on the ground; the wheel is inside it.
const BUMP_S = 0.7, TURN = 8;
function makeCheese(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const R = CHEESE_R;
  const group = new THREE.Group();
  group.name = 'market-cheese';
  const pivot = new THREE.Group();
  pivot.position.y = R;
  const wheel = new THREE.Group();
  const item = /** @type {import('three').Group} */ (buildItemMesh('cheese'));
  item.scale.setScalar(R / 0.06); // the truckle's own radius is 0.06
  item.rotation.z = Math.PI / 2; // lying on its edge: the axis runs sideways
  wheel.add(item); pivot.add(wheel); group.add(pivot);
  group.userData.noMerge = true;
  group.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; } });
  const p = group.position;
  p.set(opts.at?.x ?? 0, opts.at?.y ?? groundAt(actorCtx, opts.at?.x ?? 0, opts.at?.z ?? 0), opts.at?.z ?? 0);
  group.rotation.y = opts.yaw ?? 0;
  if (actorCtx?.scene) actorCtx.scene.add(group);
  const reduced = !!actorCtx?.reducedMotion;
  let dest = /** @type {{ x: number, z: number } | null} */ (null), speed = 1.5, yawGoal = /** @type {number | null} */ (null), wasMoving = false, bump = 0, hopT = 0, backT = 0, disposed = false;
  const startBump = () => { bump = BUMP_S; k?.cues?.play?.('rattle', p, { loop: false, volume: 0.7 }); };
  const actor = {
    group, voice: 'rattle',
    lookAt() {}, faceTo() {}, sit() {},
    walkTo(/** @type {WalkTarget} */ to, s = 1.5) { dest = { x: to.x, z: to.z }; speed = s; },
    call() { hopT = 0.35; },
    act(/** @type {string} */ a) { if (a === 'call') actor.call(); },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      let moved = 0;
      if (dest) {
        const dx = dest.x - p.x, dz = dest.z - p.z, d = Math.hypot(dx, dz), most = speed * dt;
        if (d > 1e-6) yawGoal = Math.atan2(dx, dz) + Math.PI;
        if (d <= most || d < 1e-6) { p.x = dest.x; p.z = dest.z; moved = d; dest = null; } else { p.x += (dx / d) * most; p.z += (dz / d) * most; moved = most; }
        p.y = opts.at?.y ?? groundAt(actorCtx, p.x, p.z);
      }
      if (yawGoal !== null) {
        const dy = wrap(yawGoal - group.rotation.y), most = TURN * dt;
        group.rotation.y += reduced || Math.abs(dy) <= most ? dy : Math.sign(dy) * most;
        if (reduced || Math.abs(dy) <= most) yawGoal = null;
      }
      wheel.rotation.x -= moved / R; // rolling toward its -z
      const moving = moved > 0;
      if (wasMoving && !moving && !dest) {
        if (Math.hypot(p.x - FOUNTAIN.x, p.z - FOUNTAIN.z) < FOUNTAIN.r + 1.2) startBump();
        else if (Math.hypot(p.x - CHEESE_REST.x, p.z - CHEESE_REST.z) < 0.5) { // it bumps the fish stall and wobbles to a stop there; the stray steps up to it, then back to its post
          startBump();
          const stray = k?.cast?.actors?.get('stray');
          const d = Math.hypot(p.x - STRAY_AT.x, p.z - STRAY_AT.z) || 1;
          stray?.walkTo?.({ x: p.x + (STRAY_AT.x - p.x) * (1.4 / d), z: p.z + (STRAY_AT.z - p.z) * (1.4 / d) }, 1.4);
          backT = 2.6;
        }
      }
      if (backT > 0) { backT -= dt; if (backT <= 0) k?.cast?.actors?.get('stray')?.walkTo?.({ x: STRAY_AT.x, z: STRAY_AT.z }, 1.2); }
      wasMoving = moving;
      let lift = 0;
      if (bump > 0) { bump = Math.max(0, bump - dt); lift = reduced ? 0 : 0.2 * Math.sin((1 - bump / BUMP_S) * Math.PI); }
      if (hopT > 0) { hopT = Math.max(0, hopT - dt); lift += reduced ? 0 : 0.12 * Math.sin((hopT / 0.35) * Math.PI); }
      pivot.position.y = R + lift;
      pivot.rotation.z = bump > 0 && !reduced ? 0.25 * Math.sin((1 - bump / BUMP_S) * Math.PI * 2) : 0;
    },
    dispose() { if (disposed) return; disposed = true; group.parent?.remove(group); freeTree(group); },
  };
  return actor;
}

// ---- the cheese seller --------------------------------------------------------------------------------------------------
// A person who waves (and goes on waving every few seconds) when he is told to call or show. A walk to a point that carries a `route` is one of two: 'meet' trots the fixed way to the
// cobbles north of the fountain; 'lead' waits there, waving, until she holds the cheese, then walks home ahead of her, stopping whenever she is more than LEAD_FAR behind.
const WAVE_EVERY = 3.4, SELLER_SPEED = 1.7, LEAD_SPEED = 1.9, CHEESE_ITEM = 'market-cheese';
const SELLER_DRESS = { sex: 'm', skin: 0xc99b7a, top: { kind: 'tshirt', color: 0x6b7a4a }, bottom: { kind: 'trousers', color: 0x3e4a66 }, shoes: 0x5a3a28, hat: { kind: 'cap', color: 0x8a7a5a } };
function makeSeller(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const base = createPersonActor(actorCtx, { kind: 'adult', at: opts.at, yaw: opts.yaw ?? 0, scale: opts.scale ?? 1.4, dress: SELLER_DRESS });
  const baseWalk = base.walkTo, baseCall = base.call, update = base.update, baseLookAt = base.lookAt;
  const pos = base.group.position;
  const catAt = () => k?.session?.cat?.position ?? null;
  const holding = () => k?.session?.carry?.mouth?.held?.id === CHEESE_ITEM;
  let waving = false, since = 0, route = /** @type {ReadonlyArray<{ x: number, z: number }> | null} */ (null), leg = 0, lead = false, going = false, paused = false, waiting = true;
  base.call = () => { waving = true; since = 0; baseCall(); };
  base.walkTo = (to, s) => {
    route = null; lead = false; going = false; paused = false; waiting = false;
    if (to?.route === 'meet') { waving = false; route = SELLER_MEET_ROUTE; leg = 0; baseWalk(route[0], SELLER_SPEED); } else if (to?.route === 'lead') { lead = true; waving = true; waiting = false; } else baseWalk(to, s);
  };
  base.update = (dt) => {
    update(dt);
    since += dt;
    if (waving && since > WAVE_EVERY) { since = 0; baseCall(); }
    if (route && Math.hypot(route[leg].x - pos.x, route[leg].z - pos.z) < 0.05) {
      if (leg + 1 < route.length) { leg += 1; baseWalk(route[leg], SELLER_SPEED); } else route = null;
    }
    if (lead) {
      const c = catAt(), far = c ? Math.hypot(c.x - pos.x, c.z - pos.z) : 0;
      if (!going) { if (holding()) { going = true; waving = false; baseWalk(SELLER_HOME, LEAD_SPEED); } }
      else if (Math.hypot(SELLER_HOME.x - pos.x, SELLER_HOME.z - pos.z) < 0.05) { lead = false; base.faceTo({ x: SELLER_HOME.x - 3, z: SELLER_HOME.z - 2 }); base.call(); }
      else if (far > LEAD_FAR && !paused) { paused = true; baseWalk({ x: pos.x, z: pos.z }, 1); if (c) { base.faceTo(c); base.lookAt(c); } }
      else if (far < LEAD_NEAR && paused) { paused = false; base.lookAt(null); baseWalk(SELLER_HOME, LEAD_SPEED); }
    }
    if (waiting && !going && !route) { const c = catAt(); baseLookAt(c); }
  };
  return base;
}

// ---- the stray, and the watcher's hands on it -----------------------------------------------------------------------------
const makeStray = (/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) => {
  const cat = createCatActor(actorCtx, { breed: 'tabby', coat: STRAY_COAT, scale: 1, at: opts.at, yaw: opts.yaw ?? 0, name: 'Stray' });
  cat.sit();
  return cat;
};
// The sneak step's watcher is a step actor, and step actors are freed when the step ends; the stray lives in the cast. So the watcher gets a stand-in that hands everything to the
// cast's stray and frees nothing.
function makeWard(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const base = k?.cast?.actors?.get(/** @type {string} */ (opts.of));
  if (!base) return null;
  return {
    group: base.group, voice: 'mew',
    lookAt: (/** @type {JobPoint} */ q) => base.lookAt?.(q), faceTo: (/** @type {JobPoint} */ q) => base.faceTo?.(q), walkTo: (/** @type {WalkTarget} */ q, /** @type {number | undefined} */ s) => base.walkTo?.(q, s), sit: () => base.sit?.(), call: () => base.call?.(), act: (/** @type {string} */ a) => base.act?.(a),
    update() {}, dispose() {},
  };
}

// ---- step effects -----------------------------------------------------------------------------------------------------
// The cheese the cat picks up is the carry item (itemmeshes.js): the rolling one in the cast gives way to it, and stays gone (the finish puts a cheese on the counter).
const take = {
  enter(/** @type {JobKit} */ k) { const g = k.cast?.actors?.get('cheese')?.group; if (g) g.visible = false; return {}; },
  exit() {},
};

// ---- the finish scene ---------------------------------------------------------------------------------------------------
// The seller (he is on his stall's front, where he trotted home to) waves and calls; the cheese sits on the counter and glints; the keeper comes back with the scene's end.
function nibbleEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues, actorCtx, cast, sparkle } = ctx;
  const flags = session.areaData?.jobFlags;
  const seller = cast?.adopt?.('seller') ?? null;
  const counter = { x: COUNTER_AT.x, y: COUNTER_Y, z: COUNTER_AT.z };
  const cheese = makeCheese(actorCtx, { at: counter, yaw: 0 }, /** @type {import('../../types/jobs.js').JobKit} */ (/** @type {unknown} */ (null)));
  cheese.group.position.y = counter.y; // standing on the counter
  ctx.session.carry?.items?.take?.('market-cheese'); // the one she carried is back where it belongs
  seller?.faceTo?.(counter);
  seller?.call?.();
  let t = 0, glinted = false, chimed = false;
  const open = () => { if (flags) /** @type {Record<string, unknown>} */ (flags).keeperAway = false; }; // the keeper is back behind the counter at once
  return {
    // the seller stays out front, pleased, with the cheese back on the counter
    stay: stayWith(ctx, { at: seller?.group?.position ?? counter, actors: [seller], settle: () => { open(); sparkle?.hide?.('market-nibble'); }, voice: 'chime', every: 5, lift: 1.8, dist: 3.6, height: 1.6 }),
    update(/** @type {number} */ dt) {
      t += dt;
      seller?.update?.(dt);
      cheese.update(dt);
      if (!glinted && t > 0.2) { glinted = true; sparkle?.show?.('market-nibble', { x: counter.x, y: counter.y + 0.3, z: counter.z }); }
      if (!chimed && t > 0.9) { chimed = true; cues?.play('chime', counter, { loop: false, volume: 0.6 }); }
      return t >= (reduced ? 1.4 : 2.4);
    },
    dispose() { sparkle?.hide?.('market-nibble'); cheese.dispose(); open(); seller?.dispose?.(); },
  };
}

let registered = false;
export function registerMarketActs() {
  if (registered) return;
  registered = true;
  registerActor('market-cheese', makeCheese);
  registerActor('market-seller', makeSeller);
  registerActor('market-stray', makeStray);
  registerActor('market-ward', makeWard);
  registerStepFx('market-take', take);
  registerEnding('market-nibble', nibbleEnding);
}
