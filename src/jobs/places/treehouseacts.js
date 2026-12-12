// =============================================================================
// PLACE JOBS, THE TREEHOUSE VILLAGE: ACTORS, THE KITE AND THE FINISH SCENE (lazy jobs chunk only). registerTreehouseActs() is called once, from treehouse.js.
// THE KID (type 'tree-kid'): one child, a person actor with a small routine. At the swings (the painted pair sits out, world/treehousefolk.js, via areaData.jobFlags.kids) she calls, runs a few steps toward
// the cat, points up at the kite (the wave pose, facing the Crown, eyes on the kite), runs on to the foot of the Bakery's stair and keeps pointing up from there; when the cat is up on the branch walk (at the latest when she
// takes the kite) she climbs to the Bookshop deck, waves from there (in sight from the Crown deck), and once the kite is in her mouth trots down ahead of the cat along the way she must take, waiting when she falls behind, to the stair's foot, where she waves the kite home.
// THE OWL (types 'tree-owl' and 'tree-ward'): the village's own sleepy owl is DRIVEN, never replaced (world/treehousecritters.js reads areaData.jobFlags.owl: yaw she faces, up 0..1 how alert she looks).
// This actor is an empty marker in the cast whose update eases those two numbers; the sneak's watcher aims it through a ward (the same split as the Old House's dog). No second owl.
// THE KITE (step fx 'tree-kite', and the item itself): the real kite item mesh, drawn big, on the Crown deck with a ribbon tail fluttering over the rail; the carry step swaps it for the item.
// THE FINISH (ending 'tree-fly'): the kid lets the kite up on its string, it flies over the swings, and she waves. Reduced motion: the kite hangs still, high.
// No text anywhere.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { createPersonActor } from '../actors.js';
import { buildItemMesh, boxGeo } from '../itemmeshes.js';
import { THREE } from '../tools.js';
import { KITE_AT, KID_FOOT, KID_PERCH, ROUTE_DOWN, KID_LEAD, OWL_AT, OWL_REST_YAW, CROWN_Y, STAIR_TOP } from './treehousedata.js';
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').WalkTarget} WalkTarget */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */

const wrap = (/** @type {number} */ a) => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; };
const groundAt = (/** @type {JobKit} */ k, /** @type {number} */ x, /** @type {number} */ z) => (k?.groundY ? k.groundY(x, z) : 0);
const flagsOf = (/** @type {JobKit} */ k) => k?.session?.areaData?.jobFlags ?? null;
const KITE_LOOK = Object.freeze({ x: KITE_AT.x, y: CROWN_Y + 0.8, z: KITE_AT.z }); // where she points: at the kite

// ---- the kid ----------------------------------------------------------------------------------------------------------------
const POINT_SECONDS = 2; // she stands out on the way and points before she runs on
const SHOW_GAP = 4.5; // from the stair's foot she points again this often while the cat is far
// (clarity, 2026-12-09) once the cat is up the stairs she follows behind as far as the Bookshop deck, so she is there, waving, when the kite is taken (sent up only at the grab, she was still on the way)
const UP_ON = 2.5; // metres: the cat is up the Bakery's stairs, on the landing or higher
const UP_SPEED = 3.5; // m/s up to the Bookshop deck, the pace of a cat walking up ahead of her (at 3 she was still on the branch walk when a quick cat took the kite)
function makeKid(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const inner = createPersonActor(actorCtx, { kind: 'child', at: opts.at, yaw: opts.yaw ?? 0, scale: opts.scale ?? 1.5, dress: opts.dress });
  const home = { x: opts.at.x, z: opts.at.z }, out = opts.out ?? home;
  let mode = 'idle', timer = 0;
  const foot = opts.foot ?? home;
  let up = /** @type {import('../../types/jobs.js').XZ[]} */ ([]), leg = 0, lead = /** @type {import('../../types/jobs.js').XZ[]} */ ([]), paused = false, sent = false; // sent: the kite is being taken, so she may lead the cat down
  // walks a list of points one after the other; true when the last is reached
  const legs = (list = up, speed = 3) => {
    const p = list[leg];
    if (!p) return true;
    if (Math.hypot(p.x - g.x, p.z - g.z) < 0.15) { leg += 1; if (list[leg]) inner.walkTo(list[leg], speed); return !list[leg]; }
    return false;
  };
  const startClimb = () => { mode = 'climb'; up = [...ROUTE_DOWN].reverse().slice(1); leg = 0; inner.lookAt(null); inner.walkTo(up[0], UP_SPEED); };
  const g = inner.group.position;
  const catAt = () => k?.session?.cat?.position ?? null;
  const point = () => { inner.faceTo(KITE_LOOK); inner.lookAt(KITE_LOOK); inner.call(); };
  const actor = {
    get group() { return inner.group; },
    voice: 'call', person: inner.person,
    lookAt(/** @type {JobPoint} */ p) { inner.lookAt(p); },
    faceTo(/** @type {JobPoint} */ p) { inner.faceTo(p); },
    sit() { mode = 'idle'; inner.sit(); },
    call() { inner.call(); },
    act(/** @type {string} */ a) { inner.act(a); },
    walkTo(/** @type {WalkTarget} */ to, speed = 1.4) {
      const r = to?.route;
      timer = 0;
      if (r === 'beckon') { mode = 'out'; inner.walkTo(out, 3); inner.lookAt(catAt()); } // she runs toward the cat
      else if (r === 'show') { if (mode === 'climb' || mode === 'perch') return; mode = 'show'; timer = 0.6; if (Math.hypot(foot.x - g.x, foot.z - g.z) > 0.3) { mode = 'lead'; inner.walkTo(foot, 3); } } // at the stair's foot, pointing up, over and over
      else if (r === 'climb' || r === 'greet') { sent = true; if (!['climb', 'perch', 'lead2', 'greet'].includes(mode)) startClimb(); } // the cat has the kite: up to the first deck on her way down, then ahead of her
      else { mode = 'idle'; inner.walkTo({ x: to.x, z: to.z }, speed); }
    },
    update(/** @type {number} */ dt) {
      if (mode === 'out' && Math.hypot(out.x - g.x, out.z - g.z) < 0.15) { mode = 'point'; timer = POINT_SECONDS; point(); }
      else if (mode === 'point') { timer -= dt; if (timer <= 0) { mode = 'lead'; inner.lookAt(null); inner.walkTo(foot, 3); } }
      else if (mode === 'lead' && Math.hypot(foot.x - g.x, foot.z - g.z) < 0.15) { mode = 'show'; timer = 0.4; }
      else if (mode === 'show') { const c = catAt(); if (c && c.y > UP_ON) startClimb(); else { timer -= dt; if (timer <= 0) { timer = SHOW_GAP; point(); } } }
      else if (mode === 'climb') { if (legs(up, UP_SPEED)) { mode = 'perch'; timer = 0; } }
      else if (mode === 'perch') {
        timer -= dt;
        const c = catAt();
        if (sent && c && Math.hypot(c.x - g.x, c.z - g.z) < KID_LEAD.far) { mode = 'lead2'; lead = ROUTE_DOWN.slice(1); leg = 0; paused = false; inner.lookAt(null); inner.walkTo(lead[0], 3); }
        else if (timer <= 0) { timer = 3; const t = c ?? KITE_LOOK; inner.faceTo(t); inner.lookAt({ x: t.x, y: (t.y ?? 0) + 0.3, z: t.z }); inner.call(); } // waving, in sight from the Crown deck
      }
      else if (mode === 'lead2') {
        const c = catAt(), d = c ? Math.hypot(c.x - g.x, c.z - g.z) : 0;
        if (!paused && d > KID_LEAD.far) { paused = true; inner.walkTo({ x: g.x, z: g.z }, 1); if (c) { inner.faceTo(c); inner.call(); } } // she waits for the cat
        else if (paused && d < KID_LEAD.near) { paused = false; inner.walkTo(lead[leg], 3); }
        if (!paused && legs(lead)) { mode = 'greet'; timer = 0.2; }
      }
      else if (mode === 'greet') { timer -= dt; if (timer <= 0) { timer = 3; const c = catAt(); if (c) { inner.faceTo(c); inner.lookAt({ x: c.x, y: c.y + 0.3, z: c.z }); } inner.call(); } }
      inner.update(dt);
    },
    dispose() { inner.dispose(); },
  };
  return actor;
}

// ---- the owl ----------------------------------------------------------------------------------------------------------------
// The watcher aims the marker (lookAt a point along its yaw, the height rising with the tell) and it eases the world owl's yaw and alertness: asleep and facing the way she always does, then turned and
// puffed up. The marker group sits on her ledge so everything that reads the actor's position finds her there.
const TURN_RATE = 9; // 1/s: how fast she follows the watcher's own (already eased) turn
function makeOwl(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  let own = /** @type {{ on: boolean, yaw: number, up: number } | null} */ (null);
  const flagsNow = () => flagsOf(k)?.owl ?? (own ??= { on: false, yaw: OWL_REST_YAW, up: 0 }); // (a walk with no village flags: nothing to drive)
  const root = new THREE.Group();
  root.name = 'tree-owl';
  root.position.set(OWL_AT.x, OWL_AT.y, OWL_AT.z);
  root.userData.noMerge = true;
  const reduced = !!actorCtx?.reducedMotion;
  let target = /** @type {{ x: number, y: number, z: number } | null} */ (null), startle = 0, disposed = false, yaw = OWL_REST_YAW, up = 0;
  const actor = {
    group: root, voice: 'call',
    lookAt(/** @type {JobPoint} */ p) { target = p ? { x: p.x, y: /** @type {number} */ (p.y), z: p.z } : null; },
    faceTo() {}, sit() {}, walkTo() {}, call() { startle = 0.9; },
    act(/** @type {string} */ a) { if (a === 'shoo' || a === 'call' || a === 'hop') startle = 0.9; },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      const f = flagsNow();
      if (!f.on) { f.on = true; yaw = OWL_REST_YAW; up = 0; f.yaw = yaw; f.up = 0; } // taken over on the first frame, from where she is
      startle = Math.max(0, startle - dt);
      let goalYaw = OWL_REST_YAW, goalUp = 0;
      if (target) {
        goalYaw = Math.atan2(target.x - OWL_AT.x, target.z - OWL_AT.z);
        goalUp = Math.max(0, Math.min(1, ((target.y ?? 1) - 1) / 1.2));
      }
      if (startle > 0) goalUp = 1;
      const e = reduced ? 1 : Math.min(1, TURN_RATE * dt);
      yaw += wrap(goalYaw - yaw) * e;
      up += (goalUp - up) * e;
      f.yaw = yaw; f.up = up;
    },
    dispose() { if (disposed) return; disposed = true; const f = flagsNow(); f.on = false; f.up = 0; root.parent?.remove(root); },
  };
  return actor;
}
// The sneak step's watcher is a step actor and step actors are freed with the step; the owl lives in the cast. So the watcher gets a stand-in that hands everything to the cast's owl.
function makeWard(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const base = k?.cast?.actors?.get(/** @type {string} */ (opts.of));
  if (!base) return null;
  return {
    group: base.group, voice: 'call',
    lookAt: (/** @type {JobPoint} */ q) => base.lookAt?.(q), faceTo: () => {}, walkTo: () => {}, sit: () => {}, call: () => base.call?.(), act: (/** @type {string} */ a) => base.act?.(a),
    update() {}, dispose() { base.lookAt?.(null); }, // the step is over: she settles back
  };
}

// ---- the kite ---------------------------------------------------------------------------------------------------------------
// The kite item's own mesh with a ribbon of bows behind it, drawn big enough to see from the roots. update(t) lets the ribbon flutter and rocks the kite a little.
const RIBBON = 9;
function makeKite(/** @type {number} */ scale, /** @type {boolean} */ still) {
  const group = new THREE.Group();
  group.name = 'tree-kite';
  group.userData.noMerge = true;
  const body = /** @type {import('three').Group} */ (buildItemMesh('kite'));
  body.scale.multiplyScalar(scale);
  group.add(body);
  const bows = /** @type {import('three').Object3D[]} */ ([]);
  const mat = [new THREE.MeshBasicMaterial({ color: 0xe03c3c, fog: false }), new THREE.MeshBasicMaterial({ color: 0x2a6fe0, fog: false })];
  const geo = boxGeo(0.16, 0.05, 0.025);
  for (let i = 0; i < RIBBON; i++) { const m = new THREE.Mesh(geo, mat[i % 2]); m.castShadow = false; m.userData.noCast = true; group.add(m); bows.push(m); }
  const update = (/** @type {number} */ t) => {
    const sway = still ? 0 : Math.sin(t * 2.3);
    body.rotation.z = 0.12 * sway;
    for (let i = 0; i < RIBBON; i++) {
      const u = (i + 1) / RIBBON, w = still ? 0 : Math.sin(t * 5 - i * 0.9);
      bows[i].position.set(0.55 * u * u * 1.6 + 0.12 * w * u, -0.28 * scale * 0.5 + 0.1 * u + 0.1 * w * u, 0.1 * Math.cos(t * 4 - i) * u * (still ? 0 : 1));
      bows[i].rotation.z = 0.5 * w * u;
    }
  };
  update(0);
  return { group, update, dispose() { group.parent?.remove(group); geo.dispose(); mat.forEach((m) => m.dispose()); body.traverse((o) => { o.geometry?.dispose?.(); for (const m of o.material ? /** @type {import('three').Material[]} */ ([]).concat(o.material) : []) m.dispose?.(); }); } };
}
const KITE_SCALE = 1; // (the item's own mesh is already drawn big, itemmeshes.js)
registerStepFx('tree-kite', {
  enter(/** @type {JobKit} */ k) {
    const kite = makeKite(KITE_SCALE, !!k.reduced);
    kite.group.position.set(KITE_AT.x, groundAt(k, KITE_AT.x, KITE_AT.z) + 0.55, KITE_AT.z);
    kite.group.rotation.set(-0.35, 0.5, 0.25); // propped against the rail, leaning
    k.scene.add(kite.group);
    return { kite, t: 0 };
  },
  update(/** @type {{ t: number, kite: ReturnType<typeof makeKite> }} */ h, /** @type {number} */ dt) { h.t += dt; h.kite.update(h.t); },
  exit(/** @type {{ kite: ReturnType<typeof makeKite> }} */ h) { h.kite.dispose(); },
});

// The kite to pick up (step fx 'tree-kite-lies', clarity 2026-12-09): the item itself, drawn as big as showcues.js's 'big' draws a lying item, its tail on the deck, leaning back
// against the rail with its sail turned to the stairs she comes up by, so its orange shows over her back from the camera behind her. In her mouth: its own size (carryfit.js draws it there).
export const KITE_LIE = Object.freeze({ big: 2.4, lean: -0.3, bob: 0.08, face: STAIR_TOP });
/** @typedef {{ k: import('../../types/jobs.js').JobKit, id: string | undefined, mesh: import('three').Object3D | null, base: number, t: number }} KiteLie */
registerStepFx('tree-kite-lies', {
  enter(/** @type {JobKit} */ k, /** @type {import('../../types/jobs.js').JobStep} */ step) { return /** @type {KiteLie} */ ({ k, id: step.item, mesh: null, base: 1, t: 0 }); },
  update(/** @type {KiteLie} */ f, /** @type {number} */ dt) {
    f.t += dt;
    const it = f.k.session.carry?.items?.list?.find?.((/** @type {import('../../types/jobs.js').JobItem} */ i) => i.id === f.id);
    if (!it?.mesh) return;
    if (!f.mesh) { f.mesh = it.mesh; f.base = it.mesh.scale.x; }
    if (it.holder) { f.mesh.scale.setScalar(f.base); return; }
    const p = f.mesh.position, lift = it.lift ?? 0;
    f.mesh.scale.setScalar(f.base * KITE_LIE.big);
    f.mesh.rotation.set(KITE_LIE.lean, Math.atan2(KITE_LIE.face.x - p.x, KITE_LIE.face.z - p.z), 0, 'YXZ');
    p.y = groundAt(f.k, p.x, p.z) + lift * KITE_LIE.big + (f.k.reduced ? 0 : KITE_LIE.bob * Math.sin(f.t * 3));
  },
  exit(/** @type {KiteLie} */ f) { if (f.mesh) f.mesh.scale.setScalar(f.base); },
});

// ---- the finish scene -------------------------------------------------------------------------------------------------------
// The kite (the one she carried, put down at the child's feet) is let up on its string: it rises over the open ground and flutters there; the kid waves; a soft chime. The painted kids come back with the scene's end.
const FLY = Object.freeze({ up: 2.2, high: 6.2, along: { x: 2.4, z: -1.8 }, seconds: 2.6 });
function flyEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session, cues, cast, sparkle, scene } = ctx;
  const flags = session.areaData?.jobFlags ?? null;
  const kid = cast?.adopt?.('kid') ?? null;
  const hand = { x: KID_FOOT.x + 0.3, y: groundAt(/** @type {import('../../types/jobs.js').JobKit} */ (/** @type {unknown} */ (ctx)), KID_FOOT.x, KID_FOOT.z) + 1.15, z: KID_FOOT.z };
  session.carry?.items?.take?.('treehouse-kite'); // the delivered one makes way for the flying one
  const kite = makeKite(1.7, !!reduced);
  scene.add(kite.group);
  const stringGeo = boxGeo(0.014, 1, 0.014); // the string: a thin stick, stretched between her hand and the kite each frame
  const stringLine = new THREE.Mesh(stringGeo, new THREE.MeshBasicMaterial({ color: 0xf4efe0 }));
  stringLine.userData.noMerge = true; stringLine.userData.noCast = true; stringLine.castShadow = false; stringLine.rotation.order = 'YXZ';
  scene.add(stringLine);
  kid?.faceTo?.({ x: hand.x + FLY.along.x, z: hand.z + FLY.along.z });
  kid?.lookAt?.({ x: hand.x + FLY.along.x, y: FLY.high, z: hand.z + FLY.along.z });
  let t = 0, waved = false, chimed = false;
  const place = () => {
    const u = reduced ? 1 : Math.min(1, t / FLY.seconds), e = u * u * (3 - 2 * u);
    const sway = reduced ? 0 : Math.sin(t * 1.7) * 0.35;
    const kx = hand.x + FLY.along.x * e + sway, ky = hand.y + (FLY.high - hand.y) * e + (reduced ? 0 : 0.2 * Math.sin(t * 3)), kz = hand.z + FLY.along.z * e;
    kite.group.position.set(kx, ky, kz);
    kite.group.rotation.set(-0.3, 0.6, -0.15 * sway);
    kite.update(t);
    const dx = kx - hand.x, dy = ky - 0.3 - hand.y, dz = kz - hand.z, len = Math.hypot(dx, dy, dz) || 1;
    stringLine.position.set(hand.x + dx / 2, hand.y + dy / 2, hand.z + dz / 2);
    stringLine.scale.y = len;
    stringLine.rotation.set(Math.acos(Math.max(-1, Math.min(1, dy / len))), Math.atan2(dx, dz), 0);
  };
  place();
  return {
    // the child flies the kite for the rest of the walk, waving now and then
    stay: stayWith(ctx, {
      at: { x: hand.x, y: hand.y - 1.15, z: hand.z }, actors: [kid], tick: (dt) => { t += dt; place(); }, hold: () => { if (flags) /** @type {Record<string, unknown>} */ (flags).kids = true; },
      settle: () => { sparkle?.hide?.('tree-fly'); if (flags) flags.owl.on = false; }, voice: 'chime', every: 6, lift: 1.7, dist: 6.5, height: 2,
    }),
    update(/** @type {number} */ dt) {
      t += dt;
      kid?.update?.(dt);
      place();
      if (!waved && t > 1.3) { waved = true; const c = session.cat?.position; if (c) { kid?.faceTo?.(c); kid?.lookAt?.({ x: c.x, y: c.y + 0.3, z: c.z }); } kid?.call?.(); }
      if (!chimed && t > 0.9) { chimed = true; cues?.play('chime', kite.group.position, { loop: false, volume: 0.5 }); sparkle?.show?.('tree-fly', { x: kite.group.position.x, y: kite.group.position.y, z: kite.group.position.z }); }
      return t >= (reduced ? 1.6 : 3.2);
    },
    dispose() {
      sparkle?.hide?.('tree-fly');
      kite.dispose();
      scene.remove(stringLine); stringGeo.dispose(); stringLine.material.dispose();
      session.carry?.items?.take?.('treehouse-kite');
      if (flags) { /** @type {Record<string, unknown>} */ (flags).kids = false; flags.owl.on = false; } // the painted kids are back at the swings, the owl is her own again
    },
  };
}

let registered = false;
export function registerTreehouseActs() {
  if (registered) return;
  registered = true;
  registerActor('tree-kid', makeKid);
  registerActor('tree-owl', makeOwl);
  registerActor('tree-ward', makeWard);
  registerEnding('tree-fly', flyEnding);
}
