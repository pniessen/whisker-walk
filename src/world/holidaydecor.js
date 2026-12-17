// Holiday decor in five places (H6; docs/superpowers/specs/2026-11-27-holiday-merch-design.md D17 to D19, D21).
// A LAZY chunk: walk.js imports it only while a holiday window is open and the Settings choice is not Off, so outside the
// season nothing here is loaded or built. Look-and-find only: no colliders, no prompts, no text, no perches.
//
// Per place, everything is merged: ONE solid mesh (wreaths, stockings, trees, menorah bodies, dreidels, the stall) and ONE glow
// mesh (the steady light bulbs, the candle flames, the tree lights; a basic material, so it reads lit by day and by dusk). So a
// place pays two draws (the Old House four: its parlour's pair, and the menorah on the sill, which rides the sinking wall).
// Positions are hand-placed data (holidayspots.js); only colours and the tiny bow tilt come from the decor's own seeded stream
// (never walkRng, never Math.random), so no other draw moves and two co-walkers see the same place.
//
// Equal care for both holidays (D1, D18): Christmas gives the wreaths, trees and stockings; Hanukkah the menorahs (nine lights,
// the shamash set higher, one more candle lit each night by nightOf, left to right) and the dreidel-and-gelt stall; Winter
// Lights the steady strings of lights that show whenever any of them is on. No Star of David, no cross, no figure, no text.
// Reduced motion freezes the glow; a slow pulse under 1 Hz otherwise; the low rungs draw fewer bulbs and no pulse.
// The few three.js classes this drawing needs are handed in by the walk (bind, below) and never imported here: a chunk that
// imports `three` itself makes the bundler split three.core out of the start-up bundle, which costs a kilobyte of start-up for a
// chunk the walk fetches only in a season. (Handing in the whole namespace would defeat tree-shaking: 35 kB. Only these.)
let THREE = /** @type {typeof import('three')} */ (/** @type {unknown} */ (null));
export const NEEDS = Object.freeze(['BufferGeometry', 'BufferAttribute', 'BoxGeometry', 'ConeGeometry', 'CylinderGeometry', 'OctahedronGeometry', 'TorusGeometry', 'Mesh', 'MeshStandardMaterial', 'MeshBasicMaterial', 'Group']);
// `classes` are those, in NEEDS order (an array: the names are not repeated in the start-up bundle)
export function bind(/** @type {unknown[]} */ classes) { THREE = /** @type {typeof import('three')} */ (Object.fromEntries(NEEDS.map((k, i) => [k, classes[i]]))); }
import { activeHolidays, nightOf } from '../holidays.js'; import { deco } from '../cues.js';
import { NEIGHBORHOOD, PARK, FARM, MARKET, MARKET_STALLS, HOUSE, SNOWVILLE, WINTER_STRINGS, HOLIDAY_EXTRAS, paletteOf } from './holidayspots.js';
import { addBling, GLOW_ONLY } from './holidaybling.js';
import { treesOf, spiralBulbs, treeBulbR, wheelBulbs, carouselBulbs, helterBulbs, coasterBulbs, moonGroups, rocketBulbs, reefGroups, sealCollar, linesOf, lineBulbs } from './holidaytrees.js';
import { crownTriangles, fitToCrown, onSkirts } from './holidaytreefit.js';
/** @typedef {import('three').BufferGeometry} Geo */
/** @typedef {ReturnType<typeof makeKit> & { own?: Own | null, track?: readonly { x: number, y: number, z: number }[] | null }} Kit */
/** @typedef {import('../types/holidaydecor.js').Own} Own */
/** @typedef {import('../types/holidaydecor.js').Extras} Extras */
/** @typedef {import('../types/holidaydecor.js').Decor} Decor */
/** @typedef {import('../types/holidaydecor.js').Area} Area */
/** @typedef {{ christmas: boolean, hanukkah: boolean, night: number, mixed?: boolean, toys?: boolean }} DecorSet */
/** @typedef {{ rng: () => number, sparse: boolean }} Ctx */
/** @typedef {{ reducedMotion: boolean, sparse: boolean, mixed: boolean, colors: number[] }} Look */
/** @typedef {{ glow?: boolean, tilt?: number, down?: boolean, d?: number, soft?: boolean, arc?: number, flat?: boolean, from?: number, size?: [number, number, number] }} Opts */

// The places that dress (Snowville too since H8: a lit tree in the square, wreaths on the cabin windows, a menorah on a cabin sill).
export const DECOR_PLACES = Object.freeze(['neighborhood', 'house', 'market', 'farm', 'park', 'snowville']);

// Which holidays the decor shows now: { christmas, hanukkah, night } or null (nothing in a window, or Off). `pick` is the
// Settings choice; a chosen holiday that is not in its window falls back to Automatic, as the home flair does.
export function decorSet(pick = 'auto', now = new Date(), opts = {}) {
  if (pick === 'off') return null;
  const on = activeHolidays(now, opts);
  if (!on.length) return null;
  let christmas = on.includes('christmas');
  let hanukkah = on.includes('hanukkah');
  if (pick === 'christmas' && christmas) hanukkah = false;
  else if (pick === 'hanukkah' && hanukkah) christmas = false;
  return { christmas, hanukkah, night: hanukkah ? nightOf(now, opts) : 0 };
}

// Merge non-indexed parts that carry position, normal and color: plain concatenation (no BufferGeometryUtils, so this chunk
// shares nothing with the start-up bundle but three and the leaf modules).
function mergeGeometries(/** @type {Geo[]} */ parts) {
  let n = 0;
  for (const g of parts) n += g.attributes.position.count;
  const out = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3) };
  let at = 0;
  for (const g of parts) {
    for (const k of /** @type {('position' | 'normal' | 'color')[]} */ (['position', 'normal', 'color'])) out[k].set(g.attributes[k].array, at * 3);
    at += g.attributes.position.count;
  }
  const geo = new THREE.BufferGeometry();
  for (const k of /** @type {('position' | 'normal' | 'color')[]} */ (['position', 'normal', 'color'])) geo.setAttribute(k, new THREE.BufferAttribute(out[k], 3));
  return geo;
}

// This stream (the same two functions as src/rng.js, copied: a chunk that imports a start-up module the bundler also shares
// with other chunks gets that module split out of the start-up bundle) and the local uuid swap of world/localuuids.js.
function seedFromCode(/** @type {string} */ code) {
  let h = 0x811c9dc5;
  for (const ch of code.toUpperCase()) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
function mulberry32(/** @type {number} */ seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** @template T @param {string} key @param {() => T} fn @returns {T} */ function withLocalUuids(key, fn) {
  const real = Math.random;
  Math.random = mulberry32(seedFromCode(key));
  try { return fn(); } finally { Math.random = real; }
}

// ---- the colours ----
const GREEN = [0x2f7a4a, 0x3a8a58, 0x2a6a40];
const RED = 0xc23a3a, GOLD = 0xe0b040, WHITE = 0xf4efe4, SILVER = 0xb9c6d8, BLUE = 0x2f5fa8, WIRE = 0x30463a;
const MENORAH_BLUE = 0x4f72ac; // a deep blue-silver: reads against a pale window and the lawn alike
const BULBS_CHRISTMAS = [0xff5a4a, 0xffc84a, 0x7be07b, 0xffe9a8];
const BULBS_HANUKKAH = [0x6aa8ff, 0xf4f8ff, 0xb9d4ff, 0x4f86e0];
const BULBS_BLUEWHITE = [0x6aa8ff, 0xf4f8ff, 0xc3ccd9, 0x4f86e0]; // blue, white and silver: a Winter Lights string's 'bluewhite' palette (its 'warm' one is BULBS_CHRISTMAS)
const BULBS_WINTER = [0xffe9a8, 0xffc84a, 0xb9d4ff, 0xf4f8ff];
const FLAME = 0xffc247;
const DARK_BULB = 0x3b4352; // an unlit bulb: dull slate glass
// in the Treehouse the bulbs ride the rails with no wire against dim leaves, where slate ones read as pairs of black dots (owner 2026-12-10): there an unlit bulb is pale frosted glass
const UNLIT = Object.freeze({ treehouse: 0xaab4c6 });
const RIPPLE_DELAY = 2, RIPPLE_SPAN = 1.6; // seconds of walk time: the tree's lights run bottom to star this long, this long after arrival

// sRGB 0xRRGGBB -> linear floats, as THREE.Color.setHex does under colour management
const lin = (/** @type {number} */ v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
function paint(/** @type {Geo} */ geo, /** @type {number} */ hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  const cr = lin((hex >> 16) & 255), cg = lin((hex >> 8) & 255), cb = lin(hex & 255);
  for (let i = 0; i < n; i++) { col[i * 3] = cr; col[i * 3 + 1] = cg; col[i * 3 + 2] = cb; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// The decor of one place: two part lists (solid, glow), and the record of every object put down (for the tests and the finds).
function makeKit() {
  /** @type {Geo[]} */ const solid = [];
  /** @type {Geo[]} */ const glow = [];
  /** @type {{ kind: string, x: number, y: number, z: number, [k: string]: unknown }[]} */ const items = [];
  const tags = /** @type {Record<number, string>} */ ({}); // glow part index -> 's' (a string bulb) or 't' (a tree bead or the star)
  // A frame: local (lx, ly, lz) at world (x, y, z) turned by yaw, scaled by s.
  const at = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, yaw = 0, s = 1) => {
    const put = (/** @type {Geo[]} */ list, /** @type {Geo} */ geo, /** @type {number} */ hex, /** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz, /** @type {number | undefined} */ tilt = undefined) => {
      if (tilt) geo.rotateZ(tilt);
      geo.scale(s, s, s);
      geo.translate(lx * s, ly * s, lz * s);
      if (yaw) geo.rotateY(yaw);
      geo.translate(x, y, z);
      list.push(paint(geo, hex));
    };
    const F = {
      box: (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz, /** @type {number} */ hex, o = /** @type {Opts} */ ({})) => put(o.glow ? glow : solid, new THREE.BoxGeometry(w, h, d), hex, lx, ly, lz, o.tilt),
      cyl: (/** @type {number} */ rt, /** @type {number} */ rb, /** @type {number} */ h, /** @type {number} */ seg, /** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz, /** @type {number} */ hex, o = /** @type {Opts} */ ({})) => put(o.glow ? glow : solid, new THREE.CylinderGeometry(rt, rb, h, seg), hex, lx, ly, lz, o.tilt),
      cone: (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ seg, /** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz, /** @type {number} */ hex, o = /** @type {Opts} */ ({})) => {
        const g = new THREE.ConeGeometry(r, h, seg);
        if (o.down) g.rotateX(Math.PI);
        put(o.glow ? glow : solid, g, hex, lx, ly, lz, o.tilt);
      },
      ball: (/** @type {number} */ r, /** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz, /** @type {number} */ hex, o = /** @type {Opts} */ ({})) => {
        const g = new THREE.OctahedronGeometry(r, o.d ?? 1); // d 1: 32 triangles, d 0: 8
        if (o.soft) { // smooth-shaded even at d 0: each normal points out from the centre (a polyhedron's detail-0 faces are flat)
          const pos = g.attributes.position, nor = new Float32Array(pos.count * 3);
          for (let i = 0; i < pos.count; i++) { nor[i * 3] = pos.getX(i) / r; nor[i * 3 + 1] = pos.getY(i) / r; nor[i * 3 + 2] = pos.getZ(i) / r; }
          g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        }
        if (o.size) g.scale(...o.size); // stretched about its own middle
        put(o.glow ? glow : solid, g, hex, lx, ly, lz);
      },
      bead: (/** @type {number} */ r, /** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz, /** @type {number} */ hex, grp = '') => { put(glow, new THREE.OctahedronGeometry(r, 0), hex, lx, ly, lz); if (grp) tags[glow.length - 1] = grp; },
      ring: (/** @type {number} */ r, /** @type {number} */ tube, /** @type {number} */ rs, /** @type {number} */ ts, /** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz, /** @type {number} */ hex, o = /** @type {Opts} */ ({})) => {
        const g = new THREE.TorusGeometry(r, tube, rs, ts, o.arc ?? Math.PI * 2);
        if (o.flat) g.rotateX(-Math.PI / 2); // lying on the ground, the arc running from yaw `o.from` round to the right
        if (o.from) g.rotateY(o.from);
        put(solid, g, hex, lx, ly, lz);
      },
    };
    return F;
  };
  return { solid, glow, items, tags, at, wireGlow: false, areaId: '', scene: /** @type {import('three').Object3D | null} */ (null) };
}

// ---- the pieces (each built in its own frame, facing local +z) ----

function wreath(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, r = 0.27, sparse = false) {
  const F = kit.at(x, y, z, yaw);
  F.ring(r, r * 0.3, sparse ? 4 : 5, sparse ? 7 : 9, 0, 0, 0, GREEN[0]);
  F.box(r * 0.55, r * 0.2, r * 0.14, -r * 0.3, -r * 0.95, r * 0.25, RED, { tilt: 0.5 });
  F.box(r * 0.55, r * 0.2, r * 0.14, r * 0.3, -r * 0.95, r * 0.25, RED, { tilt: -0.5 });
  F.box(r * 0.2, r * 0.2, r * 0.18, 0, -r * 0.95, r * 0.28, RED);
  kit.items.push({ kind: 'wreath', x, y, z });
}

// A tree about 1.9 high at scale 1: trunk, three skirts, a star and a scatter of steady lights.
function tree(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ s, /** @type {() => number} */ rng, /** @type {boolean} */ sparse, /** @type {number[]} */ colors) {
  const F = kit.at(x, y, z, yaw, s);
  F.cyl(0.08, 0.1, 0.3, 5, 0, 0.15, 0, 0x6b4a2a);
  const skirts = [[0.62, 0.75, 0.62], [0.48, 0.7, 1.05], [0.34, 0.65, 1.45]];
  skirts.forEach(([r, h, cy], i) => F.cone(r, h, 7, 0, cy, 0, GREEN[i % 3]));
  const n = sparse ? 5 : 11;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const ang = i * 2.4 + rng() * 0.5;
    const cy = 0.45 + t * 1.15;
    const rad = onSkirts(skirts, cy, ang, 0.05);
    F.bead(0.05, Math.sin(ang) * rad, cy, Math.cos(ang) * rad, colors[i % colors.length], 't');
  }
  F.bead(0.1, 0, 1.86, 0, GOLD, 't');
  kit.items.push({ kind: 'tree', x, y, z });
}

// Nine lights: the eight in a row with the shamash in the middle and higher. Lit from the left, one more each night; the
// shamash is lit from the first night. ~0.9 wide, ~0.55 high at scale 1.
export const MENORAH_SLOTS = Object.freeze([-4, -3, -2, -1, 0, 1, 2, 3, 4]); // 0 is the shamash
function menorah(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ s, /** @type {number} */ night) {
  const F = kit.at(x, y, z, yaw, s);
  F.box(0.6, 0.05, 0.22, 0, 0.025, 0, MENORAH_BLUE);
  F.box(0.08, 0.2, 0.08, 0, 0.15, 0, MENORAH_BLUE);
  F.box(0.92, 0.04, 0.06, 0, 0.26, 0, MENORAH_BLUE);
  F.box(0.06, 0.18, 0.06, 0, 0.35, 0, MENORAH_BLUE); // the shamash's pillar
  let lit = 0;
  MENORAH_SLOTS.forEach((slot) => {
    const cx = slot * 0.1;
    const top = slot === 0 ? 0.44 : 0.28;
    F.box(0.04, 0.13, 0.04, cx, top + 0.065, 0, WHITE);
    const on = slot === 0 ? night >= 1 : false;
    if (on) F.cone(0.03, 0.09, 4, cx, top + 0.175, 0, FLAME, { glow: true });
  });
  // the eight, left to right: the first `night` slots (never the middle one) carry a flame
  const eight = MENORAH_SLOTS.filter((q) => q !== 0);
  eight.forEach((slot, k) => {
    if (k < night) { lit++; F.cone(0.03, 0.09, 4, slot * 0.1, 0.28 + 0.175, 0, FLAME, { glow: true }); }
  });
  kit.items.push({ kind: 'menorah', x, y, z, night, lit, lights: MENORAH_SLOTS.length });
}

function stocking(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ hex) {
  const F = kit.at(x, y, z, yaw);
  F.box(0.12, 0.26, 0.07, 0, -0.17, 0, hex);
  F.box(0.19, 0.09, 0.07, 0.035, -0.32, 0, hex);
  F.box(0.15, 0.07, 0.09, 0, -0.035, 0, WHITE);
  kit.items.push({ kind: 'stocking', x, y, z });
}

function dreidel(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ s, /** @type {number} */ hex) {
  const F = kit.at(x, y, z, yaw, s);
  F.box(0.1, 0.1, 0.1, 0, 0.15, 0, hex);
  F.cone(0.0707, 0.1, 4, 0, 0.05, 0, SILVER, { down: true });
  F.cyl(0.012, 0.012, 0.09, 4, 0, 0.245, 0, SILVER);
  kit.items.push({ kind: 'dreidel', x, y, z });
}
function gelt(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ n, s = 1) {
  const F = kit.at(x, y, z, 0, s);
  for (let i = 0; i < n; i++) F.cyl(0.04, 0.04, 0.012, 6, (i % 2) * 0.012, 0.006 + i * 0.013, 0, GOLD);
  kit.items.push({ kind: 'gelt', x, y, z });
}

// A bauble about 0.22 high at scale 1: two cones base to base, a gold cap and a loop.
function ornament(/** @type {Kit} */ kit, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ s, /** @type {number} */ hex) {
  const F = kit.at(x, y, z, yaw, s);
  F.cone(0.11, 0.1, 8, 0, 0.05, 0, hex);
  F.cone(0.11, 0.1, 8, 0, -0.05, 0, hex, { down: true });
  F.cyl(0.035, 0.035, 0.05, 6, 0, 0.125, 0, GOLD);
  F.box(0.015, 0.05, 0.015, 0, 0.17, 0, GOLD);
  kit.items.push({ kind: 'ornament', x, y, z });
}

// A string of steady bulbs along a polyline (a list of [x, y, z]), each gap sagging by `sag` in the middle, `n` bulbs a gap (by default
// about one a metre). The wire is a thin box per gap: its own solid mesh in a decor place, but in the glow mesh (wire first, never
// relit) in an area that has only strings, so that area pays one draw.
function string(/** @type {Kit} */ kit, /** @type {number[][]} */ points, /** @type {number | null} */ n, /** @type {number} */ sag, /** @type {() => number} */ rng, /** @type {number[]} */ colors, /** @type {boolean} */ sparse) {
  const F = kit.at(0, 0, 0);
  for (let k = 1; k < points.length; k++) {
    const a = points[k - 1], b = points[k];
    const gap = n ?? Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.9));
    const bulbs = sparse ? Math.max(2, Math.ceil(gap / 2)) : gap;
    let prev = /** @type {number[] | null} */ (null);
    for (let i = 0; i <= bulbs; i++) {
      const t = i / bulbs;
      const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * Math.sin(Math.PI * t), a[2] + (b[2] - a[2]) * t];
      if (prev) {
        const dx = p[0] - prev[0], dy = p[1] - prev[1], dz = p[2] - prev[2];
        const len = Math.hypot(dx, dy, dz);
        const g = new THREE.BoxGeometry(len, 0.022, 0.022);
        g.rotateZ(Math.atan2(dy, Math.hypot(dx, dz)));
        g.rotateY(-Math.atan2(dz, dx));
        g.translate((p[0] + prev[0]) / 2, (p[1] + prev[1]) / 2, (p[2] + prev[2]) / 2);
        (kit.wireGlow ? kit.glow : kit.solid).push(paint(g, WIRE));
      }
      if (i > 0 && i < bulbs) F.bead(0.1, p[0], p[1] - 0.06, p[2], colors[Math.floor(rng() * colors.length)], 's');
      prev = p;
    }
  }
  kit.items.push({ kind: 'string', x: points[0][0], y: points[0][1], z: points[0][2] });
}
// every string the table (holidayspots.js WINTER_STRINGS) has for a place. With `set.mixed` (Automatic: the Winter Lights mix) each string takes
// its palette's bulbs, warm or blue-white, alternating down the list; otherwise (a holiday chosen alone) the holiday's own `colors`.
function tableStrings(/** @type {Kit} */ kit, /** @type {string} */ areaId, /** @type {() => number} */ rng, /** @type {number[]} */ colors, /** @type {boolean} */ sparse, /** @type {{ mixed?: boolean }} */ set = {}) {
  (/** @type {Readonly<Record<string, readonly import('../types/holidaydecor.js').StringSpec[]>>} */ (WINTER_STRINGS)[areaId] ?? []).forEach((s, i) => {
    const mix = set.mixed ? (paletteOf(s, i) === 'bluewhite' ? BULBS_BLUEWHITE : BULBS_CHRISTMAS) : colors;
    string(kit, s.points, s.n ?? null, s.sag ?? 0.12, rng, mix, sparse);
  });
}

// ---- the places ----

const hash = (/** @type {string} */ id) => mulberry32(seedFromCode(`holiday-decor-${id}`));
const bulbColors = (/** @type {DecorSet} */ set) => [
  ...(set.christmas ? BULBS_CHRISTMAS : []),
  ...(set.hanukkah ? BULBS_HANUKKAH : []),
  ...(!set.christmas && !set.hanukkah ? BULBS_WINTER : []),
];

function neighborhood(/** @type {Kit} */ kit, /** @type {DecorSet} */ set, /** @type {Ctx} */ { rng, sparse }) {
  const colors = bulbColors(set);
  if (set.christmas) for (const [x, z] of NEIGHBORHOOD.doors) wreath(kit, x, NEIGHBORHOOD.doorY, z + 2.14, 0, 0.27, sparse);
  // steady lights along both rakes of two front gables (the bargeboards at z 2.27): the table's first four strings
  tableStrings(kit, 'neighborhood', rng, colors, sparse, set);
  if (set.christmas) {
    const w = NEIGHBORHOOD.treeWindow;
    tree(kit, w.x + w.lx, 1.36, w.z + 2.12, 0, 0.45, rng, sparse, BULBS_CHRISTMAS);
  }
  if (set.hanukkah) {
    const w = NEIGHBORHOOD.menorahWindow;
    menorah(kit, w.x + w.lx, 1.36, w.z + 2.12, 0, 0.75, set.night);
  }
}

function park(/** @type {Kit} */ kit, /** @type {DecorSet} */ set, /** @type {Ctx} */ { rng, sparse }) {
  const colors = bulbColors(set);
  const R = PARK.ring;
  const n = sparse ? R.bulbs / 2 : R.bulbs;
  const F = kit.at(0, 0, 0);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    F.bead(0.075, R.x + Math.cos(a) * R.r, R.y, R.z + Math.sin(a) * R.r, colors[i % colors.length], 's');
  }
  // a thin wire round the rim, eight short bars
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    const g = new THREE.BoxGeometry(R.r * 0.78, 0.014, 0.014);
    g.rotateY(-(a + Math.PI / 2));
    g.translate(R.x + Math.cos(a) * R.r * 0.97, R.y - 0.03, R.z + Math.sin(a) * R.r * 0.97);
    kit.solid.push(paint(g, WIRE));
  }
  kit.items.push({ kind: 'ring', x: R.x, y: R.y, z: R.z, r: R.r });
  if (set.christmas) tree(kit, PARK.tree.x, 0, PARK.tree.z, 0, PARK.tree.s, rng, sparse, BULBS_CHRISTMAS);
  tableStrings(kit, 'park', rng, colors, sparse, set);
  if (set.hanukkah) {
    const m = PARK.menorah;
    const F2 = kit.at(m.x, 0, m.z, m.yaw, m.s);
    F2.box(1.05, 0.12, 0.34, 0, 0.06, 0, 0x8a8a92); // a low stone plinth
    menorah(kit, m.x, 0.12 * m.s, m.z, m.yaw, m.s, set.night);
  }
}

function farm(/** @type {Kit} */ kit, /** @type {DecorSet} */ set, /** @type {Ctx} */ { rng, sparse }) {
  tableStrings(kit, 'farm', rng, bulbColors(set), sparse, set);
  if (set.christmas) {
    const b = FARM.barn;
    wreath(kit, b.x, b.y, b.z, 0, b.r, sparse);
    tree(kit, FARM.tree.x, 0, FARM.tree.z, 0, FARM.tree.s, rng, sparse, BULBS_CHRISTMAS);
    const H = FARM.house;
    FARM.stockings.forEach((lx, i) => stocking(kit, H.x + 2.8, 2.3, H.z - lx, H.yaw, i % 2 ? 0x2f7a4a : RED));
  }
  if (set.hanukkah) {
    const H = FARM.house;
    menorah(kit, H.x + 2.12, 1.36, H.z - FARM.menorahLx, H.yaw, 0.75, set.night);
  }
}

// The awning's height at a stall's front middle (marketplan.js awningHeight with lx 0, lz = d/2 + front): 2.35 + 2.5 * (0.12 * -0.5 - 0.05).
const AWNING_FRONT_Y = 2.35 + 2.5 * (0.12 * -0.5 - 0.05);
function market(/** @type {Kit} */ kit, /** @type {DecorSet} */ set, /** @type {Ctx} */ { rng, sparse }) {
  tableStrings(kit, 'market', rng, bulbColors(set), sparse, set);
  if (set.christmas) {
    for (const [, sx, sz, fx, fz, , d] of /** @type {any[][]} */ (MARKET_STALLS)) {
      const lz = d / 2 + 0.47;
      wreath(kit, sx + fx * lz, AWNING_FRONT_Y - 0.28, sz + fz * lz, Math.atan2(fx, fz), 0.22, sparse);
    }
    tree(kit, MARKET.tree.x, 0, MARKET.tree.z, 0, MARKET.tree.s, rng, sparse, BULBS_CHRISTMAS);
  }
  if (set.hanukkah) dreidelStall(kit, set, rng, sparse);
}

// The dreidel-and-gelt stall: a counter, a striped blue-and-white awning, dreidels and stacks of gelt on the counter, a big
// dreidel for a sign, a small menorah with tonight's candles, a few steady bulbs under the awning. Decor only: nothing bought.
function dreidelStall(/** @type {Kit} */ kit, /** @type {DecorSet} */ set, /** @type {() => number} */ rng, /** @type {boolean} */ sparse) {
  const { x, z, yaw } = MARKET.stall;
  const F = kit.at(x, 0, z, yaw);
  F.box(2.0, 0.9, 0.7, 0, 0.45, 0, 0x3c5a8c);
  F.box(2.1, 0.05, 0.8, 0, 0.925, 0, WHITE);
  for (const sx of [-1, 1]) for (const pz of [-0.3, 0.5]) F.box(0.06, 2.2, 0.06, sx * 0.95, 1.1, pz, WHITE);
  for (let i = 0; i < 5; i++) F.box(0.44, 0.04, 1.0, -0.88 + 0.44 * i, 2.2, 0.05, i % 2 ? WHITE : BLUE, { tilt: 0 });
  kit.items.push({ kind: 'stall', x, y: 0, z });
  const spots = sparse ? [-0.6, 0.4] : [-0.7, -0.3, 0.1, 0.5];
  spots.forEach((lx, i) => dreidel(kit, ...world(x, z, yaw, lx, 0.95, 0.1), yaw, 1.3, i % 2 ? SILVER : BLUE));
  [-0.85, 0.75].forEach((lx) => gelt(kit, ...world(x, z, yaw, lx, 0.95, 0.15), 4));
  dreidel(kit, ...world(x, z, yaw, 0, 2.28, 0.05), yaw, 3, BLUE); // the sign
  menorah(kit, ...world(x, z, yaw, 0.1, 0.95, -0.12), yaw, 0.6, set.night);
  const F2 = kit.at(0, 0, 0);
  const n = sparse ? 3 : 6;
  for (let i = 0; i < n; i++) {
    const lx = -0.9 + (1.8 * (i + 0.5)) / n;
    const [wx, wy, wz] = world(x, z, yaw, lx, 2.1, 0.5);
    F2.bead(0.06, wx, wy, wz, BULBS_HANUKKAH[Math.floor(rng() * BULBS_HANUKKAH.length)]);
  }
}
// local (lx, ly, lz) of a frame at (x, z) turned by yaw -> world [x, y, z]
/** @returns {[number, number, number]} */ function world(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz) {
  return [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), ly, z - lx * Math.sin(yaw) + lz * Math.cos(yaw)];
}

// Snowville: a lit tree in the square, a wreath on each cabin's left front window, a menorah on the baker's right sill, and a
// string of steady lights along the notice board. Cabins stand at their own yaw; world() lands local points like the village does.
function snowville(/** @type {Kit} */ kit, /** @type {DecorSet} */ set, /** @type {Ctx} */ { rng, sparse }) {
  const colors = bulbColors(set);
  if (set.christmas) {
    for (const [, cx, cz, yaw, w, d, h, dy] of /** @type {any[][]} */ (SNOWVILLE.cabins)) {
      const [wx, , wz] = world(cx, cz, yaw, -w * 0.32, 0, d / 2 + 0.1);
      wreath(kit, wx, h * 0.55 + dy, wz, yaw, 0.22, sparse);
    }
    const T = SNOWVILLE.tree;
    tree(kit, T.x, 0, T.z, 0, T.s, rng, sparse, BULBS_CHRISTMAS);
  }
  if (set.hanukkah) {
    const [, cx, cz, yaw, w, d, h, dy] = /** @type {number[]} */ (/** @type {any[][]} */ (SNOWVILLE.cabins).find((c) => c[0] === SNOWVILLE.menorahCabin));
    const [wx, , wz] = world(cx, cz, yaw, w * 0.32, 0, d / 2 + 0.12);
    menorah(kit, wx, h * 0.55 - 0.34 + dy, wz, yaw, 0.55, set.night);
  }
  tableStrings(kit, 'snowville', rng, colors, sparse, set); // the notice board's string
}

// The Old House: stockings on the parlour's mantel and a small tree in its corner (one group, tagged for the level drawing so
// they show with the parlour), and a menorah on the sill of the parlour's south window, built apart (it rides the wall).
function house(/** @type {Kit} */ kit, /** @type {DecorSet} */ set, /** @type {Ctx} */ { rng, sparse }) {
  tableStrings(kit, 'house', rng, bulbColors(set), sparse, set);
  if (set.christmas) {
    const M = HOUSE.mantel;
    M.zs.forEach((zz, i) => stocking(kit, M.x, M.y, zz, M.yaw, i % 2 ? 0x2f7a4a : RED));
    tree(kit, HOUSE.tree.x, 0, HOUSE.tree.z, 0, HOUSE.tree.s, rng, sparse, BULBS_CHRISTMAS);
  }
}
function houseSill(/** @type {Kit} */ kit, /** @type {DecorSet} */ set, /** @type {number} */ base) {
  const S = HOUSE.sill;
  if (set.hanukkah) menorah(kit, S.x, S.y - base, S.z, S.yaw, S.s, set.night);
}

/** @type {Record<string, (kit: Kit, set: DecorSet, ctx: Ctx) => void>} */ const PLACES = { neighborhood, park, farm, market, house, snowville };

// A place that brings its own spots (its built data's `holidaySpots`: the private family house, docs/family-private.md) draws them with
// the same pieces: { strings: [{ points, n?, sag?, palette? }], trees: [{ x, y, z, s, yaw? }], wreaths: [{ x, y, z, yaw?, r? }],
// stockings: [{ x, y, z, yaw? }], menorahs: [{ x, y, z, yaw?, s? }] }, every y the real height of what it stands or hangs on. Its bulbs
// are steady: they are not lit in thirds by the sparks earned there (they carry no tag), so they are on whenever the decor is.
function ownSpots(/** @type {Kit} */ kit, /** @type {DecorSet} */ set, /** @type {Ctx} */ { rng, sparse }) {
  const O = /** @type {Own} */ (kit.own);
  const colors = bulbColors(set);
  (O.strings ?? []).forEach((s, i) => string(kit, s.points, s.n ?? null, s.sag ?? 0.12, rng, set.mixed ? (paletteOf(s, i) === 'bluewhite' ? BULBS_BLUEWHITE : BULBS_CHRISTMAS) : colors, sparse));
  if (set.christmas) {
    for (const t of O.trees ?? []) tree(kit, t.x, t.y, t.z, t.yaw ?? 0, t.s, rng, sparse, BULBS_CHRISTMAS);
    for (const w of O.wreaths ?? []) wreath(kit, w.x, w.y, w.z, w.yaw ?? 0, w.r ?? 0.27, sparse);
    (O.stockings ?? []).forEach((q, i) => stocking(kit, q.x, q.y, q.z, q.yaw ?? 0, i % 2 ? 0x2f7a4a : RED));
  }
  if (set.hanukkah) for (const m of O.menorahs ?? []) menorah(kit, m.x, m.y, m.z, m.yaw ?? 0, m.s ?? 1, set.night);
  for (const k of Object.keys(kit.tags)) delete kit.tags[/** @type {number} */ (/** @type {unknown} */ (k))];
}

// A small plain table (a top and four legs) where an area has no table of its own: { x, y, z, yaw, w, d, h } with y the floor under it.
function smallTable(/** @type {Kit} */ kit, /** @type {import('../types/holidaydecor.js').Table} */ t) {
  const F = kit.at(t.x, t.y, t.z, t.yaw);
  F.box(t.w, 0.05, t.d, 0, t.h - 0.025, 0, 0x9a7048);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) F.box(0.06, t.h - 0.05, 0.06, sx * (t.w / 2 - 0.07), (t.h - 0.05) / 2, sz * (t.d / 2 - 0.07), 0x5a4028);
  kit.items.push({ kind: 'table', x: t.x, y: t.y, z: t.z });
}
// Two dreidels (blue, silver) and a stack of gelt on a surface: a small seasonal game left out, spread `sp` m along the surface's local x.
function dreidelCluster(/** @type {Kit} */ kit, /** @type {import('../types/holidaydecor.js').Cluster} */ d) {
  const [bx, , bz] = world(d.x, d.z, d.yaw, d.lx, d.ly, d.lz);
  /** @returns {[number, number, number]} */ const spot = (/** @type {number} */ off, dz = 0) => world(bx, bz, d.yaw, off, d.ly, dz);
  dreidel(kit, ...spot(-0.5 * d.sp), d.yaw + 0.4, d.s, BLUE);
  dreidel(kit, ...spot(0.05 * d.sp, 0.04), d.yaw - 0.5, d.s, SILVER);
  gelt(kit, ...spot(0.5 * d.sp, -0.02), 4, d.s * 1.2);
}
// What HOLIDAY_EXTRAS has for this place: tables always, menorahs in the Hanukkah window (the candles by the night), dreidels whenever
// the Winter Lights toys are on (`set.toys`: the whole window, not only the eight nights).
function extraSpots(/** @type {Kit} */ kit, /** @type {DecorSet} */ set) {
  const X = /** @type {Readonly<Record<string, Extras>>} */ (HOLIDAY_EXTRAS)[kit.areaId];
  if (!X) return;
  const m = set.hanukkah ? X.menorahs ?? [] : [];
  const d = set.toys ? X.dreidels ?? [] : [];
  if (m.length || d.length) for (const t of X.tables ?? []) smallTable(kit, t);
  for (const q of m) { const [wx, , wz] = world(q.x, q.z, q.yaw, q.lx, q.ly, q.lz); menorah(kit, wx, q.ly, wz, q.yaw, q.s, set.night); }
  for (const q of d) dreidelCluster(kit, q);
}
// An area with strings in the table and no decor of its own (the other 17): just its strings, wire and bulbs in ONE glow mesh. An area
// that has spots in HOLIDAY_EXTRAS draws them in a solid mesh too (the wire then rides the solid), so it pays two draws.
function stringsOnly(/** @type {Kit} */ kit, /** @type {DecorSet} */ set, /** @type {Ctx} */ { rng, sparse }) { kit.wireGlow = !/** @type {Readonly<Record<string, Extras>>} */ (HOLIDAY_EXTRAS)[kit.areaId]; tableStrings(kit, kit.areaId, rng, bulbColors(set), sparse, set); }
// lights-trees: a spiral of Winter Lights round a few background trees (TREE_LIGHTS), each bulb tagged with its lit third, and the
// Fairground's static ride bulbs (the helter-skelter's helix, the coaster's top rail). The tree's palette alternates warm, blue-white
// down the list in Automatic (`set.mixed`), else the chosen holiday's own colours, as the strings do.
// the k-th bulb of a run: warm and blue-white alternate in Automatic (`set.mixed`), else the chosen holiday's colours
const palOf = (/** @type {{ mixed?: boolean }} */ set, /** @type {number[]} */ colors, /** @type {number} */ k) => (set.mixed ? (k % 2 ? BULBS_BLUEWHITE : BULBS_CHRISTMAS)[(k >> 1) % 4] : colors[k % colors.length]);
function treeLights(/** @type {Kit} */ kit, /** @type {DecorSet} */ set, /** @type {Ctx} */ { sparse }) {
  const F = kit.at(0, 0, 0);
  const colors = bulbColors(set);
  const trees = treesOf(kit.areaId), crowns = kit.scene ? crownTriangles(kit.scene, trees) : [];
  trees.forEach((t, i) => {
    const mix = set.mixed ? (paletteOf(t, i) === 'bluewhite' ? BULBS_BLUEWHITE : BULBS_CHRISTMAS) : colors;
    const r = treeBulbR(t);
    fitToCrown(t, spiralBulbs(t, sparse), crowns[i] ?? [], r).forEach((b, k) => F.bead(r, b.x, b.y, b.z, mix[k % mix.length], `T${i}`));
  });
  if (kit.areaId === 'fair') {
    const list = [...helterBulbs(sparse), ...(kit.track ? coasterBulbs(kit.track, sparse) : [])];
    list.forEach((b, k) => F.bead(0.085, b.x, b.y, b.z, palOf(set, colors, k), 'Th'));
  }
  linesOf(kit.areaId).forEach((l, j) => lineBulbs(l, sparse).forEach((b, k) => F.bead(0.1, b.x, b.y, b.z, palOf(set, colors, k + j), `T${l.name}`)));
  if (kit.areaId === 'reef') for (const g of reefGroups(sparse)) g.bulbs.forEach((b, k) => F.bead(0.12, b.x, b.y, b.z, palOf(set, colors, k), `T${g.name}`));
  if (kit.areaId === 'moon') for (const g of moonGroups(sparse)) g.bulbs.forEach((b, k) => F.bead(g.name.startsWith('moon-dome') ? 0.1 : 0.14, b.x, b.y, b.z, palOf(set, colors, k), `T${g.name}`));
}
const hasLights = (/** @type {string} */ areaId) => treesOf(areaId).length > 0 || linesOf(areaId).length > 0 || areaId === 'moon' || areaId === 'reef';
function makerFor(/** @type {string} */ areaId, own = /** @type {object | null} */ (null)) {
  if (own) return (/** @type {Kit} */ kit, /** @type {DecorSet} */ set, /** @type {Ctx} */ ctx) => { kit.own = own; ownSpots(kit, set, ctx); };
  const base = PLACES[areaId] ?? (/** @type {Readonly<Record<string, readonly unknown[]>>} */ (WINTER_STRINGS)[areaId]?.length || /** @type {Readonly<Record<string, Extras>>} */ (HOLIDAY_EXTRAS)[areaId] || hasLights(areaId) ? stringsOnly : null);
  if (!base) return base;
  return (/** @type {Kit} */ kit, /** @type {DecorSet} */ set, /** @type {Ctx} */ ctx) => { base(kit, set, ctx); if (/** @type {Readonly<Record<string, Extras>>} */ (HOLIDAY_EXTRAS)[areaId]) extraSpots(kit, set); treeLights(kit, set, ctx); };
}
// whether a place has anything to draw in a window
export const dressesIn = (/** @type {string} */ areaId) => !!makerFor(areaId);

// The string bulbs of a place are lit in thirds, in the order they were built: bulb k of N belongs to third 1 + floor(3k / N).
function thirdsOf(/** @type {Record<number, string>} */ tags, count = [0, 0, 0]) {
  const ids = Object.keys(tags).map(Number).filter((i) => tags[i] === 's').sort((a, b) => a - b);
  ids.forEach((id, k) => { tags[id] = String(1 + Math.floor((k * 3) / ids.length)); });
  // a tree's (or the helter's) spiral, tagged 'T..' in build order: each is split low to high into the three thirds, its few spare bulbs
  // going to the thirds that have the fewest so far, so the thirds of a place stay level (within one bulb)
  for (const t of Object.values(tags)) if (t.length === 1 && t !== 't') count[Number(t) - 1]++;
  const groups = /** @type {Map<string, number[]>} */ (new Map());
  for (const i of Object.keys(tags).map(Number).sort((a, b) => a - b)) if (tags[i][0] === 'T') groups.set(tags[i], [...(groups.get(tags[i]) ?? []), i]);
  for (const list of groups.values()) {
    const q = Math.floor(list.length / 3), r = list.length % 3;
    const extra = [0, 1, 2].sort((a, b) => count[a] - count[b] || a - b).slice(0, r);
    const sizes = [0, 1, 2].map((g) => q + (extra.includes(g) ? 1 : 0));
    let at = 0;
    sizes.forEach((n, g) => { for (let j = 0; j < n; j++) tags[list[at++]] = String(g + 1); count[g] += n; });
  }
  return tags;
}

// The sprinkled pieces (holidaybling.js: new things in spots that were bare). Their parts are a list of their own, joined to the
// place's meshes only when it is drawn (no extra draw), on a stream of their own so nothing drawn before them changes.
function blingParts(/** @type {string} */ areaId, /** @type {DecorSet} */ set, /** @type {boolean} */ sparse, /** @type {Record<number, string>} */ own) {
  const kit = makeKit();
  kit.areaId = areaId;
  kit.wireGlow = GLOW_ONLY.includes(areaId);
  const items = addBling(kit, set, { rng: hash(`bling-${areaId}`), sparse, colours: bulbColors(set) }, { menorah, dreidel, gelt, string, world, onSkirts, WARM: BULBS_CHRISTMAS, BLUEWHITE: BULBS_BLUEWHITE, STAKE: deco(0xf0bc40, 0xf27ab0) }); // STAKE: the star on a stake, never cue gold
  // their string bulbs are shared out like a tree's, topping up whichever third the place's own bulbs left short
  for (const [i, g] of Object.entries(kit.tags)) if (g === 's') /** @type {Record<string, string>} */ (kit.tags)[i] = 'Ts';
  thirdsOf(kit.tags, [1, 2, 3].map((n) => Object.values(own).filter((g) => g === String(n)).length));
  return { solid: kit.solid, glow: kit.glow, tags: kit.tags, items };
}
// the place's own glow tags and the sprinkled ones, the latter's indices moved past the first list
const joinTags = (/** @type {Record<number, string>} */ a, /** @type {number} */ n, /** @type {Record<number, string>} */ b) => ({ ...a, ...Object.fromEntries(Object.entries(b).map(([i, g]) => [Number(i) + n, g])) });

// The parts of one place, not yet meshes: { solid, glow, items } or null for a place that has no decor.
export function partsFor(/** @type {string} */ areaId, /** @type {DecorSet | null} */ set, /** @type {{ sparse?: boolean, base?: number, track?: readonly { x: number, y: number, z: number }[] | null, scene?: import('three').Object3D | null, own?: Own | null }} */ { sparse = false, base = 0, track = null, scene = null, own = null } = {}) {
  const make = makerFor(areaId, own);
  if (!make || !set) return null;
  return withLocalUuids(`holiday-decor-uuids-${areaId}`, () => {
    const kit = /** @type {Kit} */ (makeKit());
    kit.areaId = areaId;
    kit.track = track;
    kit.scene = scene; // the built place: the trees' bulbs sit on its crowns (holidaytreefit.js)
    make(kit, set, { rng: hash(areaId), sparse });
    thirdsOf(kit.tags);
    const sill = areaId === 'house' ? makeKit() : null;
    if (sill) houseSill(sill, set, base);
    return { solid: kit.solid, glow: kit.glow, items: kit.items, tags: kit.tags, sill, bling: blingParts(areaId, set, sparse, kit.tags) };
  });
}

// The walk's tree fade (treefade.js) takes away a crown the camera is in or beside, but not the bulbs on it, and an unlit bulb at arm's
// length filled a phone screen as a big dark diamond. So the glow material draws nothing nearer the camera than `near` metres (in the
// shader: no draw, no per-frame work). Where the camera sits close (indoors, the cave) the cut stays nearer than the cat.
const NEAR_CUT = 4, NEAR_CUT_INDOORS = 1.5, CLOSE_CAMERA = ['house', 'den', 'crystal'];
function cutNear(/** @type {import('three').MeshBasicMaterial} */ mat, /** @type {number} */ near) {
  const at = near.toFixed(1);
  mat.onBeforeCompile = (/** @type {{ vertexShader: string, fragmentShader: string }} */ shader) => {
    shader.vertexShader = `varying float vBulbDepth;\n${shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvBulbDepth = - mvPosition.z;')}`;
    shader.fragmentShader = `varying float vBulbDepth;\n${shader.fragmentShader.replace('void main() {', `void main() {\nif (vBulbDepth < ${at}) discard;`)}`;
  };
  mat.customProgramCacheKey = () => `holiday-near-${at}`;
}

function meshesOf(/** @type {Geo[]} */ solid, /** @type {Geo[]} */ glow, /** @type {string} */ name, /** @type {{ reducedMotion: boolean, sparse: boolean, near?: number }} */ { reducedMotion, sparse, near = 0 }, tags = /** @type {Record<number, string>} */ ({})) {
  const out = [];
  if (solid.length) {
    const m = new THREE.Mesh(mergeGeometries(solid), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, vertexColors: true }));
    m.name = `${name}Solid`;
    m.userData.noCast = true;
    m.userData.noMerge = true;
    m.userData.holidayDecor = true;
    out.push(m);
  }
  if (glow.length) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
    if (near > 0) cutNear(mat, near);
    const bulbs = bulbRanges(glow, tags);
    const m = new THREE.Mesh(mergeGeometries(glow), mat);
    if (bulbs.length) m.userData.bulbs = bulbs;
    m.name = `${name}Glow`;
    m.userData.noCast = true;
    m.userData.noMerge = true;
    m.userData.holidayDecor = true;
    // steady, or a very slow swell (a 6 second period, a tenth of the brightness); nothing at all under reduced motion or on the low rungs
    if (!reducedMotion && !sparse) {
      m.onBeforeRender = () => { mat.color.setScalar(0.92 + 0.08 * Math.sin((performance.now() / 6000) * Math.PI * 2)); };
    }
    out.push(m);
  }
  for (const g of [...solid, ...glow]) g.dispose();
  return out;
}

// Where each tagged bulb sits in the merged glow mesh's vertex colours: { g: 1 | 2 | 3 | 't', start, count, lit, y }, in vertex units.
function bulbRanges(/** @type {Geo[]} */ glow, /** @type {Record<number, string>} */ tags) {
  /** @type {import('../types/holidaydecor.js').BulbRange[]} */ const out = [];
  let start = 0;
  glow.forEach((geo, i) => {
    const count = geo.attributes.position.count;
    const g = tags[i];
    if (g) {
      const col = geo.attributes.color.array, pos = geo.attributes.position.array;
      let y = 0;
      for (let v = 0; v < count; v++) y += pos[v * 3 + 1];
      out.push({ g: g === 't' ? 't' : Number(g), start, count, lit: [col[0], col[1], col[2]], y: y / count });
    }
    start += count;
  });
  return out;
}

// Dress a walk's place. Returns { meshes, items } or null. Never throws into the walk (the caller wraps it, too).
export function dress(/** @type {string} */ areaId, /** @type {import('three').Object3D} */ scene, /** @type {Area | null | undefined} */ areaData, { pick = 'auto', now = new Date(), reducedMotion = false, sparse = false } = /** @type {any} */ ({})) {
  const set = decorSet(pick, now);
  if (!set || !makerFor(areaId, areaData?.holidaySpots ?? null)) return null;
  // the Winter Lights view: the string palettes mix whenever Automatic, and the dreidels sit out all through the window; a chosen
  // Christmas hides them both (and the blue-white bulbs), a chosen Hanukkah keeps the dreidels with its own colours
  const toys = !(pick === 'christmas' && set.christmas);
  const mixed = toys && !(pick === 'hanukkah' && set.hanukkah);
  // every Object3D, geometry and material made here takes its uuid from a local stream, so no real Math.random draw moves
  return withLocalUuids(`holiday-decor-dress-${areaId}`, () => dressNow(areaId, scene, areaData, set, { reducedMotion, sparse, toys, mixed }));
}

function dressNow(/** @type {string} */ areaId, /** @type {import('three').Object3D} */ scene, /** @type {Area | null | undefined} */ areaData, /** @type {DecorSet} */ set, /** @type {{ reducedMotion: boolean, sparse: boolean, toys?: boolean, mixed?: boolean }} */ { reducedMotion, sparse, toys = false, mixed = false }) {
  const sectionId = areaId === 'house' ? HOUSE.sill.section : null;
  const wall = sectionId ? areaData?.house?.sectionMeshes?.get?.(sectionId) ?? null : null;
  const parts = partsFor(areaId, { ...set, toys, mixed }, { sparse, scene, base: wall ? wall.position.y : 0, track: areaData?.rides?.coaster?.track?.points ?? null, own: areaData?.holidaySpots ?? null });
  if (!parts) return null;
  const B = parts.bling;
  const near = CLOSE_CAMERA.includes(areaId) ? NEAR_CUT_INDOORS : NEAR_CUT;
  const meshes = /** @type {import('three').Mesh[]} */ (meshesOf([...parts.solid, ...B.solid], [...parts.glow, ...B.glow], 'holiday', { reducedMotion, sparse, near }, joinTags(parts.tags, parts.glow.length, B.tags)));
  for (const m of meshes) {
    if (areaId === 'house') { // drawn with the parlour's level, never floating over another level
      m.userData.houseDetail = true;
      m.userData.houseLevel = 'ground';
      m.userData.houseRoom = 'parlour';
    }
    scene.add(m);
  }
  const items = [...parts.items];
  if (areaId === 'fair') meshes.push(...rideMeshes(areaData, { reducedMotion, sparse, mixed, colors: bulbColors(set) }));
  if (parts.sill && wall) {
    const sillMeshes = meshesOf(parts.sill.solid, parts.sill.glow, 'holidaySill', { reducedMotion, sparse, near });
    for (const m of sillMeshes) wall.add(m); // a child of the wall section, so it sinks and hides with its wall
    meshes.push(...sillMeshes);
    items.push(...parts.sill.items.map((i) => ({ ...i, y: i.y + wall.position.y })));
  }
  const pale = UNLIT[/** @type {keyof typeof UNLIT} */ (areaId)];
  if (pale) for (const m of meshes) if (m.userData.bulbs) m.userData.unlit = [lin((pale >> 16) & 255), lin((pale >> 8) & 255), lin(pale & 255)];
  const out = { meshes, items, bling: B.items, set, lit: null, ripple: null };
  if (areaId === 'moon') lightRocket(out, scene, { reducedMotion, sparse, mixed, colors: bulbColors(set) });
  if (areaId === 'reef') lightSeals(out, scene, { reducedMotion, sparse, mixed, colors: bulbColors(set) });
  return out;
}

// The Moon's rocket: its bulbs are a mesh that is a CHILD of the rocket's own mesh ('moon:rocket', feet at y 0), so they rise, scale and vanish
// with it. The rocket may come in a late stage (after the walk starts): the glow mesh looks for it now and then until it is there.
function lightRocket(/** @type {Decor} */ decor, /** @type {import('three').Object3D} */ scene, /** @type {Look} */ { reducedMotion, sparse, mixed, colors }) {
  const attach = (/** @type {import('three').Object3D} */ rocket) => {
    const kit = makeKit();
    const F = kit.at(0, 0, 0);
    rocketBulbs(sparse).forEach((b, k) => F.bead(0.2, b.x, b.y, b.z, palOf({ mixed }, colors, k), String(b.third)));
    for (const m of meshesOf([], kit.glow, 'holidayRocket', { reducedMotion, sparse, near: NEAR_CUT }, kit.tags)) {
      m.userData.holidayRide = 'rocket';
      rocket.add(m);
      decor.meshes.push(m);
      if (decor.lit !== null) for (const r of m.userData.bulbs) writeRange(m, r, r.g <= decor.lit);
    }
  };
  const found = scene.getObjectByName('moon:rocket');
  if (found) { attach(found); return; }
  const glow = decor.meshes.find((m) => m.userData.bulbs);
  if (!glow) return;
  let frames = 0;
  const prev = glow.onBeforeRender;
  glow.onBeforeRender = function (/** @type {Parameters<import('three').Object3D['onBeforeRender']>} */ ...a) {
    prev.apply(this, a);
    if (++frames % 30) return;
    const rocket = scene.getObjectByName('moon:rocket');
    if (rocket) { glow.onBeforeRender = prev; attach(rocket); } else if (frames > 30 * 40) glow.onBeforeRender = prev;
  };
}

// The wheel's and the carousel's bulbs ride the TURNING group (areaData.rides.*.turn), so they go round with it: a mesh of their own in
// that group, tagged in thirds like every glow mesh here (setLit finds it through its `bulbs`). Their own dusk glow is not touched.
function rideMeshes(/** @type {Area | null | undefined} */ areaData, /** @type {Look} */ { reducedMotion, sparse, mixed, colors }) {
  /** @type {import('three').Mesh[]} */ const out = [];
  const R = areaData?.rides;
  for (const [key, name, list] of /** @type {const} */ ([['wheel', 'holidayWheel', wheelBulbs(sparse)], ['merryGoRound', 'holidayCarousel', carouselBulbs(sparse)]])) {
    const turn = R?.[key]?.turn;
    if (!turn) continue;
    const kit = makeKit();
    const F = kit.at(0, 0, 0);
    list.forEach((b, k) => F.bead(0.085, b.x, b.y, b.z, palOf({ mixed }, colors, k), String(b.third)));
    for (const m of meshesOf([], kit.glow, name, { reducedMotion, sparse, near: NEAR_CUT }, kit.tags)) { m.userData.holidayRide = key; turn.add(m); out.push(m); }
  }
  return out;
}

// The Reef's seals: a collar mesh for each swimming seal, set to the seal's own pose every frame (the life publishes them as scene.userData.reefSeals,
// { x, y, z, yaw, size } each), so the collar swims with it, ridden or not. The meshes are made when the poses first appear (the life may start after
// the decor); both are driven from an empty group's updateMatrixWorld, which three runs for every frame whether or not anything is in view.
function lightSeals(/** @type {Decor} */ decor, /** @type {import('three').Object3D} */ scene, /** @type {Look} */ { reducedMotion, sparse, mixed, colors }) {
  const holder = new THREE.Group();
  holder.name = 'holidaySeals';
  holder.userData.holidayDecor = true;
  /** @type {import('three').Mesh[]} */
  const collars = [];
  const poses = () => /** @type {{ x: number, y: number, z: number, yaw: number, size: number }[] | undefined} */ (scene.userData.reefSeals);
  const make = (/** @type {{ x: number, y: number, z: number, yaw: number, size: number }} */ pose) => {
    const kit = makeKit();
    const F = kit.at(0, 0, 0);
    sealCollar(sparse).forEach((b, k) => F.bead(b.r, b.x, b.y, b.z, palOf({ mixed }, colors, k), String(b.third)));
    for (const m of meshesOf([], kit.glow, 'holidaySealCollar', { reducedMotion, sparse, near: NEAR_CUT }, kit.tags)) {
      m.userData.holidayRide = 'seal';
      m.frustumCulled = false;
      const sync = () => { m.position.set(pose.x, pose.y, pose.z); m.rotation.set(0, pose.yaw, 0); m.scale.setScalar(pose.size); };
      sync();
      const upd = m.updateMatrixWorld;
      m.updateMatrixWorld = function (force) { sync(); upd.call(this, force); };
      holder.add(m);
      decor.meshes.push(m);
      collars.push(m);
      if (decor.lit !== null) for (const r of m.userData.bulbs) writeRange(m, r, r.g <= decor.lit);
    }
  };
  const upd = holder.updateMatrixWorld;
  holder.updateMatrixWorld = function (force) {
    const list = poses();
    if (list && collars.length < list.length) for (let i = collars.length; i < list.length; i++) make(list[i]);
    upd.call(this, force);
  };
  scene.add(holder);
}

// ---- lit and dark bulbs ----
// Each bulb is a range of the glow mesh's vertex colours, so lighting a place is a colour write and one needsUpdate, never a draw.
// Wires, solid parts, menorah flames and candles are not in the ranges and never change. String bulbs light in thirds; the tree's
// beads and star only at three thirds, and (just earned) as a ripple from the bottom to the star, in walk time.
const darkRgb = (() => [lin((DARK_BULB >> 16) & 255), lin((DARK_BULB >> 8) & 255), lin(DARK_BULB & 255)])();
function writeRange(/** @type {import('three').Mesh} */ mesh, /** @type {import('../types/holidaydecor.js').BulbRange} */ r, /** @type {boolean} */ on) {
  const rgb = on ? r.lit : mesh.userData.unlit ?? darkRgb;
  const a = mesh.geometry.attributes.color;
  for (let v = r.start; v < r.start + r.count; v++) a.setXYZ(v, rgb[0], rgb[1], rgb[2]);
  a.needsUpdate = true;
}
const glowsOf = (/** @type {Decor} */ decor) => decor.meshes.filter((m) => m.userData.bulbs);

// `thirds` 0..3 string thirds lit in this place. opts: { justLit, reducedMotion, clock } with clock() the walk's seconds.
export function setLit(/** @type {Decor} */ decor, /** @type {number} */ thirds, { justLit = false, reducedMotion = false, clock = null } = /** @type {{ justLit?: boolean, reducedMotion?: boolean, clock?: (() => number) | null }} */ ({})) {
  const n = Math.max(0, Math.min(3, Math.floor(Number(thirds) || 0)));
  decor.lit = n;
  decor.ripple = null;
  for (const m of glowsOf(decor)) {
    const treeRanges = [];
    for (const r of m.userData.bulbs) {
      if (r.g === 't') treeRanges.push(r);
      else writeRange(m, r, r.g <= n);
    }
    const ripple = n === 3 && justLit && !reducedMotion && clock && treeRanges.length;
    for (const r of treeRanges) writeRange(m, r, n === 3 && !ripple);
    if (ripple) startRipple(decor, m, treeRanges.sort((a, b) => a.y - b.y), clock);
  }
  return n;
}

function startRipple(/** @type {Decor} */ decor, /** @type {import('three').Mesh} */ mesh, /** @type {import('../types/holidaydecor.js').BulbRange[]} */ order, /** @type {() => number} */ clock) {
  const t0 = clock() + RIPPLE_DELAY;
  const prev = mesh.onBeforeRender;
  const state = { shown: 0 };
  decor.ripple = state;
  mesh.onBeforeRender = function (/** @type {Parameters<import('three').Object3D['onBeforeRender']>} */ ...a) {
    prev.apply(this, a);
    if (decor.ripple !== state) { mesh.onBeforeRender = prev; return; }
    rippleStep(mesh, order, state, clock() - t0);
    if (state.shown >= order.length) { decor.ripple = null; mesh.onBeforeRender = prev; }
  };
}
// the beads from the bottom up that have come on `u` seconds into the ripple (u < 0: not yet); writes only when the count grows
export function rippleStep(/** @type {import('three').Mesh} */ mesh, /** @type {import('../types/holidaydecor.js').BulbRange[]} */ order, /** @type {{ shown: number }} */ state, /** @type {number} */ u) {
  const want = u < 0 ? 0 : Math.min(order.length, Math.floor((u / RIPPLE_SPAN) * order.length) + 1);
  for (; state.shown < want; state.shown++) writeRange(mesh, order[state.shown], true);
  return state.shown;
}

// What the finds module (holidayfinds.js, the same chunk) draws with.
export const KIT = { makeKit, ornament, dreidel, gelt, meshesOf, withLocalUuids, mulberry32, seedFromCode, three: () => THREE, RED, GOLD, BLUE, SILVER, WHITE, GREEN };
