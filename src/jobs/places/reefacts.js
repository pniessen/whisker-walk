// =============================================================================
// PLACE JOBS, THE REEF: ACTORS, STEP EFFECTS AND FINISH SCENES (task 21). Lazy jobs chunk only. registerReefActs() is called once, from reef.js.
// No new static geometry: the cast is the Reef's own creatures. Sela is ADOPTED (the adopt contract of actors.js: reefcritters.js honours userData.jobHeld), the hatchling is a
// small clone of Sela's model (shared geometry, one more draw per part), the divers and the octopus are soups the Reef redraws every frame, so they are reached through the
// few hooks the Reef's story life puts up (scene.userData.reefJob, see world/reefstorylife.js): nothing here imports from src/world/. The glowing school is a small job mesh
// (one draw, about 300 triangles). No text: every effect is a picture.
// =============================================================================
import { registerActor, registerStepFx } from '../kindslive.js';
import { registerEnding } from '../shared.js';
import { stayWith } from '../stay.js';
import { pillar } from '../../cuesigns.js';
import { createAdoptActor } from '../actors.js';
import { buildItemMesh } from '../itemmeshes.js';
import { buildPool } from '../fx.js';
import { THREE } from '../tools.js';
import { bake, prismTris, glowMesh, freeProp } from './docksprops.js';
import { DEN, MOUTH, CAMERA_AT, HATCH_SCALE, HATCH_LIFT, HATCH_HOME, SELA_HOME, SELA_LIFT, SCHOOL_LIFT, LANTERNS, LANTERN_MID, DIVER_PIN, OFFSHORE, LURE_ROUTE, DIVER_FROM, TRAIL_FROM } from './reefdata.js';
/** @typedef {import('../../types/jobs.js').XZ} XZ */
/** @typedef {import('../../types/jobs.js').PlaceActorOpts} PlaceOpts */
/** @typedef {import('../../types/jobs.js').WalkTarget} WalkTarget */
/** @typedef {import('../../types/jobs.js').JobKit} JobKit */
/** @typedef {import('../../types/jobs.js').JobNode} JobNode */
/** @typedef {import('../../types/jobs.js').JobActorCtx} JobActorCtx */
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../../types/jobs.js').JobStep} JobStep */
/** @typedef {import('../../types/jobs.js').StepHandle} StepHandle */
/** @typedef {import('../../types/jobs.js').EndingCtx} EndingCtx */

// offsets inside an actor's own group (the camera's flash and the ink cloud in front of the octopus, a clone's origin), not heights in the world
const LOCAL_ORIGIN = /** @type {[number, number, number]} */ ([0, 0, 0]);
const LOCAL_FLASH = /** @type {[number, number, number]} */ ([0, 0.2, 0.25]);
const LOCAL_ARM_Y = 0;
/** @type {[number, number, number]} */ const LOCAL_AURA = [0, 0.2, 0];
const LOCAL_TOWER = /** @type {[number, number, number]} */ ([0, 1.8, 0.3]);
/** @type {[number, number, number]} */ const LOCAL_INK = [0, 0.1, 0.4];
const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));
const dist2 = (/** @type {XZ} */ a, /** @type {XZ} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const yawFace = (/** @type {XZ} */ from, /** @type {XZ} */ to) => Math.atan2(to.x - from.x, to.z - from.z) + Math.PI; // the adopted objects face -z
const hooksOf = (/** @type {JobKit} */ k) => k?.scene?.userData?.reefJob ?? null;
const gy = (/** @type {import('../../types/jobs.js').Grounded} */ k, /** @type {number} */ x, /** @type {number} */ z) => (k?.groundY ? k.groundY(x, z) : 0);
const findGroup = (/** @type {import('three').Scene} */ scene, /** @type {string} */ name) => { let g = /** @type {import('three').Object3D | null} */ (null); scene?.traverse?.((/** @type {JobNode} */ o) => { if (!g && o.isGroup && o.name === name) g = o; }); return /** @type {import('three').Object3D | null} */ (g); };

// An octahedron's corners and eight faces; gem is its triangles at radius r (the cue marks' pointed lantern column).
const OCT_V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const OCT_F = [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]];
const gem = (/** @type {number} */ r) => OCT_F.map((f) => f.map((i) => OCT_V[i].map((x) => x * r)));

// A soft round blob's triangles (an octahedron split once: 32 triangles), radius r: a flash, an ink cloud, a glint.
function blob(/** @type {number} */ r) {
  const mid = (/** @type {number[]} */ a, /** @type {number[]} */ b2) => { const m = [(a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2, (a[2] + b2[2]) / 2]; const l = Math.hypot(...m); return m.map((x) => x / l); };
  const out = [];
  for (const f of OCT_F) {
    const [a, b2, c] = f.map((i) => OCT_V[i]);
    const ab = mid(a, b2), bc = mid(b2, c), ca = mid(c, a);
    out.push([a, ab, ca], [ab, b2, bc], [ca, bc, c], [ab, bc, ca]);
  }
  return out.map((t) => t.map((p) => p.map((x) => x * r)));
}

// The Reef's models face +z, the adopt contract's objects face -z: this view of an object turns its yaw by `offset` both ways, so the adopt wrapper (which writes yaw as if the
// object faced -z) turns Sela the right way round. Position, visibility and userData are the object's own.
function facingProxy(/** @type {import('three').Object3D} */ real, /** @type {number} */ offset) {
  const rot = {
    get x() { return real.rotation.x; }, set x(v) { real.rotation.x = v; },
    get y() { return real.rotation.y + offset; }, set y(v) { real.rotation.y = v - offset; },
    get z() { return real.rotation.z; }, set z(v) { real.rotation.z = v; },
    set(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) { real.rotation.set(x, y - offset, z); },
  };
  return { position: real.position, rotation: rot, get visible() { return real.visible; }, set visible(v) { real.visible = v; }, get userData() { return real.userData; }, real };
}

// An adopted swimmer: adopt.js's walking and turning, plus a height over the seabed (every walkTo target gets the ground there plus `lift`), an optional loop of points she
// swims round until told to stand, and a per-frame `tick` for her flippers. `act('stand')` ends the loop.
function swimmer(/** @type {JobActorCtx} */ actorCtx, /** @type {JobKit} */ k, /** @type {import('three').Object3D} */ obj, /** @type {{ at: import('../../types/jobs.js').XZ, yaw?: number, lift?: number, loop?: { x: number, z: number }[] | null, speed?: number, tick?: ((dt: number, t: number, moving: boolean) => void) | null, onDispose?: (() => void) | null }} */ { at, yaw, lift, loop = /** @type {{ x: number, z: number }[] | null} */ (null), speed = 1.3, tick = /** @type {((dt: number, t: number, moving: boolean) => void) | null} */ (null), onDispose = /** @type {(() => void) | null} */ (null) }) {
  const inner = createAdoptActor(actorCtx, { find: () => obj }, k);
  if (!inner) return null;
  const high = (/** @type {JobPoint} */ p) => ({ x: p.x, y: gy(k, p.x, p.z) + /** @type {number} */ (lift), z: p.z });
  if (at) { const p = high(at); obj.position.set(p.x, p.y, p.z); }
  if (yaw !== undefined) obj.rotation.y = yaw;
  let path = loop && loop.length ? { pts: loop, i: 0, started: false } : null;
  let t = 0;
  const actor = {
    group: obj, adopted: true, voice: 'call',
    lookAt: (/** @type {JobPoint} */ p) => inner.lookAt(p),
    faceTo: (/** @type {JobPoint} */ p) => inner.faceTo(p),
    walkTo(/** @type {WalkTarget} */ p, s = 1.2) { path = null; inner.walkTo(high(p), s); },
    sit() { path = null; inner.sit(); },
    call() { inner.call(); },
    act(/** @type {string} */ a) { if (a === 'stand' || a === 'sit') { path = null; inner.sit(); } else inner.act(a); },
    update(/** @type {number} */ dt) {
      t += dt;
      if (path) {
        const target = path.pts[path.i];
        if (!path.started || Math.hypot(obj.position.x - target.x, obj.position.z - target.z) < 0.35) {
          if (path.started) path.i = (path.i + 1) % path.pts.length;
          path.started = true;
          inner.walkTo(high(path.pts[path.i]), speed);
        }
      }
      inner.update(dt);
      tick?.(dt, t, !!path || !!/** @type {{ moving?: boolean }} */ (/** @type {unknown} */ (inner)).moving);
    },
    dispose() { inner.dispose(); onDispose?.(); },
  };
  return actor;
}

// ---- Sela, adopted ---------------------------------------------------------------------------------------------------------
// opts: { at, yaw, loop: [points] (she swims round them, fast, until 'stand'), speed }. The Reef's own loop is paused while she is held (reefcritters.js) and she swims home after.
export function makeSela(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const real = findGroup(k.scene, 'reef:sela');
  if (!real) return null;
  return swimmer(actorCtx, k, /** @type {import('three').Object3D} */ (/** @type {unknown} */ (facingProxy(real, Math.PI))), { at: opts.at, yaw: opts.yaw, lift: SELA_LIFT, loop: opts.loop, speed: opts.speed ?? 1.4 });
}

// ---- the hatchling: a small clone of Sela's model --------------------------------------------------------------------------------
// The clone shares Sela's geometry and materials (nothing to free but the wrapper); the wrapper faces -z like every adopted object, so the clone inside is turned round.
// opts: { at, yaw, big? }. Its flippers paddle while it moves and rest when it does not. When big, it is scaled larger and its aura is brighter.
export function makeHatchling(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts & {big?: boolean}} */ opts, /** @type {JobKit} */ k) {
  const src = findGroup(k.scene, 'reef:sela');
  if (!src) return null;
  const body = src.clone(true);
  body.userData = {};
  body.position.set(...LOCAL_ORIGIN);
  body.rotation.set(0, Math.PI, 0);
  const outer = new THREE.Group();
  outer.name = 'reef-hatchling';
  outer.userData.noMerge = true;
  outer.scale.setScalar(HATCH_SCALE * (opts.big ? 1.4 : 1));
  outer.add(body);
  body.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.noCast = true; o.userData.noMerge = true; o.frustumCulled = false; } });
  const [, head, right, left] = body.children;
  const aura = glowMesh(blob(1.1), 0xd9f09a, opts.big ? 0.4 : 0.22); // bright: a soft glow round it; brighter in step 3 when it is bigger
  aura.position.set(...LOCAL_AURA);
  outer.add(aura);
  const bp = new Float32Array(18); // a short trail of bubbles behind it
  const bgeo = new THREE.BufferGeometry();
  bgeo.setAttribute('position', new THREE.BufferAttribute(bp, 3));
  const bmat = new THREE.PointsMaterial({ color: 0xe8fbff, size: 0.35, transparent: true, opacity: 0.85, depthWrite: false });
  const bubbles = new THREE.Points(bgeo, bmat);
  bubbles.frustumCulled = false; bubbles.userData.noMerge = true;
  outer.add(bubbles);
  k.scene.add(outer);
  const rest = !!actorCtx?.reducedMotion;
  let last = /** @type {{ x: number, z: number } | null} */ (null), moving = false;
  const tick = (/** @type {number} */ dt, /** @type {number} */ t) => {
    const p = outer.position;
    moving = !!last && Math.hypot(p.x - last.x, p.z - last.z) > dt * 0.05;
    last = last ?? { x: p.x, z: p.z }; last.x = p.x; last.z = p.z;
    for (let i = 0; i < 6; i++) { bp[i * 3] = 0.15 * Math.sin(t * 2 + i); bp[i * 3 + 1] = 0.3 + 0.25 * i + 0.1 * Math.sin(t * 3 + i * 2); bp[i * 3 + 2] = 1.2 + 0.5 * i; } // (local: behind, +z of the model that faces -z)
    bgeo.attributes.position.needsUpdate = true;
    body.position.y = moving || rest ? 0 : 0.2 * Math.sin(t * 2); // it waits and bobs when she is far
    const flap = rest ? 0.05 : moving ? 0.6 * Math.sin(t * 6) : 0.06 + 0.05 * Math.sin(t * 1.4);
    right?.rotation.set(0, 0.15, flap); left?.rotation.set(0, -0.15, -flap);
    head?.rotation.set(0, rest ? 0 : 0.18 * Math.sin(t * 1.1), 0);
  };
  const actor = swimmer(actorCtx, k, outer, { at: opts.at, yaw: opts.yaw, lift: HATCH_LIFT, tick, onDispose: () => { outer.parent?.remove(outer); freeProp(aura); bgeo.dispose(); bmat.dispose(); } });
  if (!actor) { outer.parent?.remove(outer); freeProp(aura); bgeo.dispose(); bmat.dispose(); return null; }
  return actor;
}

// ---- the octopus: a stand-in for the Reef's coral-den octopus ------------------------------------------------------------------
// The octopus itself is a soup the Reef draws (world/reefsealslive.js); this holds it out of its den (hooks.octo[0].hide = 0) and carries what it holds: the camera (a diver's, with a
// flash that pulses), or the sea-glass it swapped for it. act('shoo') (the watcher saw her) inks and jets back into the den for a couple of seconds. opts: { camera, glass }.
const INK_SECONDS = 2.6;
export const CAMERA_BIG = 3; // the dropped camera and the one in the octopus's arms: this many times the diver's camera's own size (bigger than life, so it reads)
export const DIVER_BIG = 2; // R2's last step: the hovering divers are drawn this many times their size
export function makeOcto(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const hooks = hooksOf(k);
  const slot = hooks?.octo?.[DEN.id] ?? null;
  if (slot) slot.hide = 0;
  const group = new THREE.Group();
  group.name = 'reef-octo-props';
  group.userData.noMerge = true;
  group.rotation.y = DEN.yaw;
  const out = { x: MOUTH.x + Math.sin(DEN.yaw) * 0.45, z: MOUTH.z + Math.cos(DEN.yaw) * 0.45 };
  group.position.set(out.x, gy(k, out.x, out.z) + 0.5, out.z);
  const held = new THREE.Group();
  group.add(held);
  let camera = /** @type {import('three').Object3D | null} */ (null), flash = /** @type {import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial> | null} */ (null), glass = /** @type {import('three').Object3D | null} */ (null), glassGlow = /** @type {import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial> | null} */ (null);
  if (opts.camera) {
    camera = buildItemMesh('camera');
    /** @type {NonNullable<typeof camera>} */ (camera).scale.multiplyScalar(CAMERA_BIG);
    held.add(/** @type {NonNullable<typeof camera>} */ (camera));
    flash = glowMesh(blob(0.32), 0xffffff, 0.85);
    flash.position.set(...LOCAL_FLASH);
    held.add(flash);
  }
  if (opts.glass) {
    glass = buildItemMesh('sea-glass');
    /** @type {NonNullable<typeof glass>} */ (glass).scale.setScalar(1.6);
    held.add(/** @type {NonNullable<typeof glass>} */ (glass));
    glassGlow = glowMesh(blob(0.22), 0x9ff0dc, 0.35);
    held.add(glassGlow);
  }
  let tower = /** @type {import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial> | null} */ (null);
  if (opts.camera && opts.tower) { tower = glowMesh(blob(0.5), 0xffffff, 0.3); tower.scale.set(1, 10, 1); tower.position.set(...LOCAL_TOWER); group.add(tower); } // a tall white light on the den that pulses with the flash
  const arm = glowMesh(blob(0.09), 0xc9607a, 0.95); // an arm that reaches toward what it wants (a long thin blob)
  arm.scale.set(1.6, 1.6, 16);
  arm.visible = false;
  group.add(arm);
  const dropped = opts.glass ? droppedCamera(k, !!actorCtx?.reducedMotion) : null; // (holding the glass: the camera lies on the sand)
  const reachAlways = opts.reachTo ?? null; // it stares at something and keeps its arm out toward it: a thicker, longer arm and two big eyes turned that way
  if (reachAlways) arm.scale.set(2.4, 2.4, 26);
  /** @type {import('three').Mesh[]} */ const eyes = [];
  if (reachAlways) for (let i = 0; i < 4; i++) { const e = glowMesh(blob(i < 2 ? 0.2 : 0.1), i < 2 ? 0xffffff : 0x14141c, 1); e.name = i < 2 ? 'reef-octo-eye' : 'reef-octo-pupil'; e.visible = false; group.add(e); eyes.push(e); }
  const ink = glowMesh(blob(0.7), 0x151c33, 0.0);
  ink.position.set(...LOCAL_INK);
  ink.visible = false;
  group.add(ink);
  k.scene.add(group);
  const reduced = !!actorCtx?.reducedMotion;
  let t = 0, burst = 0, jet = 0, disposed = false, reach = 0, rx = 0, rz = 1;
  const actor = {
    group, voice: 'call',
    lookAt() {}, sit() {}, walkTo() {},
    // faceTo(p): it reaches an arm toward p for a few seconds, the camera (or glass) held out at its end
    faceTo(/** @type {JobPoint} */ p) {
      if (!p) return;
      const dx = p.x - group.position.x, dz = p.z - group.position.z, d = Math.hypot(dx, dz) || 1, c = Math.cos(DEN.yaw), s = Math.sin(DEN.yaw);
      rx = (dx / d) * c - (dz / d) * s; rz = (dx / d) * s + (dz / d) * c; reach = 4;
    },
    call() { burst = 1.4; },
    act(/** @type {string} */ a) {
      if (a === 'call') actor.call();
      else if (a === 'shoo') { jet = INK_SECONDS; if (slot) slot.hide = 1; ink.visible = true; }
    },
    update(/** @type {number} */ dt) {
      if (disposed) return;
      t += dt;
      dropped?.update(dt);
      burst =Math.max(0, burst - dt);
      if (jet > 0) {
        jet = Math.max(0, jet - dt);
        const u = 1 - jet / INK_SECONDS; // 0 as it jets, 1 as it comes back
        ink.scale.setScalar(reduced ? 1.6 : 0.6 + 1.8 * Math.min(1, u * 2.2));
        ink.material.opacity = 0.75 * Math.max(0, 1 - u * 1.15);
        held.visible = u > 0.55; // the camera goes into the den with it
        if (jet === 0) { ink.visible = false; held.visible = true; if (slot) slot.hide = 0; }
        return;
      }
      held.visible = true;
      if (reachAlways && reach < 1) actor.faceTo(reachAlways);
      reach = Math.max(0, reach - dt);
      arm.visible = reach > 0;
      held.position.x = reach > 0 ? rx * 1.6 : 0; held.position.z = reach > 0 ? rz * 1.6 : 0;
      const mid = reachAlways ? 2.5 : 1.5; // (where the middle of the arm is)
      if (reach > 0) { arm.position.set(rx * mid, LOCAL_ARM_Y, rz * mid); arm.rotation.y = Math.atan2(rx, rz); }
      for (let i = 0; i < eyes.length; i++) { // two eyes over its head, side by side across the way it looks, each pupil on the far side of its eye
        const side = i % 2 ? 0.27 : -0.27, ahead = i < 2 ? 0.15 : 0.32;
        eyes[i].visible = reach > 0;
        eyes[i].position.set(rx * ahead + rz * side, i < 2 ? 0.8 : 0.86, rz * ahead - rx * side);
      }
      held.position.y = reduced ? 0 : 0.03 * Math.sin(t * 1.6);
      if (flash) {
        // a flash about every 1.7 s (a long glow while it calls); steady and small when still
        const ph = (t % 1.7) / 1.7;
        const k2 = reduced ? 0.45 : Math.max(burst > 0 ? 0.6 + 0.4 * Math.sin(t * 18) : 0, ph < 0.22 ? 1 - ph / 0.22 : 0);
        flash.scale.setScalar(0.4 + 1.4 * k2);
        flash.material.opacity = 0.15 + 0.7 * k2;
        if (tower) tower.material.opacity = 0.12 + 0.5 * k2;
      }
      if (glassGlow) glassGlow.material.opacity = 0.2 + (reduced ? 0.1 : 0.12 * Math.sin(t * 2.4)) + (burst > 0 ? 0.3 : 0);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (slot) slot.hide = null; // its own shyness again
      dropped?.dispose();
      freeProp(group);
    },
  };
  return actor;
}

// ---- the glowing school -----------------------------------------------------------------------------------------------------
// Nine little fish in one merged mesh (one draw) that glows gold. Asleep (opts.sleeping) it is dim and still until she is within 6 m; awake it is bright and swirls. Adopted so it
// can walk and lead like the others. opts: { at, yaw, sleeping }.
const FISH = 9;
// One little fish lying along z (nose at -z): a spindle body (six round) and a tail fin, turned by `yaw` and put at (x, y, z): 8 + 6... 14 triangles.
function fishTris(/** @type {number} */ yaw, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const ring = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return [Math.cos(a) * 0.1, Math.sin(a) * 0.08, -0.05]; });
  const nose = [0, 0, -0.3], tail = [0, 0, 0.26];
  const tris = [];
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; tris.push([nose, ring[i], ring[j]], [tail, ring[j], ring[i]]); }
  tris.push([[0, 0, 0.24], [0, 0.13, 0.42], [0, -0.13, 0.42]]); // the tail fin
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return tris.map((t) => t.map(([px, py, pz]) => [x + px * c + pz * s, y + py, z - px * s + pz * c]));
}
function schoolGeometry() {
  const parts = [];
  for (let i = 0; i < FISH; i++) {
    const a = i * 2.399963; // the golden angle: a loose, even cloud
    const r = 0.25 + 0.95 * Math.sqrt((i + 0.5) / FISH);
    parts.push({ tris: fishTris(a + 1.2, Math.cos(a) * r, ((i * 5) % 7) * 0.12 - 0.35, Math.sin(a) * r), color: [0xffc94a, 0xffe08a, 0xff9f43][i % 3] });
  }
  return bake(parts);
}
export function makeSchool(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const geo = schoolGeometry();
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.noMerge = true; mesh.userData.noCast = true; mesh.castShadow = false; mesh.frustumCulled = false;
  const outer = new THREE.Group();
  outer.name = 'reef-school';
  outer.userData.noMerge = true;
  outer.scale.setScalar(opts.sleeping ? 2.2 : 1.35); // asleep it is big, so it reads at the back of the cave
  const aura = glowMesh(blob(1.7), 0xffd96b, 0.16); // a soft golden glow round the school: it reads from across the Deep
  outer.add(mesh, aura);
  k.scene.add(outer);
  const reduced = !!actorCtx?.reducedMotion;
  let bright = opts.sleeping ? 0.6 : 1;
  const tick = (/** @type {number} */ dt, /** @type {number} */ t) => {
    if (opts.sleeping) {
      const c = k.session?.cat?.position;
      bright = 0.6 + 0.4 * (c ? clamp01((9 - dist2(c, outer.position)) / 3) : 0); // she comes near and it wakes (and brightens)
    } else bright = Math.min(1, bright + dt);
    mat.color.setScalar(bright);
    aura.material.opacity = 0.12 + 0.12 * bright;
    mesh.rotation.y = reduced ? 0 : t * (0.35 + 0.6 * bright);
    mesh.position.y = reduced ? 0 : 0.1 * Math.sin(t * 1.3);
  };
  const a = swimmer(actorCtx, k, outer, { at: opts.at, yaw: opts.yaw, lift: SCHOOL_LIFT, tick, onDispose: () => { outer.parent?.remove(outer); geo.dispose(); mat.dispose(); freeProp(aura); } });
  if (!a) { outer.parent?.remove(outer); geo.dispose(); mat.dispose(); freeProp(aura); return null; }
  return a;
}

// ---- job-wide holders (cast): the dark lanterns and the hovering divers -----------------------------------------------------------
// Logic-only actors: they put a hook up when the job starts and take it down when it is over (the ending may adopt them to keep it up a little longer).
const holder = (/** @type {() => void} */ down) => ({ group: null, voice: 'call', update() {}, dispose: down });
export function makeDark(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const h = hooksOf(k);
  if (h?.lanterns) h.lanterns.fill(0);
  return holder(() => { if (h?.lanterns) h.lanterns.fill(null); });
}
// The divers first hover above the spawn court and look down; after the glimpse they swim on toward the octopus (2.4 m/s, waiting whenever she is more than 16 m behind) and
// wait over DIVER_PIN. The hook is the Reef's (reefdiverslive.js holds the two drifting divers over { x, z, level }).
export function makeDivers(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const h = hooksOf(k);
  const pin = k.resumed ? { x: DIVER_PIN.x, z: DIVER_PIN.z, level: DIVER_PIN.level } : { x: DIVER_FROM.x, z: DIVER_FROM.z, level: DIVER_PIN.level }; // (a walk picked up again: they are already there)
  if (h) h.diver = pin;
  let t = 0;
  return {
    group: null, voice: 'call',
    update(/** @type {number} */ dt) {
      t += dt;
      const c = k.session?.cat?.position;
      if (!h || t < 4 || actorCtx?.reducedMotion || (c && dist2(c, pin) > 16)) { if (actorCtx?.reducedMotion && t > 4) { pin.x = DIVER_PIN.x; pin.z = DIVER_PIN.z; } return; }
      const dx = DIVER_PIN.x - pin.x, dz = DIVER_PIN.z - pin.z, d = Math.hypot(dx, dz);
      if (d < 1e-3) return;
      const m = Math.min(d, 2.4 * dt);
      pin.x += (dx / d) * m; pin.z += (dz / d) * m;
    },
    dispose() { if (h) h.diver = null; },
  };
}

// A lure (R3's first step): one glowing fish that swims out beside the arch, pauses in view, and drifts toward the Glow Cave, waiting whenever she is more than 14 m behind; it
// only leads the eye and is gone into the cave. opts: { route }.
export function makeLure(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const route = opts.route ?? LURE_ROUTE;
  const geo = bake([{ tris: fishTris(0, 0, 0, 0), color: opts.color ?? 0xfff0b0 }]);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.setScalar(1.8); // about 0.55 m long
  mesh.userData.noMerge = true; mesh.userData.noCast = true; mesh.castShadow = false; mesh.frustumCulled = false;
  const aura = glowMesh(blob(0.7), opts.aura ?? 0xffe08a, 0.3);
  const group = new THREE.Group();
  group.name = 'reef-lure';
  group.userData.noMerge = true;
  group.add(mesh, aura);
  k.scene.add(group);
  const lift = 1.7;
  const put = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ bob) => group.position.set(x, gy(k, x, z) + lift + bob, z);
  put(route[0].x, route[0].z, 0);
  const reduced = !!actorCtx?.reducedMotion;
  let i = 0, t = 0, pause = 0, gone = k.resumed === true, x = route[0].x, z = route[0].z;
  if (gone) group.visible = false;
  return {
    group, voice: 'call',
    lookAt() {}, faceTo() {}, sit() {}, walkTo() {}, act() {},
    update(/** @type {number} */ dt) {
      if (gone) return;
      t += dt;
      const c = k.session?.cat?.position;
      const far = c && dist2(c, { x, z }) > 14;
      if (t > 3.5 && !far && i < route.length - 1 && !reduced) {
        if (i === 1 && pause < 2.5) pause += dt; // a pause in view at the second point
        else {
          const to = route[i + 1], dx = to.x - x, dz = to.z - z, d = Math.hypot(dx, dz), m = Math.min(d, 3 * dt);
          x += (dx / d) * m; z += (dz / d) * m;
          group.rotation.y = Math.atan2(dx, dz) + Math.PI;
          if (d - m < 1e-3) i += 1;
        }
      }
      if (i >= route.length - 1 && !reduced) { gone = true; group.visible = false; return; }
      put(x, z, reduced ? 0 : 0.12 * Math.sin(t * 2));
      const glow = reduced ? 0.8 : 0.75 + 0.25 * Math.sin(t * 3);
      mat.color.setScalar(glow);
      aura.material.opacity = 0.2 + 0.15 * glow;
    },
    dispose() { group.parent?.remove(group); geo.dispose(); mat.dispose(); freeProp(aura); },
  };
}

// 'reef-trail' (R2's first step): a slow trail of small bubbles drifting from above the spawn court toward the octopus's den (one Points draw).
/** @typedef {{ k: import('../../types/jobs.js').JobKit; to: import('../../types/jobs.js').JobPoint; n: number; pos: Float32Array; geo: import('three').BufferGeometry; mat: import('three').PointsMaterial; pts: import('three').Points; t: number; }} TrailState */
/** @type {import('../../types/jobs.js').StepFx<TrailState>} */
const trail = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) {
    const to = step.beacon.at, n = 20;
    const pos = new Float32Array(n * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xe8fbff, size: 1.1, transparent: true, opacity: 0.85, depthWrite: false });
    const pts = new THREE.Points(geo, mat);
    pts.name = 'reef-trail'; pts.frustumCulled = false; pts.userData.noMerge = true;
    k.scene.add(pts);
    return { k, to, n, pos, geo, mat, pts, t: 0 };
  },
  update(f, /** @type {number} */ dt) {
    f.t += f.k.reduced ? 0 : dt;
    for (let i = 0; i < f.n; i++) {
      const u = (i + ((f.t * 0.12) % 1)) / f.n; // each bubble drifts a little toward the den, the whole trail slides along
      const x = TRAIL_FROM.x + (f.to.x - TRAIL_FROM.x) * u, z = TRAIL_FROM.z + (f.to.z - TRAIL_FROM.z) * u;
      f.pos[i * 3] = x + Math.sin(f.t + i) * 0.3; f.pos[i * 3 + 1] = gy(f.k, x, z) + 1.6 + 0.5 * Math.sin(f.t * 0.8 + i * 1.7) + u * 0.6; f.pos[i * 3 + 2] = z + Math.cos(f.t * 0.9 + i) * 0.3;
    }
    f.geo.attributes.position.needsUpdate = true;
  },
  exit(f) { f.pts.parent?.remove(f.pts); f.geo.dispose(); f.mat.dispose(); },
};

// The walk starts facing the spawn's arch, which hides the first cue (a column of light 15 to 30 degrees to the side). This turns her first view toward it: a logic-only cast member that
// sets the view heading once, at the job's start (opts.at is the first cue, opts.turn turns it that many degrees off the cue so that the arch's pillars are not in the way). The glimpse plays first and the follow camera then comes back to this heading.
export function makeLook(/** @type {JobActorCtx} */ actorCtx, /** @type {PlaceOpts} */ opts, /** @type {JobKit} */ k) {
  const h = hooksOf(k);
  const c = k.session?.cat?.position;
  if (h?.viewYaw && c && opts.at && !k.resumed) { // (a walk picked up again keeps the heading it was left with)
    const yaw = Math.atan2(-(opts.at.x - c.x), -(opts.at.z - c.z)) + ((opts.turn ?? 0) * Math.PI) / 180; // opts.turn (degrees): keeps the cue clear of the arch's pillars
    if (Number.isFinite(yaw)) h.viewYaw.set(yaw);
  }
  return holder(() => {});
}

// ---- step effects ---------------------------------------------------------------------------------------------------------------
// 'reef-lanterns' (R3's repeat step): the real lantern corals show the order. While the pattern plays, the one that is its turn glows (and the school swims to it); once she plays it,
// each lantern she got right stays lit; a wrong one dims them all, then the order plays again. (kindslive.js's repeat keeps its state on h.r.)
const HALO = [0xff8fb4, 0xffd36e, 0x8fe6ff]; // the lanterns' own colours (reefwing.js LANTERN_COLORS)
/** @typedef {{ k: import('../../types/jobs.js').JobKit; h: import('../../types/jobs.js').StepHandle; hooks: ReturnType<typeof hooksOf>; at: number; marks: { halo: import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>; column: import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>; }[]; t: number; }} LanternsState */
/** @type {import('../../types/jobs.js').StepFx<LanternsState>} */
const lanterns = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step, /** @type {StepHandle} */ h) {
    // a big halo on each coral's orb and a tall column over it, in its own colour: dim while dark, a big pulse when it is its turn (seen from far off)
    const marks = LANTERNS.map((p, i) => {
      const halo = glowMesh(blob(1.3), HALO[i], 0.12), column = glowMesh(k.cue ? gem(0.7) : blob(0.5), HALO[i], 0.1);
      column.scale.set(1, k.cue ? 1.4 : 9, 1); halo.material.fog = false; column.material.fog = false;
      const y = gy(k, p.x, p.z);
      halo.position.set(p.x, y + 3.4, p.z); column.position.set(p.x, y + 5, p.z);
      k.scene.add(halo, column);
      return { halo, column };
    });
    return { k, h, hooks: hooksOf(k), at: -1, marks, t: 0 };
  },
  update(f) {
    const r = f.h.r, order = f.h.step.order;
    if (!r || !f.hooks?.lanterns) return;
    const lv = [0, 0, 0];
    if (r.phase === 'show') {
      if (r.j < order.length && r.lit !== r.j) lv[order[r.j]] = 1;
      if (r.j < order.length && f.at !== r.j) { f.at = r.j; f.h.actors.get('school')?.walkTo(LANTERNS[order[r.j]], 5); }
    } else if (r.phase === 'play') {
      for (let n = 0; n < r.at; n++) lv[order[n]] = 1;
      if (r.pressLit > 0 && r.latch >= 0) lv[r.latch] = 1;
      f.at = -1;
    }
    for (let i = 0; i < 3; i++) f.hooks.lanterns[i] = lv[i];
    f.t += 0.016;
    f.marks.forEach((m, /** @type {number} */ i) => {
      const on = lv[i], pulse = f.k.reduced ? 1 : 0.8 + 0.2 * Math.sin(f.t * 40);
      m.halo.scale.setScalar(1 + 1.8 * on * pulse); m.halo.material.opacity = 0.12 + 0.5 * on;
      m.column.material.opacity = 0.08 + 0.5 * on;
    });
  },
  exit(f) { for (const m of f.marks) { freeProp(m.halo); freeProp(m.column); } },
};

// ---- the finish scenes ------------------------------------------------------------------------------------------------------------
// Step actors are gone by now: Sela (and the divers, the dark lanterns) are cast members the ending may adopt (ctx.cast.adopt(who)), and then it owns them.
function kOf(/** @type {import('../../types/jobs.js').EndingCtx} */ ctx) { return { scene: ctx.scene, groundY: ctx.groundY, actorCtx: ctx.actorCtx, session: ctx.session, note: ctx.note }; }

// R1: the hatchling swims to Sela, tucks in under her flipper, and the two swim off together (a still pair when reduced).
function hatchlingEnding(/** @type {EndingCtx} */ ctx) {
  const k = kOf(ctx);
  const sela = ctx.cast?.adopt?.('sela') ?? null;
  const kid = makeHatchling(ctx.actorCtx, { at: HATCH_HOME, yaw: yawFace(HATCH_HOME, SELA_HOME) }, /** @type {import('../../types/jobs.js').JobKit} */ (/** @type {unknown} */ (k))); // where the lead left it: beside Sela
  const sp = sela?.group?.position ?? SELA_HOME;
  const under = { x: sp.x + 0.35, z: sp.z + 0.1 };
  let t = 0, tucked = false;
  if (ctx.reduced) { kid?.group.position.set(under.x, gy(k, under.x, under.z) + 0.55, under.z); sela?.sit?.(); }
  else { kid?.walkTo(under, 2.4); sela?.act?.('stand'); sela?.lookAt?.(kid?.group?.position ?? HATCH_HOME); }
  let lap = 0, next = 0;
  // after the first swim the two circle slowly together, a little way out
  const swim = (/** @type {number} */ _, /** @type {number} */ s) => {
    if (ctx.reduced || s < next) return;
    next = s + 3.5; lap += 1;
    const x = OFFSHORE.x + Math.cos(lap * 1.5) * 1.4, z = OFFSHORE.z + Math.sin(lap * 1.5) * 1.1;
    sela?.walkTo?.({ x, z }, 0.9); kid?.walkTo?.({ x: x + 0.45, z: z + 0.25 }, 1.1);
  };
  const mid = { x: (SELA_HOME.x + OFFSHORE.x) / 2, z: (SELA_HOME.z + OFFSHORE.z) / 2 };
  return {
    stay: stayWith(ctx, { at: ctx.reduced ? SELA_HOME : mid, actors: [sela, kid], tick: swim, voice: 'bubble', every: 5, lift: 1.4, dist: 7, height: 3 }),
    update(/** @type {number} */ dt) {
      t += dt;
      sela?.update?.(dt); kid?.update?.(dt);
      if (ctx.reduced) return false;
      if (!tucked && t > 0.9) { tucked = true; sela?.walkTo?.(OFFSHORE, 1.9); kid?.walkTo?.({ x: OFFSHORE.x + 0.4, z: OFFSHORE.z + 0.2 }, 1.9); } // tucked in: off they swim
      return false;
    },
    dispose() { kid?.dispose?.(); sela?.dispose?.(); },
  };
}

// R2: a diver's flash and a second one, the diver turns to her and waves (the divers' own wave when she is near), bubbles burst: the photo. (The photo mode's album cannot be reached from here:
// the picture that goes in her album is the Reef's postcard, the one every Reef job sets.)
function photoEnding(/** @type {EndingCtx} */ ctx) {
  const k = kOf(ctx);
  const divers = ctx.cast?.adopt?.('divers') ?? null;
  const hooks = hooksOf(/** @type {import('../../types/jobs.js').JobKit} */ (/** @type {unknown} */ (k)));
  if (hooks?.diver) hooks.diver.wave = 1; // both divers wave
  const p = { x: DIVER_PIN.x, z: DIVER_PIN.z };
  const y = gy(k, p.x, p.z) + DIVER_PIN.level;
  const flash = glowMesh(blob(1), 0xffffff, 0.0);
  flash.renderOrder = 2;
  flash.position.set(p.x, y + 0.2, p.z);
  ctx.scene.add(flash);
  // the camera leaves her mouth and rises into the diver's hands, bigger than life: she sees it arrive
  const mouth = ctx.session?.carry?.mouth, cat = ctx.session?.cat?.position;
  if (mouth?.held?.id === 'reef-camera') { mouth.held = null; mouth.grip = 0; ctx.session.carry?.items?.take?.('reef-camera'); }
  const camera = /** @type {import('three').Group} */ (buildItemMesh('camera'));
  camera.name = 'reef-photo-camera';
  camera.scale.multiplyScalar(CAMERA_BIG);
  const from = { x: cat?.x ?? p.x, y: (cat?.y ?? y - 1) + 0.6, z: cat?.z ?? p.z };
  const arrive = (/** @type {number} */ u) => camera.position.set(from.x + (p.x - from.x) * u, from.y + (y - 0.1 - from.y) * u, from.z + (p.z - 0.9 - from.z) * u);
  arrive(ctx.reduced ? 1 : 0);
  ctx.scene.add(camera);
  let t = 0;
  return {
    // the divers stay with her, waving, bubbles going up
    stay: stayWith(ctx, { at: { x: p.x, y, z: p.z }, actors: [divers], tick: () => { flash.material.opacity = 0; }, cheer: () => divers?.call?.(), voice: 'bubble', every: 4, lift: 0.6, dist: 4.5, height: 0.8 }),
    update(/** @type {number} */ dt) {
      t += dt;
      divers?.update?.(dt);
      const f = ctx.reduced ? (t < 1.2 ? 0.8 : 0) : Math.max(0, 1 - Math.abs(((t - 0.35) % 0.9) - 0.0) / 0.3) * (t < 2.2 ? 1 : 0); // two quick flashes
      flash.scale.setScalar(0.5 + 1.1 * f);
      flash.material.opacity = 0.45 * f;
      if (!ctx.reduced) arrive(clamp01(t / 0.6));
      return false;
    },
    dispose() { if (hooks?.diver) { delete hooks.diver.wave; delete hooks.diver.size; } freeProp(flash); freeProp(camera); divers?.dispose?.(); },
  };
}

// R3: the lanterns light (the dark holder goes with the cast) and the coral parade, played 2.5 times faster (8 s), starts; the world owns it from here, so it runs on behind the finish box.
function paradeEnding(/** @type {EndingCtx} */ ctx) {
  const hooks = hooksOf(/** @type {import('../../types/jobs.js').JobKit} */ (/** @type {unknown} */ (ctx)));
  let t = 0, started = false, again = 20;
  const y = gy(/** @type {JobKit} */ (/** @type {unknown} */ (ctx)), LANTERN_MID.x, LANTERN_MID.z);
  const glow = buildPool({ x: LANTERN_MID.x, y, z: LANTERN_MID.z }, { r: 1.4, reduced: ctx.reduced });
  ctx.scene.add(glow.mesh);
  return {
    // the lanterns glow on, and the parade comes round again now and then
    stay: stayWith(ctx, { at: { x: LANTERN_MID.x, y, z: LANTERN_MID.z }, tick: (_, s) => { glow.update(s); if (s > again) { again = s + 20; hooks?.parade?.(2.5); } }, voice: 'chime', every: 6, lift: 1.6, dist: 7, height: 3 }),
    update(/** @type {number} */ dt) {
      t += dt;
      if (!started) { started = true; hooks?.parade?.(2.5); }
      glow.update(t);
      return false;
    },
    dispose() { glow.dispose(); },
  };
}

// The view turns to a far thing the step is about, so she sees it: a short glance (the job's own: any key skips it; never in a co-walk or on a resumed walk), shown from
// `eye`, and when it ends the follow camera is left facing that way. -> whether it started.
export function turnToward(/** @type {JobKit} */ k, /** @type {XZ} */ to, /** @type {number} */ height, /** @type {JobPoint} */ eye = { x: NaN, z: NaN }) {
  const c = k.session?.cat?.position;
  if (!c || !k.glance) return false;
  const dx = to.x - c.x, dz = to.z - c.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
  const from = Number.isFinite(eye.x) ? eye : { x: c.x - ux * 7, y: 4, z: c.z - uz * 7 }; // (`eye.y` is metres over the seabed there)
  const view = { x: from.x, y: gy(k, from.x, from.z) + (from.y ?? 4), z: from.z, lookX: to.x, lookY: gy(k, to.x, to.z) + height, lookZ: to.z };
  const back = { x: c.x - ux * 5, y: c.y + 3, z: c.z - uz * 5, lookX: c.x + ux * 6, lookY: c.y + 0.6, lookZ: c.z + uz * 6 };
  if (!k.glance([view, view, back])) return false;
  k.player?.setViewYaw?.(Math.atan2(-dx, -dz));
  return true;
}

// R2 step 4: the camera lying on the sand is drawn bigger than life and flashes, with a thin white light over it, so it is seen from the way back. The octopus that holds
// the glass (that step's own actor) looks after it.
function droppedCamera(/** @type {JobKit} */ k, /** @type {boolean} */ reduced) {
  const y = gy(k, CAMERA_AT.x, CAMERA_AT.z);
  const flash = glowMesh(blob(0.7), 0xffffff, 0.6), light = glowMesh(blob(0.35), 0xffffff, 0.3);
  flash.name = 'reef-camflash'; flash.material.fog = false; light.material.fog = false;
  flash.position.set(CAMERA_AT.x, y + 0.7, CAMERA_AT.z); light.scale.set(1, 12, 1); light.position.set(CAMERA_AT.x, y + 4.5, CAMERA_AT.z);
  k.scene.add(flash, light);
  let t = 0;
  return {
    update(/** @type {number} */ dt) {
      t += dt;
      const item = k.session?.carry?.items?.list?.find((/** @type {{ id: string }} */ it) => it.id === 'reef-camera');
      const held = k.session?.carry?.mouth?.held?.id === 'reef-camera';
      const mesh = item?.mesh;
      if (mesh && !held && !mesh.userData.jobBig) { mesh.userData.jobBig = true; mesh.scale.multiplyScalar(CAMERA_BIG); } // (carryfit.js sizes it in her mouth by its width: no bigger there than before)
      flash.visible = light.visible = !held;
      const ph = (t % 1.2) / 1.2, on = reduced ? 0.4 : ph < 0.3 ? 1 - ph / 0.3 : 0;
      flash.scale.setScalar(0.5 + 1.4 * on); flash.material.opacity = 0.15 + 0.75 * on;
      light.material.opacity = 0.15 + 0.45 * on;
    },
    dispose() { freeProp(flash); freeProp(light); },
  };
}

// 'reef-glassbeam' (R2 step 3): the lilac sea-glass in its own tall shimmering lilac column with a big halo, so it is the brightest thing in the picture.
/** @typedef {{ mark: ReturnType<typeof pillar> | null; k: import('../../types/jobs.js').JobKit; at: import('../../types/jobs.js').JobPoint; y: number; beam: import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>; halo: import('three').Mesh<import('three').BufferGeometry, import('three').MeshBasicMaterial>; pos: Float32Array; geo: import('three').BufferGeometry; mat: import('three').PointsMaterial; pts: import('three').Points; n: number; t: number; }} GlassbeamState */
/** @type {import('../../types/jobs.js').StepFx<GlassbeamState>} */
const glassbeam = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) {
    const at = step.beacon.at, y = gy(k, at.x, at.z);
    const beam = glowMesh(blob(1.6), 0xa070ff, 0.5); beam.scale.set(1, 16, 1); beam.material.fog = false; beam.position.set(at.x, y + 8, at.z); beam.name = 'reef-glassbeam'; beam.visible = !k.cue; // (with the cue marks, only the Pillar stands tall)
    const mark = k.cue ? pillar({ x: at.x, y, z: at.z }) : null; // the cue language's Pillar over the glass at once, not after the wait: this step's goal is far off and has nobody calling from it
    if (mark) k.scene.add(mark.obj);
    const halo = glowMesh(blob(1.4), 0xe6d2ff, 0.5); halo.material.fog = false; halo.position.set(at.x, y + 0.9, at.z);
    k.scene.add(beam, halo);
    turnToward(k, at, 2, { x: DEN.x + 4, y: 5, z: DEN.z + 10 }); // the octopus in front, its arm out, the glass in its shaft beyond
    const n = 16, pos = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xf2e6ff, size: 0.9, transparent: true, opacity: 0.95, depthWrite: false, fog: false });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.userData.noMerge = true; k.scene.add(pts);
    return { k, at, y, beam, halo, mark, pos, geo, mat, pts, n, t: 0 };
  },
  update(f, /** @type {number} */ dt, /** @type {import('../../types/jobs.js').JobPoint} */ cat) {
    f.t += f.k.reduced ? 0 : dt;
    const lying = f.k.session?.carry?.mouth?.held?.id !== 'reef-glass'; // (picked up: no light left over bare sand)
    f.halo.visible = f.pts.visible = lying; f.beam.visible = lying && !f.k.cue;
    if (f.mark) {
      f.mark.update(dt, cat);
      const other = f.k.scene.children.some((o) => o.name === 'cue:pillar' && o !== f.mark?.obj); // (the help ladder's own, once it comes: one in view, never two)
      f.mark.obj.visible &&= lying && !other;
    }
    const sh = f.k.reduced ? 1 : 0.75 + 0.25 * Math.sin(f.t * 5);
    f.beam.material.opacity = 0.45 + 0.35 * sh; f.halo.material.opacity = 0.35 + 0.35 * sh; f.halo.scale.setScalar(0.9 + 0.3 * sh);
    for (let i = 0; i < f.n; i++) { const u = (i / f.n + f.t * 0.2) % 1, a = i * 2.4 + f.t; f.pos[i * 3] = f.at.x + Math.cos(a) * 0.9; f.pos[i * 3 + 1] = f.y + 0.3 + u * 7; f.pos[i * 3 + 2] = f.at.z + Math.sin(a) * 0.9; }
    f.geo.attributes.position.needsUpdate = true;
  },
  exit(f) { f.mark?.dispose(); freeProp(f.beam); freeProp(f.halo); f.pts.parent?.remove(f.pts); f.geo.dispose(); f.mat.dispose(); },
};

// 'reef-hatchclue' (R1 step 2): cue marks on the next unsearched kelp clump as the step goes.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; marks: Array<{ mark: ReturnType<typeof pillar> | null, at: XZ }>; visited: Set<number>; t: number; }} HatchclueState */
/** @type {import('../../types/jobs.js').StepFx<HatchclueState>} */
const hatchclue = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) {
    const marks = step.items?.map((at) => ({ mark: k.cue ? pillar({ x: at.x, y: gy(k, at.x, at.z), z: at.z }) : null, at })) ?? [];
    for (const m of marks) if (m.mark) k.scene.add(m.mark.obj);
    return { k, marks, visited: new Set(), t: 0 };
  },
  update(f, /** @type {number} */ dt, /** @type {import('../../types/jobs.js').JobPoint} */ cat) {
    f.t += dt;
    const c = cat ?? f.k.session?.cat?.position;
    if (!c) return;
    for (let i = 0; i < f.marks.length; i++) {
      const m = f.marks[i];
      const d = Math.hypot(c.x - m.at.x, c.z - m.at.z);
      if (d < 3 && !f.visited.has(i)) f.visited.add(i);
      if (m.mark) {
        const isNextUnvisited = i === f.visited.size && i < f.marks.length - 1; // the next clump after the ones visited
        m.mark.update(dt, c);
        m.mark.obj.visible = isNextUnvisited;
      }
    }
  },
  exit(f) { for (const m of f.marks) m.mark?.dispose(); },
};

// 'reef-column' (R2's last step): the two divers big over the spot, a column of bubbles rising from the sand past them.
/** @typedef {{ k: import('../../types/jobs.js').JobKit; pos: Float32Array; geo: import('three').BufferGeometry; mat: import('three').PointsMaterial; pts: import('three').Points; n: number; t: number; at: import('../../types/jobs.js').JobPoint; }} ColumnState */
/** @type {import('../../types/jobs.js').StepFx<ColumnState>} */
const column = {
  enter(/** @type {JobKit} */ k, /** @type {JobStep} */ step) {
    // the divers wait over the spot, drawn bigger (they swim there only while she is near them, so a walk that went round could have left them far behind), and the view turns to them
    const h = hooksOf(k);
    if (h?.diver) { h.diver.x = DIVER_PIN.x; h.diver.z = DIVER_PIN.z; h.diver.size = DIVER_BIG; }
    turnToward(k, DIVER_PIN, DIVER_PIN.level, { x: DIVER_PIN.x - 8, y: 3, z: DIVER_PIN.z - 3 }); // from the den's side of them, close enough that they fill a good part of the view
    const n = 28, pos = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.6, transparent: true, opacity: 0.9, depthWrite: false }); // (small enough not to hide the divers)
    const pts = new THREE.Points(geo, mat);
    pts.name = 'reef-column'; pts.frustumCulled = false; pts.userData.noMerge = true;
    k.scene.add(pts);
    return { k, pos, geo, mat, pts, n, t: 0, at: /** @type {JobPoint} */ (step.beacon.shaft ?? step.beacon.at) };
  },
  update(f, /** @type {number} */ dt) {
    f.t += f.k.reduced ? 0 : dt;
    const y0 = gy(f.k, f.at.x, f.at.z);
    for (let i = 0; i < f.n; i++) {
      const u = (i / f.n + f.t * 0.15) % 1;
      f.pos[i * 3] = f.at.x + 0.5 * Math.sin(f.t + i * 1.3); f.pos[i * 3 + 1] = y0 + 0.3 + u * 5.2; f.pos[i * 3 + 2] = f.at.z + 0.5 * Math.cos(f.t * 0.9 + i);
    }
    f.geo.attributes.position.needsUpdate = true;
  },
  exit(f) { f.pts.parent?.remove(f.pts); f.geo.dispose(); f.mat.dispose(); },
};

export function registerReefActs() {
  registerActor('reef-sela', makeSela);
  registerActor('reef-hatchling', makeHatchling);
  registerActor('reef-octo', makeOcto);
  registerActor('reef-school', makeSchool);
  registerActor('reef-dark', makeDark);
  registerActor('reef-divers', makeDivers);
  registerActor('reef-look', makeLook);
  registerActor('reef-lure', makeLure);
  registerStepFx('reef-lanterns', lanterns);
  registerStepFx('reef-trail', trail);
  registerStepFx('reef-column', column);
  registerStepFx('reef-glassbeam', glassbeam);
  registerStepFx('reef-hatchclue', hatchclue);
  registerEnding('reef-hatchling-home', hatchlingEnding);
  registerEnding('reef-photo', photoEnding);
  registerEnding('reef-parade', paradeEnding);
}
