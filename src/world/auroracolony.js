// =============================================================================
// AURORA ICE BAY'S COLONY ON A WALK (slice 3). Twelve penguins and Fizz, the chick who cannot slide yet, drawn as ONE instanced mesh (a few hundred triangles each, no casters); a seal pup on its
// floe; the lookout's northern-lights show. Each run SHE makes on the slide (counted by auroraslidelive.js, in memory, this walk only) brings the next beat of Fizz's day: run 1 the colony's four
// slide down the groove in a line while Fizz watches; run 2 Fizz shuffles to the edge; run 3 she slides a little way and tumbles softly; from run 4 she slides all the way, last in line, with a
// chime and a puff of snow. Press by the pup: it flaps and sprays. Press at the bench: the sky holds a 90 s show, brighter and rose as well as green. NOTHING IS SAVED: no key, no count past this
// walk. Draws no random number and reads no clock of its own (the walk's seconds, summed). Reduced motion: the penguins stand and appear where they go (no waddle, no tumble), no puffs, the
// sky's show switches on and off without easing.
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import { litMaterial } from '../render/materials.js';
import { paint } from './aurorakit.js';
import { ST } from './aurorastages.js';
import * as C from './auroracolonyplan.js';
import './auroracolonywords.js';

const say = (/** @type {string} */ key, /** @type {string} */ label) => bus.emit('discovery', { type: 'greenhousenote', key, label, points: 0, repeat: true });
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
/** The lines, each a literal id (test/clanphrases.test.js reads them). */
const LINE = { watch: () => phrase('aurora.colony.watch'), lip: () => phrase('aurora.colony.lip'), tumble: () => phrase('aurora.colony.tumble'), full: () => phrase('aurora.colony.full'), pup: () => phrase('aurora.pup.hello'), pupHappy: () => phrase('aurora.pup.happy'), lights: () => phrase('aurora.lights.watch'), lightsGlow: () => phrase('aurora.lights.glow') };
const GROOVE_START = Object.freeze({ x: C.slideAt(0).x, y: 0.06, z: C.slideAt(0).z, yaw: C.slideAt(0).yaw });
const ROSE = /** @type {const} */ ([[0, 0x000000], [0.14, 0xff6fb0], [0.45, 0xc84fd8], [0.75, 0x6a3fc8], [1, 0x000000]]);
/** @typedef {{ cat?: THREE.Object3D, fx?: { burst?: (at: THREE.Vector3, color: number, n: number) => void } }} CSession @typedef {{ x: number, z: number, y?: number }} CatPos */
/** @typedef {{ x: number, y: number, z: number, yaw: number }} Spot */
/** @typedef {{ home: Spot, x: number, y: number, z: number, yaw: number, s: number, lie: number, roll: number, sc: number, base: number, state: string, t: number, delay: number, to: Spot | null, from: Spot | null, next: string, line: boolean, phase: number }} Actor */

const ico = (/** @type {number} */ detail, /** @type {number} */ sx, /** @type {number} */ sy, /** @type {number} */ sz, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex) =>
  paint(new THREE.IcosahedronGeometry(1, detail).scale(sx, sy, sz).translate(x, y, z), hex);
const slab = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, rz = 0) =>
  paint(new THREE.BoxGeometry(w, h, d).rotateZ(rz).translate(x, y, z), hex);

/** One penguin: feet on y 0, facing +z, about 0.95 m tall. */
function penguinGeometry(chick = false) { // (the chick: fluffy grey-brown with a cream belly and a bigger head)
  const dark = chick ? 0xa39688 : 0x26304a, wing = chick ? 0x8a7d70 : 0x1c2438, belly = chick ? 0xfff0d8 : 0xf4f8ff, orange = 0xff9a2e, hd = chick ? 0.19 : 0.15;
  return mergeGeometries([
    ico(1, 0.24, 0.4, 0.2, 0, 0.42, 0, dark), ico(1, 0.2, 0.34, 0.17, 0, 0.4, 0.07, belly), ico(1, hd, hd, hd, 0, 0.88, 0.02, dark),
    paint(new THREE.ConeGeometry(0.04, 0.13, 5).rotateX(Math.PI / 2).translate(0, 0.86, 0.17), orange),
    ico(0, 0.025, 0.025, 0.025, -0.06, 0.91, 0.13, 0xffffff), ico(0, 0.025, 0.025, 0.025, 0.06, 0.91, 0.13, 0xffffff),
    slab(0.04, 0.3, 0.1, -0.25, 0.48, 0, wing, 0.25), slab(0.04, 0.3, 0.1, 0.25, 0.48, 0, wing, -0.25),
    slab(0.1, 0.03, 0.16, -0.09, 0.015, 0.06, orange), slab(0.1, 0.03, 0.16, 0.09, 0.015, 0.06, orange),
  ]);
}
/** The seal pup: lying on its belly, facing +z. */
function pupGeometry() {
  const fur = 0xc9d2de, dark = 0x20242c;
  return mergeGeometries([
    ico(1, 0.34, 0.2, 0.58, 0, 0.2, 0, fur), ico(1, 0.2, 0.18, 0.2, 0, 0.3, 0.58, fur), ico(0, 0.05, 0.04, 0.04, 0, 0.3, 0.78, dark),
    ico(0, 0.03, 0.03, 0.03, -0.08, 0.36, 0.72, dark), ico(0, 0.03, 0.03, 0.03, 0.08, 0.36, 0.72, dark),
    slab(0.18, 0.04, 0.3, -0.32, 0.1, 0.25, 0xa9b4c4, 0.4), slab(0.18, 0.04, 0.3, 0.32, 0.1, 0.25, 0xa9b4c4, -0.4), slab(0.4, 0.04, 0.2, 0, 0.12, -0.64, 0xa9b4c4),
  ]);
}

/** createColony({ scene, slide, reducedMotion, audio }) -> { promptAt, interact, frame, state, dispose }. `slide` is the slide's live (its `runs` count drives the story), or null. */
export function createColony(/** @type {{ scene: THREE.Scene, slide?: { runs: number } | null, reducedMotion?: boolean, audio?: { chime?: () => void, fanfare?: () => void } | null }} */ ctx) {
  const { scene, slide = null, reducedMotion = false, audio = null } = ctx;
  const mk = (/** @type {Spot} */ home, /** @type {boolean} */ line, /** @type {number} */ base = 1) => /** @type {Actor} */ ({
    home, x: home.x, y: home.y, z: home.z, yaw: home.yaw, s: 0, lie: 0, roll: 0, sc: 1, base, state: 'home', t: 0, delay: 0, to: null, from: null, next: 'home', line, phase: (home.x * 7 + home.z * 3) % 6.28,
  });
  const actors = [...C.LEDGE_SPOTS.map((h) => mk(h, false)), ...C.QUEUE.map((h) => mk(h, true))];
  const fizz = mk(C.FIZZ.home, false, C.FIZZ.scale);
  actors.push(fizz);
  const liners = actors.filter((a) => a.line);

  const geo = penguinGeometry();
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.8 });
  const birds = new THREE.InstancedMesh(geo, mat, actors.length - 1);
  birds.name = 'aurorad:penguins';
  birds.frustumCulled = false;
  birds.castShadow = false;
  birds.receiveShadow = true;
  Object.assign(birds.userData, { noContactShadow: true, noMerge: true });
  const chick = new THREE.Mesh(penguinGeometry(true), mat); // Fizz: a fluffy grey chick of her own, so she reads against the dark colony
  chick.name = 'aurorad:fizz';
  chick.frustumCulled = false;
  chick.matrixAutoUpdate = false;
  Object.assign(chick.userData, { noContactShadow: true, noMerge: true });
  scene.add(chick);
  scene.add(birds);

  const pup = new THREE.Mesh(pupGeometry(), litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }));
  pup.name = 'aurorad:pup';
  pup.position.set(C.PUP.x, C.PUP.y, C.PUP.z);
  pup.rotation.y = C.PUP.yaw;
  pup.castShadow = false;
  Object.assign(pup.userData, { noContactShadow: true, noMerge: true });
  scene.add(pup);

  const skies = scene.children.filter((o) => o.name === 'aurorab:sky');
  const rose = /** @type {THREE.Mesh} */ (ST.b?.ribbon?.(scene, -94, 11, 28, 1.9, ROSE) ?? new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true }))); // (stage b's own ribbon code, through its slot: it stays its own chunk)
  if (!rose.parent) scene.add(rose);
  rose.name = 'aurorad:rose';
  const roseMat = /** @type {THREE.MeshBasicMaterial} */ (rose.material);
  roseMat.opacity = 0;
  rose.visible = false;

  let clock = 0;
  let seenRuns = 0;
  let pending = /** @type {ReturnType<typeof C.beatFor> | null} */ (null);
  let beatIn = 0; // s until a run's beat starts
  let beat = /** @type {ReturnType<typeof C.beatFor> | null} */ (null);
  let want = /** @type {{ kind: string, line: string } | null} */ (null);
  let wantKind = /** @type {string | null} */ (null);
  let pupWiggle = 0;
  let showAt = -1; // clock when the lights began (-1: no show)
  let session = /** @type {CSession | null} */ (null);
  const puff = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RIGHT = new THREE.Vector3(1, 0, 0), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();

  const burst = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ color, /** @type {number} */ n) => { if (!reducedMotion) session?.fx?.burst?.(puff.set(x, y, z), color, n); };
  const walkTo = (/** @type {Actor} */ a, /** @type {Spot} */ to, /** @type {string} */ next) => { a.from = { x: a.x, y: a.y, z: a.z, yaw: a.yaw }; a.to = to; a.t = 0; a.state = 'walk'; a.next = next; };
  const busy = () => actors.some((a) => a.line && a.state !== 'home') || fizz.state !== 'home';
  const sendDown = (/** @type {Actor} */ a, /** @type {number} */ delay) => { a.state = 'wait'; a.delay = delay; a.s = 0; a.next = 'slide'; };

  function startBeat(/** @type {ReturnType<typeof C.beatFor>} */ b) {
    beat = b;
    liners.forEach((a, i) => sendDown(a, i * C.SLIDER_GAP));
    if (b.fizz === 'watch') say(b.line, LINE[b.fizz]());
    else if (b.fizz === 'lip') { walkTo(fizz, C.FIZZ.lip, 'perch'); say(b.line, LINE[b.fizz]()); }
    else if (b.fizz === 'tumble') { walkTo(fizz, C.FIZZ.lip, 'dive'); say(b.line, LINE[b.fizz]()); }
    else sendDown(fizz, liners.length * C.SLIDER_GAP + 0.6);
  }

  const land = (/** @type {Actor} */ a, /** @type {number} */ i) => {
    const spot = C.LANDING[Math.min(i, C.LANDING.length - 1)];
    a.state = 'landed'; a.t = 0; a.lie = 0; a.roll = 0; a.x = spot.x; a.y = spot.y; a.z = spot.z; a.yaw = spot.yaw;
  };

  function stepActor(/** @type {Actor} */ a, /** @type {number} */ i, /** @type {number} */ dt) {
    const moving = (a.state === 'walk' || a.state === 'slide') && !reducedMotion;
    a.lie += ((a.state === 'slide' || a.state === 'tumble' ? 1 : 0) - a.lie) * Math.min(1, dt * (reducedMotion ? 60 : 12));
    if (a.state === 'wait') { a.delay -= dt; if (a.delay <= 0) walkTo(a, GROOVE_START, 'slide'); } // to the lip of the groove, then down
    if (a.state === 'slide') {
      a.s += (a === fizz && beat?.fizz === 'tumble' ? C.SLIDER_SPEED * 0.6 : C.SLIDER_SPEED) * (reducedMotion ? 3 : 1) * dt;
      const at = C.slideAt(a.s);
      a.x = at.x; a.z = at.z; a.yaw = at.yaw; a.y = 0.06;
      if (a === fizz && beat?.fizz === 'tumble' && a.s >= C.FIZZ.tumbleAt) { a.state = 'tumble'; a.t = 0; }
      else if (a.s >= C.SLIDE_END) {
        land(a, a === fizz ? C.LANDING.length - 1 : liners.indexOf(a));
        if (a === fizz) { audio?.chime?.(); burst(a.x, 0.6, a.z, 0xffffff, 18); say(C.COLONY_KEYS.full, LINE.full()); }
      }
    } else if (a.state === 'tumble') { // a soft roll, a beat sitting up, then the waddle home
      a.t += dt; a.roll = reducedMotion ? 0 : Math.min(1, a.t / 1) * Math.PI * 2;
      if (a.t > 1.8) { a.roll = 0; a.lie = 0; walkTo(a, C.FIZZ.home, 'home'); }
    } else if (a.state === 'walk' && a.from && a.to) {
      const dur = reducedMotion ? 0.01 : Math.max(1.2, dist(a.from, a.to) / 1.6);
      a.t += dt;
      const u = Math.min(1, a.t / dur), k = u * u * (3 - 2 * u);
      a.x = a.from.x + (a.to.x - a.from.x) * k; a.z = a.from.z + (a.to.z - a.from.z) * k; a.y = a.to.y + (moving ? Math.abs(Math.sin(clock * 9)) * 0.04 : 0);
      a.yaw = Math.atan2(a.to.x - a.from.x, a.to.z - a.from.z);
      if (u >= 1) { a.yaw = a.to.yaw; a.y = a.to.y; a.t = 0; a.state = a.next; a.delay = a.state === 'perch' ? 3.5 : 0; }
    } else if (a.state === 'perch') { // at the edge a moment, then back
      a.delay -= dt; if (a.delay <= 0) walkTo(a, C.FIZZ.home, 'home');
    } else if (a.state === 'dive') { sendDown(a, 0.4); }
    else if (a.state === 'landed') { a.t += dt; if (a.t >= C.STAND_FOR) { a.state = 'leave'; a.t = 0; } }
    else if (a.state === 'leave') { a.t += dt; a.sc = reducedMotion ? 0 : Math.max(0, 1 - a.t / 0.8); if (a.sc <= 0) { a.x = a.home.x; a.y = a.home.y; a.z = a.home.z; a.yaw = a.home.yaw; a.state = 'arrive'; a.t = 0; } }
    else if (a.state === 'arrive') { a.t += dt; a.sc = reducedMotion ? 1 : Math.min(1, a.t / 0.8); if (a.sc >= 1) { a.sc = 1; a.state = 'home'; } }
    // the standing bob and the lying lift
    const idle = a.state === 'home' || a.state === 'landed' || a.state === 'perch';
    const bob = idle && !reducedMotion ? Math.sin(clock * 1.8 + a.phase) * 0.012 : 0;
    const yaw = a.yaw + (idle && !reducedMotion ? Math.sin(clock * 0.6 + a.phase) * 0.15 : 0);
    const k = a.base * a.sc;
    q.setFromAxisAngle(UP, yaw).multiply(qa.setFromAxisAngle(RIGHT, a.lie * (Math.PI / 2))).multiply(qb.setFromAxisAngle(UP, a.roll)); // yaw, then belly-down, then the roll along her length
    p3.set(a.x, a.y + bob + a.lie * 0.27 * k, a.z);
    s3.set(k, k, k);
    if (a === fizz) chick.matrix.compose(p3, q, s3); else birds.setMatrixAt(i, m4.compose(p3, q, s3));
  }

  function stepLights() {
    const e0 = showAt < 0 ? -1 : clock - showAt;
    let glow = 0;
    if (e0 >= 0) {
      if (e0 < C.LIGHTS.hold) glow = reducedMotion ? 1 : Math.min(1, e0 / C.LIGHTS.fadeIn);
      else if (e0 < C.LIGHTS.hold + C.LIGHTS.fadeOut) glow = reducedMotion ? 0 : 1 - (e0 - C.LIGHTS.hold) / C.LIGHTS.fadeOut;
      else showAt = -1;
    }
    roseMat.opacity = C.LIGHTS.rose * glow;
    rose.visible = glow > 0.002;
    for (const o of skies) /** @type {THREE.MeshBasicMaterial} */ (/** @type {THREE.Mesh} */ (o).material).color.setScalar(1 + (C.LIGHTS.brighten - 1) * glow);
    return glow;
  }

  function decide(/** @type {CatPos | null | undefined} */ catPos) {
    if (!catPos) return null;
    if (dist(catPos, C.PUP) <= C.PUP.reach && pupWiggle <= 0) return { kind: 'pup', line: LINE.pup() };
    if (showAt < 0 && dist(catPos, C.LIGHTS) <= C.LIGHTS.reach) return { kind: 'lights', line: LINE.lights() };
    return null;
  }

  const api = {
    get beat() { return beat; },
    get actors() { return actors; },
    get showing() { return showAt >= 0; },
    get glow() { return roseMat.opacity / C.LIGHTS.rose; },
    promptAt(/** @type {CatPos | null | undefined} */ catPos) {
      want = decide(catPos);
      return want ? want.line : null;
    },
    interact() {
      const w = want;
      want = null;
      if (!w) return null;
      wantKind = w.kind;
      return w.kind;
    },
    /** The area life's own frame (the colony's, the pup's, the sky's). */
    frame(/** @type {number} */ dt, /** @type {number} */ t, /** @type {CatPos | null | undefined} */ catPos, /** @type {unknown} */ cam, /** @type {CSession | null | undefined} */ walkSession) {
      void t; void cam;
      if (walkSession) session = walkSession;
      clock += dt;
      if (wantKind === 'pup') {
        pupWiggle = reducedMotion ? 0.01 : 1.4;
        burst(C.PUP.x, 0.5, C.PUP.z, 0xcfefff, 12);
        say(C.COLONY_KEYS.pupHappy, LINE.pupHappy());
      } else if (wantKind === 'lights') {
        showAt = clock;
        say(C.COLONY_KEYS.lightsGlow, LINE.lightsGlow());
      }
      wantKind = null;
      if (slide && slide.runs > seenRuns) { seenRuns = slide.runs; pending = C.beatFor(seenRuns); beatIn = C.BEAT_DELAY; }
      if (pending) { beatIn -= dt; if (beatIn <= 0 && !busy()) { startBeat(pending); pending = null; } }
      actors.forEach((a, i) => stepActor(a, i, dt));
      birds.instanceMatrix.needsUpdate = true;
      if (pupWiggle > 0) pupWiggle = Math.max(0, pupWiggle - dt);
      pup.rotation.z = reducedMotion ? 0 : Math.sin(pupWiggle * 14) * 0.18 * Math.min(1, pupWiggle);
      pup.position.y = C.PUP.y + (reducedMotion ? 0 : Math.abs(Math.sin(pupWiggle * 9)) * 0.08 * Math.min(1, pupWiggle));
      void catPos;
      stepLights();
    },
    dispose() {
      scene.remove(birds, chick, pup, rose);
      geo.dispose(); chick.geometry.dispose(); mat.dispose(); birds.dispose();
      pup.geometry.dispose(); /** @type {THREE.Material} */ (pup.material).dispose();
      rose.geometry.dispose(); roseMat.dispose();
      for (const o of skies) /** @type {THREE.MeshBasicMaterial} */ (/** @type {THREE.Mesh} */ (o).material).color.setScalar(1);
    },
  };
  return api;
}
