// =============================================================================
// PLACE JOBS, THE WOODS: ACTORS, STEP EFFECTS AND FINISH SCENES (task 22). Lazy jobs chunk only. registerWoodsActs() is called once, from woods.js.
// No new static geometry in the Woods: the cats are cat actors in the clans' own coats, the camp's elders are the camp's own cats (adopted: clancats.js honours
// userData.jobHeld), the mouse is the critter model, and the few things drawn (a puff of strange scent and its trail, the two scratch marks) are flat, unlit and gone with the step.
// No text anywhere: every effect is a picture or a sound.
// =============================================================================
import { registerActor, registerStepFx, atGround } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { reunion } from '../cuddle.js';
import { stayWith } from '../stay.js';
import { createCatActor, createCritterActor, createAdoptActor } from '../actors.js';
import { THREE, animateCat, aimHead } from '../tools.js';
import { buildShaft, buildRings } from '../fx.js';
import { callRings } from '../../cuesigns.js';
import { cuesOn } from '../../cues.js';
import { KITTEN_SCALE } from '../itemmeshes.js';
import { glowMesh, freeProp } from './docksprops.js';
import {
  MOOR_SCENT, SNIFF_AT, SNIFF_R, SCENT_TRAIL, SCENT_END, POST_ITEMS, POST_PATH, POST_RIVER, ELDER_SLOTS, ELDER_WALK, ELDER_LOOK, FOOD_PILE, MEET, wayPrints, KITTEN_SIZE,
} from './woodsdata.js';
/** @typedef {import('../../types/jobs.js').PlacedActor} PlacedActor */
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */

const dist2 = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const yawTo = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the cat and critter models face -z
const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));
const gy = (/** @type {import('../../types/jobs.js').Grounded} */ k, /** @type {number} */ x, /** @type {number} */ z) => (k.groundY ? k.groundY(x, z) : 0);
const PLAYER_MARK = 0xe0782f; // render/playermarks.js PLAYER_COLOR: the colour of her own paw on a border mark
const heldNow = (/** @type {JobKit} */ k, /** @type {string | undefined} */ id) => k.session?.carry?.mouth?.held?.id === id;

// What the last hunt left behind: where the mouse was caught, so it lies there (null on a resumed walk: it lies at the step's own spot).
const LAST = { mouse: /** @type {{ x: number, z: number } | null} */ (null) };
export const resetWoodsState = () => { LAST.mouse = null; };

// ---- actors ------------------------------------------------------------------------------------------------------------------
const POSES = new Set(['sniff', 'arch', 'stalk', 'groom', 'requestPet', 'pounce']);

// A cat in a clan's coat: the job cat actor plus
//   opts.pose        a pose it holds whenever it stands still ('sniff', 'stalk', 'requestPet', ...); act(name) changes it
//   opts.cycle       [[pose, seconds], ...] a still cat's poses in turn (the warrior's sniff, bristle, sniff)
//   opts.routes      { name: [pts] } and walkTo({ x, z, route: name, look?, vanish? }) walks the whole route (round trees, over a log) and then sits looking at `look`
//   opts.paces       { routeName: m/s } the speed of that route, in place of the walkTo speed
//   opts.faceOnLook  looking at the cat turns the whole body
//   opts.sit         starts sitting (a lost kitten)
export function makeCat(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const base = createCatActor(actorCtx, { breed: opts.breed ?? 'tabby', coat: opts.coat, scale: opts.scale ?? 1, at: opts.at, yaw: opts.yaw ?? 0, name: opts.name ?? 'woods-cat' });
  const reduced = !!k?.reduced;
  const g = base.group;
  const raw = { walkTo: base.walkTo, lookAt: base.lookAt, act: base.act, update: base.update };
  let forced = opts.pose ?? null, cycle = opts.cycle ?? null, look = /** @type {{ x: number, y: number, z: number } | null} */ (null), route = /** @type {{ x: number, z: number }[] | null} */ (null), leg = 0, routeSpeed = 1.5, endLook = /** @type {import('../../types/jobs.js').JobPoint | null} */ (null), vanish = false, shoo = 0, t = 0;
  let lastX = g.position.x, lastZ = g.position.z, gone = false;
  if (opts.sit) base.sit();
  if (opts.eyes) { // two bright glints at the eyes: a cat in the shade of a trunk still shows where it is looking
    for (const sx of [-0.07, 0.07]) { const e = glowMesh(flatDisc(0, 0, 0, 0.035, 6), 0xfff08a, 0.95); e.rotation.x = Math.PI / 2; const at = [sx, 0.44, -0.34]; e.position.fromArray(at); e.scale.setScalar(1.6); g.add(e); }
  }
  base.lookAt = (p) => {
    look = p ? { x: p.x, y: p.y ?? g.position.y + 0.35, z: p.z } : null;
    raw.lookAt(p);
    if (p) { cycle = null; if (opts.faceOnLook) base.faceTo(p); }
  };
  base.walkTo = (p, speed = 1.5) => {
    forced = null; cycle = null;
    if (p?.route && opts.routes?.[p.route]) {
      route = opts.routes[p.route]; leg = 0; routeSpeed = opts.paces?.[p.route] ?? speed; endLook = p.look ?? null; vanish = p.vanish === true;
      raw.walkTo(/** @type {{ x: number, z: number }[]} */ (route)[0], routeSpeed);
      return;
    }
    route = null;
    raw.walkTo(p, speed);
  };
  base.act = (a) => {
    if (POSES.has(a)) { forced = a; cycle = null; if (a === 'arch') shoo = 0; return; }
    if (a === 'shoo') shoo = 0.8;
    raw.act(a);
  };
  base.update = (dt) => {
    if (gone) return;
    raw.update(dt);
    t += dt;
    const sp = dt > 0 ? Math.hypot(g.position.x - lastX, g.position.z - lastZ) / dt : 0;
    lastX = g.position.x; lastZ = g.position.z;
    shoo = Math.max(0, shoo - dt);
    if (route && dist2(g.position, route[leg]) < 0.3) {
      if (leg + 1 < route.length) { leg += 1; raw.walkTo(route[leg], routeSpeed); }
      else {
        route = null;
        if (vanish) { gone = true; g.visible = false; return; }
        base.sit();
        if (endLook) base.lookAt(endLook);
      }
    }
    if (sp > 0.15 || shoo > 0) return; // walking, or arching at being seen: the actor's own pose
    let name = forced;
    if (cycle) { const total = cycle.reduce((/** @type {number} */ n, c) => n + c[1], 0); let u = t % total; name = cycle[0][0]; for (const [p, s] of cycle) { if (u < s) { name = p; break; } u -= s; } }
    if (!name) return;
    animateCat(g, name, t, 0, reduced);
    if (look) aimHead(g, look, dt, name, 0);
  };
  return base;
}

// The mouse of the brambles: the critter model, a good deal bigger than life (it must read from a few metres), that pops up and squeaks while it waits unhunted.
export function makeMouse(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const base = createCritterActor(actorCtx, { type: 'mouse', at: opts.at, yaw: opts.yaw ?? 0 });
  base.group.scale.setScalar(opts.scale ?? 4);
  const home = { x: base.group.position.x, z: base.group.position.z };
  let t = (opts.phase ?? 0) * 2, next = 0.8;
  const update = base.update;
  base.update = (dt) => {
    update(dt);
    if (!opts.peek) return;
    t += dt;
    if (t >= next) { next = t + 3; base.act('hop'); k.cues?.play('squeak', home, { loop: false, volume: 0.5 }); }
  };
  return base;
}

// A camp elder, by order of slot (the cast shows one on LOW, two on HIGH): the camp's own cat, adopted. It walks a little toward the brambles and sits there staring.
const eldersOf = (/** @type {JobKit} */ k) => (k.session?.clanCats?.list ?? []).filter((c) => ELDER_SLOTS.includes(c.slot)).sort((a, b) => a.slot - b.slot);
export function makeElder(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const cat = eldersOf(k)[opts.index ?? 0];
  if (!cat?.group) return null;
  const a = createAdoptActor(actorCtx, { find: () => cat.group }, k);
  if (!a) return null;
  if (!opts.stay) {
    const p = a.group.position, d = dist2(p, ELDER_LOOK) || 1;
    a.walkTo({ x: p.x + ((ELDER_LOOK.x - p.x) / d) * ELDER_WALK, z: p.z + ((ELDER_LOOK.z - p.z) / d) * ELDER_WALK }, 0.9);
  }
  return a;
}

// Her first view looks at the first cue (the walk starts looking along the path or the wood, and the cue may be behind her). Logic only: the glimpse plays first and the
// follow camera then comes back to this heading. Not on a walk picked up again.
export function makeLook(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const c = k.session?.cat?.position;
  if (k.player?.setViewYaw && c && opts.at && !k.resumed) {
    const yaw = Math.atan2(-(opts.at.x - c.x), -(opts.at.z - c.z)) + ((opts.turn ?? 0) * Math.PI) / 180;
    if (Number.isFinite(yaw)) k.player.setViewYaw(yaw);
  }
  return { group: null, voice: 'call', update() {}, dispose() {} };
}

// ---- step effects -----------------------------------------------------------------------------------------------------------
const flatDisc = (/** @type {number} */ cx, /** @type {number} */ y, /** @type {number} */ cz, /** @type {number} */ r, sides = 6) => {
  const out = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2, b = ((i + 1) / sides) * Math.PI * 2;
    out.push([[cx, y, cz], [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], [cx + Math.cos(b) * r, y, cz + Math.sin(b) * r]]);
  }
  return out;
};
// A paw print: a pad and three toes, lying along `yaw`.
const printTris = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, k = 1) => {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (/** @type {number} */ u, /** @type {number} */ v) => [x + u * c + v * s, z - u * s + v * c];
  const parts = [[0, 0, 0.13], [-0.1, 0.17, 0.065], [0, 0.2, 0.065], [0.1, 0.17, 0.065]];
  return parts.flatMap(([u, v, r]) => { const [px, pz] = at(u * k, v * k); return flatDisc(px, y, pz, r * k, 5); });
};
// the trail's prints: one every 1.1 m along the polyline, left and right of the line in turn
export function scentPrints(/** @type {readonly import('../../types/jobs.js').XZ[]} */ line) {
  const out = [];
  let carry = 0, side = 1;
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], len = dist2(a, b);
    if (!len) continue;
    const ux = (b.x - a.x) / len, uz = (b.z - a.z) / len;
    let d = carry;
    for (; d < len; d += 1.1) { out.push({ x: a.x + ux * d - uz * 0.22 * side, z: a.z + uz * d + ux * 0.22 * side, yaw: Math.atan2(ux, uz) }); side = -side; }
    carry = d - len;
  }
  return out;
}

// W2 step 2: the strange scent. A pale puff of the Moor's colour lies where the warrior sniffed; standing still by it (or pressing the sniff key) lays a trail of the
// Moor's paw prints along the path to where the lurker waits, and the beacon's twinkles move to its end.
const SNIFF_STILL = 0.6;
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; trail: import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>; mist: import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>[]; per: number; count: number; still: number; sniffed: boolean; shown: number; t: number; last: { x: number; z: number; }; }} ScentState */
/** @type {import('../../types/jobs.js').StepFx<ScentState>} */
const scent = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const prints = scentPrints(SCENT_TRAIL);
    const tris = prints.flatMap((p) => printTris(p.x, gy(k, p.x, p.z) + 0.06, p.z, p.yaw));
    const trail = glowMesh(tris, MOOR_SCENT, 0.85);
    trail.geometry.setDrawRange(0, 0);
    trail.renderOrder = 2;
    k.scene.add(trail);
    const mist = [0, 1, 2, 3, 4].map((i) => {
      const m = glowMesh(flatDisc(0, 0, 0, 1.25 - i * 0.2, 10), MOOR_SCENT, 0.45);
      m.position.set(SNIFF_AT.x, gy(k, SNIFF_AT.x, SNIFF_AT.z) + 0.07 + i * 0.4, SNIFF_AT.z);
      k.scene.add(m);
      return m;
    });
    const per = tris.length ? tris.length / prints.length : 0;
    return { k, h, trail, mist, per, count: prints.length, still: 0, sniffed: false, shown: 0, t: 0, last: { x: k.session.cat.position.x, z: k.session.cat.position.z } };
  },
  update(f, /** @type {number} */ dt) {
    f.t += dt;
    const { k, h } = f;
    const c = k.session.cat.position;
    const speed = dt > 0 ? Math.hypot(c.x - f.last.x, c.z - f.last.z) / dt : 0;
    f.last.x = c.x; f.last.z = c.z;
    if (!f.sniffed) {
      f.mist.forEach((m, /** @type {number} */ i) => { m.scale.setScalar(k.reduced ? 1 : 1 + 0.18 * Math.sin(f.t * 2 + i * 1.6)); });
      if (dist2(c, SNIFF_AT) <= SNIFF_R) {
        f.still = speed < 0.3 ? f.still + dt : 0;
        if (h.keyHit || f.still >= SNIFF_STILL) {
          f.sniffed = true;
          k.session.notice = { at: { x: SCENT_END.x, y: 0.4, z: SCENT_END.z }, until: k.now() + 1.6, kind: 'perk' };
          h.actors.get('sniffer')?.lookAt({ x: SCENT_END.x, y: 0.6, z: SCENT_END.z });
          k.sparkle.show(`step${h.i}`, atGround(k, SCENT_END));
        }
      }
    } else {
      const want = f.count;
      f.shown = k.reduced ? want : Math.min(want, f.shown + dt * 7); // the prints appear one after another, outward from the puff
      f.trail.geometry.setDrawRange(0, Math.floor(f.shown) * f.per * 3);
      f.mist.forEach((m) => { m.material.opacity = Math.max(0, m.material.opacity - dt * 0.4); });
    }
  },
  exit(f) { freeProp(f.trail); f.mist.forEach(freeProp); },
};

const annulus = (/** @type {number} */ r0, /** @type {number} */ r1, sides = 24) => {
  const out = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2, b = ((i + 1) / sides) * Math.PI * 2;
    const p = (/** @type {number} */ r, /** @type {number} */ t) => [Math.cos(t) * r, 0, Math.sin(t) * r];
    out.push([p(r0, a), p(r1, a), p(r1, b)], [p(r0, a), p(r1, b), p(r0, b)]);
  }
  return out;
};

// W2 step 4: the two border posts. She marks one by standing still by it (or pressing E): her own colour of paw scratches appears at its foot. (Reaching and pressing is the
// whole mark: the game's own border-mark prompt belongs to the rival's scent ring, which this border does not carry.)
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; decals: { m: import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>; shown: number; lit?: boolean; }[]; shafts: { s: { group: import('three').Group; update(t: number, cat?: import('../../types/jobs.js').JobPoint): void; dispose(): void; } | null; t: number; }[]; rings: import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>[]; posts: Readonly<{ x: number; z: number; }>[]; t: number; seen: Set<number>; }} MarksState */
/** @type {import('../../types/jobs.js').StepFx<MarksState>} */
const marks = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const posts = [POST_PATH, POST_RIVER];
    const decals = POST_ITEMS.map((spot, i) => {
      const post = posts[i], dx = spot.x - post.x, dz = spot.z - post.z, d = Math.hypot(dx, dz) || 1;
      const at = { x: post.x + (dx / d) * 0.55, z: post.z + (dz / d) * 0.55 };
      const yaw = Math.atan2(dx, dz);
      const tris = [-0.22, 0, 0.22].flatMap((u) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [[[u * c - 0.2 * s, 0, -u * s - 0.2 * c], [u * c + 0.22 * s + 0.04 * c, 0, -u * s + 0.22 * c - 0.04 * s], [u * c + 0.22 * s - 0.04 * c, 0, -u * s + 0.22 * c + 0.04 * s]]]; });
      const m = glowMesh(tris.map((t) => t.map(([x, , z]) => [x, 0.05, z])), PLAYER_MARK, 0.35); // a dim outline of the mark to make: it brightens when she has made it
      m.position.set(at.x, gy(k, at.x, at.z), at.z);
      m.scale.setScalar(1.8);
      k.scene.add(m);
      return { m, shown: 0 };
    });
    // a column of light over each post until she has marked it (the two are 18 m apart: one column would not say both)
    const shafts = POST_ITEMS.map((_, i) => { const p = posts[i], s = buildShaft({ x: p.x, y: gy(k, p.x, p.z), z: p.z }, { reduced: k.reduced, scale: 1.4, boost: 1.9, cued: k.cue }); k.scene.add(s.group); return { s, t: 0 }; });
    // a sparkle burst on each post and a pulse ring round it that grows as she comes near
    const rings = posts.map((p) => { const m = glowMesh(annulus(0.7, 1), 0xfff2c8, 0.8); m.visible = !k.cue; m.position.set(p.x, gy(k, p.x, p.z) + 0.08, p.z); k.scene.add(m); return m; });
    posts.forEach((p, i) => k.sparkle.show(`post${i}`, atGround(k, p)));
    return { k, h, decals, shafts, rings, posts, t: 0, seen: new Set() };
  },
  update(f, /** @type {number} */ dt) {
    f.t += dt;
    const c = f.k.session.cat.position;
    f.rings.forEach((m, /** @type {number} */ i) => {
      if (f.seen.has(i)) { m.visible = false; f.k.sparkle.hide(`post${i}`); return; }
      const near = Math.min(1, Math.max(0, (24 - dist2(c, f.posts[i])) / 22)); // 0 far .. 1 beside it
      m.scale.setScalar(1.2 + near * 2.6 + (f.k.reduced ? 0 : 0.25 * Math.sin(f.t * 4)));
      m.material.opacity = 0.6 + 0.35 * near;
    });
    const found = f.h.s?.found;
    if (found) for (const n of found) if (!f.seen.has(n)) { f.seen.add(n); f.decals[n].m.material.opacity = 0.95; f.decals[n].lit = true; f.decals[n].shown = f.k.reduced ? 1 : 0; }
    f.shafts.forEach((e, /** @type {number} */ i) => { if (e.s) { e.t += dt; e.s.update(e.t, c); if (f.seen.has(i)) { e.s.dispose(); e.s = null; } } });
    for (const d of f.decals) {
      if (!d.lit) continue;
      d.shown = Math.min(1, d.shown + dt * 2.5);
      d.m.scale.setScalar(1.8 + 0.6 * Math.sin(d.shown * Math.PI) - 0.6 * (1 - d.shown) * 0);
    }
  },
  exit(f) { f.decals.forEach((d) => freeProp(d.m)); f.shafts.forEach((e) => e.s?.dispose()); f.rings.forEach(freeProp); f.posts.forEach((_, /** @type {number} */ i) => f.k.sparkle.hide(`post${i}`)); },
};

// W1 step 4, the way: faint glowing paw prints lead from where she is toward the mother when she stands still, or wanders without getting closer, for a few seconds; they fade
// as she goes the right way. Eight prints in one mesh (positions rewritten as they move), the first ones on the way brightest.
const WAY_PRINTS = 8, PRINT_V = 20 * 3, LOST_AFTER = 4, FOUND_AFTER = 1.2, GAIN = 1.5;
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; m: import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>; pos: Float32Array; best: number; prev: number; lostFor: number; onWayFor: number; shown: boolean; last: number | null; glow: number; }} PrintsState */
/** @type {import('../../types/jobs.js').StepFx<PrintsState>} */
const prints = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const pos = new Float32Array(WAY_PRINTS * PRINT_V * 3);
    const m = glowMesh([[[0, 0, 0], [0, 0, 0], [0, 0, 0]]], 0xfff2c8, 0);
    m.material.blending = 2; // THREE.AdditiveBlending (not among the members the walk hands the chunk) // a glow: the same near-white on sand, grass and trail at any distance
    m.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    m.geometry.setDrawRange(0, 0);
    m.frustumCulled = false;
    m.visible = false;
    k.scene.add(m);
    return { k, h, m, pos, best: Infinity, prev: NaN, lostFor: 0, onWayFor: 0, shown: false, last: null, glow: 0 };
  },
  update(f, /** @type {number} */ dt) {
    const { k } = f, c = k.session.cat.position;
    const way = wayPrints(c);
    const held = !!f.h.itemId && heldNow(k, f.h.itemId);
    if (!held) { f.best = Infinity; f.prev = NaN; f.lostFor = 0; f.onWayFor = 0; f.shown = false; } // the clock of being lost runs only while she holds the kitten
    // closer by a good step since the last time: she is going the right way (the clock of being lost starts again); otherwise it runs
    if (way.remaining < f.best - GAIN) { f.best = way.remaining; f.lostFor = 0; } else f.lostFor += dt;
    const rate = dt > 0 && Number.isFinite(f.prev) ? (f.prev - way.remaining) / dt : 0; // metres per second closer
    f.prev = way.remaining;
    f.onWayFor = rate > 0.6 ? f.onWayFor + dt : 0;
    if (!f.shown && f.lostFor >= LOST_AFTER) { f.shown = true; f.last = null; }
    if (f.shown && f.onWayFor >= FOUND_AFTER) f.shown = false;
    const target = f.shown ? 1 : 0;
    f.glow = k.reduced ? target : f.glow + Math.sign(target - f.glow) * Math.min(Math.abs(target - f.glow), dt * 1.2);
    f.m.material.opacity = 0.75 * f.glow * (k.reduced ? 1 : 0.8 + 0.2 * Math.sin(k.now() * 3));
    f.m.visible = f.glow > 0.01;
    if (!f.shown) return;
    // (rewritten at most 4 times a second, and only while shown)
    if (f.last && k.now() - f.last < 0.25) return;
    f.last = k.now();
    let n = 0;
    for (const p of way.pts.slice(0, WAY_PRINTS)) {
      f.pos.set(printTris(p.x, gy(k, p.x, p.z) + 0.07, p.z, p.yaw, 1.5).flat(2), n * PRINT_V * 3);
      n++;
    }
    f.m.geometry.setDrawRange(0, n * PRINT_V);
    f.m.geometry.attributes.position.needsUpdate = true;
  },
  exit(f) { freeProp(f.m); },
};

// W1 step 4, the scruff: the kitten in the hollow is the kitten she picks up (the same drawn kitten, so the cast one is hidden while the item lies there and while she carries
// it), a short look toward the mother the moment she lifts it, and now and then a small mew from her mouth.
const MEW_EVERY = [4.5, 7];
// The kitten hangs from her mouth by the scruff: its nape at the mouth point, body below the chin and CROSSWISE (the camera is behind her, so a kitten hanging straight down is
// hidden by her own body), its back to the camera, swaying with her steps. The drawn kitten (itemmeshes.js) is a cat group at rest; this turns it (yaw across her face, then x)
// and puts the nape on the mouth point. userData.ownFit keeps carryfit.js from re-centring the whole kitten into her head. In the hollow it lies as big as the cast one.
const REST = { y: 0 }; // (the drawn kitten's own height: the carryable lifts the whole mesh onto the ground)
const HANG = { rx: 1.25, across: Math.PI / 2, nape: { y: 0.3, z: -0.07 }, drop: 0.02 };
function hang(/** @type {import('three').Object3D | undefined} */ mesh, /** @type {boolean} */ held, /** @type {number} */ t, /** @type {number} */ speed) {
  const cat = mesh?.children?.[0];
  if (!mesh || !cat) return;
  mesh.userData.ownFit = true;
  mesh.scale.setScalar(KITTEN_SIZE / KITTEN_SCALE);
  if (!held) { cat.rotation.set(0, 0, 0); cat.position.set(0, REST.y, 0); return; }
  const walk = Math.min(1, speed / 2.6);
  const sway = 0.05 * Math.sin(t * 1.7) + walk * 0.16 * Math.sin(t * 7.5), nod = walk * 0.07 * Math.sin(t * 15);
  const rx = HANG.rx + nod, c = Math.cos(rx), s = Math.sin(rx), { y, z } = HANG.nape;
  cat.rotation.set(rx, HANG.across, sway);
  cat.position.set(-z, -y * c - HANG.drop, -y * s); // (the nape after the two turns: its z is now sideways, and its height turns about x)
}
// Found, the kitten is a step or two ahead of her, where her own body hides it from the camera: the view eases round to one side (once, SIDE radians off the line to it) so it
// stands beside her. Her own steering ends it (she moves, or lifts the kitten), and a walk picked up again is left alone. Still (one jump) under reduced motion.
const SIDE = 0.7, SIDE_S = 0.8, SIDE_NEAR = 3;
const wrapYaw = (/** @type {number} */ a) => Math.atan2(Math.sin(a), Math.cos(a));
/** @returns {{ from: number, by: number, t: number } | null} */
function sideView(/** @type {JobKit} */ k, /** @type {XZ} */ kitten) {
  const c = k.session.cat.position;
  if (k.resumed || !k.player?.setViewYaw || !k.camera?.getWorldDirection || dist2(c, kitten) > SIDE_NEAR) return null;
  const d = k.camera.getWorldDirection(new THREE.Vector3());
  const from = Math.atan2(-d.x, -d.z), off = wrapYaw(from - Math.atan2(c.x - kitten.x, c.z - kitten.z));
  return Math.abs(off) >= SIDE ? null : { from, by: (off < 0 ? -SIDE : SIDE) - off, t: 0 };
}

/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; actor: import('../../types/jobs.js').PlacedActor | undefined; was: boolean; mew: number; item: import('../../types/jobs.js').JobItem | undefined; side: ReturnType<typeof sideView>; }} ScruffState */
/** @type {import('../../types/jobs.js').StepFx<ScruffState>} */
const scruff = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const actor = h.actors.get('kitten');
    if (actor?.group) actor.group.visible = false;
    const item = k.session.carry?.items?.list?.find((it) => it.id === step.item);
    hang(item?.mesh, false, 0, 0);
    return { k, h, actor, was: false, mew: MEW_EVERY[0], item, side: sideView(k, step.itemAt) };
  },
  update(f, /** @type {number} */ dt) {
    const { k, h } = f;
    const held = !!h.itemId && heldNow(k, h.itemId);
    if (f.side && (held || (k.player?.speed ?? 0) > 0.5)) f.side = null;
    if (f.side) {
      f.side.t += dt;
      const u = k.reduced ? 1 : Math.min(1, f.side.t / SIDE_S);
      k.player?.setViewYaw?.(f.side.from + f.side.by * u);
      if (u >= 1) f.side = null;
    }
    if (held && !f.was) {
      // she has lifted it: a look at where the mother is (never in a co-walk; any key skips), ending back where the camera was, and the mother calls
      const cam = k.camera;
      if (cam && h.step.glance && k.glance) {
        const d = cam.getWorldDirection ? cam.getWorldDirection(new THREE.Vector3()) : { x: 0, y: 0, z: -1 };
        const back = { x: cam.position.x, y: cam.position.y, z: cam.position.z, lookX: cam.position.x + d.x * 8, lookY: cam.position.y + d.y * 8, lookZ: cam.position.z + d.z * 8 };
        k.glance(h.step.glance, back);
      }
      f.mew = 1.2;
    }
    f.was = held;
    f.item ??= k.session.carry?.items?.list?.find((it) => it.id === h.itemId);
    hang(f.item?.mesh, held, k.now(), k.player?.speed ?? 0);
    if (!held) return;
    f.mew -= dt;
    if (f.mew <= 0) {
      f.mew = MEW_EVERY[0] + ((k.now() * 7.3) % 1) * (MEW_EVERY[1] - MEW_EVERY[0]);
      const c = k.session.cat.position;
      k.cues?.play('mew', { x: c.x, z: c.z }, { loop: false, volume: 0.5 });
    }
  },
  exit() {},
};

// W3 step 2: remembers where the hunt ended, so the mouse lies there; the job sparkle follows the mouse as it dashes about.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; every: number; }} HuntState */
/** @type {import('../../types/jobs.js').StepFx<HuntState>} */
const hunt = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) { return { k, h, every: 0 }; },
  update(f, /** @type {number} */ dt) {
    f.every -= dt;
    const s = f.h.moverState;
    if (!s) return;
    LAST.mouse = { x: s.x, z: s.z };
    if (f.every <= 0) { f.every = 0.4; f.k.sparkle.show(`step${f.h.i}`, atGround(f.k, s)); }
  },
  exit() {},
};

// W3 step 3: the mouse lies where it was caught, marked by the sparkle; once it is in her mouth the sparkle moves to the camp's food pile.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; drop: { x: number; z: number; }; placed: boolean; carried: boolean; }} DropState */
/** @typedef {{ g?: import('three').Object3D, was: boolean | null }} HushState */
/** @type {import('../../types/jobs.js').StepFx<HushState>} */
const hush = {
  enter(/** @type {JobKit} */ k) { const g = k.session?.race?.group; const was = g ? g.visible : null; if (g) g.visible = false; return { g, was }; },
  exit(/** @type {HushState} */ f) { if (f.g && f.was !== null) f.g.visible = f.was; },
};

/** @type {import('../../types/jobs.js').StepFx<DropState>} */
const drop = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) { return { k, h, drop: LAST.mouse ?? { x: step.itemAt.x, z: step.itemAt.z }, placed: false, carried: false }; },
  update(f) {
    const { k, h } = f;
    if (!f.placed && h.itemId) {
      f.placed = true;
      if (!heldNow(k, h.itemId)) k.session.carry?.items?.placeAt?.(h.itemId, f.drop.x, f.drop.z);
      k.sparkle.show(`step${h.i}`, atGround(k, f.drop));
    }
    const holding = h.itemId && heldNow(k, h.itemId);
    if (holding && !f.carried) { f.carried = true; k.sparkle.show(`step${h.i}`, atGround(k, FOOD_PILE)); }
    if (!holding && f.carried) { f.carried = false; k.sparkle.hide(`step${h.i}`); } // (kindslive.js marks where it lies)
  },
  exit() {},
};

// ---- the finish scenes -------------------------------------------------------------------------------------------------------
// The cast cat the scene adopts, or a stand-in made here (a walk the cast was lost on). Its update is the scene's to call.
const cast = (/** @type {import('../../types/jobs.js').EndingCtx} */ ctx, /** @type {string} */ who, /** @type {() => import('../../types/jobs.js').PlacedActor} */ make) => ctx.cast?.adopt?.(who) ?? make();
const standIn = (/** @type {import('../../types/jobs.js').EndingCtx} */ ctx, /** @type {PlaceOpts} */ opts) => /** @type {import('../../types/jobs.js').PlacedActor} */ (/** @type {unknown} */ (makeCat(ctx.actorCtx, opts, /** @type {import('../../types/jobs.js').JobKit} */ (/** @type {unknown} */ ({ reduced: ctx.reduced })))));
const at2 = (/** @type {import('../../types/jobs.js').PlacedActor} */ a) => ({ x: a.group.position.x, z: a.group.position.z });

// W1: she has handed the kitten to its mother at the log bridge: the mother comes to it, licks it, nuzzles it and curls round it, and there they stay (cuddle.js).
function kittenEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session } = ctx;
  const items = session.carry?.items;
  items?.take?.('woods-kitten');
  const mother = cast(ctx, 'mother', () => standIn(ctx, { breed: 'tabby', scale: 1.25, at: MEET, yaw: 0 }));
  const cat = session.cat.position;
  const kitten = cast(ctx, 'kitten', () => standIn(ctx, { breed: 'tabby', scale: 0.7, at: MEET, yaw: 0 }));
  // the kitten is set down beside her, toward the mother (the drawn kitten was hidden while it was the item in her mouth)
  const m0 = at2(mother), dm = dist2(m0, cat) || 1;
  const spot = { x: cat.x + ((m0.x - cat.x) / dm) * 0.9, z: cat.z + ((m0.z - cat.z) / dm) * 0.9 };
  kitten.group.position.set(spot.x, gy({ groundY: ctx.groundY }, spot.x, spot.z), spot.z);
  kitten.group.visible = true;
  // main's reunion (cuddle.js): she comes up beside it, licks it, nuzzles it and curls round it, and they stay together by the bridge for the rest of the walk (the ending's stay)
  mother.lookAt(null); kitten.lookAt(null);
  const stay = reunion(ctx, mother, kitten, { at: spot });
  // the hand-over shows: call rings spread from the mother as she licks it (the cue language's, or the plain ones with ?cues=0), and the mew from her mouth
  const where = () => mother.group.position;
  let rings = /** @type {{ update(dt: number, cat?: { x: number, z: number }): void, dispose(): void } | null} */ (null);
  let t = 0, called = false;
  return {
    stay,
    update(/** @type {number} */ dt) {
      t += dt;
      if (!called && (reduced || t > 1.1)) {
        called = true;
        ctx.cues?.play('mew', spot, { loop: false, volume: 0.6 });
        if (!ctx.scene) rings = null; else if (cuesOn()) { const r = callRings(where, { reduced, job: true }); ctx.scene.add(/** @type {import('three').Object3D} */ (r.obj)); rings = r; } else rings = buildRings(ctx.scene, where, { reduced });
      }
      mother.update(dt); kitten.update(dt); stay.tick(dt); rings?.update(dt, cat);
      return t >= 3;
    },
    dispose() { rings?.dispose(); mother.dispose?.(); kitten.dispose?.(); },
  };
}
// W2: the warrior comes over to her, touches noses (the bristles are gone) and sits down easy.
function borderEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session } = ctx;
  const cat = session.cat.position;
  const warrior = cast(ctx, 'sniffer', () => standIn(ctx, { breed: 'tabby', at: { x: cat.x + 3, z: cat.z }, yaw: 0 }));
  const from = at2(warrior), d = dist2(from, cat) || 1;
  const stop = { x: cat.x + ((from.x - cat.x) / d) * 0.85, z: cat.z + ((from.z - cat.z) / d) * 0.85 };
  warrior.act('stand');
  warrior.lookAt({ x: cat.x, y: cat.y + 0.3, z: cat.z });
  if (reduced) { warrior.group.position.set(stop.x, gy({ groundY: ctx.groundY }, stop.x, stop.z), stop.z); warrior.faceTo(cat); warrior.act('requestPet'); } else warrior.walkTo(stop, Math.max(1.3, Math.min(5, dist2(from, stop) / 1.5)));
  let t = 0, touched = false;
  return {
    // the warrior stays sitting easy beside her
    stay: stayWith(ctx, { at: stop, actors: [warrior], tick: () => warrior.act('requestPet'), purr: true, lift: 0.7, dist: 2.6, height: 1.1 }),
    update(/** @type {number} */ dt) {
      t += dt;
      if (!touched && !reduced && dist2(warrior.group.position, stop) < 0.1) { touched = true; warrior.faceTo(cat); warrior.act('sniff'); ctx.cues?.play('mew', stop, { loop: false, volume: 0.5 }); }
      if (touched && t > 1.7) warrior.act('requestPet');
      warrior.update(dt);
      return t >= 2.4;
    },
    dispose() { warrior.dispose?.(); },
  };
}

// W3: the elders walk to the food pile, the mouse is theirs, and they settle beside it to share it.
function eldersEnding(/** @type {EndingCtx} */ ctx) {
  const { reduced, session } = ctx;
  session.carry?.items?.take?.('woods-mouse');
  const elders = ['old0', 'old1'].map((who) => ctx.cast?.adopt?.(who)).filter(Boolean);
  const spots = [{ x: FOOD_PILE.x - 0.95, z: FOOD_PILE.z + 0.9 }, { x: FOOD_PILE.x + 1.1, z: FOOD_PILE.z + 1.1 }];
  elders.forEach((e, i) => { if (reduced) { /** @type {NonNullable<typeof e>} */ (e).group.position.set(spots[i].x, /** @type {NonNullable<typeof e>} */ (e).group.position.y, spots[i].z); /** @type {NonNullable<typeof e>} */ (e).faceTo(FOOD_PILE); } else { /** @type {NonNullable<typeof e>} */ (e).walkTo(spots[i], 2.2); } });
  let t = 0;
  return {
    // the two old cats share their mouse by the food pile
    stay: stayWith(ctx, { at: FOOD_PILE, actors: elders, tick: () => elders.forEach((e) => /** @type {NonNullable<typeof e>} */ (e).faceTo(FOOD_PILE)), purr: true, lift: 0.7, dist: 3.4, height: 1.5 }),
    update(/** @type {number} */ dt) {
      t += dt;
      elders.forEach((e, i) => { /** @type {NonNullable<typeof e>} */ (e).update(dt); if (!reduced && t > 1.8 && dist2(/** @type {NonNullable<typeof e>} */ (e).group.position, spots[i]) < 0.15) /** @type {NonNullable<typeof e>} */ (e).faceTo(FOOD_PILE); });
      return t >= 2.4;
    },
    dispose() { elders.forEach((e) => /** @type {NonNullable<typeof e>} */ (e).dispose?.()); },
  };
}

let registered = false;
export function registerWoodsActs() {
  if (registered) return;
  registered = true;
  registerActor('woods-cat', makeCat);
  registerActor('woods-mouse', makeMouse);
  registerActor('woods-old', makeElder);
  registerActor('woods-look', makeLook);
  registerStepFx('woods-scent', scent);
  registerStepFx('woods-marks', marks);
  registerStepFx('woods-hunt', hunt);
  registerStepFx('woods-prints', prints);
  registerStepFx('woods-scruff', scruff);
  registerStepFx('woods-hush', hush);
  registerStepFx('woods-drop', drop);
  registerEnding('woods-kitten-home', kittenEnding);
  registerEnding('woods-border', borderEnding);
  registerEnding('woods-elders', eldersEnding);
}
