// Red Rock Desert, the FAR VIEW and the AIR (a beauty pass). Before, thirteen huge flat-topped drums stood 20 to 30 m high round the flats like a wall (the biggest thing in every picture, and one of them right behind
// the Long Span). Here the skyline is THREE RANGES, one behind the next, the way a red-rock plateau country really looks from its floor: a low rim of banded mesas nearest, a paler rank of broad mesas behind it, and
// far off a soft blue range with snow on its highest shoulders (no spire, no pinnacle: every shape is broad, with a stepped shelf and rounded shoulders, none comes to a point). Each rank is hazier and bluer than the one in
// front (air scatters light, so distance is haze; the colours are baked, because the place's fog ends at 240 m and the ranges are drawn without it), its foot dissolves into the warm haze of the horizon, the faces toward the
// low afternoon sun are warmed, and the ranges stand low to the north so the Long Span's sky stays open behind it.
// And CLOUD SHADOWS: a few soft dark patches drift east over the flats on the wind, so the red ground has light and shade that move. One see-through layer, laid flat just over the ground (about 450 triangles).
// Scenery only: no collider, no light, no word, no random draw (hash01 and sines), nothing under the cat's feet that is not already there. The ranges are the world's own skyline (built with the stage, replacing the old
// mesas, fewer meshes than before); the shadows are part of the life: clock-driven by the walk's own dt, one still pleasant frame under reduced motion, LOW lays about half, LITE (bare, rung 7 or more) none.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** One range: its distance from the middle of the place, columns round the ring, the low foothill and the tallest massif above the ground, how many massifs and how wide (radians, half), its three strata colours (foot, middle, cap),
 *  how much haze lies over it, and where snow starts (0 = none). The ring is centred a little north of the middle so it clears the ground's edge (100 m) on every side and stays inside the camera's 300 m on the walk. */
export const RANGES = Object.freeze([
  { r: 112, n: 128, sectors: 32, low: 4.5, top: 19, massifs: 9, wLo: 0.17, wHi: 0.26, foot: 0x7d3526, mid: 0x984430, cap: 0xa85a40, haze: 0.04, snow: 0, north: 0.35, seed: 1 },
  { r: 146, n: 96, sectors: 16, low: 7.5, top: 28, massifs: 8, wLo: 0.18, wHi: 0.28, foot: 0x7d3f30, mid: 0x93503e, cap: 0xa66650, haze: 0.07, snow: 0, north: 0.4, seed: 2 },
  { r: 188, n: 80, sectors: 16, low: 9, top: 32, massifs: 6, wLo: 0.24, wHi: 0.38, foot: 0x34406e, mid: 0x3f4b7e, cap: 0x4f5c90, haze: 0.14, snow: 22, north: 0.6, seed: 3 },
]);
export const FAR = Object.freeze({
  cx: 0, cz: -40, // the middle of the rings (the middle of the 100 x 160 m place)
  sun: Object.freeze({ x: -36, z: -24 }), // the walk's sun (render/rig.js), horizontal part: the faces toward it are warmed
  ground: 0xa56c54, haze: 0xf2ddba, snow: 0xf6f1ee, glow: 0xffd9a0, // the horizon's warm haze (the plan's look.horizon), the snow, the sun's warmth in the haze
  bake: 0.26, // how much of its colour a range keeps before its haze is laid on (the old mesas were lit by the sun, these are painted, and must not outshine the flats)
  // each range is drawn in separate arcs (R.sectors of them) (their ends 4 mm apart, which no eye can see), so no piece of it spans the place: nothing here is one solid wall round the cat (test/solidprops.test.js)
  skirt: 14, // how far inside its ring a range's foot reaches (it starts level with the ground, where the ground ends at 100 m, in the ground's own far colour)
});
export const CLOUD = Object.freeze({
  speed: 1.1, period: 160, copies: 3, still: 50, alpha: 0.1, lift: 0.075, // drift in metres a second; the field repeats every 160 m; a still frame shows the field 50 m along (a patch over the flats, one over the Long Span, one over the wash)
  // [u along the drift, z, half length, half width]: four broad patches to a period (real cloud shadows are far wider than a field), the second and the fourth only on LOW
  blobs: Object.freeze([[14, -92, 38, 24], [150, -40, 42, 27], [98, -104, 36, 22], [60, 14, 36, 24]]),
  low: Object.freeze([1, 3]),
  shade: 0x2d2a4c,
});

/** @param {Tier} tier  'high', 'low' (about half) or 'lite' (none). */
export function farLevel(tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

const NORTH = -Math.PI / 2;
const wrap = (/** @type {number} */ d) => Math.abs(((d + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
const ss = THREE.MathUtils.smoothstep;

/** The massifs of one range: where each stands (angle), its height, its half-width (radians). Broad shapes only. */
export function massifs(/** @type {number} */ ring) {
  const R = RANGES[ring];
  const out = [];
  for (let k = 0; k < R.massifs; k++) {
    out.push({
      at: ((k + 0.2 + hash01(k, R.seed, 5) * 0.6) / R.massifs) * Math.PI * 2,
      h: R.low + (R.top - R.low) * (0.3 + 0.7 * hash01(k, R.seed, 6) ** 1.2),
      w: R.wLo + (R.wHi - R.wLo) * hash01(k, R.seed, 7),
    });
  }
  return out;
}

/** The height above the ground at each column of a range: a rolling foothill and the massifs, each a stepped mesa (a wide shelf at about 0.7 of its height and a narrower butte on it) with rounded shoulders, lower to the north. */
export function ridgeHeights(/** @type {number} */ ring) {
  const R = RANGES[ring], ms = massifs(ring), out = [];
  for (let i = 0; i < R.n; i++) {
    const a = (i / R.n) * Math.PI * 2;
    let h = R.low * (0.7 + 0.18 * Math.sin(a * 3 + ring) + 0.12 * Math.sin(a * 7 + ring * 2));
    for (const m of ms) {
      const d = wrap(a - m.at) / m.w;
      if (d >= 1) continue;
      const shelf = 1 - ss(d, 0.34, 1), butte = 1 - ss(d, 0.08, 0.55);
      h = Math.max(h, m.h * (0.66 * shelf + 0.34 * butte) * (1 + 0.04 * Math.sin(i * 0.9 + m.at * 5)));
    }
    const clear = 1 - (1 - R.north) * Math.exp(-((wrap(a - NORTH) / 0.6) ** 2)); // the sky behind the Long Span stays open
    out.push(h * clear);
  }
  return out;
}

const mix = (/** @type {THREE.Color} */ c, /** @type {number} */ hex, /** @type {number} */ k) => c.lerp(new THREE.Color(hex), k);

/** The three ranges as one geometry with vertex colours: four rows a column (the foot under the ground, then the foot-slope, the shelf and the cap), banded dark to pale, hazier toward the foot, warm toward the sun, snow on the high shoulders. */
export function rangesGeometry() {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  const sunA = Math.atan2(FAR.sun.z, FAR.sun.x);
  RANGES.forEach((R, ring) => {
    const hs = ridgeHeights(ring), per = R.n / R.sectors;
    for (let sec = 0; sec < R.sectors; sec++) {
      const first = pos.length / 3;
      for (let j = 0; j <= per; j++) {
        const i = sec * per + j, a = (i / R.n) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), h = hs[i % R.n];
        const warm = Math.max(0, Math.cos(a - sunA)) ** 2, eps = j === per ? 0.004 : 0;
        const rows = [[-0.05, FAR.ground, 0, FAR.skirt], [h * 0.4, R.foot, 0.1, 0], [h * 0.72, R.mid, 0.06, 0], [h, R.cap, 0, 0]];
        rows.forEach(([y, hex, hz, inset], k) => {
          const c = new THREE.Color(hex);
          const jit = (hash01(i % R.n, ring, 11 + k) - 0.5) * 0.05; // a little unevenness in every band
          if (k) { // the foot row is the colour of the far ground it rises from; the rest is banded, hazed and warmed
            c.multiplyScalar((1 + jit) * FAR.bake);
            mix(c, FAR.haze, Math.min(1, R.haze + hz * (1 - R.haze)));
            mix(c, FAR.glow, 0.05 * warm * (k + 1) / 4);
          }
          if (R.snow && k === 3) mix(c, FAR.snow, ss(y, R.snow, R.snow + 5) * 0.95);
          if (R.snow && k === 2) mix(c, FAR.snow, ss(y, R.snow + 4, R.snow + 9) * 0.5);
          pos.push(FAR.cx + ca * (R.r - inset + eps), y, FAR.cz + sa * (R.r - inset + eps));
          col.push(c.r, c.g, c.b);
        });
      }
      for (let j = 0; j < per; j++) for (let k = 0; k < 3; k++) {
        const p = first + j * 4 + k, q = first + (j + 1) * 4 + k;
        idx.push(p, p + 1, q, q, p + 1, q + 1); // faces the middle of the place
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** The skyline mesh, drawn without fog (its haze is painted) and without light (its light is painted too, like the other worlds' far ranges), casting and taking no shadow. Added to the scene by the stage's draw. */
export function createRanges() {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(rangesGeometry(), mat);
  mesh.name = 'redrockdesert:far';
  mesh.frustumCulled = false; // a ring round the whole place is the whole place anyway
  Object.assign(mesh.userData, { noCast: true, noMerge: true, noContactShadow: true });
  mesh.castShadow = false; mesh.receiveShadow = false;
  return mesh;
}

/** The patches of one period at a level ('high' all four, 'low' two, 'lite' none), repeated `copies` times along the drift. */
export function cloudPlan(/** @type {string} */ level) {
  if (level === 'lite') return /** @type {number[][]} */ ([]);
  const out = /** @type {number[][]} */ ([]);
  for (let c = 0; c < CLOUD.copies; c++) CLOUD.blobs.forEach((b, i) => { if (level === 'high' || CLOUD.low.includes(i)) out.push([b[0] + c * CLOUD.period, b[1], b[2], b[3], i + c * 4]); });
  return out;
}

/** The shadows as one geometry flat on the ground: each patch a soft three-ring disc (alpha strongest at the heart, nothing at the rim), its outline uneven. */
export function cloudGeometry(/** @type {string} */ level) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  const c = new THREE.Color(CLOUD.shade), SEG = 10;
  for (const [u, z, hu, hz, n] of cloudPlan(level)) {
    const base = pos.length / 3;
    pos.push(u, CLOUD.lift, z); col.push(c.r, c.g, c.b, CLOUD.alpha);
    for (let ring = 1; ring <= 2; ring++) for (let s = 0; s < SEG; s++) {
      const a = (s / SEG) * Math.PI * 2, wob = 0.86 + 0.28 * hash01(n, s, 93 + ring), f = ring === 1 ? 0.55 : 1;
      pos.push(u + Math.cos(a) * hu * f * wob, CLOUD.lift, z + Math.sin(a) * hz * f * wob);
      col.push(c.r, c.g, c.b, ring === 1 ? CLOUD.alpha * 0.65 : 0);
    }
    for (let s = 0; s < SEG; s++) {
      const s2 = (s + 1) % SEG, i1 = base + 1 + s, i2 = base + 1 + s2, o1 = base + 1 + SEG + s, o2 = base + 1 + SEG + s2;
      idx.push(base, i2, i1, i1, o2, o1, i1, i2, o2); // faces up
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  return g;
}

/** Where the field of shadows lies `t` seconds into the drift, as the mesh's x (a still frame when `t` is null). The field is laid so that [-P, P] is always covered. */
export const cloudX = (/** @type {number | null} */ t) => -2 * CLOUD.period + (t === null ? CLOUD.still : (Math.max(0, t) * CLOUD.speed) % CLOUD.period);

/** Lays the cloud shadows on the scene; returns `update(dt)` (the drift), `shade` and `dispose`, or null when LITE lays nothing. */
export function addCloudShadows(/** @type {THREE.Scene} */ scene, /** @type {Tier} */ tier, /** @type {boolean} */ still = false) {
  const level = farLevel(tier);
  if (level === 'lite') return null;
  const geo = cloudGeometry(level);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const shade = new THREE.Mesh(geo, mat);
  shade.name = 'redrockdesert:cloudshade';
  shade.castShadow = false; shade.receiveShadow = false; shade.frustumCulled = false; shade.renderOrder = 2;
  Object.assign(shade.userData, { noMerge: true, noCast: true, noContactShadow: true });
  let clock = 0, done = false;
  shade.position.set(cloudX(still ? null : 0), 0, 0);
  scene.add(shade);
  return {
    shade,
    update(/** @type {number} */ dt) { if (still || done || !(dt > 0)) return; clock += Math.min(dt, 0.25); shade.position.x = cloudX(clock); },
    dispose() { if (done) return; done = true; scene.remove(shade); geo.dispose(); mat.dispose(); },
  };
}
