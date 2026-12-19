// =============================================================================
// PLACE JOBS, THE PINES: ACTORS, STEP EFFECTS AND THE FINISH SCENE (lazy jobs chunk only). registerPinesActs() is called once, from pines.js.
// No new static geometry on the Pines: the cast is three ducks (the game's own duck, drawn bigger so a child sees it from far off) and the egg, which is the job's own carried item
// (the 'egg' item of itemmeshes.js) put in the shallows from the glimpse on, and a small nest of twigs where it belongs. The Pines' own three ducks and the island's duck moment sit out of the walk (pines.js life). The only words: "Follow the duck!" (../duckfollow.js).
// =============================================================================
import { registerStepFx, registerActor } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith, shotView } from '../stay.js';
import { buildPool } from '../fx.js';
import { createCritterActor } from '../actors.js';
import { makeOwl, makeFrog, featherMesh } from './pinesprops.js';
import { buildItemMesh, itemLabel, boxGeo, geometry } from '../itemmeshes.js';
import { twinkle } from '../../cuemarks.js';
import { CUE } from '../../cues.js';
import { THREE, litMaterial, phrase } from '../tools.js';
import { EGG, FUSS_R, NEST, NEST_MUM, FEATHER, STONES_SPOT, OWL_AT, FROG_WAY, FROG_CHOIR, STONE_PERCH, BRIDGE_FOOT, BRIDGE_ISLAND_END } from './pinesdata.js';
/** @typedef {import('../../types/jobs.js').JobSession} JobSession */
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */

export const EGG_ID = 'pines-egg'; // the carried item's id (the recipe's carry steps name it)
export const FEATHER_ID = 'pines-feather';
const dist2 = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const gy = (/** @type {import('../../types/jobs.js').Grounded} */ ctx, /** @type {number} */ x, /** @type {number} */ z) => (ctx.groundY ? ctx.groundY(x, z) : 0);

// ---- a duck: the game's duck (src/duckmodel.js), scaled up. `fuss: { x, z }` makes it paddle about that point (small seeded loops) until the recipe walks it somewhere ----------------------------
function makeDuck(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) {
  const { fuss = null, scale = 2, ...rest } = opts ?? {};
  const a = createCritterActor(actorCtx, { ...rest, type: 'duck' });
  a.group.scale.setScalar(scale);
  const reduced = !!actorCtx?.reducedMotion;
  const walk = a.walkTo.bind(a);
  let busy = !fuss || reduced, wait = 0.4, n = (rest.at?.x ?? 0) * 7 + (rest.at?.z ?? 0) * 3; // (a different phase for each duck, from where it stands)
  a.walkTo = (p, speed) => { busy = true; walk(p, speed); };
  const upd = a.update.bind(a);
  a.update = (dt) => {
    if (!busy) {
      wait -= dt;
      if (wait <= 0) {
        wait = 1.8 + (n % 5) * 0.2;
        const ang = n * 2.4; n += 1;
        walk({ x: /** @type {NonNullable<typeof fuss>} */ (fuss).x + Math.cos(ang) * FUSS_R, z: /** @type {NonNullable<typeof fuss>} */ (fuss).z + Math.sin(ang) * FUSS_R * 0.5 }, 0.9);
      }
    }
    upd(dt);
  };
  return a;
}

// ---- the egg: the job's own item, lying and bobbing in the shallows until she takes it. A cast member, so it is there for the glimpse; it freed what it made ------------------------
function makeEgg(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const items = /** @type {Required<NonNullable<NonNullable<import('../../types/jobs.js').JobSession['carry']>['items']>> | undefined} */ (k?.session?.carry?.items);
  const at = opts.at ?? EGG;
  if (!items?.addHidden) return null; // a walk with no carry system (the den): no egg, the job goes on without one (the carry steps do their own)
  const reduced = !!actorCtx?.reducedMotion;
  let base = /** @type {number | null} */ (null), t = 0;
  const lying = () => items.list?.find((it) => it.id === EGG_ID && it.onGround) ?? null;
  const made = items.addHidden({ id: EGG_ID, kind: 'egg', x: at.x, z: at.z, label: itemLabel('egg'), mesh: items.list?.some((it) => it.id === EGG_ID) ? undefined : buildItemMesh('egg') });
  if (made?.mesh) { items.placeAt(EGG_ID, at.x, at.z); made.mesh.scale.setScalar(1.5); } // larger in the shallows, pale against water
  return {
    group: { position: { x: at.x, y: 0, z: at.z } }, // (the actor API's group: the egg's own mesh is the item's)
    update(/** @type {number} */ dt) {
      const it = lying();
      if (!it) { base = null; return; }
      t += dt;
      base ??= /** @type {NonNullable<typeof it.mesh>} */ (it.mesh).position.y;
      /** @type {NonNullable<typeof it.mesh>} */ (it.mesh).position.y = /** @type {number} */ (base) + (reduced ? 0 : 0.045 * Math.sin(t * 2.2));
      /** @type {NonNullable<typeof it.mesh>} */ (it.mesh).rotation.z = reduced ? 0 : 0.18 * Math.sin(t * 1.7);
    },
    dispose() { if (lying()) items.take(EGG_ID); },
  };
}

// ---- the nest: a ring of twigs on the island, there from the start so she can see where the egg belongs ----------------------------------------------------------------------
function makeNest(/** @type {JobActorCtx} */ _actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const items = /** @type {Required<NonNullable<NonNullable<import('../../types/jobs.js').JobSession['carry']>['items']>> | undefined} */ (k?.session?.carry?.items);
  const at = opts.at ?? NEST;
  if (!items?.addHidden || items.list?.some((it) => it.id === 'pines-nest')) return null; // no carry system, or the nest is there already
  const group = new THREE.Group();
  group.name = 'pines-nest';
  group.userData.noMerge = true;
  const pos = /** @type {number[]} */ ([]), box = boxGeo(0.17, 0.022, 0.026), corner = box.getAttribute('position');
  for (let i = 0; i < 28; i++) { // twigs round and round, turned a little each, all one mesh
    const a = i * 0.9, r = 0.13 + 0.012 * (i % 3), turn = -a + Math.PI / 2 + ((i % 5) - 2) * 0.12, c = Math.cos(turn), s = Math.sin(turn);
    for (let v = 0; v < corner.count; v++) {
      const x = corner.getX(v), z = corner.getZ(v);
      pos.push(Math.cos(a) * r + x * c + z * s, 0.012 + 0.012 * (i % 4) + corner.getY(v), Math.sin(a) * r - x * s + z * c);
    }
  }
  box.dispose();
  const mesh = new THREE.Mesh(geometry(pos, pos.filter((_, i) => i % 3 === 0).map((_, i) => i)), litMaterial(0xa07e4c));
  mesh.castShadow = false; mesh.userData.noCast = true;
  group.add(mesh);
  // an item of the walk's own, like the egg that goes into it: shown, never picked up, and it stays when the job is over (the carry system frees it)
  items.addHidden({ id: 'pines-nest', kind: 'nest', x: at.x ?? NEST.x, z: at.z ?? NEST.z, label: '', mesh: group });
  items.showAt('pines-nest', at.x ?? NEST.x, at.z ?? NEST.z);
  return { group: { position: group.position }, update() {}, dispose() {} };
}

// Goal marks on the island and bridge during the carry step, so she knows where to go
const _eggAt = new THREE.Vector3();
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; marks: { dispose(): void } | null; own: number; carried: boolean; }} EggCarryState */
/** @type {import('../../types/jobs.js').StepFx<EggCarryState>} */
const eggCarry = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ _step, /** @type {StepHandle} */ h) {
    const bridge = twinkle(BRIDGE_FOOT, { size: 0.4, job: true, tag: { cls: 2 } });
    const island = twinkle(BRIDGE_ISLAND_END, { size: 0.4, job: true, tag: { cls: 2 } });
    k.scene.add(bridge.obj, island.obj);
    return { k, h, marks: { dispose() { bridge.dispose(); island.dispose(); } }, own: 0, carried: false };
  },
  update(f, /** @type {number} */ dt) {
    const { k, h } = f;
    const it = k.session?.carry?.items?.list?.find?.((it) => it.id === h.itemId) ?? null;
    const holding = !!h.itemId && k.session?.carry?.mouth?.held?.id === h.itemId;
    if (it?.mesh) f.own ||= it.mesh.scale.x;
    if (it?.mesh && holding) { // in her mouth: its own size (carryfit draws it across her face), and the glint on it
      if (!f.carried) it.mesh.scale.setScalar(f.own);
      it.mesh.getWorldPosition(_eggAt);
      k.sparkle.show('egg-glint', { x: _eggAt.x, y: _eggAt.y - 0.1, z: _eggAt.z });
    }
    if (holding && !f.carried) f.carried = true;
    if (!holding && f.carried) { f.carried = false; k.sparkle.hide('egg-glint'); }
  },
  exit(f) { f.k.sparkle.hide('egg-glint'); f.marks?.dispose(); },
};

// The daily race's hoop can stand on one of the Pines' points of interest (the truce path passes two of them): out of the way for the step, back when it ends.
/** @typedef {{ g: import('three').Object3D | undefined; was: boolean | null; }} HushState */
/** @type {import('../../types/jobs.js').StepFx<HushState>} */
const hush = {
  enter(/** @type {JobKit} */ k) { const g = k.session?.race?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  exit(f) { if (f.g && f.was !== null) f.g.visible = f.was; },
};

// ---- the finish scene ----------------------------------------------------------------------------------------------------------------
// The egg lies in the nest (put at its middle here). The mother sits by it, the other two paddle over to the nest's edge, and all three call; a chime. Reduced motion: they are just there.
const make = (/** @type {import('../../types/jobs.js').EndingCtx} */ ctx, /** @type {string} */ who, /** @type {PlaceOpts} */ opts) => ctx.cast?.adopt?.(who) ?? makeDuck(ctx.actorCtx, opts);
const SIDE_2 = Object.freeze({ x: NEST.x - 1.6, z: NEST.z - 0.6 });
const SIDE_3 = Object.freeze({ x: NEST.x - 1.8, z: NEST.z + 1.2 });
const SINK = 0.14, MUM_SIZE = 2.7, YELLOW = 0xf6d54a;
// where she waddles once it has hatched: small turns beyond the nest from the camera (view: shotView), so her big body never hides the duckling
const roundOf = (/** @type {XZ} */ view) => [[0.9, 0.5], [0.4, 1.0], [-0.9, 0.4], [-0.4, 0.9]].map(([side, back]) => ({ x: NEST.x - view.z * side - view.x * back, z: NEST.z + view.x * side - view.z * back }));

// the egg hatches: two bits of shell and a small yellow duckling
function hatch(/** @type {EndingCtx} */ ctx) {
  const shell = new THREE.Group();
  shell.userData.noMerge = true;
  const y = gy(ctx, NEST.x, NEST.z);
  for (const side of [-1, 1]) {
    const m = new THREE.Mesh(boxGeo(0.16, 0.07, 0.14), litMaterial(0xf4efe0));
    m.position.set(NEST.x + side * 0.15, y + 0.05, NEST.z); m.rotation.z = side * 0.6; m.castShadow = false; m.userData.noCast = true; shell.add(m);
  }
  ctx.scene.add(shell);
  const kid = makeDuck(ctx.actorCtx, { at: { x: NEST.x, z: NEST.z }, scale: 1.5 });
  kid.group.name = 'job-duckling';
  const bill = /** @type {import('three').Mesh} */ (kid.group.children.at(-2));
  kid.group.traverse((/** @type {import('three').Object3D} */ o) => { const m = /** @type {import('three').Mesh} */ (o); if (m.isMesh && m !== bill) m.material = litMaterial(YELLOW); });
  return { kid, dispose() { ctx.scene.remove(shell); kid.dispose?.(); } };
}

// She walks onto the egg, settles low, rocks and fluffs over it while the others gather; then she makes room, it hatches, and the duckling follows her about. Reduced motion: hatched, sitting by her.
function nestEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced } = ctx;
  const mum = make(ctx, 'mum', { at: NEST_MUM, scale: MUM_SIZE, duck: 'hen' });
  const two = make(ctx, 'duck2', { at: { x: NEST.x - 3, z: NEST.z - 2.6 }, scale: 2.1, duck: 'drake' });
  const three = make(ctx, 'duck3', { at: { x: NEST.x - 3.6, z: NEST.z - 0.4 }, scale: 2.1, duck: 'drake' });
  const egg = ctx.cast?.adopt?.('egg') ?? null;
  const items = ctx.session.carry?.items;
  // the egg goes into the middle of the nest, however near she put it down
  const eggMesh = items?.list?.find((it) => it.id === EGG_ID)?.mesh;
  if (eggMesh) eggMesh.renderOrder = 1; // behind the mother
  /** @type {{ showAt?: (id: string, x: number, z: number) => void } | undefined} */ (ctx.session?.carry?.items)?.showAt?.(EGG_ID, NEST.x, NEST.z);
  const view = shotView(ctx, NEST, { dist: 3.2, height: 1.4 }), ROUND = roundOf(view);
  let t = 0, cheered = false, young = /** @type {ReturnType<typeof hatch> | null} */ (null), aside = false, turn = 0, next = 0, base = /** @type {number | null} */ (null);
  if (dist2(mum.group.position, NEST) > 4) mum.group.position.set(NEST_MUM.x, gy(ctx, NEST_MUM.x, NEST_MUM.z), NEST_MUM.z); // (a partner's last step: she never walked here on this screen)
  const born = () => { items?.take?.(EGG_ID); young = hatch(ctx); mum.call(); ctx.cues?.play('squeak', NEST, { loop: false, volume: 0.6 }); };
  if (reduced) {
    for (const [d, p] of /** @type {[import('../../types/jobs.js').PlacedActor, XZ][]} */ ([[mum, ROUND[0]], [two, SIDE_2], [three, SIDE_3]])) { d.group.position.set(p.x, gy(ctx, p.x, p.z), p.z); d.faceTo(NEST); }
    mum.group.position.set(NEST.x, gy(ctx, NEST.x, NEST.z) - SINK, NEST.z); // settle on the egg
    mum.sit(); born(); aside = true;
    young?.kid.group.position.set(NEST.x + 0.2, gy(ctx, NEST.x, NEST.z), NEST.z + 0.2);
  } else { mum.walkTo(NEST, 0.9); two.walkTo(SIDE_2, 1.6); three.walkTo(SIDE_3, 1.6); }
  const life = (/** @type {number} */ dt) => {
    t += dt;
    if (!cheered && (reduced || (dist2(two.group.position, SIDE_2) < 0.2 && dist2(three.group.position, SIDE_3) < 0.2))) {
      cheered = true; mum.call(); two.call(); three.call(); two.faceTo(NEST); three.faceTo(NEST);
      ctx.cues?.play('chime', NEST, { loop: false, volume: 0.6 });
    }
    mum.update(dt); two.update(dt); three.update(dt); egg?.update(dt);
    if (reduced) return;
    const on = !aside && t > 1.2 && dist2(mum.group.position, NEST) < 0.2; // settled over the egg
    if (on) {
      base ??= mum.group.position.y;
      mum.group.position.y = (base ?? 0) - SINK;
      mum.group.rotation.z = 0.09 * Math.sin(t * 5); // she rocks the egg under her
      const puff = 1 + 0.08 * Math.max(0, Math.sin(t * 7));
      mum.group.scale.set(MUM_SIZE * puff, MUM_SIZE, MUM_SIZE * puff); // and fluffs
      if (t > next) { next = t + 1; mum.call(); ctx.cues?.play('call', NEST, { loop: false, volume: 0.5 }); }
    }
    if (!aside && t > 3.4) {
      aside = true; next = t + 1.6;
      if (base !== null) mum.group.position.y = base;
      mum.group.rotation.z = 0; mum.group.scale.setScalar(MUM_SIZE);
      mum.walkTo(ROUND[0], 0.8);
    }
    if (aside && !young && t > 4.4) born();
    if (!young) return;
    mum.faceTo(young.kid.group.position);
    if (t > next + 2) { next = t + 2; turn = (turn + 1) % ROUND.length; mum.walkTo(ROUND[turn], 0.5); mum.call(); young.kid.call(); }
    const m = mum.group.position, k = young.kid.group.position;
    if (t > 5.2 && dist2(k, m) > 0.75) young.kid.walkTo({ x: m.x, z: m.z }, 0.7);
    else young.kid.sit();
    young.kid.update(dt);
  };
  return {
    stay: stayWith(ctx, { at: NEST, view, tick: life, voice: 'call', every: 4, lift: 0.9, dist: 3.2, height: 1.4, seconds: 7 }),
    update(/** @type {number} */ dt) { life(dt); return t >= 2.6; },
    dispose() { young?.dispose(); mum.dispose?.(); two.dispose?.(); three.dispose?.(); egg?.dispose?.(); },
  };
}

// ---- the owl job -------------------------------------------------------------------------------------------------------------------------------
// The feather: the job's own carried item (an ITEM_KINDS 'pin' by kind, drawn as a feather and named so), lying under the owl's tree from the glimpse on. A cast member.
function makeFeather(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const items = /** @type {Required<NonNullable<NonNullable<import('../../types/jobs.js').JobSession['carry']>['items']>> | undefined} */ (k?.session?.carry?.items);
  const at = opts.at ?? FEATHER;
  if (!items?.addHidden) return null;
  const lying = () => items.list?.find((it) => it.id === FEATHER_ID && it.onGround) ?? null;
  const made = items.addHidden({ id: FEATHER_ID, kind: 'pin', x: at.x, z: at.z, label: phrase('job.item.feather'), mesh: items.list?.some((it) => it.id === FEATHER_ID) ? undefined : featherMesh() });
  if (made?.mesh) items.placeAt(FEATHER_ID, at.x, at.z);
  return {
    group: { position: { x: at.x, y: 0, z: at.z } }, // (the actor API's group: the feather's own mesh is the item's)
    update() {},
    dispose() { if (lying()) items.take(FEATHER_ID); },
  };
}
// The watcher's actor is the cast's owl itself (one owl from the glimpse to the end): this hands it out and leaves its updating and freeing to the cast.
function owlRef(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const owl = k?.cast?.actors?.get('owl');
  if (!owl) return null;
  return { group: owl.group, voice: owl.voice, faceTo: owl.faceTo, lookAt: owl.lookAt, call: owl.call, act: owl.act, walkTo() {}, sit() {}, update() {}, dispose() {} };
}

// The finish: the feather lies between the standing stones, a soft glow comes and goes under it, and the owl hoots softly.
function owlEnding(/** @type {EndingCtx} */ ctx) {
  const owl = ctx.cast?.adopt?.('owl') ?? null;
  const feather = ctx.cast?.adopt?.('feather') ?? null;
  const glow = buildPool({ x: STONES_SPOT.x, y: gy(ctx, STONES_SPOT.x, STONES_SPOT.z), z: STONES_SPOT.z }, { r: 1.1, reduced: ctx.reduced });
  ctx.scene.add(glow.mesh);
  owl?.faceTo(STONES_SPOT);
  ctx.sparkle?.show('owl-stone', { x: STONES_SPOT.x, y: gy(ctx, STONES_SPOT.x, STONES_SPOT.z) + 0.2, z: STONES_SPOT.z });
  ctx.cues?.play('chime', STONES_SPOT, { loop: false, volume: 0.6 });
  let t = 0, hooted = false;
  const perch = owl?.group?.position ?? { x: OWL_AT.x, y: 2, z: OWL_AT.z };
  return {
    stay: stayWith(ctx, { at: perch, actors: [owl], tick: (_, s) => glow.update(s), voice: 'call', every: 5, lift: 0.6, dist: 3.4, height: 0.2 }),
    update(/** @type {number} */ dt) {
      t += dt;
      glow.update(t);
      if (!hooted && t >= 0.9) { hooted = true; owl?.call(); ctx.cues?.play('call', OWL_AT, { loop: false, volume: 0.45 }); }
      owl?.update(dt);
      return t >= 2.6;
    },
    dispose() { glow.dispose(); ctx.sparkle?.hide?.('owl-stone'); owl?.dispose(); feather?.dispose?.(); },
  };
}

// ---- the frog job -------------------------------------------------------------------------------------------------------------------------------
// The Pines' own frogs and the frog-plop moment sit out while the job runs, so the frog she is after is the only one. Counted: overlapping holds put things back once, as they were.
const quietHeld = new WeakMap();
function hushFrogs(/** @type {import('../../types/jobs.js').JobSession} */ session) {
  if (!session) return null;
  const h = quietHeld.get(session);
  if (h) { h.n++; return session; }
  const frogs = (session.critters?.list ?? []).filter((c) => c.type === 'frog').map((c) => ({ c, hidden: c.hidden, spottable: c.spottable, visible: /** @type {NonNullable<typeof c.group>} */ (c.group).visible }));
  for (const f of frogs) { f.c.hidden = true; f.c.spottable = false; /** @type {NonNullable<typeof f.c.group>} */ (f.c.group).visible = false; }
  const moments = session.areaData?.moments ?? [];
  const i = moments.findIndex((m) => m.id === 'frog-plop');
  const plop = i >= 0 ? moments.splice(i, 1)[0] : null;
  quietHeld.set(session, { n: 1, frogs, moments, plop });
  return session;
}
function unhushFrogs(/** @type {import('../../types/jobs.js').JobSession} */ session) {
  const h = session && quietHeld.get(session);
  if (!h || --h.n > 0) return;
  quietHeld.delete(session);
  for (const f of h.frogs) { f.c.hidden = f.hidden; f.c.spottable = f.spottable; f.c.group.visible = f.visible; }
  if (h.plop && !h.moments.includes(h.plop)) h.moments.push(h.plop);
}
const frogQuiet = { enter: (/** @type {JobKit} */ k) => hushFrogs(k.session), exit: unhushFrogs };

// Step three: the frog wriggles free and leaps off along the bog edge, over the stepping stones, to the low Frog Stone. It waits for a slow cat and never goes back.
export const LEAP = Object.freeze({ NEAR: 10, SPEED: 2.6 });
/** @typedef {{ frog: import('../../types/jobs.js').PlacedActor | null; i: number; croak: number; k: import('../../types/jobs.js').JobKit; }} FrogLeapState */
/** @type {import('../../types/jobs.js').StepFx<FrogLeapState>} */
const frogLeap = {
  enter(/** @type {JobKit} */ k) { return { frog: k.cast?.actors?.get('frog') ?? null, i: 0, croak: 0, k }; },
  update(f, /** @type {number} */ dt, /** @type {JobPoint} */ cat) {
    const g = f.frog?.group?.position;
    if (!g) return;
    let to = FROG_WAY[f.i];
    if (Math.hypot(g.x - to.x, g.z - to.z) < 0.15 && f.i < FROG_WAY.length - 1) to = FROG_WAY[++f.i];
    const arrived = Math.hypot(g.x - to.x, g.z - to.z) < 0.15;
    if (!arrived && (!cat || Math.hypot(g.x - cat.x, g.z - cat.z) <= LEAP.NEAR)) /** @type {NonNullable<typeof f.frog>} */ (f.frog).walkTo(to, LEAP.SPEED);
    else { /** @type {NonNullable<typeof f.frog>} */ (f.frog).walkTo({ x: g.x, z: g.z }, LEAP.SPEED); /** @type {NonNullable<typeof f.frog>} */ (f.frog).faceTo(cat); }
    f.k.sparkle.show('frogtag', { x: g.x, y: g.y + 0.2, z: g.z });
    f.croak -= dt;
    if (f.croak <= 0) { f.croak = 3; f.k.cues.play('bubble', { x: g.x, z: g.z }, { loop: false }); }
  },
  exit(f) { f.k.sparkle.hide('frogtag'); },
};

// The finish: two more frogs answer from the reeds and the three sing together on and by the old stones.
function choirEnding(/** @type {EndingCtx} */ ctx) {
  const session = hushFrogs(ctx.session);
  const frog = ctx.cast?.adopt?.('frog') ?? makeFrog(ctx.actorCtx, { at: FROG_WAY[FROG_WAY.length - 1] });
  const others = FROG_CHOIR.map((p) => makeFrog(ctx.actorCtx, { at: p, scale: 2.6 }));
  for (const o of others) o.faceTo(STONE_PERCH);
  let t = 0, next = 0, n = 0, hushed = true;
  const back = () => { if (!hushed) return; hushed = false; unhushFrogs(/** @type {import('../../types/jobs.js').JobSession} */ (session)); }; // the Pines' own frogs, once
  return {
    // the choir goes on: they hop and bloop together every few seconds
    stay: stayWith(ctx, { at: STONE_PERCH, actors: [frog, ...others], settle: back, cheer: () => { for (const who of [frog, ...others]) who.act('hop'); }, voice: 'bubble', every: 3, lift: 0.7, dist: 3.4, height: 1.4 }),
    update(/** @type {number} */ dt) {
      t += dt;
      if (t >= next && n < 3) { next += 0.45; const who = [frog, ...others][n]; who.act('hop'); ctx.cues?.play(['bubble', 'squeak', 'chime'][n], who.group.position, { loop: false, volume: 0.6 }); n++; }
      if (n === 3 && t > 1.7) { n++; for (const who of [frog, ...others]) who.act('hop'); ctx.cues?.play('bubble', STONE_PERCH, { loop: false }); }
      frog.update(dt); for (const o of others) o.update(dt);
      return t >= 2.6;
    },
    dispose() { back(); frog.dispose(); for (const o of others) o.dispose(); },
  };
}

let registered = false;
export function registerPinesActs() {
  if (registered) return;
  registered = true;
  registerActor('pines-duck', (/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) => makeDuck(actorCtx, opts));
  registerActor('pines-egg', (/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) => makeEgg(actorCtx, opts, k));
  registerActor('pines-nest-twigs', makeNest);
  registerStepFx('pines-egg-carry', eggCarry);
  registerStepFx('pines-hush', hush);
  registerEnding('pines-nest', nestEnding);
  registerActor('pines-owl', (/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) => makeOwl(actorCtx, opts));
  registerActor('pines-owl-ref', owlRef);
  registerActor('pines-feather', makeFeather);
  registerActor('pines-frog', (/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts) => makeFrog(actorCtx, opts));
  registerStepFx('pines-frog-quiet', frogQuiet);
  registerStepFx('pines-frog-leap', frogLeap);
  registerEnding('pines-owl-thanks', owlEnding);
  registerEnding('pines-choir', choirEnding);
}
