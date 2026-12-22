// =============================================================================
// CLOCKBEND (slice 2: life). THE DRAWING of the town's ambient animals: Tuppence the ginger tabby at the bus stop, five ravens on the keep lawn, a pair of swans and two ducks by the pond, and a duck and a
// hedgehog waiting at the stop. Where each one is comes from clockbendlifeplan.js alone: a slow there-and-back stroll along its short route, a pure function of the life's one clock T (under reduced motion T
// stays at STILL_T, so everything holds still). Each turns to look at the cat within NOTICE metres and gives a small hop (Tuppence lifts her tail); nothing chases, nothing is solid, nothing is hurt.
// The plan's sound spots ring an EXISTING sound while the cat is near one (no new sound files). Part of the lazy stage (clockbendstageb.js); nothing here runs at start-up. No random number, no clock.
// =============================================================================

import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as L from './clockbendlifeplan.js'; import { createTerraceSmoke } from './clockbendsmoke.js'; import { tickCrowns } from './clockbendtrees.js'; import { tickCorners } from './clockbendcorners.js'; import { tickWind } from './clockbendwind.js'; import { tickFirst } from './clockbendfirst.js'; import { tickUndergrowth } from './clockbendundergrowth.js'; import { createClockbendBirds } from './clockbendbirds.js';

export const STILL_T = 0;
/** How close the cat must be (metres) before an animal turns to look, and how fast each strolls (m/s). */
export const NOTICE = Object.freeze({ cat: 6, raven: 5, swan: 7, duck: 5, passenger: 4 });
export const SPEED = Object.freeze({ cat: 0.3, raven: 0.25, swan: 0.2, duck: 0.25 });
const PERIOD = 11; // seconds between a sound spot's sounds while the cat is near it
const SOUND_REACH = 10;
/** The sound each spot kind makes: an existing audio.js sound and its volume (and pitch where it has one). */
export const SOUND_OF = Object.freeze(/** @type {Record<string, readonly [string, number, number?]>} */ ({ river: ['trill', 0.25, 0.7], landing: ['creak', 0.3], pond: ['peep', 0.4], keep: ['trill', 0.3, 0.45], court: ['tick', 0.3] }));

const smooth = (/** @type {number} */ k) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** 0..1: how much an animal at (x, z) has noticed the cat (1 when close, fading to 0 at `reach`). */
export const notice = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number } | null | undefined} */ cat, /** @type {number} */ reach) => (cat ? smooth((reach - Math.hypot(cat.x - x, cat.z - z)) / (reach * 0.5)) : 0);

/** A there-and-back stroll along `route` (the plan's first polyline) at `speed`, pausing at each end; `which` offsets the start so the flock is not in step. Fills out { x, z, yaw }. */
export function routePose(/** @type {readonly (readonly { x: number, z: number }[])[]} */ route, /** @type {number} */ speed, /** @type {number} */ T, /** @type {number} */ which, /** @type {{ x: number, z: number, yaw: number }} */ out) {
  const pts = route[0], segs = [];
  let len = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); segs.push(d); len += d; }
  const hold = 4; // seconds standing at each end
  const walk = len / speed, cycle = 2 * (walk + hold);
  const t = (((T + which * 5.3) % cycle) + cycle) % cycle;
  const back = t >= walk + hold, local = back ? t - walk - hold : t;
  const u = smooth(Math.min(1, local / walk)), d = (back ? 1 - u : u) * len;
  let run = d, i = 0;
  while (i < segs.length - 1 && run > segs[i]) { run -= segs[i]; i++; }
  const a = pts[i], b = pts[i + 1] ?? pts[i], f = segs[i] > 0 ? Math.min(1, run / segs[i]) : 0;
  out.x = a.x + (b.x - a.x) * f; out.z = a.z + (b.z - a.z) * f;
  const dx = (back ? -1 : 1) * (b.x - a.x), dz = (back ? -1 : 1) * (b.z - a.z);
  out.yaw = dx || dz ? Math.atan2(dx, dz) : 0;
  return out;
}
/** Turns `own` toward `want` by the fraction `w` along the short way round. */
export const turnToward = (/** @type {number} */ own, /** @type {number} */ want, /** @type {number} */ w) => { let d = (want - own) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return own + d * w; };

/** The sound spots within `reach` metres of the cat, as { kind, weight } in plan order. */
export function soundsNear(/** @type {{ x: number, z: number } | null | undefined} */ cat, reach = SOUND_REACH) {
  if (!cat) return [];
  return L.SOUND_SPOTS.map((s) => ({ kind: s.kind, weight: smooth((reach - Math.hypot(cat.x - s.x, cat.z - s.z)) / (reach * 0.5)) })).filter((s) => s.weight > 0);
}

// ---- the drawings: a few soft shapes each, built once per kind ----
/** @template {THREE.Object3D} T @param {T} o @returns {T} */
const mark = (o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
/** @type {Map<number, THREE.Material>} */ const mats = new Map();
const matOf = (/** @type {number} */ hex) => { let m = mats.get(hex); if (!m) { m = litMaterial(hex, { roughness: 0.9 }); mats.set(hex, m); } return m; };
const geos = /** @type {THREE.BufferGeometry[]} */ ([]);
const part = (/** @type {THREE.Group} */ g, /** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {[number, number, number]} */ s = [1, 1, 1], /** @type {[number, number, number]} */ r = [0, 0, 0]) => {
  geos.push(geo);
  const m = mark(new THREE.Mesh(geo, matOf(hex)));
  m.position.set(x, y, z); m.scale.set(...s); m.rotation.set(...r);
  g.add(m);
  return m;
};
const ball = (/** @type {number} */ r) => new THREE.SphereGeometry(r, 8, 6);
const cone = (/** @type {number} */ r, /** @type {number} */ h) => new THREE.ConeGeometry(r, h, 5);
const PI2 = Math.PI / 2;

/** @typedef {{ root: THREE.Group, head: THREE.Group, tail: THREE.Object3D | null, kind: string }} Figure */
/** Every figure faces +z, with a `head` pivot at the neck (turned toward the cat) and, for Tuppence, a `tail`. */
function figure(/** @type {string} */ kind) {
  const root = mark(new THREE.Group()), head = mark(new THREE.Group());
  const g = /** @type {THREE.Group} */ (mark(new THREE.Group()));
  root.add(g); root.add(head);
  /** @type {THREE.Object3D | null} */ let tail = null;
  if (kind === 'cat') { // ginger tabby, one white back sock
    part(g, ball(0.15), 0xd9822b, 0, 0.2, 0, [0.9, 0.85, 1.7]);
    part(g, ball(0.05), 0xf4efe6, 0.07, 0.04, -0.2, [1, 0.8, 1.3]);
    head.position.set(0, 0.34, 0.26);
    part(head, ball(0.1), 0xe08c34, 0, 0, 0);
    part(head, cone(0.04, 0.09), 0xc9731f, -0.06, 0.1, 0); part(head, cone(0.04, 0.09), 0xc9731f, 0.06, 0.1, 0);
    part(head, ball(0.02), 0x2a1c14, -0.04, 0.02, 0.09); part(head, ball(0.02), 0x2a1c14, 0.04, 0.02, 0.09);
    tail = part(g, new THREE.CylinderGeometry(0.025, 0.035, 0.34, 5), 0xc9731f, 0, 0.3, -0.3, [1, 1, 1], [0.9, 0, 0]);
    part(g, ball(0.03), 0xb7432a, 0, 0.3, 0.22, [1.6, 0.4, 0.5]); // the collar and its ticket
  } else if (kind === 'raven') {
    part(g, ball(0.1), 0x1b1d24, 0, 0.16, 0, [0.9, 0.9, 1.5]);
    part(g, cone(0.06, 0.2), 0x14161c, 0, 0.14, -0.2, [1, 0.3, 1], [-PI2, 0, 0]);
    head.position.set(0, 0.27, 0.12);
    part(head, ball(0.06), 0x1b1d24, 0, 0, 0);
    part(head, cone(0.025, 0.1), 0x0e0f13, 0, -0.01, 0.09, [1, 1, 1], [PI2, 0, 0]);
  } else if (kind === 'swan') {
    part(g, ball(0.2), 0xf4f4f0, 0, 0.22, 0, [0.9, 0.7, 1.6]);
    part(g, new THREE.CylinderGeometry(0.04, 0.06, 0.4, 6), 0xf4f4f0, 0, 0.5, 0.26, [1, 1, 1], [-0.3, 0, 0]);
    head.position.set(0, 0.7, 0.34);
    part(head, ball(0.06), 0xf4f4f0, 0, 0, 0);
    part(head, cone(0.025, 0.1), 0xe58a2a, 0, -0.01, 0.09, [1, 1, 1], [PI2, 0, 0]);
  } else if (kind === 'duck') {
    part(g, ball(0.1), 0x8a6a46, 0, 0.12, 0, [0.9, 0.8, 1.4]);
    head.position.set(0, 0.22, 0.12);
    part(head, ball(0.055), 0x2f6b4f, 0, 0, 0);
    part(head, cone(0.025, 0.08), 0xe8c030, 0, -0.01, 0.07, [1.4, 1, 1], [PI2, 0, 0]);
  } else { // hedgehog
    part(g, ball(0.14), 0x6b4a2e, 0, 0.13, -0.02, [1, 0.8, 1.2]);
    for (let i = 0; i < 8; i++) part(g, cone(0.03, 0.09), 0x4a321e, Math.sin(i * 2.4) * 0.1, 0.22, -0.06 - (i % 4) * 0.04, [1, 1, 1], [-0.3 + (i % 3) * 0.2, 0, Math.sin(i * 2.4) * 0.5]);
    head.position.set(0, 0.1, 0.15);
    part(head, ball(0.06), 0xd9c2a0, 0, 0, 0.02, [1, 0.9, 1.1]);
    part(head, ball(0.015), 0x1c1410, 0, 0, 0.09);
  }
  return /** @type {Figure} */ ({ root, head, tail, kind });
}

/** @type {Record<string, number>} */ const SCALE = { cat: 1.15, raven: 1.2, swan: 1.1, duck: 1.2, hedgehog: 1.2 };

export function createClockbendLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number, pitch?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const group = new THREE.Group();
  group.name = 'clockbend:life';
  scene.add(group);
  const birds = createClockbendBirds({ scene, reducedMotion: still, tier: ctx.tier }); const smoke = createTerraceSmoke(group, { reducedMotion: still, tier: ctx.tier }); // the pond's two swans and a raven (clockbendbirds.js); the terrace's thin chimney smoke (clockbendsmoke.js)
  /** One animal: its figure, where it strolls and how far away it notices the cat. */
  const cast = [
    { name: 'tuppence', kind: 'cat', route: L.TUPPENCE.route, speed: SPEED.cat, reach: NOTICE.cat },
    ...L.RAVENS.map((r, i) => ({ name: 'raven' + i, kind: 'raven', route: r.route, speed: SPEED.raven, reach: NOTICE.raven })),
    ...L.SWANS.map((r, i) => ({ name: 'swan' + i, kind: 'swan', route: r.route, speed: SPEED.swan, reach: NOTICE.swan })),
    ...L.DUCKS.map((r, i) => ({ name: 'duck' + i, kind: 'duck', route: r.route, speed: SPEED.duck, reach: NOTICE.duck })),
    { name: 'passenger-duck', kind: 'duck', route: [[L.PASSENGERS[0], L.PASSENGERS[0]]], speed: 0.1, reach: NOTICE.passenger },
    { name: 'passenger-hedgehog', kind: 'hedgehog', route: [[L.PASSENGERS[1], L.PASSENGERS[1]]], speed: 0.1, reach: NOTICE.passenger },
  ].map((c, i) => {
    const f = figure(c.kind);
    f.root.name = 'clockbend:' + c.name;
    f.root.scale.setScalar(SCALE[c.kind]);
    group.add(f.root); f.root.visible = !birds.replaces.has(c.name); // (a plain figure steps aside only where the kit's bird is drawn: LOW has two of the three, LITE none)
    return { ...c, f, i, noticed: 0, pose: { x: 0, z: 0, yaw: 0 } };
  });

  /** @type {number[]} */ const beat = L.SOUND_SPOTS.map(() => -1);
  let T = STILL_T, S = 0, frames = 0, disposed = false;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    const step = Math.min(dt, 0.1);
    S += step;
    if (!still) T += step;
    frames++; smoke?.update(T); tickCrowns(T, cat); tickCorners(T, cat); tickWind(T, cat, still); tickFirst(T, cat); tickUndergrowth(T, cat); birds.update(S, cat);
    for (const c of cast) {
      routePose(c.route, c.speed, T, c.i, c.pose);
      const w = c.noticed = notice(c.pose.x, c.pose.z, cat, c.reach);
      const { f, pose } = c;
      const yaw = cat && w > 0 ? turnToward(pose.yaw, Math.atan2(cat.x - pose.x, cat.z - pose.z), w) : pose.yaw;
      const hop = still ? 0 : Math.abs(Math.sin(T * 7 + c.i)) * 0.05 * w; // a small glad hop when the cat is near
      f.root.position.set(pose.x, hop, pose.z);
      f.root.rotation.y = yaw;
      f.head.rotation.x = still ? 0 : -0.25 * w + Math.sin(T * 0.8 + c.i * 2) * 0.05; // a look up toward the cat
      if (f.tail) f.tail.rotation.set(0.9 - 0.8 * w, 0, still ? 0 : Math.sin(T * 2) * 0.15 * w); // Tuppence's tail goes up when she sees the cat
    }
    L.SOUND_SPOTS.forEach((spot, i) => {
      const k = Math.floor(S / PERIOD + i * 0.37), near = !!cat && Math.hypot(cat.x - spot.x, cat.z - spot.z) < SOUND_REACH;
      if (k === beat[i]) return;
      beat[i] = k;
      const pick = SOUND_OF[spot.kind];
      if (near && pick) audio?.[pick[0]]?.(pick[1], pick[2]);
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it): each animal's place and how much it has noticed the cat, and the frame count. */
    state: () => ({ frames, animals: cast.map((c) => ({ name: c.name, x: c.f.root.position.x, z: c.f.root.position.z, yaw: c.f.root.rotation.y, noticed: c.noticed })) }),
    dispose() {
      if (disposed) return;
      disposed = true; smoke?.dispose(); birds.dispose();
      scene.remove(group);
      for (const g of geos.splice(0)) g.dispose();
      for (const m of mats.values()) m.dispose();
      mats.clear();
    },
  };
}
