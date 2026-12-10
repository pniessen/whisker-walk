// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 12 (2026-11-28), polishing the earlier weak spots. Lives in the lazy story stage (junglestagestory.js); nothing here is in the start-up chunk.
//   * RAIN AFTER THE CANOPY: when a shower ends, for about nine seconds the leaves go on letting go of it. Beads swell on leaf tips round her, fall and land in a ring on the ground
//     (a puddle ripple), thinning out as the leaves dry; the frogs on their pads each puff a throat and croak, one answering the next. All of it is ONE small pooled normal-blend
//     Points (a drop crosses bright leaves and sky, so it is not additive), every point a pure function of the walk's clock, her place and one eased envelope: nothing is allocated
//     per frame and nothing grows. The shower's end is read off the rain's own strength (down through 0.04 after being over 0.3).
//   * THE FIELD DESK (drawn once into the non-casting bucket, net zero triangles: paid for by stones that no longer draw their buried half): a cord of drying herbs between the
//     veranda's west posts and a field journal open on the grass by the steps with its pencil, a pressed leaf and two lines of notes.
//   * the muddy paw prints on the path (junglebeauty4.js) are 1.7 times the size, in a darker mud, so they read at the walk's camera.
// Reduced motion: no drops, rings or puffs; the frogs still croak (sound is not motion). The lower rungs draw fewer drops. The bare rung hides every Points in one place (render/baregate.js).
// No random draw at run time, no clock read (time arrives from the caller), no word, no collider, no gameplay.
// =============================================================================
import * as THREE from 'three';
import * as P from './jungleplan.js';
import { paint } from './jungleparts.js';
import { tri3 } from './junglebeauty4.js';
import { rungOf } from './junglesparkle.js';
import { hash } from './junglebeauty14.js';

const TAU = Math.PI * 2;

export const AFTER = Object.freeze({ drops: Object.freeze({ high: 26, low: 15, lite: 7 }), ring: 8, span: 9, box: 5, fall: 0.6, hang: 0.5, land: 0.8, startAt: 0.3, stopAt: 0.04 });
const PER = 1 + AFTER.ring; // points per drop: the bead (or falling drop), then its ring on the ground

/** How strongly the leaves are dripping `age` seconds after the shower ended (0 before it, up in a second, then easing away over AFTER.span). Pure. */
export function envAt(/** @type {number} */ age) {
  if (!(age >= 0) || age >= AFTER.span) return 0;
  if (age < 1) return age;
  const k = 1 - (age - 1) / (AFTER.span - 1);
  return k * Math.sqrt(k);
}

const wrap = (/** @type {number} */ v, /** @type {number} */ c) => ((((v - c) % (2 * AFTER.box)) + 2 * AFTER.box) % (2 * AFTER.box)) - AFTER.box + c;
/** Point k (0 the bead / the falling drop, 1..AFTER.ring its ring) of drop i at walk time t with the cat at (cx, cz) and the shower ended `endT` (a time, or -1e9): fills out { x, y, z, a, size }. Pure. */
/** @param {number} i @param {number} k @param {number} t @param {number} cx @param {number} cz @param {number} endT @param {{ x: number, y: number, z: number, a: number, size: number }} out */ export function dropPoint(i, k, t, cx, cz, endT, out) { // (cx, cz) is the middle of the drip box: the caller puts it ahead of her, where the camera looks
  const T = 1.9 + 1.1 * hash(i * 7 + 1); const ph = hash(i * 13 + 3) * T;
  const c = (t + ph) / T; const n = Math.floor(c); const s = (c - n) * T;
  const env = envAt(n * T - ph - endT); // the drip's own cycle starts when the leaf has swelled: dry leaves stop letting go
  out.a = 0; out.size = 0.1; out.x = cx; out.y = -50; out.z = cz;
  if (!(hash(n * 29 + i * 5 + 7) < env * 0.92)) return out;
  const x = wrap(hash(n * 17 + i * 3 + 1) * 2 * AFTER.box, cx); const z = wrap(hash(n * 17 + i * 3 + 2) * 2 * AFTER.box, cz);
  const g = P.jungleY(x, z); const top = g + 2.6 + 1.6 * hash(n * 17 + i * 3 + 3);
  const hangEnd = AFTER.hang; const landAt = hangEnd + AFTER.fall;
  if (k === 0) {
    if (s < hangEnd) { const u = s / hangEnd; out.x = x; out.z = z; out.y = top - 0.05 * u; out.size = 0.3 + 0.2 * u * u; out.a = 0.8 + 0.2 * u; } // a bead swells on the leaf tip
    else if (s < landAt) { const f = (s - hangEnd) / AFTER.fall; out.x = x; out.z = z; out.y = Math.max(g + 0.04, top - 0.05 - (top - g - 0.05) * f * f); out.size = 0.42; out.a = 1; } // and lets go
    return out;
  }
  if (s >= landAt && s < landAt + AFTER.land) { // a ring opens where it lands
    const u = (s - landAt) / AFTER.land; const rad = 0.12 + 0.75 * (1 - (1 - u) * (1 - u)); const a = ((k - 1) / AFTER.ring) * TAU + i;
    out.x = x + Math.cos(a) * rad; out.z = z + Math.sin(a) * rad; out.y = g + 0.05; out.size = 0.4; out.a = (1 - u) ** 1.1;
  }
  return out;
}

/** One frog's throat: how bright it puffs `d` seconds after its croak (two quick pulses, fading). Pure. */
export const puff = (/** @type {number} */ d) => (d < 0 || d > 1.2 ? 0 : Math.exp(-3.2 * d) * (0.55 + 0.45 * Math.cos((d / 0.16) * TAU)));

// ---- the field desk (still pieces in stage b's non-casting bucket) ---------------------------------------------------------------------------------------------------
const DECK = P.LODGE.deck + 0.1;
export const DESK = Object.freeze({ herbs: Object.freeze({ x0: -7.5, x1: -4.8, z: P.LODGE.z1 - 0.4, y: DECK + 1.5 }), journal: Object.freeze([-8.3, 21.5]) });
const HERBS = Object.freeze([0x3f8a2a, 0x8aa040, 0x8a4ac8, 0xe0a820, 0x2f7a40, 0xd8407a]);
/** The desk's pieces: [geometry, hex, jitter], placed in the world. Pure. */
export function beauty12Parts() {
  const out = /** @type {[THREE.BufferGeometry, number, number][]} */ ([]);
  const put = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, j = 0) => out.push([geo, hex, j]);
  const F = [0, 0, 1];
  { const { x0, x1, z, y } = DESK.herbs; // a cord, and six small bundles hung head-down from it
    put(tri3([x0, y + 0.04, z], [x1, y + 0.04, z], [x1, y - 0.06, z], F), 0xf6efd2); put(tri3([x0, y + 0.04, z], [x1, y - 0.06, z], [x0, y - 0.06, z], F), 0xf6efd2); // pass 14: a pale, thicker cord, so it does not blend into the bunting behind it
    for (let i = 0; i < HERBS.length; i++) { const x = x0 + 0.15 + i * ((x1 - x0 - 0.3) / (HERBS.length - 1)); put(new THREE.ConeGeometry(0.17, 0.74, 4, 1, true).rotateX(Math.PI).rotateY(i).translate(x, y - 0.44, z), HERBS[i], i); }
  }
  { const [x, z] = DESK.journal; const y = P.jungleY(x, z) + 0.035; const yaw = 0.5; const K = 1.6; const r = (/** @type {number} */ px, /** @type {number} */ pz) => [x + Math.cos(yaw) * px * K + Math.sin(yaw) * pz * K, y, z - Math.sin(yaw) * px * K + Math.cos(yaw) * pz * K]; // drawn at 1.6 times so it reads from the walk's camera
    const q = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ d, /** @type {number} */ hex, lift = 0) => { const L = (/** @type {number[]} */ p) => [p[0], p[1] + lift, p[2]]; put(tri3(L(a), L(b), L(c)), hex); put(tri3(L(a), L(c), L(d)), hex); };
    q(r(-0.34, -0.24), r(0.34, -0.24), r(0.34, 0.24), r(-0.34, 0.24), 0x7a4a2a); // the cover
    q(r(-0.31, -0.21), r(-0.015, -0.21), r(-0.015, 0.21), r(-0.31, 0.21), 0xf4ecd0, 0.012); q(r(0.015, -0.21), r(0.31, -0.21), r(0.31, 0.21), r(0.015, 0.21), 0xf4ecd0, 0.012); // two pages
    put(tri3(r(-0.26, -0.1), r(-0.06, -0.1), r(-0.26, -0.06)), 0x4a5a6a); put(tri3(r(-0.26, 0.04), r(-0.1, 0.04), r(-0.26, 0.08)), 0x4a5a6a); // two lines of notes
    put(tri3(r(0.08, -0.12), r(0.24, 0.0), r(0.1, 0.1)), 0x4f9a44); // a pressed leaf
    const pc = new THREE.ConeGeometry(0.02, 0.48, 3, 1, true).rotateZ(Math.PI / 2).rotateY(-0.35).translate(0.2, 0.03, 0.48).rotateY(yaw).translate(x, y + 0.03, z); put(pc, 0xf0c020); // the pencil
  }
  return out;
}
export function drawBeauty12(/** @type {ReturnType<typeof import('./jungleparts.js').createKit>} */ kit, /** @type {{ paint: THREE.Material }} */ M) {
  for (const [geo, hex, j] of beauty12Parts()) kit.put('paint', M.paint, paint(geo, hex, j), { noCast: true });
}

// ---- the rain after the canopy (a small normal-blend Points, lazy) -----------------------------------------------------------------------------------------------------
function dotCanvasTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')); const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.7, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** The drops, rings and frog throats. `frogs` is the creatures' frog list (x, y, z, shown); `sing(k)` is the voice-capped croak (optional). update(dt, t, catPos, rain). @param {{ scene: THREE.Scene, tier?: Parameters<typeof rungOf>[0], reducedMotion?: boolean, frogs?: { x: number, y: number, z: number, shown?: number }[], sing?: ((k: number) => unknown) | null }} opts */
export function createJungleAfterRain({ scene, tier = null, reducedMotion = false, frogs = /** @type {{ x: number, y: number, z: number, shown?: number }[]} */ ([]), sing = /** @type {((k: number) => unknown) | null} */ (null) }) {
  const rung = rungOf(tier);
  const nD = AFTER.drops[rung]; const nF = Math.min(frogs.length, rung === 'lite' ? 1 : 4);
  const nP = reducedMotion ? 0 : nD * PER + nF;
  /** @type {{ endT: number, armed: boolean, nextCroak: number, croaks: number, active: boolean, wasActive?: boolean }} */ const st = { endT: -1e9, armed: false, nextCroak: 0, croaks: 0, active: false };
  const puffT = new Float32Array(Math.max(1, nF)).fill(-9);
  let pts = /** @type {THREE.Points | null} */ (null); let tex = /** @type {THREE.CanvasTexture | null} */ (null); let geo = /** @type {THREE.BufferGeometry} */ (/** @type {unknown} */ (null)); let mat = /** @type {THREE.PointsMaterial | null} */ (null); let pos = /** @type {Float32Array} */ (/** @type {unknown} */ (null)); let aA = /** @type {Float32Array} */ (/** @type {unknown} */ (null)); let aS = /** @type {Float32Array} */ (/** @type {unknown} */ (null));
  if (nP > 0) {
    pos = new Float32Array(nP * 3); aA = new Float32Array(nP); aS = new Float32Array(nP); const col = new Float32Array(nP * 3);
    for (let i = 0; i < nD; i++) { for (let k = 0; k < PER; k++) { const o = (i * PER + k) * 3; const c = k === 0 ? [0.38, 0.66, 1] : [0.7, 0.88, 1]; col[o] = c[0]; col[o + 1] = c[1]; col[o + 2] = c[2]; } }
    for (let j = 0; j < nF; j++) { const o = (nD * PER + j) * 3; col[o] = 0.86; col[o + 1] = 1; col[o + 2] = 0.66; }
    for (let i = 0; i < nP; i++) pos[i * 3 + 1] = -50;
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(aS, 1)); geo.setAttribute('aA', new THREE.BufferAttribute(aA, 1));
    tex = dotCanvasTexture();
    mat = new THREE.PointsMaterial({ map: tex, alphaTest: 0.01, size: 1, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, fog: true }); // normal blend: a drop on a bright leaf stays a drop
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aSize;\nattribute float aA;\nvarying float vA;\nvoid main() {\n vA = aA;').replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying float vA;\nvoid main() {').replace('#include <fog_fragment>', 'gl_FragColor.a *= vA;\n#include <fog_fragment>');
    };
    pts = new THREE.Points(geo, mat); pts.name = 'jungle:afterrain'; pts.frustumCulled = false; pts.renderOrder = 3;
    Object.assign(pts.userData, { noCast: true, noContactShadow: true, noMerge: true });
    scene.add(pts);
  }
  const _p = { x: 0, y: 0, z: 0, a: 0, size: 0 };
  /** @param {number} dt @param {number} t @param {{ x: number, z: number } | null | undefined} catPos */ function update(dt, t, catPos, rain = 0, camera = /** @type {{ position: { x: number, z: number } } | null} */ (null)) {
    if (rain > AFTER.startAt) { st.armed = true; st.endT = -1e9; } else if (rain < AFTER.stopAt && st.armed) { st.armed = false; st.endT = t; st.nextCroak = t + 1.2; } else if (rain >= AFTER.stopAt && st.endT > -1e8) st.endT = -1e9; // a shower coming back ends the drip
    const age = t - st.endT; const env = envAt(age);
    st.active = env > 0;
    if (env > 0.3 && t >= st.nextCroak && nF > 0) { // the frogs answer the rain, one after another
      const j = st.croaks % nF; puffT[j] = t; if (sing) sing(700 + st.croaks * 3); st.croaks++; st.nextCroak = t + 1.3 + 1.9 * hash(st.croaks * 5 + 2);
    }
    if (!pts) return;
    let cx = catPos ? catPos.x : 0; let cz = catPos ? catPos.z : 0;
    if (catPos && camera) { const dx = catPos.x - camera.position.x; const dz = catPos.z - camera.position.z; const L = Math.hypot(dx, dz); if (L > 0.01) { cx += (dx / L) * 3.5; cz += (dz / L) * 3.5; } } // the drip box sits ahead of her, in the view
    if (!st.active && !st.wasActive) return; // nothing to draw (the buffers are already empty)
    for (let i = 0; i < nD; i++) for (let k = 0; k < PER; k++) {
      const q = i * PER + k; dropPoint(i, k, t, cx, cz, st.endT, _p);
      pos[q * 3] = _p.x; pos[q * 3 + 1] = _p.y; pos[q * 3 + 2] = _p.z; aA[q] = _p.a; aS[q] = _p.size;
    }
    for (let j = 0; j < nF; j++) {
      const q = nD * PER + j; const f = frogs[j]; const a = puff(t - puffT[j]) * (f.shown ?? 1);
      pos[q * 3] = f.x; pos[q * 3 + 1] = f.y + 0.14; pos[q * 3 + 2] = f.z + 0.04; aA[q] = a * 0.9; aS[q] = 0.45 + 0.3 * a;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.aA.needsUpdate = true; geo.attributes.aSize.needsUpdate = true;
    st.wasActive = st.active || t - st.endT < AFTER.span + 2; // run on a moment past the end so the last rings fade out and the buffers clear
  }
  return {
    pts, counts: { points: nP, drops: reducedMotion ? 0 : nD, frogs: reducedMotion ? 0 : nF },
    state: st, update,
    dispose() { if (pts) scene.remove(pts); geo?.dispose(); mat?.dispose(); tex?.dispose(); },
  };
}
