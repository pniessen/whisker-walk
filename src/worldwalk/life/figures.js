// The small figures the map's memory and invitations stand on a plaza (memory.js, invite.js), and where on a plaza they may
// stand. Drawn into scene.js's Soup, facing the camera (+z: it never turns), a few dozen triangles each. Pure but for the
// geometry the Soup makes. (Only the three.js classes start-up already uses: see scene.js's header.)
import { Color } from 'three';
import { PLAZA_R } from '../graph.js';

/** @typedef {import('../soup.js').Soup} Soup */
/** @typedef {number[]} V a point [x, y, z] */

export const SPOT_R = PLAZA_R - 0.6; // how far from the plaza's middle a figure stands (she stands in the middle)
export const ROAD_GAP = (17 * Math.PI) / 180; // and this far (as an angle) from the middle of any road's way in
const deg = (/** @type {number} */ a) => (a * Math.PI) / 180;
// Angles round the plaza: 0 is due south (toward the camera), positive to the east. The front is kept for the waiting cat; what
// is remembered stands on either side of it. The back half is the landmark's.
export const MEMORY_ANGLES = Object.freeze([-45, 45, -68, 68, -90, 90, -24, 24].map(deg));
export const INVITE_ANGLES = Object.freeze([0, 14, -14, 22, -22, 32, -32, 56, -56, 80, -80].map(deg));

/** The directions the roads come into this place, as plaza angles. @param {{ id: string, x: number, z: number }} stop @param {{ a: string, b: string, pts: number[][] }[]} links */
export function roadAngles(stop, links) {
  /** @type {number[]} */
  const out = [];
  for (const l of links) {
    if (l.a !== stop.id && l.b !== stop.id) continue;
    const pts = l.a === stop.id ? l.pts : [...l.pts].reverse();
    const p = pts.find((q) => Math.hypot(q[0] - stop.x, q[1] - stop.z) >= SPOT_R) ?? pts[pts.length - 1];
    out.push(Math.atan2(p[0] - stop.x, p[1] - stop.z));
  }
  return out;
}

const turn = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/**
 * The spots of `angles` that no road comes in over, in the order given, as ground points.
 * @param {{ id: string, x: number, z: number, h: number }} stop
 * @param {{ a: string, b: string, pts: number[][] }[]} links
 * @param {readonly number[]} angles
 */
export function freeSpots(stop, links, angles) {
  const roads = roadAngles(stop, links);
  return angles.filter((a) => roads.every((r) => turn(a, r) >= ROAD_GAP))
    .map((a) => spotAt(stop, a));
}

const spotAt = (/** @type {{ x: number, z: number, h: number }} */ stop, /** @type {number} */ a) => ({ a, x: stop.x + Math.sin(a) * SPOT_R, y: stop.h + 0.2, z: stop.z + Math.cos(a) * SPOT_R });

/**
 * The invitation's spot at the front of a place: clear of the roads and of what is already remembered there (`taken`, their
 * angles); on a plaza too crowded for that, the one with the most room.
 * @param {{ id: string, x: number, z: number, h: number }} stop
 * @param {{ a: string, b: string, pts: number[][] }[]} links
 * @param {number[]} [taken]
 */
export function frontSpot(stop, links, taken = []) {
  const busy = [...roadAngles(stop, links), ...taken];
  const room = (/** @type {number} */ a) => Math.min(Math.PI, ...busy.map((b) => turn(a, b)));
  const best = INVITE_ANGLES.find((a) => room(a) >= ROAD_GAP) ?? INVITE_ANGLES.reduce((x, y) => (room(y) > room(x) ? y : x));
  return spotAt(stop, best);
}

/** A hex colour or '#rrggbb' as the linear rgb the vertex colours take. */
export const rgb = (/** @type {number | string} */ hex) => { const c = new Color(hex); return [c.r, c.g, c.b]; };

const POLE = 0x6b4426, GOLD = 0xf2c230, DARK = 0x3a2a20, WHITE = 0xf6f2ea;

/** A flat shape on a face toward the camera: a fan round (x, y) at depth z. */
function face(/** @type {Soup} */ soup, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ n, /** @type {number[]} */ col) {
  const P = (/** @type {number} */ i) => { const a = (i / n) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; };
  for (let i = 1; i < n - 1; i++) soup.tri(P(0), P(i), P(i + 1), col);
}

/** A paw print on a face toward the camera: a pad and three toes. */
function paw(/** @type {Soup} */ soup, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ k, /** @type {number[]} */ col) {
  face(soup, x, y - 0.08 * k, z, 0.2 * k, 5, col);
  for (const [dx, dy] of [[-0.24, 0.15], [0, 0.26], [0.24, 0.15]]) face(soup, x + dx * k, y + dy * k, z, 0.09 * k, 4, col);
}

/** A finished story: a lantern on a post. Its glass goes into `glow` (the windows' material, so it lights at night). */
export function lantern(/** @type {Soup} */ soup, /** @type {Soup} */ glow, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  soup.box(x, y, z, 0.18, 1.5, 0.18, rgb(DARK));
  soup.box(x, y + 1.5, z, 0.74, 0.12, 0.74, rgb(DARK));
  glow.box(x, y + 1.62, z, 0.6, 0.72, 0.6, rgb(0xffdf6a));
  soup.cone(x, y + 2.34, z, 0.62, 0.45, rgb(0xb5352a), 4);
}

export const RIBBON_CAP = 5;
const RIBBONS = [0xe5484d, 0x3d8fe0, 0xf2c230, 0x9b5de5, 0xf2802a];

/** Finished jobs: a rail with a rosette for each, RIBBON_CAP at most. */
export function ribbonRail(/** @type {Soup} */ soup, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ jobs) {
  const n = Math.min(RIBBON_CAP, jobs), step = 0.42, half = (n * step) / 2;
  for (const s of [-1, 1]) soup.box(x + s * (half + 0.08), y, z, 0.12, 1.35, 0.12, rgb(POLE));
  soup.box(x, y + 1.23, z, half * 2 + 0.28, 0.12, 0.12, rgb(POLE));
  for (let i = 0; i < n; i++) {
    const cx = x - half + step * (i + 0.5), col = rgb(RIBBONS[i]), f = z + 0.08;
    for (const s of [-1, 1]) soup.tri([cx, y + 1.02, f], [cx + s * 0.19 - 0.08, y + 0.5, f], [cx + s * 0.19 + 0.08, y + 0.5, f], col);
    face(soup, cx, y + 1.08, f + 0.01, 0.2, 6, col);
  }
}

/** A complete place: a flag in her group's colour, or (`colour` null) a gold flag with a paw. It flies to the `side` away from
 *  the plaza's middle (-1 west, 1 east), so the place's name does not cover it. */
export function placeFlag(/** @type {Soup} */ soup, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {string | null} */ colour, side = 1) {
  soup.box(x, y, z, 0.16, 3.5, 0.16, rgb(0xdddddd));
  soup.box(x, y + 3.5, z, 0.3, 0.22, 0.3, rgb(GOLD));
  const x1 = x + side * 1.65, top = y + 3.42, bot = y + 2.3;
  soup.sheet([x, bot, z], [x1, bot + 0.06, z], [x1, top - 0.06, z], [x, top, z], rgb(colour ?? GOLD));
  paw(soup, x + side * 0.82, (top + bot) / 2, z + 0.03, 1.15, rgb(colour ? WHITE : DARK));
}

/** The kitten she brought home: small, sitting, looking at the camera. */
export function kitten(/** @type {Soup} */ soup, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ coat) {
  const c = rgb(coat);
  soup.ball(x, y + 0.45, z - 0.1, 0.48, c, 3, 7, false, 1.05);
  soup.ball(x, y + 1.14, z + 0.1, 0.4, c, 3, 7);
  for (const s of [-1, 1]) {
    soup.cone(x + s * 0.23, y + 1.4, z + 0.1, 0.16, 0.32, c, 4);
    face(soup, x + s * 0.14, y + 1.18, z + 0.5, 0.06, 4, rgb(DARK));
  }
  soup.box(x + 0.4, y, z + 0.15, 0.55, 0.16, 0.16, c, -0.5);
}

/** The waiting cat, sitting at (0, 0, 0): `body` stands still, `paw` is its raised paw round its own shoulder (it waves). */
export function waitingCat(/** @type {Soup} */ body, /** @type {Soup} */ arm) {
  const fur = rgb(0xf2923a), pale = rgb(0xfbe3c4), dark = rgb(DARK);
  body.ball(0, 0.85, -0.15, 0.8, fur, 4, 8, false, 1.1);
  body.ball(0, 0.75, 0.28, 0.5, pale, 3, 6, false, 1.15);
  body.box(-0.32, 0, 0.55, 0.3, 0.8, 0.3, pale);
  body.ball(0, 2.15, 0.15, 0.66, fur, 4, 8);
  for (const s of [-1, 1]) {
    body.cone(s * 0.37, 2.6, 0.15, 0.26, 0.52, fur, 4);
    face(body, s * 0.23, 2.26, 0.84, 0.1, 5, dark);
  }
  face(body, 0, 1.98, 0.84, 0.17, 5, pale);
  body.box(-0.85, 0, 0.15, 0.9, 0.24, 0.24, fur, -0.45);
  arm.box(0.1, -0.06, 0, 0.28, 0.9, 0.28, fur);
  arm.ball(0.1, 0.92, 0.04, 0.24, pale, 3, 6);
}
export const ARM_AT = Object.freeze([0.55, 1.15, 0.45]); // the shoulder, on the cat

/** The bird that circles a new place, round (0, 0, 0), its head toward +x: `body`, and one wing for each side. */
export function bird(/** @type {Soup} */ body, /** @type {Soup} */ right, /** @type {Soup} */ left) {
  const white = rgb(WHITE), wing = rgb(0x3d8fe0), beak = rgb(0xf2802a);
  body.ball(0, 0, 0, 0.55, white, 3, 7, false, 0.75);
  body.ball(0.55, 0.28, 0, 0.32, white, 3, 6);
  body.sheet([0.84, 0.36, 0], [1.2, 0.24, 0], [0.84, 0.18, 0], [0.84, 0.18, 0], beak);
  body.sheet([-0.4, 0.05, 0.12], [-1.05, 0.2, 0.38], [-1.05, 0.2, -0.38], [-0.4, 0.05, -0.12], wing);
  for (const [soup, s] of /** @type {[Soup, number][]} */ ([[right, 1], [left, -1]])) soup.sheet([0.3, 0, 0], [-0.05, 0.05, s * 1.45], [-0.5, 0.05, s * 1.3], [-0.35, 0, 0], wing);
}

/** A quiet "something to do here": a little still sign with a paw. */
export function pawSign(/** @type {Soup} */ soup, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  soup.box(x, y, z, 0.14, 0.9, 0.14, rgb(POLE));
  soup.box(x, y + 0.9, z, 0.95, 0.75, 0.14, rgb(0xf3e3c3));
  paw(soup, x, y + 1.27, z + 0.09, 0.95, rgb(POLE));
}
