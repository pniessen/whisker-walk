// =============================================================================
// PLACE JOBS: SHARED SIGHT CUES (lazy jobs chunk). Step effects every place may ask for by name in a step's `fx` list; no text, only pictures.
//   'shaft'     a tall soft column of light at a target, visible from far off (50 m and more). Target: step.beacon.shaft, else step.beacon.at.
//               step.beacon.shaftScale (default 1) widens it for a target very far away; step.beacon.shaftBoost (default 1) makes it brighter (under the sea, where the water washes it out).
//   (step.beacon.shaft may also be a list of targets: a second shaft over the barge door.)
//   'stairglow' a glowing staircase: step.beacon.stairs = [{x, y, z}, ...] (perch points, low to high), each lit in turn, over and over.
//   'lightpool' a bright pool of light on the ground at each of step.beacon.pools = [{x, z, r?}] (default: beacon.at): "look here".
//   'callring'  pale rings that spread from an actor each time it calls: a visible "sound", one per 2.5 s like the beacon's looped cue.
//               Actor: step.beacon.actor.who, else step.handoff.actor.who (a step actor or a cast member). Rings start on the first frame.
// Both are lit-friendly flat colours (basic material, transparent, depthWrite false), cast no shadow, and keep still under reduced motion (the shaft
// does not sway; a ring is drawn once, half spread).
// =============================================================================
import { registerStepFx } from './kindslive.js';
import { THREE } from './tools.js';
/** @typedef {import('../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../types/jobs.js').StepHandle} StepHandle */
import { RING_NEAR } from '../cuemarks.js';
import { callRings } from '../cuesigns.js';
import { CUE, cuesOn } from '../cues.js';
import { stillMotion } from '../reducedmotion.js';
import { jobCueKit } from './places/registry.js';

const COLOUR = 0xffe08a; // the job sparkle's own colour: everything that belongs to today's job is this
const free = (/** @type {import('three').Object3D & { geometry?: { dispose?: () => void }, material?: { dispose?: () => void } }} */ o) => { o.parent?.remove(o); o.geometry?.dispose?.(); o.material?.dispose?.(); };

function tube(/** @type {number} */ sides, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ h) { // an open cone-ish column standing on y = 0, wider at the foot
  const pos = [], idx = [];
  for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pos.push(c * r0, 0, s * r0, c * r1, h, s * r1); }
  for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; idx.push(i * 2, i * 2 + 1, j * 2 + 1, i * 2, j * 2 + 1, j * 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  return g;
}
function mesh(/** @type {import('three').BufferGeometry} */ geo, /** @type {number} */ opacity, color = COLOUR) {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.castShadow = false; m.receiveShadow = false;
  m.userData.noMerge = true; m.userData.noCast = true;
  return m;
}

export const SHAFT = Object.freeze({ height: 26, foot: 2.2, top: 1.4 });
// Fainter, and fading up close (the owner, 2026-11-29: at full strength beside the cat it was a wall of light, a cue card made of light).
// OPACITY: outer veil and core at rest (FAR: for a target very far off, scale > 1). Full strength from FADE.far metres off, FADE.nearLeft of it at FADE.near or closer.
export const SHAFT_OPACITY = Object.freeze({ outer: 0.14, core: 0.2, farOuter: 0.22, farCore: 0.3 });
export const SHAFT_FADE = Object.freeze({ near: 5, far: 22, nearLeft: 0.25 });
export function shaftFade(/** @type {number} */ d) {
  if (!Number.isFinite(d)) return 1;
  const u = Math.min(1, Math.max(0, (d - SHAFT_FADE.near) / (SHAFT_FADE.far - SHAFT_FADE.near)));
  return SHAFT_FADE.nearLeft + (1 - SHAFT_FADE.nearLeft) * u * u * (3 - 2 * u);
}
// -> { group, update(t, catPos?), dispose() }: also used by place code and tests directly.
// Options: reduced, groundY, scale (width), boost (brightness), height; cued (the cue marks stand in for this column, so it is never drawn: a job step
// passes its k.cue; default: the job marks are in); and for a slender beam seen from far away (the Woods' meeting light):
//   grad      stack the outer veil in this many bands, brightest at the foot and fading up (a beam, not a wall)
//   goneNear  metres from the target inside which it is gone, fading in to full by `goneNear * 2` (default: the usual fade, never gone)
//   distBoost extra brightness (a fraction, e.g. 1.2 = 2.2 times in all) that builds up between 30 and 90 m off, so a far beam still reads over the trees
export function buildShaft(/** @type {JobPoint} */ at, { reduced = false, groundY = 0, scale = 1, boost = 1, height = /** @type {number} */ (SHAFT.height), grad = 0, goneNear = 0, distBoost = 0, cued = !!jobCueKit() } = {}) {
  const group = new THREE.Group();
  group.name = 'job-shaft';
  group.userData.noMerge = true;
  const far = scale > 1 || grad > 0; // a shaft for something very far off is a little brighter
  const outerBase = Math.min(0.9, (far ? SHAFT_OPACITY.farOuter : SHAFT_OPACITY.outer) * boost), coreBase = far ? SHAFT_OPACITY.farCore : SHAFT_OPACITY.core;
  const r = (/** @type {number} */ u) => SHAFT.foot + (SHAFT.top - SHAFT.foot) * u;
  // the veil: one tube, or `grad` bands of it (each band's own base opacity: 1.6 at the foot down to 0.4 at the top, times outerBase)
  /** @type {{ m: ReturnType<typeof mesh>, k: number }[]} */ const bands = [];
  if (grad > 0) {
    for (let i = 0; i < grad; i++) {
      const u0 = i / grad, u1 = (i + 1) / grad;
      const m = mesh(tube(10, r(u0), r(u1), SHAFT.height / grad), outerBase);
      m.position.y = u0 * SHAFT.height;
      bands.push({ m, k: 1.6 - 1.2 * (i / Math.max(1, grad - 1)) });
      group.add(m);
    }
  } else {
    const m = mesh(tube(12, SHAFT.foot, SHAFT.top, SHAFT.height), outerBase);
    bands.push({ m, k: 1 });
    group.add(m);
  }
  const core = mesh(tube(10, SHAFT.foot * 0.45, SHAFT.top * 0.4, SHAFT.height), Math.min(1, coreBase * boost));
  group.add(core);
  group.position.set(at.x, (at.y ?? groundY), at.z);
  group.scale.set(scale, height / SHAFT.height, scale); // a short shaft for something close
  if (cued) group.traverse((o) => o.layers.disableAll()); // the cue language's Pillar is then the only column of light; without marks (?cues=0, or their chunk did not come) this one stands
  return {
    group,
    /** @param {JobPoint} [cat] */
    update(/** @type {number} */ t, cat) {
      const d = cat ? Math.hypot(cat.x - group.position.x, cat.z - group.position.z) : Infinity;
      let fade = cat ? shaftFade(d) : 1;
      if (goneNear > 0 && cat) { const u = Math.min(1, Math.max(0, (d - goneNear) / goneNear)); fade = u * u * (3 - 2 * u); } // gone inside goneNear, full from twice that
      const lift = distBoost > 0 && cat ? 1 + distBoost * Math.min(1, Math.max(0, (d - 30) / 60)) : 1;
      for (const b of bands) b.m.material.opacity = Math.min(0.9, outerBase * b.k * lift) * fade;
      core.material.opacity = Math.min(1, (coreBase + (reduced ? 0 : 0.03 * Math.sin(t * 1.7))) * boost * lift) * fade;
      for (const b of bands) b.m.visible = fade > 0.003;
      core.visible = fade > 0.003; // (the group's own `visible` is left to whoever hides the column)
      if (reduced) return;
      group.rotation.z = 0.012 * Math.sin(t * 0.8); group.rotation.x = 0.012 * Math.cos(t * 0.6);
    },
    dispose() { for (const b of bands) free(b.m); free(core); group.parent?.remove(group); },
  };
}

const RING_EVERY = 2.5, RING_LIFE = 1.3, RING_MAX = 3.2;
export function ringGeo(/** @type {number} */ r0, /** @type {number} */ r1, sides = 20) { // a flat annulus lying in x-z
  const pos = [], idx = [];
  for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pos.push(c * r0, 0, s * r0, c * r1, 0, s * r1); }
  for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; idx.push(i * 2, i * 2 + 1, j * 2 + 1, i * 2, j * 2 + 1, j * 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  return g;
}
// Rings spread from `follow()` (a point). -> { emit(), update(dt), dispose() }
export function buildRings(/** @type {import('three').Scene} */ scene, /** @type {() => JobPoint | null | undefined} */ follow, { reduced = false, every = RING_EVERY, lift = 0.5 } = {}) {
  const rings = [0, 1, 2].map(() => { const m = mesh(ringGeo(0.9, 1), 0, cuesOn() ? CUE.call : COLOUR); m.visible = false; scene.add(m); return { m, age: -1 }; });
  let since = every < 1e8 ? every : 0; // emit at once (an `every` of 1e9 means: only when told)
  if (cuesOn()) reduced = stillMotion(reduced); // (in the cue language these are Call rings)
  const place = (/** @type {typeof rings[number]} */ r, /** @type {number} */ u) => { const p = follow(); if (!p) return; r.m.position.set(p.x, (p.y ?? 0) + lift, p.z); r.m.scale.setScalar(0.3 + (RING_MAX - 0.3) * u); r.m.material.opacity = 0.5 * (1 - u); };
  const api = {
    emit() { const r = rings.find((x) => x.age < 0); if (!r) return; r.age = reduced ? RING_LIFE * 0.5 : 0; r.m.visible = true; place(r, r.age / RING_LIFE); },
    update(/** @type {number} */ dt) {
      since += dt;
      if (since >= every) { since = 0; api.emit(); }
      for (const r of rings) {
        if (r.age < 0) continue;
        if (!reduced) r.age += dt;
        else if (since > RING_LIFE) r.age = RING_LIFE; // still: shown half spread for a moment, then gone until the next
        if (r.age >= RING_LIFE) { r.age = -1; r.m.visible = false; continue; }
        place(r, r.age / RING_LIFE);
      }
    },
    dispose() { for (const r of rings) free(r.m); },
  };
  return api;
}

registerStepFx('shaft', {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) {
    const raw = step.beacon?.shaft ?? step.beacon?.at ?? step.where; // one target, or a list of them
    // it always rises from the ground (a target on a roof is seen by the column passing it, from below)
    const list = (Array.isArray(raw) ? raw : [raw]).map((/** @type {import('../types/jobs.js').ShaftAt} */ at) => {
      const s = buildShaft({ x: at.x, y: k.groundY ? k.groundY(at.x, at.z) : 0, z: at.z }, { reduced: k.reduced, scale: at.scale ?? step.beacon?.shaftScale ?? 1, height: at.height ?? SHAFT.height, boost: at.boost ?? step.beacon?.shaftBoost ?? 1, grad: at.grad ?? 0, goneNear: at.goneNear ?? 0, distBoost: at.distBoost ?? 0, cued: k.cue }); // (a target in a list may carry its own `scale`: a slim one beside the cat)
      k.scene.add(s.group);
      return s;
    });
    return { list, t: 0 };
  },
  update(f, /** @type {number} */ dt, /** @type {JobPoint} */ cat) { f.t += dt; for (const s of f.list) s.update(f.t, cat); },
  exit(f) { for (const s of f.list) s.dispose(); },
});

registerStepFx('callring', {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    const who = step.beacon?.actor?.who ?? step.handoff?.actor?.who;
    const fixed = step.beacon?.ringAt ?? null; // rings from a fixed point (a waiting kitten that has no actor any more)
    const f = { rings: /** @type {{ update(dt: number): void, dispose(): void, obj?: import('three').Object3D }} */ (/** @type {unknown} */ (null)), h, who, k };
    const far = k.cue && step.beacon?.actor?.act === 'look' ? step.where : null; // someone who only watches gets no rings away from the place to go
    const follow = () => { if (fixed) return fixed; const g = h.actors.get(/** @type {string} */ (who))?.group; return !g || g.visible === false || (far && Math.hypot(g.position.x - far.x, g.position.z - far.z) > RING_NEAR) ? null : g.position; };
    if (k.cue) { f.rings = callRings(follow, { reduced: k.reduced, job: true, soft: !!step.fx?.includes('river-hush') }); k.scene.add(/** @type {import('three').Object3D} */ (f.rings.obj)); } // the cue language's Call rings (src/cues.js)
    else f.rings = buildRings(k.scene, follow, { reduced: k.reduced });
    return f;
  },
  update(f, /** @type {number} */ dt) { f.rings.update(dt); },
  exit(f) { f.rings.dispose(); },
});

// ---- a glowing staircase -----------------------------------------------------------------------------------------
// -> { group, update(t), dispose() }. Each point has a glowing pad and a small rising spark; they light one after another, low to high, and start over.
export const STAIR = Object.freeze({ gap: 0.45, lit: 1.0, rest: 0.8 });
export function buildStairs(/** @type {JobPoint[]} */ points, { reduced = false } = {}) {
  const group = new THREE.Group();
  group.name = 'job-stairs';
  group.userData.noMerge = true;
  const pads = points.map((/** @type {JobPoint} */ p) => { // one mesh each: a glowing cone that rises from the perch
    const spark = mesh(tube(8, 0.75, 0.08, 1.4), 0.4, cuesOn() ? CUE.trail : COLOUR); // (?cues=1: "follow this" has one colour)
    spark.position.set(p.x, /** @type {number} */ (p.y) + 0.04, p.z);
    group.add(spark);
    return { spark };
  });
  const period = points.length * STAIR.gap + STAIR.lit + STAIR.rest;
  const set = (/** @type {number} */ i, /** @type {number} */ k) => { pads[i].spark.material.opacity = 0.25 + 0.6 * k; pads[i].spark.scale.y = 0.7 + 0.8 * k; };
  const api = {
    group,
    update(/** @type {number} */ t) {
      pads.forEach((/** @type {unknown} */ _, /** @type {number} */ i) => {
        if (reduced) { set(i, 0.6); return; }
        const u = (t % period) - i * STAIR.gap;
        set(i, u >= 0 && u < STAIR.lit ? Math.sin((u / STAIR.lit) * Math.PI) : 0);
      });
    },
    dispose() { for (const { spark } of pads) free(spark); group.parent?.remove(group); },
  };
  api.update(0);
  return api;
}
registerStepFx('stairglow', {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) {
    const s = buildStairs((step.beacon?.stairs ?? []).map((/** @type {JobPoint} */ p) => ({ x: p.x, y: p.y, z: p.z })), { reduced: k.reduced });
    k.scene.add(s.group);
    return { s, t: 0 };
  },
  update(f, /** @type {number} */ dt) { f.t += dt; f.s.update(f.t); },
  exit(f) { f.s.dispose(); },
});

// ---- a pool of light ---------------------------------------------------------------------------------------------------
export function buildPool(/** @type {JobPoint} */ at, { r = 1.3, reduced = false } = {}) {
  const m = mesh(ringGeo(0, r, 18), 0.4, cuesOn() ? CUE.call : COLOUR); // (?cues=1: a pale light, not the take-me gold)
  m.position.set(at.x, (at.y ?? 0) + 0.05, at.z);
  return { mesh: m, update(/** @type {number} */ t) { m.material.opacity = reduced ? 0.45 : 0.38 + 0.14 * Math.sin(t * 3); }, dispose() { free(m); } };
}
registerStepFx('lightpool', {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) {
    const spots = /** @type {(XZ & { r?: number })[]} */ (step.beacon?.pools ?? [step.beacon?.at ?? step.where]);
    const pools = spots.map((/** @type {XZ & { r?: number }} */ p) => { const q = buildPool({ x: p.x, y: k.groundY ? k.groundY(p.x, p.z) : 0, z: p.z }, { r: p.r ?? 1.3, reduced: k.reduced }); k.scene.add(q.mesh); return q; });
    return { pools, t: 0 };
  },
  update(f, /** @type {number} */ dt) { f.t += dt; for (const p of f.pools) p.update(f.t); },
  exit(f) { for (const p of f.pools) p.dispose(); },
});

// ---- strays keep clear ------------------------------------------------------------------------------------------------------
// 'clearzone': while the step runs, wandering strays are eased out of CLEAR.radius of the step's spots (where, beacon.at, each shaft, ringAt), so a
// stray cat never stands in the picture. No effect without strays (a walk with no stray list). Nothing changes when no job runs.
export const CLEAR = Object.freeze({ radius: 8, speed: 2.5 });
export function clearSpots(/** @type {JobStep} */ step) {
  const raw = step.beacon?.shaft;
  const list = [step.where, step.handoff?.at, step.beacon?.at, step.beacon?.ringAt, ...(Array.isArray(raw) ? raw : [raw])];
  return /** @type {XZ[]} */ (list).filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.z)).map((p) => ({ x: p.x, z: p.z }));
}
export function pushStrays(/** @type {(Roamer & { target?: unknown, state?: string, group?: { visible?: boolean } })[] | null | undefined} */ strays, /** @type {XZ[]} */ spots, /** @type {number} */ dt, /** @type {{ radius?: number, speed?: number }} */ { radius = CLEAR.radius, speed = CLEAR.speed } = {}) {
  for (const s of strays ?? []) {
    const g = s?.group?.position;
    if (!g || /** @type {NonNullable<typeof s.group>} */ (s.group).visible === false) continue;
    for (const p of spots) {
      const dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz);
      if (d >= radius) continue;
      const k = d < 1e-6 ? 1 : 1 / d;
      g.x += (d < 1e-6 ? 1 : dx * k) * speed * dt; g.z += (d < 1e-6 ? 0 : dz * k) * speed * dt;
      s.target = null; s.state = 'idle'; // it stops wandering back in
      break;
    }
  }
}
// keepClear(k, spots) -> { update(dt), exit() }: for a stretch of a step (the Moor's first, the Gorge's cave step), every wandering cat, strays and the clan's roamers (never a camp cat or a buddy),
// is eased out of CLEAR.radius of the spots, and put back where it stood on exit when she cannot see it (15 m off). A walk with no such cats: nothing happens.
/** @typedef {{ group?: { position: { x: number, z: number } }, camp?: boolean, buddy?: unknown, lead?: unknown }} Roamer */
/** @typedef {{ session?: { cat?: { position: { x: number, z: number } }, strayCats?: { strays?: Roamer[] }, clanCats?: { list?: Roamer[] } } }} KeepCtx */
/** @typedef {import('../types/jobs.js').XZ} XZ */
export const roamers = (/** @type {KeepCtx['session']} */ session) => [...(session?.strayCats?.strays ?? []), ...(session?.clanCats?.list ?? []).filter((c) => !c.camp && !c.buddy && !c.lead)];
export function keepClear(/** @type {KeepCtx} */ k, /** @type {{ x: number, z: number }[]} */ spots, /** @type {{ radius?: number, back?: number, speed?: number }} */ { radius = CLEAR.radius, back = 15, speed = CLEAR.speed } = {}) {
  /** @type {Map<Roamer, { x: number, z: number }>} */
  const origin = new Map();
  return {
    update(/** @type {number} */ dt) {
      const list = roamers(k.session);
      for (const c of list) {
        const g = c?.group?.position;
        if (g && !origin.has(c) && spots.some((p) => Math.hypot(g.x - p.x, g.z - p.z) < radius)) origin.set(c, { x: g.x, z: g.z });
      }
      pushStrays(list, spots, dt, { radius, speed });
    },
    exit() {
      const me = k.session?.cat?.position;
      for (const [c, o] of origin) {
        const g = c?.group?.position;
        if (g && me && Math.hypot(g.x - me.x, g.z - me.z) >= back) { g.x = o.x; g.z = o.z; }
      }
      origin.clear();
    },
  };
}
registerStepFx('clearzone', {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) { return keepClear(k, clearSpots(step)); }, // strays and the clan's roamers; put back afterwards, out of her sight
  update(f, /** @type {number} */ dt) { f.update(dt); },
  exit(f) { f.exit(); },
});
