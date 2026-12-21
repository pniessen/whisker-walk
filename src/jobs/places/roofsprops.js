// =============================================================================
// PLACE JOBS, THE ROOFTOPS: THE SNAGGED KITE AND THE CHIMNEY GAME (lazy jobs chunk only). registerRoofsProps() is called once, from roofs.js.
// The kite (the carried item's own mesh, big) and the child on the pavement (the people kit, the only new person on the Rooftops); the gust that moves the kite along the
// ridge; the smoke puffs and rings of the chimney game; the two finishes. No text anywhere. The pigeons are roofsacts.js's.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { buildRings } from '../fx.js';
import { buildItemMesh, geometry, prismGeo } from '../itemmeshes.js';
import { jobChild } from '../props.js';
import { THREE, litMaterial } from '../tools.js';
import { makePigeon } from './roofsacts.js';
import { KITE_RUN, KITE_CHILD, EAVE, CHIMNEY_STACKS, WARM_STACK, THIMBLE, LL_DROP } from './roofsdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').WalkTarget} WalkTarget */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */

const dist = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---- the kite ---------------------------------------------------------------------------------------------------------------------
const SNAG_LIFT = 0.75; // above the stack's top: over the pots
function makeKite(/** @type {JobActorCtx} */ actorCtx, opts = /** @type {import('../../types/jobs.js').PlaceActorOpts} */ ({})) {
  const mesh = /** @type {import('three').Group} */ (buildItemMesh('kite'));
  mesh.scale.multiplyScalar(3.5);
  mesh.traverse((o) => { if (/** @type {import('three').Mesh} */ (o).isMesh) { o.castShadow = false; o.userData.noCast = true; } });
  const group = new THREE.Group();
  group.name = 'roofs-kite';
  group.userData.noMerge = true;
  group.add(mesh);
  const at = opts.at;
  group.position.set(at.x, /** @type {number} */ (at.y) + SNAG_LIFT, at.z);
  actorCtx?.scene?.add(group);
  const reduced = !!actorCtx?.reducedMotion;
  let t = 0;
  const actor = {
    group, voice: 'rattle',
    walkTo(/** @type {WalkTarget} */ p) { group.position.x = p.x; group.position.z = p.z; }, // (the gust drives it; its height stays on the ridge)
    place(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) { group.position.set(x, y, z); },
    lookAt() {}, faceTo() {}, sit() {}, call() {}, act() {},
    update(/** @type {number} */ dt) { // the wind tugs it: it sways and its tail flaps, downwind
      t += dt;
      if (!reduced) { mesh.rotation.z = Math.sin(t * 5) * 0.35; mesh.rotation.y = Math.sin(t * 2.3) * 0.45; }
    },
    dispose() {
      group.parent?.remove(group);
      group.traverse((o) => { const m = /** @type {import('three').Mesh} */ (o); m.geometry?.dispose?.(); for (const x of m.material ? /** @type {import('three').Material[]} */ ([]).concat(m.material) : []) x.dispose?.(); });
    },
  };
  return actor;
}

// ---- the child below ---------------------------------------------------------------------------------------------------------------
function makeChild(/** @type {JobActorCtx} */ actorCtx, opts = /** @type {import('../../types/jobs.js').PlaceActorOpts} */ ({})) {
  const make = actorCtx?.people;
  const crowd = typeof make === 'function' ? (actorCtx.people = make()) : make;
  const g = jobChild({ shirt: 0xe8473c, pose: 'point' }, crowd);
  g.scale.setScalar(1.6); // far below: it must read from the eave
  g.position.set(opts.at.x, /** @type {number} */ (opts.at.y), opts.at.z);
  g.rotation.y = Math.PI; // facing the terrace (+z)
  actorCtx?.scene?.add(g);
  const reduced = !!actorCtx?.reducedMotion;
  let t = 0;
  return {
    group: g, voice: 'call',
    walkTo() {}, lookAt() {}, faceTo() {}, sit() {}, call() {}, act() {},
    update(/** @type {number} */ dt) { t += dt; g.position.y = /** @type {number} */ (opts.at.y) + (reduced ? 0 : Math.max(0, Math.sin(t * 4)) * 0.35); }, // bouncing and waving, more energetic
    dispose() { g.userData.dispose(); },
  };
}

// The gust: the kite hops downwind to the next spot whenever she comes near it, and at the last (the stack at the ridge's end) stays caught; she pins it by getting to it.
// The cat's pounce is taken by the moves on a ridge (traversallive.js), so the engine's own `flee` rule (a pounce) cannot be used here: this swaps the step's mover for one with the same shape.
export const GUST = Object.freeze({ speed: 2.2, near: 2.4, pin: 1.1 });
export function gustMover(/** @type {readonly import('../../types/jobs.js').XZ[]} */ spots) {
  const last = spots.length - 1;
  return {
    init: () => ({ x: spots[0].x, z: spots[0].z, i: 0, mode: 'idle', caught: false }),
    step(/** @type {{ x: number, z: number, i: number, mode: string, caught: boolean }} */ s, /** @type {{ x: number, z: number, pounced?: boolean }} */ cat, /** @type {number} */ dt) {
      if (s.caught) return { ...s };
      const n = { ...s };
      if (cat.pounced && dist(cat, s) <= GUST.pin + 0.1) { n.caught = true; n.mode = 'caught'; return n; } // (off the ridge a pounce does reach the step: it pins it there)
      const t = spots[s.i], d = dist(s, t);
      if (d > 0.01) { // hopping on
        const most = Math.min(GUST.speed * Math.min(dt, 0.1), d);
        n.x = s.x + ((t.x - s.x) / d) * most; n.z = s.z + ((t.z - s.z) / d) * most; n.mode = 'bolt';
        return n;
      }
      n.mode = 'idle';
      if (s.i < last) { if (dist(cat, s) <= GUST.near) n.i = s.i + 1; } else if (dist(cat, s) <= GUST.pin) { n.caught = true; n.mode = 'caught'; }
      return n;
    },
  };
}
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; i: number; }} GustState */
/** @type {import('../../types/jobs.js').StepFx<GustState>} */
const gust = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    h.mover = gustMover(/** @type {import('../../types/jobs.js').XZ[]} */ (/** @type {NonNullable<typeof step.mover>} */ (step.mover).spots));
    h.moverState = h.mover.init();
    h.moverActor?.place?.(h.moverState.x, KITE_RUN[0].y + SNAG_LIFT, h.moverState.z); // (the engine's own start puts a mover's actor on the ground)
    k.sparkle.show('kite-glint', { x: KITE_RUN[0].x, y: KITE_RUN[0].y + 0.4, z: KITE_RUN[0].z });
    return { k, h, i: 0 };
  },
  update(f, /** @type {number} */ dt) {
    const s = f.h.moverState;
    if (!s || s.i === f.i) return;
    f.i = /** @type {number} */ (s.i); // a new gust: a whistle, and the twinkle moves on
    f.k.cues?.play('rattle', s, { loop: false });
    const to = /** @type {import('../../types/jobs.js').XZ[]} */ (/** @type {NonNullable<typeof f.h.step.mover>} */ (f.h.step.mover).spots)[/** @type {number} */ (s.i)];
    f.k.sparkle.show('kite-glint', { x: to.x, y: KITE_RUN[0].y + 0.4, z: to.z });
  },
  exit(f) { f.k.sparkle.hide('kite-glint'); },
};
// The carry step: the pinned kite becomes the thing to carry, lying where it was pinned (the cast kite is put away). The step's itemAt is this walk's own copy (the recipe's resolve).
const taken = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) {
    const a = k.cast?.actors?.get('kite');
    if (a) { step.itemAt.x = a.group.position.x; step.itemAt.z = a.group.position.z; a.group.visible = false; }
    return {};
  },
  exit() {},
};

// ---- the smoke ----------------------------------------------------------------------------------------------------------------------
// A little column of pale puffs and a spreading ring at a chimney. buildSmoke(k, at) -> { puff(), update(dt), dispose() }.
function ball() {
  const pos = [1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 1, 0, 0, -1];
  return geometry(pos, [0, 2, 4, 4, 2, 1, 1, 2, 5, 5, 2, 0, 0, 4, 3, 4, 1, 3, 1, 5, 3, 5, 0, 3]);
}
export function buildSmoke(/** @type {JobKit} */ k, /** @type {JobPoint} */ at) {
  const geo = ball();
  const mats = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: 0xf2f0ec, transparent: true, opacity: 0, depthWrite: false }));
  const puffs = mats.map((m) => { const p = new THREE.Mesh(geo, m); p.name = 'job-puff'; p.visible = false; p.castShadow = false; p.userData.noMerge = true; k.scene.add(p); return p; });
  const rings = buildRings(k.scene, () => ({ x: at.x, y: at.y, z: at.z }), { reduced: k.reduced, every: 1e9, lift: 0.9 });
  let age = -1;
  return {
    puff() { age = 0; rings.emit(); },
    update(/** @type {number} */ dt) {
      rings.update(dt);
      if (age < 0) return;
      age += dt;
      puffs.forEach((p, i) => {
        const u = (age - i * 0.2) / 1.2;
        p.visible = u >= 0 && u < 1;
        if (!p.visible) return;
        p.position.set(at.x - u * 0.5, /** @type {NonNullable<typeof at.y>} */ (at.y) + 0.9 + (k.reduced ? i * 0.3 : u * 1.4), at.z - u * 0.3); // rising, bent downwind
        p.scale.setScalar(0.14 + u * 0.22);
        mats[i].opacity = 0.75 * (1 - u);
      });
      if (age > 1.8) age = -1;
    },
    dispose() { rings.dispose(); for (const p of puffs) p.parent?.remove(p); geo.dispose(); for (const m of mats) m.dispose(); },
  };
}
const birdAt = (/** @type {JobKit} */ k, /** @type {number} */ i) => k.cast?.actors?.get(`p${i}`) ?? null;
// Step 1: one pigeon fluffs up and puffs a plume, now and then.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; s: { puff(): void; update(dt: number): void; dispose(): void; }; t: number; }} OneSmokeState */
/** @type {import('../../types/jobs.js').StepFx<OneSmokeState>} */
const oneSmoke = {
  enter(/** @type {JobKit} */ k) { const s = buildSmoke(k, CHIMNEY_STACKS[1]); return { k, s, t: 9 }; },
  update(f, /** @type {number} */ dt) {
    f.t += dt;
    if (f.t > 2.6) { f.t = 0; f.s.puff(); const b = birdAt(f.k, 1); b?.act?.('hop'); b?.call?.(); }
    f.s.update(dt);
  },
  exit(f) { f.s.dispose(); },
};
// Step 2: while the order is shown, the pigeon whose turn it is flutters and its chimney puffs a ring; a right visit rings back. (kindslive.js's repeat keeps its state on h.r.)
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; smokes: { puff(): void; update(dt: number): void; dispose(): void; }[]; shown: number; at: number; }} SmokeShowState */
/** @type {import('../../types/jobs.js').StepFx<SmokeShowState>} */
const smokeShow = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) { return { k, h, smokes: CHIMNEY_STACKS.map((p) => buildSmoke(k, p)), shown: -1, at: 0 }; },
  update(f, /** @type {number} */ dt) {
    const r = f.h.r;
    if (r) {
      const order = f.h.step.order;
      const show = r.phase === 'show' && r.j < order.length ? r.j : -1;
      if (show >= 0 && show !== f.shown) { const i = order[show]; f.smokes[i].puff(); const b = birdAt(f.k, i); b?.act?.('hop'); b?.call?.(); }
      f.shown = show;
      if (r.at > f.at) { const i = order[r.at - 1]; f.smokes[i].puff(); birdAt(f.k, i)?.call?.(); }
      f.at = r.at;
    }
    for (const s of f.smokes) s.update(dt);
  },
  exit(f) { for (const s of f.smokes) s.dispose(); },
};
// Step 3: the warm stack smokes in rings.
/** @typedef {{ s: { puff(): void; update(dt: number): void; dispose(): void; }; t: number; }} WarmRingsState */
/** @type {import('../../types/jobs.js').StepFx<WarmRingsState>} */
const warmRings = {
  enter(/** @type {JobKit} */ k) { return { s: buildSmoke(k, WARM_STACK), t: 9 }; },
  update(f, /** @type {number} */ dt) { f.t += dt; if (f.t > 1.8) { f.t = 0; f.s.puff(); } f.s.update(dt); },
  exit(f) { f.s.dispose(); },
};

// ---- the finishes -------------------------------------------------------------------------------------------------------------------
// A gust lifts the kite off the eave and down to the child, who has it.
function kiteEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues } = ctx;
  const kite = ctx.cast?.adopt?.('kite') ?? makeKite(ctx.actorCtx, { at: EAVE });
  const child = ctx.cast?.adopt?.('child') ?? makeChild(ctx.actorCtx, { at: KITE_CHILD });
  session.carry?.items?.take?.('roofs-kite-item');
  kite.group.visible = true;
  const from = { x: EAVE.x, y: EAVE.y + 0.6, z: EAVE.z }, to = { x: KITE_CHILD.x, y: KITE_CHILD.y + 2, z: KITE_CHILD.z };
  kite.place(from.x, from.y, from.z);
  cues?.play('chime', from, { loop: false });
  let t = 0, got = false;
  return {
    // the child keeps the kite, which dips and lifts in their hands
    stay: stayWith(ctx, { at: KITE_CHILD, actors: [child, kite], tick: (_, s) => kite.place(to.x, to.y + (reduced ? 0 : 0.15 * Math.sin(s * 2)), to.z), lift: 1.6, dist: 3.6, height: 1.6 }),
    update(/** @type {number} */ dt) {
      t += dt;
      kite.update(dt); child.update(dt);
      const u = reduced ? 1 : Math.min(1, t / 1.8);
      kite.place(from.x + (to.x - from.x) * u + (reduced ? 0 : Math.sin(u * 9) * 0.4 * (1 - u)), from.y + (to.y - from.y) * u, from.z + (to.z - from.z) * u);
      if (u >= 1 && !got) { got = true; cues?.play('call', KITE_CHILD, { loop: false, volume: 0.6 }); }
      return t >= 2.5;
    },
    dispose() { kite.dispose(); child.dispose(); },
  };
}
// The leader at the warm stack: the smoke curls in a ring and it coos.
function chimneyEnding(/** @type {EndingCtx} */ ctx) {
  const { cues, scene, reduced } = ctx;
  const bird = ctx.cast?.adopt?.('p2') ?? makePigeon(ctx.actorCtx, { look: 'flock', at: WARM_STACK }, /** @type {import('../../types/jobs.js').JobKit} */ (/** @type {unknown} */ (ctx)));
  bird.group.position.set(WARM_STACK.x, WARM_STACK.y, WARM_STACK.z);
  const smoke = buildSmoke(/** @type {import('../../types/jobs.js').JobKit} */ (/** @type {unknown} */ ({ scene, reduced })), WARM_STACK);
  let t = 0, n = 0;
  return {
    // the leader stays on the warm stack, cooing as the rings go up
    stay: stayWith(ctx, { at: WARM_STACK, actors: [bird], tick: (dt) => smoke.update(dt), cheer: () => { smoke.puff(); bird.call(); }, voice: 'call', every: 4, lift: 0.6, dist: 3, height: 1 }),
    update(/** @type {number} */ dt) {
      t += dt;
      if (n < 3 && t >= n * 0.7) { n++; smoke.puff(); bird.call(); cues?.play('call', WARM_STACK, { loop: false, volume: 0.6 }); }
      smoke.update(dt); bird.update(dt);
      return t >= 2.5;
    },
    dispose() { smoke.dispose(); bird.dispose(); },
  };
}

/** @typedef {{ scene?: { add(o: object): void }, reducedMotion?: boolean }} ThimbleCtx */
/** @typedef {{ group: { position: { x: number, y: number, z: number, set(x: number, y: number, z: number): void }, visible: boolean }, place(x: number, y: number, z: number): void }} ThimbleActor */
/** @typedef {{ reduced?: boolean, resumed?: boolean, cues?: { play(id: string, at: object, o: object): void }, cast?: { actors?: Map<string, ThimbleActor> } }} DropK */
/** @typedef {{ k: DropK, a: ThimbleActor | null, wait: number, t: number, clinked: boolean }} DropF */
/** @typedef {ThimbleActor & { call(): void, walkTo(p: object, speed?: number): void, update(dt: number): void, dispose(): void }} LeapActor */
/** @typedef {{ reduced?: boolean, cues?: { play(id: string, at: object, o: object): void }, cast?: { adopt?(who: string): LeapActor | null }, actorCtx?: ThimbleCtx }} LeapEndCtx */
// ---- the thimble (the Long Leap job) -----------------------------------------------------------------------------------------------
// A small gold thimble (a tapered prism with a dome of a ball on top), big enough to glint from the tank's rim 6 m away. It is hidden until the pigeon drops it (fx roofs-thimble-drop),
// and visible again on a resumed walk past step 1. place(x, y, z) moves it; the ending takes it away in the pigeon's beak.
function makeThimble(/** @type {ThimbleCtx | undefined} */ actorCtx, /** @type {{ at?: { x: number, y: number, z: number } }} */ opts = {}) {
  const group = new THREE.Group();
  group.name = 'roofs-thimble';
  group.userData.noMerge = true;
  const mat = litMaterial(0xf0c050);
  const body = new THREE.Mesh(prismGeo(8, 0.5, 0.7), mat);
  body.scale.set(1, 1, 1);
  const capGeo = prismGeo(8, 0.34, 0.2);
  capGeo.translate(0, 0.42, 0); // the dome sits on the body's top (in the geometry: a group part, not a placed actor)
  const cap = new THREE.Mesh(capGeo, mat);
  for (const m of [body, cap]) { m.castShadow = false; m.userData.noCast = true; group.add(m); }
  group.scale.setScalar(0.6);
  const at = opts.at ?? THIMBLE;
  group.position.set(at.x, at.y + 0.35, at.z);
  group.visible = false;
  actorCtx?.scene?.add(group);
  let t = 0;
  const reduced = !!actorCtx?.reducedMotion;
  return {
    group, voice: 'rattle',
    walkTo() {}, lookAt() {}, faceTo() {}, sit() {}, call() {}, act() {},
    place(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) { group.position.set(x, y, z); },
    update(/** @type {number} */ dt) { t += dt; if (!reduced) group.rotation.y = t * 1.4; },
    dispose() {
      group.parent?.remove(group);
      mat.dispose?.(); body.geometry.dispose(); cap.geometry.dispose();
    },
  };
}
// Step 1: the guide has flown over the lantern roof; as it lands there the thimble falls from its beak to the roof with a clink, and a twinkle stays on it. Reduced motion: it is just there.
const thimbleDrop = {
  enter(/** @type {DropK} */ k) {
    const a = k.cast?.actors?.get('thimble') ?? null;
    const there = !!k.resumed || !!k.reduced; // a resumed walk, or reduced motion: it is simply there
    if (a) { a.group.visible = there; a.place(THIMBLE.x, THIMBLE.y + 0.35, THIMBLE.z); }
    return { k, a, wait: 0, t: there ? 9 : -1, clinked: there };
  },
  update(/** @type {DropF} */ f, /** @type {number} */ dt) {
    if (!f.a || f.clinked) return;
    const g = f.k.cast?.actors?.get('guide');
    f.wait += dt;
    if (f.t < 0 && (!g || Math.hypot(g.group.position.x - LL_DROP.x, g.group.position.z - LL_DROP.z) < 0.8 || f.wait > 6)) { f.t = 0; f.a.group.visible = true; }
    if (f.t < 0) return;
    f.t += dt;
    const u = Math.min(1, f.t / 1.2);
    f.a.place(THIMBLE.x, THIMBLE.y + 0.35 + 2.85 * (1 - u * u), THIMBLE.z);
    if (u >= 1) { f.clinked = true; f.k.cues?.play('chime', THIMBLE, { loop: false, volume: 0.7 }); }
  },
  exit() {},
};
// The finish: the guide flutters down to the thimble, takes it in its beak and wheels off with a happy coo.
function longLeapEnding(/** @type {LeapEndCtx} */ ctx) {
  const { reduced, cues } = ctx;
  const guide = ctx.cast?.adopt?.('guide') ?? makePigeon(/** @type {JobActorCtx} */ (/** @type {unknown} */ (ctx.actorCtx)), { look: 'guide', at: { x: LL_DROP.x, y: LL_DROP.y, z: LL_DROP.z }, yaw: 0 }, /** @type {JobKit} */ (/** @type {unknown} */ (ctx)));
  const gem = ctx.cast?.adopt?.('thimble') ?? makeThimble(ctx.actorCtx, { at: THIMBLE });
  gem.group.visible = true;
  gem.place(THIMBLE.x, THIMBLE.y + 0.35, THIMBLE.z);
  if (reduced) guide.group.position.set(THIMBLE.x - 1, THIMBLE.y, THIMBLE.z + 0.6);
  else guide.walkTo({ x: THIMBLE.x - 1, y: THIMBLE.y, z: THIMBLE.z + 0.6 }, 3);
  const leave = { x: THIMBLE.x + 7, y: THIMBLE.y + 3, z: THIMBLE.z + 2 };
  let t = 0, took = false, off = false, back = false;
  const nest = { x: THIMBLE.x - 1, y: THIMBLE.y, z: THIMBLE.z + 0.6 };
  // after its happy loop the guide comes back and sits by the thimble it set down, and coos
  const home = () => {
    if (back || !took) return;
    back = true;
    gem.group.visible = true;
    gem.place(THIMBLE.x, THIMBLE.y + 0.35, THIMBLE.z);
    if (reduced) guide.group.position.set(nest.x, nest.y, nest.z);
    else guide.walkTo(nest, 4);
  };
  return {
    stay: stayWith(/** @type {EndingCtx} */ (/** @type {unknown} */ (ctx)), { at: THIMBLE, actors: [guide, gem], tick: home, voice: 'call', every: 5, lift: 0.9, dist: 3, height: 1.2 }),
    update(/** @type {number} */ dt) {
      t += dt;
      guide.update(dt); gem.update(dt);
      const there = reduced || Math.hypot(guide.group.position.x - (THIMBLE.x - 1), guide.group.position.z - (THIMBLE.z + 0.6)) < 0.05;
      if (there && !took && t > 0.4) { took = true; gem.group.visible = false; guide.call(); cues?.play('call', THIMBLE, { loop: false, volume: 0.7 }); }
      if (took && !off && t > 1.6) { off = true; guide.walkTo(leave, 4); cues?.play('call', THIMBLE, { loop: false, volume: 0.5 }); }
      return took && t >= 2.8;
    },
    dispose() { guide.dispose(); gem.dispose(); },
  };
}

let registered = false;
export function registerRoofsProps() {
  if (registered) return;
  registered = true;
  registerActor('roofs-kite', makeKite);
  registerActor('roofs-child', makeChild);
  registerActor('roofs-thimble', /** @type {import('../../types/jobs.js').ActorFactory} */ (/** @type {unknown} */ (makeThimble)));
  registerStepFx('roofs-thimble-drop', thimbleDrop);
  registerEnding('roofs-long-leap-coo', longLeapEnding);
  registerStepFx('roofs-gust', gust);
  registerStepFx('roofs-kite-taken', taken);
  registerStepFx('roofs-one-smoke', oneSmoke);
  registerStepFx('roofs-smoke-show', smokeShow);
  registerStepFx('roofs-warm-rings', warmRings);
  registerEnding('roofs-kite-down', kiteEnding);
  registerEnding('roofs-smoke-ring', chimneyEnding);
}
