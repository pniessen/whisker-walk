// =============================================================================
// GREECE / SILVERLEAF (slice 2: life). THE DRAWING of the hill's ambient animals (no people): five goats on the grove's terraces, the live owl on the stone bowl at the maze's centre, a gull at each end of
// the quay and one tortoise among the fallen drums. Where each IS comes from silverleaflifemove.js alone (the places are greecelifeplan.js), a pure function of the life's one clock T and the cat's spot;
// under reduced motion T stays at STILL_T, so everything holds still. They notice the cat within a radius and turn a head to her; nothing chases, flees or is solid, and nothing is hunted or fed. The cicadas'
// spot plays an EXISTING sound only (audio.trill, soft), while she stands near it. Part of the lazy stage (silverleafstageb.js); nothing here runs at start-up. No random number, no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { paint, place } from './hollowkit.js';
import * as L from './greecelifeplan.js';
import * as M from './silverleaflifemove.js';
import { greeceY } from './silverleafheight.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.SphereGeometry(r, 6, 4), x, y, z, o), hex, 0);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.ConeGeometry(r, h, 5), x, y, z, o), hex, 0);
const leg = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ len, /** @type {number} */ hex) => paint(place(new THREE.CylinderGeometry(0.03, 0.025, len, 4), x, len / 2, z), hex, 0);

const CREAM = 0xe9e0cc, TAN = 0xb59a72, BROWN = 0x6b4a2e, DARK = 0x1c1410, WHITE = 0xf4f1ea, GREY = 0x9a9a9e, ORANGE = 0xe0902a, OWL = 0xa88f6a, SHELL = 0x7a8a4a;
/** The cicadas' soft sound: audio.trill only (an existing sound); its volume and pitch. */
const CICADA = Object.freeze({ sound: 'trill', volume: 0.12, pitch: 1.5 });
const PERIOD = 9;
const OWL_PERCH = 0.5; // the stone bowl's lip, over the floor

/** A goat, facing +z: a cream body on four thin legs, small horns and a beard; the head is its own piece (it lifts and turns). */
const goatBody = () => merged([ball(0.3, 0, 0.62, 0, CREAM, { sz: 1.7, sy: 0.85 }), leg(-0.14, 0.34, 0.42, TAN), leg(0.14, 0.34, 0.42, TAN), leg(-0.14, -0.34, 0.42, TAN), leg(0.14, -0.34, 0.42, TAN), cone(0.05, 0.14, 0, 0.78, -0.55, CREAM, { pitch: -Math.PI / 2 })]);
const goatHead = () => merged([ball(0.13, 0, 0, 0.08, CREAM, { sz: 1.3 }), ball(0.05, 0, -0.05, 0.22, TAN), ball(0.02, -0.07, 0.04, 0.16, DARK), ball(0.02, 0.07, 0.04, 0.16, DARK), cone(0.03, 0.14, -0.06, 0.15, 0.03, BROWN, { roll: 0.3 }), cone(0.03, 0.14, 0.06, 0.15, 0.03, BROWN, { roll: -0.3 }), cone(0.035, 0.1, 0, -0.14, 0.1, WHITE, { roll: Math.PI })]);
/** The live owl, facing +z: a round brown body, a pale face, two ear tufts; the wings are their own piece. */
const owlBody = () => merged([ball(0.15, 0, 0.17, 0, OWL, { sy: 1.2 }), ball(0.12, 0, 0.38, 0.03, OWL), ball(0.07, 0, 0.38, 0.1, CREAM, { sx: 1.6 }), ball(0.025, -0.05, 0.4, 0.15, 0xe0b030), ball(0.025, 0.05, 0.4, 0.15, 0xe0b030), cone(0.03, 0.07, 0, 0.37, 0.17, ORANGE, { pitch: Math.PI / 2 }), cone(0.035, 0.08, -0.07, 0.5, 0.03, OWL), cone(0.035, 0.08, 0.07, 0.5, 0.03, OWL)]);
const owlWings = () => merged([paint(place(new THREE.BoxGeometry(0.62, 0.02, 0.2), 0, 0.2, -0.05), OWL, 0)]);
/** A gull, facing +z: white and grey; the head is its own piece (it lifts and turns). */
const gullBody = () => merged([ball(0.14, 0, 0.2, 0, WHITE, { sy: 0.8, sz: 1.6 }), ball(0.12, 0, 0.24, -0.04, GREY, { sy: 0.4, sz: 1.5, sx: 1.2 }), cone(0.05, 0.14, 0, 0.18, -0.3, WHITE, { pitch: -Math.PI / 2 }), leg(-0.05, 0, 0.2, ORANGE), leg(0.05, 0, 0.2, ORANGE)]);
const gullHead = () => merged([ball(0.08, 0, 0, 0.04, WHITE), cone(0.03, 0.12, 0, -0.01, 0.14, 0xe8c040, { pitch: Math.PI / 2 }), ball(0.015, -0.04, 0.02, 0.09, DARK), ball(0.015, 0.04, 0.02, 0.09, DARK)]);
/** A tortoise, facing +z: a domed shell on four stubs; the head is its own piece (it looks round, slowly). */
const tortoiseBody = () => merged([ball(0.28, 0, 0.14, 0, SHELL, { sy: 0.55, sz: 1.2 }), ball(0.2, 0, 0.18, 0, 0x8a9a56, { sy: 0.4 }), ball(0.06, -0.17, 0.04, 0.17, 0xb5a77a), ball(0.06, 0.17, 0.04, 0.17, 0xb5a77a), ball(0.06, -0.17, 0.04, -0.17, 0xb5a77a), ball(0.06, 0.17, 0.04, -0.17, 0xb5a77a)]);
const tortoiseHead = () => merged([ball(0.065, 0, 0, 0.04, 0xb5a77a), ball(0.012, -0.03, 0.02, 0.09, DARK), ball(0.012, 0.03, 0.02, 0.09, DARK)]);

export function createSilverleafLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number, pitch?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const group = new THREE.Group();
  group.name = 'silverleaf:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });

  const goatN = bare ? L.GOATS.length - 1 : L.GOATS.length;
  const geos = [goatBody(), goatHead(), owlBody(), owlWings(), gullBody(), gullHead(), tortoiseBody(), tortoiseHead()];
  const [gGoat, gGoatHead, gOwl, gWings, gGull, gGullHead, gTort, gTortHead] = geos;
  const mesh = (/** @type {THREE.BufferGeometry} */ g, /** @type {string} */ name, /** @type {THREE.Object3D} */ parent) => { const m = mark(new THREE.Mesh(g, mat)); m.name = name; parent.add(m); return m; };
  const body = (/** @type {string} */ name, /** @type {THREE.BufferGeometry} */ g, /** @type {THREE.BufferGeometry} */ h, /** @type {[number, number, number]} */ at) => {
    const o = mark(new THREE.Group()); o.name = name; mesh(g, `${name}:body`, o); const head = mesh(h, `${name}:head`, o); head.position.set(...at); group.add(o); return { o, head };
  };
  const goats = L.GOATS.slice(0, goatN).map((_, i) => body(`silverleaf:goat:${i}`, gGoat, gGoatHead, [0, 0.88, 0.56]));
  const owl = mark(new THREE.Group());
  owl.name = 'silverleaf:owl';
  mesh(gOwl, 'silverleaf:owl:body', owl);
  const wings = mesh(gWings, 'silverleaf:owl:wings', owl);
  group.add(owl);
  const gulls = L.GULLS.map((_, i) => body(`silverleaf:gull:${i}`, gGull, gGullHead, [0, 0.34, 0.22]));
  const tortoise = body('silverleaf:tortoise', gTort, gTortHead, [0, 0.14, 0.34]);

  const pose = { x: 0, z: 0, yaw: 0 };
  const noticed = { goat: 0, owl: 0, gull: 0, tortoise: 0 };
  /** @type {number[]} */ const beat = L.SOUND_SPOTS.map(() => -1);
  let T = M.STILL_T, S = 0, disposed = false, frames = 0;
  /** Yaw: its own way along the route, turned toward the cat by how much it has noticed her. */
  const facing = (/** @type {number} */ own, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ w, /** @type {{ x: number, z: number } | undefined} */ cat) => (cat && w > 0 ? M.turnToward(own, Math.atan2(cat.x - x, cat.z - z), w) : own);

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    const step = Math.min(dt, 0.1);
    S += step;
    if (!still) T += step;
    frames++;
    // ---- the goats: stroll their short terrace routes, slow, stopping at each end; lift the head and turn to the cat when she comes near ----
    let goatW = 0;
    goats.forEach((q, i) => {
      M.goatPose(i, T, pose);
      const w = M.notice(pose.x, pose.z, cat, M.NOTICE.goat);
      goatW = Math.max(goatW, w);
      q.o.position.set(pose.x, greeceY(pose.x, pose.z), pose.z);
      q.o.rotation.y = facing(pose.yaw, pose.x, pose.z, w * 0.7, cat);
      q.head.rotation.x = 0.35 - w * 0.5 + (still ? 0 : Math.sin(T * 0.8 + i * 2) * 0.08); // head down grazing, up to look at her
    });
    noticed.goat = goatW;
    // ---- the live owl: sits on the stone bowl, turns its face to her, and makes a short hop in place when she is close ----
    const ow = noticed.owl = M.notice(L.OWL.x, L.OWL.z, cat, M.NOTICE.owl), lift = still ? 0 : M.owlLift(T, cat);
    owl.position.set(L.OWL.x, greeceY(L.OWL.x, L.OWL.z) + OWL_PERCH + lift, L.OWL.z);
    owl.rotation.y = facing(Math.PI, L.OWL.x, L.OWL.z, ow, cat);
    wings.rotation.z = lift > 0 ? Math.sin(T * 22) * 0.5 : 0;
    // ---- the gulls: stand at the quay's ends; the head turns to her, never fed, never startled ----
    let gullW = 0;
    gulls.forEach((q, i) => {
      const at = L.GULLS[i], w = M.notice(at.x, at.z, cat, M.NOTICE.gull);
      gullW = Math.max(gullW, w);
      q.o.position.set(at.x, greeceY(at.x, at.z), at.z);
      q.o.rotation.y = facing(i ? -1 : 1, at.x, at.z, w, cat);
      q.head.rotation.x = 0.2 - w * 0.3 + (still ? 0 : Math.max(0, Math.sin(T * 0.9 + i * 3)) * 0.2);
    });
    noticed.gull = gullW;
    // ---- the tortoise: stays on its spot, its head turning slowly to look at her ----
    const tw = noticed.tortoise = M.notice(L.TORTOISE.x, L.TORTOISE.z, cat, M.NOTICE.tortoise);
    tortoise.o.position.set(L.TORTOISE.x, greeceY(L.TORTOISE.x, L.TORTOISE.z), L.TORTOISE.z);
    tortoise.o.rotation.y = facing(2.4, L.TORTOISE.x, L.TORTOISE.z, tw * 0.6, cat);
    // ---- the cicadas: while she stands near their spot, a soft trill now and then (an existing sound only) ----
    L.SOUND_SPOTS.forEach((spot, i) => {
      const k = Math.floor(S / PERIOD + i * 0.37), near = !!cat && Math.hypot(cat.x - spot.x, cat.z - spot.z) < 10;
      if (k === beat[i]) return;
      beat[i] = k;
      if (near) audio?.[CICADA.sound]?.(CICADA.volume, CICADA.pitch);
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it): how strongly each kind has noticed the cat, and the frame count. */
    state: () => ({ frames, noticed: { ...noticed }, owl: { x: owl.position.x, y: owl.position.y, z: owl.position.z } }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of geos) g.dispose();
      mat.dispose();
    },
  };
}
