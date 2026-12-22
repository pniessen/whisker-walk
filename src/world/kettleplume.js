// GEYSER BASIN: THE BIG GEYSER'S PLUME (the beauty pass). One instanced mesh of soft, round puffs, drawn in a single call: a dense white column that rises from the crater in surges,
// a broad steam cloud that drifts off down-wind at the top (blue-grey underneath, so it stands out from the pale sky), spray falling back in long white streaks, a foam of
// splash at the foot, and a soft rising wisp over each of the six small vents. How high and how thick the column is comes from the story's own eruption (kettleerupt.js: its
// timing, up, hang and settle, is untouched); with no eruption going the big one only breathes a low wisp. The cloud lingers a few seconds after the column falls.
// Every puff's place is a pure function of the plume's own clock (and hash01), never a random number or the wall clock; reduced motion holds one still frame; LOW draws about
// half the puffs; LITE (the bare rung) draws none. Nothing here is solid and nothing casts a shadow.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { erupt } from './kettleerupt.js';
import { CRATER_Y } from './kettlemound.js';
import * as P from './kettleplan.js';

export const TOP = 6.8; // metres the column's top reaches over the crater at full height (the story's plume is 12 m of particles; this one is drawn to fit the view from the deck and the path)
export const IDLE = 0.14; // how high the big one breathes when nothing is going on (a low wisp)
export const STILL_T = 2.2; // the clock reduced motion holds
const COLUMN = 10, FOAM = 2, CLOUD = 5, SPRAY = 6, PER_VENT = 2;
const WIND = [0.96, 0.28]; // the way the steam drifts (east, a little south)
const WHITE = [1, 1, 1], MIST = [0.78, 0.85, 0.96];

/** @typedef {{ kind: 'col' | 'foam' | 'cloud' | 'spray' | 'vent', k: number, v: number }} Slot */
const clamp01 = (/** @type {number} */ x) => Math.max(0, Math.min(1, x));
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const fract = (/** @type {number} */ x) => x - Math.floor(x);

/** The rung a tier asks for: 'lite' (none), 'low' (half) or 'high'. */
export function plumeRung(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 'high';
  if (tier.bare === true || (tier.rung ?? 0) >= 7 || tier.name === 'lite' || tier.shadows === false) return 'lite';
  return tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The slots, dealt round-robin across the kinds so that the first half is a fair half of every kind (LOW draws that half). */
export function plumeSlots() {
  /** @type {Slot[][]} */ const groups = [[], [], [], [], []];
  for (let k = 0; k < COLUMN; k++) groups[0].push({ kind: 'col', k, v: 0 });
  for (let k = 0; k < CLOUD; k++) groups[1].push({ kind: 'cloud', k, v: 0 });
  for (let k = 0; k < SPRAY; k++) groups[2].push({ kind: 'spray', k, v: 0 });
  for (let k = 0; k < FOAM; k++) groups[3].push({ kind: 'foam', k, v: 0 });
  P.VENTS.forEach((_v, v) => { for (let k = 0; k < PER_VENT; k++) groups[4].push({ kind: 'vent', k, v }); });
  /** @type {Slot[]} */ const out = [];
  for (let i = 0; groups.some((g) => i < g.length); i++) for (const g of groups) if (i < g.length) out.push(g[i]);
  return out;
}

/** One soft puff: a small sphere with a bright top and a blue-grey belly (vertex colours), smooth-shaded. */
function puffGeometry() {
  const g = new THREE.SphereGeometry(1, 7, 5);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const t = clamp01((p.getY(i) + 1) / 2), k = 0.7 + 0.3 * smooth(0.1, 0.9, t);
    col[i * 3] = k * 0.95; col[i * 3 + 1] = k * 0.98; col[i * 3 + 2] = Math.min(1, k + 0.1 * (1 - t));
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** The plume, put into `group`. Returns { update(dt), mesh, count, dispose() }; with LITE it draws nothing at all (mesh null). */
export function createPlume(/** @type {THREE.Group} */ group, /** @type {{ still?: boolean, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} */ o = {}) {
  const rung = plumeRung(o.tier), still = !!o.still;
  if (rung === 'lite') return { update() {}, mesh: /** @type {THREE.InstancedMesh | null} */ (null), count: 0, dispose() {}, pose: () => /** @type {number[][]} */ ([]), state: () => ({ frames: 0, time: 0, fume: 0 }) };
  const slots = plumeSlots(), total = slots.length, count = rung === 'low' ? Math.ceil(total / 2) : total;
  const geo = puffGeometry();
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x6c7a92, emissiveIntensity: 0.7 });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = 'kettle:plume';
  mesh.frustumCulled = false;
  mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(mesh);

  const gx = P.GEYSER.x, gz = P.GEYSER.z, thin = rung === 'low' ? 1.3 : 1; // (LOW has half the puffs, each a little fatter)
  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  let time = still ? STILL_T : 0, fume = 0, frames = 0;
  /** @type {number[][]} */ const posed = [];
  /** @param {number} i @param {number} x @param {number} y @param {number} z @param {number} sx @param {number} sy @param {number} sz @param {number[]} c */
  const put = (i, x, y, z, sx, sy, sz, c) => {
    dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set((hash01(i, 1, 95) - 0.5) * 0.9, i * 1.3, (hash01(i, 2, 95) - 0.5) * 0.9); dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix); mesh.setColorAt(i, tint.setRGB(c[0], c[1], c[2]));
    posed[i] = [x, y, z, Math.max(sx, sy, sz)];
  };
  const mix = (/** @type {number} */ t) => [WHITE[0] + (MIST[0] - WHITE[0]) * t, WHITE[1] + (MIST[1] - WHITE[1]) * t, WHITE[2] + (MIST[2] - WHITE[2]) * t];

  function draw() {
    const lvl = Math.max(IDLE, erupt.level), t = time;
    const pulse = 0.9 + 0.1 * Math.sin(t * 2.4) + 0.05 * Math.sin(t * 5.1 + 1.3); // the surges: the column swells and sinks
    const H = TOP * lvl * pulse, rb = 0.25 + 0.8 * lvl, y0 = CRATER_Y;
    for (let i = 0; i < count; i++) {
      const { kind, k, v } = slots[i];
      if (kind === 'col') {
        const u = fract(k / COLUMN + t * 0.2 * (0.6 + 0.8 * lvl));
        const grow = smooth(0, 0.1, u) * (1 - smooth(0.86, 1, u)), r = rb * (1 + 1.5 * u) * grow * thin;
        const sway = Math.sin(t * 1.3 + k * 1.9) * 0.2 * rb * u, d = u * u * H * 0.16, jr = 0.8 + 0.45 * hash01(k, 8, 90), jx = (hash01(k, 9, 90) - 0.5) * 0.9 * r, jz = (hash01(k, 10, 90) - 0.5) * 0.9 * r;
        put(i, gx + WIND[0] * d + sway + jx, y0 + 0.2 + u * H, gz + WIND[1] * d + jz, r * jr, r * jr * 0.85, r * jr, mix(u * 0.55));
      } else if (kind === 'foam') {
        const r = (0.9 + 0.7 * lvl) * (1 + 0.1 * Math.sin(t * 3 + k * 2)) * smooth(0.1, 0.4, lvl);
        put(i, gx + (k ? 0.5 : -0.5), y0 + 0.2, gz + (k ? -0.3 : 0.4), r, r * 0.6, r, WHITE);
      } else if (kind === 'cloud') {
        const a = k * 2.399 + t * 0.05, rad = 0.4 + 1.9 * hash01(k, 3, 90), size = (2.3 + 1.2 * hash01(k, 4, 90)) * smooth(0.2, 0.7, fume) * thin;
        const cx = gx + WIND[0] * (fume * TOP * 0.2), cz = gz + WIND[1] * (fume * TOP * 0.2);
        put(i, cx + Math.cos(a) * rad * (0.6 + fume), y0 + TOP * (0.58 + 0.4 * fume) * pulse * 0.97 + 0.5 * (k % 2) + 0.7 * smooth(0, 1, hash01(k, 5, 90)), cz + Math.sin(a) * rad * 0.8 * (0.6 + fume), size, size * 0.52, size, mix(0.45 + 0.2 * hash01(k, 6, 90)));
      } else if (kind === 'spray') { // the fringe: white spray and steam curling off the column's upper half and falling back round it
        const s = fract(t * 0.26 + k / SPRAY), a = k * (Math.PI * 2 / SPRAY) + 0.7, on = smooth(0.3, 0.7, lvl);
        const d = (rb * 1.2 + 0.9 * Math.sin(s * 1.5)) * (0.6 + 0.4 * lvl), top = y0 + H * 0.78, y = Math.max(y0 * 0.6, top * (1 - Math.pow(s, 1.8)) + 0.4), fade = (smooth(0, 0.12, s) * (1 - smooth(0.8, 1, s))) * on, r = 0.85 * fade * thin * (0.8 + 0.4 * hash01(k, 12, 90));
        put(i, gx + Math.cos(a) * d + WIND[0] * s * 1.2, y, gz + Math.sin(a) * d, r, r * 0.9, r, mix(0.12 + 0.3 * s));
      } else {
        const vent = P.VENTS[v], u = fract(t * 0.3 + k * 0.5 + hash01(v, 7, 90)), r = (0.16 + 0.5 * u) * (1 - smooth(0.7, 1, u)) * smooth(0, 0.12, u) * thin;
        put(i, vent.x + WIND[0] * u * u * 1.2, 0.6 + u * 2.3, vent.z + WIND[1] * u * u * 1.2, r, r * 0.9, r, mix(0.2 + 0.5 * u));
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  function update(/** @type {number} */ dt) {
    frames++;
    const step = Math.min(Math.max(dt, 0), 0.1), want = Math.max(IDLE, erupt.level);
    if (still) fume = want >= 0.5 ? want : 0;
    else { time += step; fume += (want >= 0.5 ? want - fume : -fume) * (1 - Math.exp(-step * (want > fume ? 1.8 : 0.3))); } // the cloud builds quickly and lingers
    draw();
  }
  update(0);
  frames = 0;
  return {
    update, mesh, count,
    /** Where every puff is now: [x, y, z, size] (a test reads it). */
    pose: () => posed.slice(0, count).map((p) => p.slice()),
    state: () => ({ frames, time, fume }),
    dispose() { group.remove(mesh); geo.dispose(); mat.dispose(); mesh.dispose(); },
  };
}
