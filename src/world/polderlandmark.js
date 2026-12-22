// TULIP POLDER, LANDMARK AND WALLS (beauty pass). The built things the arrival view is made of, dressed the way a real farm is: the bulb barn's big door (two leaves of uneven vertical planks on strap hinges and a Z-brace, a timber frame),
// louvred vents in timber frames, farm windows with stone sills, lintels and shutters in the side walls, a hay hoist (beam, brace, pulley, rope that forks into a sling, a bale) on each gable; the lifting bridge's rails
// (balusters and a mid rail), the stub posts that tie its top beams to its towers, knee braces, the hoist ropes that fork from the cross beams to the deck, and stone footings; every plank bridge's deck as uneven boards of their own tone with dark seams; and the
// windmill's gallery: a weathered rim board round its edge and a baluster between each pair of posts. One merged geometry of flat-shaded, vertex-coloured faces in the stage's flat bucket (no new draw call, no collider, no light).
// No random number, no clock: hash01 of each piece's own place. Static (reduced motion changes nothing). Detail steps with the quality rung (rockDetail): full on high, about half on the low rungs, nothing on lite and bare.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './polderplan.js';
import { Soup, C, mix, rockDetail } from './polderrock.js';

/** @typedef {[number, number, number]} V3 */
/** @typedef {import('./polderland.js').Kit} Kit */
/** @typedef {import('./polderland.js').Mats} Mats */
/** @typedef {{ n: [number, number], t: [number, number], at: (s: number, y: number, o: number) => V3 }} Face */

const BLACK = new THREE.Color(0x000000), WHITE_C = new THREE.Color(0xffffff);
const FRAME = 0xe8e0d0, STONE = 0xb4ae9f, TIMBER = 0x4b392c;

/** A tapered tube of `n` flat sides from a to b (corner radius ra at a, rb at b): a rope, a baluster, a brace, a beam. Every side is drawn, so it reads from all round. */
function tube(/** @type {Soup} */ S, /** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ ra, /** @type {number} */ rb, /** @type {number} */ n, /** @type {THREE.Color} */ ca, /** @type {THREE.Color} */ cb) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A).normalize();
  const ref = Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const u = d.clone().cross(ref).normalize(), v = d.clone().cross(u).normalize();
  const ring = (/** @type {THREE.Vector3} */ c, /** @type {number} */ r, /** @type {number} */ i) => {
    const th = ((i + 0.5) * Math.PI * 2) / n;
    return /** @type {V3} */ ([c.x + (u.x * Math.cos(th) + v.x * Math.sin(th)) * r, c.y + (u.y * Math.cos(th) + v.y * Math.sin(th)) * r, c.z + (u.z * Math.cos(th) + v.z * Math.sin(th)) * r]);
  };
  for (let i = 0; i < n; i++) {
    const th = ((i + 1) * Math.PI * 2) / n;
    S.quad(ring(A, ra, i), ring(A, ra, i + 1), ring(B, rb, i + 1), ring(B, rb, i), ca, cb, [u.x * Math.cos(th) + v.x * Math.sin(th), u.y * Math.cos(th) + v.y * Math.sin(th), u.z * Math.cos(th) + v.z * Math.sin(th)]);
  }
}

/** A closed box (all six faces: a bale hangs where it can be seen from below). */
function solid(/** @type {Soup} */ S, /** @type {V3} */ c, /** @type {V3} */ sz, /** @type {THREE.Color} */ col) {
  const [x, y, z] = c, [hx, hy, hz] = [sz[0] / 2, sz[1] / 2, sz[2] / 2], lo = mix(col, BLACK, 0.25), hi = mix(col, WHITE_C, 0.12);
  S.quad([x - hx, y - hy, z + hz], [x + hx, y - hy, z + hz], [x + hx, y + hy, z + hz], [x - hx, y + hy, z + hz], lo, col, [0, 0, 1]);
  S.quad([x + hx, y - hy, z - hz], [x - hx, y - hy, z - hz], [x - hx, y + hy, z - hz], [x + hx, y + hy, z - hz], lo, col, [0, 0, -1]);
  S.quad([x + hx, y - hy, z + hz], [x + hx, y - hy, z - hz], [x + hx, y + hy, z - hz], [x + hx, y + hy, z + hz], lo, col, [1, 0, 0]);
  S.quad([x - hx, y - hy, z - hz], [x - hx, y - hy, z + hz], [x - hx, y + hy, z + hz], [x - hx, y + hy, z - hz], lo, col, [-1, 0, 0]);
  S.quad([x - hx, y + hy, z + hz], [x + hx, y + hy, z + hz], [x + hx, y + hy, z - hz], [x - hx, y + hy, z - hz], hi, hi, [0, 1, 0]);
  S.quad([x - hx, y - hy, z - hz], [x + hx, y - hy, z - hz], [x + hx, y - hy, z + hz], [x - hx, y - hy, z + hz], lo, lo, [0, -1, 0]);
}

/** The barn's faces seen from outside: n out of the wall, t along s, `at` a point (s along the face from its centre, y up, o proud of the wall). */
function barnFaces() {
  const { x, z, w, d } = P.BARN;
  return /** @type {Record<string, Face>} */ ({
    e: { n: [1, 0], t: [0, 1], at: (s, y, o) => [x + w / 2 + o, y, z + s] },
    w: { n: [-1, 0], t: [0, 1], at: (s, y, o) => [x - w / 2 - o, y, z + s] },
    s: { n: [0, 1], t: [1, 0], at: (s, y, o) => [x + s, y, z + d / 2 + o] },
  });
}

/** A board or stone that stands `dep` proud of a wall: its front, its two sides, a bevel back into the wall on top (no flat lid), and on request its underside (a sill is seen from below). */
function slab(/** @type {Soup} */ S, /** @type {Face} */ f, /** @type {number} */ s0, /** @type {number} */ s1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ dep, /** @type {THREE.Color} */ col, sides = true, bottom = false) {
  const out = /** @type {V3} */ ([f.n[0], 0, f.n[1]]), lo = mix(col, BLACK, 0.2);
  S.quad(f.at(s0, y0, dep), f.at(s1, y0, dep), f.at(s1, y1, dep), f.at(s0, y1, dep), lo, col, out);
  S.quad(f.at(s0, y1, dep), f.at(s1, y1, dep), f.at(s1, y1 + dep * 0.8, 0), f.at(s0, y1 + dep * 0.8, 0), col, mix(col, WHITE_C, 0.12), [f.n[0], 1.2, f.n[1]]);
  if (sides) {
    S.quad(f.at(s0, y0, 0), f.at(s0, y0, dep), f.at(s0, y1, dep), f.at(s0, y1, 0), lo, col, [-f.t[0], 0, -f.t[1]]);
    S.quad(f.at(s1, y0, dep), f.at(s1, y0, 0), f.at(s1, y1, 0), f.at(s1, y1, dep), lo, col, [f.t[0], 0, f.t[1]]);
  }
  if (bottom) S.quad(f.at(s0, y0, dep), f.at(s1, y0, dep), f.at(s1, y0, 0), f.at(s0, y0, 0), lo, lo, [0, -1, 0]);
}

/** The bulb barn's big west door: a timber frame, two leaves of vertical planks of uneven width (a dark gap between them), ledgers and a Z-brace, strap hinges that taper to a point, and bar handles. */
function barnDoor(/** @type {Soup} */ S, /** @type {number} */ k) {
  const { x, z, w } = P.BARN, X = x - w / 2 - 0.145, out = /** @type {V3} */ ([-1, 0, 0]), front = x - w / 2 - 0.3;
  S.block(front, x - w / 2 + 0.05, 0, 3.4, z - 1.95, z - 1.6, C(TIMBER, 0.01), '+x');
  S.block(front, x - w / 2 + 0.05, 0, 3.4, z + 1.6, z + 1.95, C(TIMBER, -0.01), '+x');
  S.block(front, x - w / 2 + 0.05, 3.0, 3.42, z - 1.95, z + 1.95, C(TIMBER, 0.03), '+x'); // the header over both leaves
  for (const side of [-1, 1]) {
    const n = 8 / k, ws = Array.from({ length: n }, (_, i) => 0.7 + 0.7 * hash01(i, side, 401)), sum = ws.reduce((a, b) => a + b, 0), span = 1.57;
    let s = 0.03;
    for (let i = 0; i < n; i++) {
      const pw = (span * ws[i]) / sum, a = z + side * (s + 0.012), b = z + side * (s + pw - 0.012);
      s += pw;
      const base = C(0x6b4d38, (hash01(i, side, 402) - 0.5) * 0.11, (hash01(side, i, 403) - 0.5) * 0.02), top = 2.98 - hash01(i, side, 404) * 0.05;
      S.quad([X, 0.02, a], [X, 0.02, b], [X, top, b], [X, top, a], mix(base, C(0x1c130c), 0.4), mix(base, C(0xb09a80), 0.06), out); // the foot is damp and dark, the head bleached
    }
    if (k > 1) continue;
    const hinge = z + side * 1.6, latch = z + side * 0.08, brace = C(0x7b5a40), strap = C(0x2a2623);
    for (const [y0, y1] of [[0.4, 0.6], [2.4, 2.6]]) S.quad([X - 0.025, y0, hinge], [X - 0.025, y0, latch], [X - 0.025, y1, latch], [X - 0.025, y1, hinge], mix(brace, BLACK, 0.2), brace, out); // the ledgers
    S.quad([X - 0.025, 0.5, hinge - side * 0.1], [X - 0.025, 0.5, hinge - side * 0.3], [X - 0.025, 2.5, latch + side * 0.1], [X - 0.025, 2.5, latch + side * 0.3], mix(brace, BLACK, 0.2), brace, out); // the Z-brace: low at the hinge, high at the latch
    for (const y of [0.9, 2.15]) { // the strap hinges: long iron bars that taper to a point toward the latch
      S.quad([X - 0.04, y - 0.045, hinge], [X - 0.04, y - 0.045, hinge - side * 0.85], [X - 0.04, y + 0.045, hinge - side * 0.85], [X - 0.04, y + 0.045, hinge], strap, strap, out);
      S.tri([X - 0.04, y - 0.045, hinge - side * 0.85], [X - 0.04, y + 0.045, hinge - side * 0.85], [X - 0.04, y, hinge - side * 1.05], strap, strap, strap, out);
    }
    S.quad([X - 0.03, 1.1, latch + side * 0.08], [X - 0.03, 1.1, latch + side * 0.13], [X - 0.03, 1.7, latch + side * 0.13], [X - 0.03, 1.7, latch + side * 0.08], strap, strap, out); // a bar handle each
  }
}

/** Louvred vents in the south wall: a timber frame (sill, lintel and jambs) round each dark opening and slats that shed the rain. */
function barnVents(/** @type {Soup} */ S, /** @type {number} */ k) {
  const f = barnFaces().s;
  for (let i = 0; i < 5; i += k === 1 ? 1 : 2) {
    const cx = -6 + i * 3, fr = C(FRAME, (hash01(i, 1, 405) - 0.5) * 0.05);
    slab(S, f, cx - 0.5, cx + 0.5, 2.05, 2.15, 0.14, mix(fr, C(STONE), 0.5), false, true); // the sill, a little wider
    slab(S, f, cx - 0.46, cx + 0.46, 3.05, 3.14, 0.12, fr);
    slab(S, f, cx - 0.46, cx - 0.36, 2.15, 3.05, 0.11, fr, false);
    slab(S, f, cx + 0.36, cx + 0.46, 2.15, 3.05, 0.11, fr, false);
    for (let j = 0; j < 4; j++) { // slats: the outer edge lower, so the rain runs off
      const y = 2.2 + j * 0.2;
      S.quad(f.at(cx - 0.36, y, 0.105), f.at(cx + 0.36, y, 0.105), f.at(cx + 0.36, y + 0.12, 0.07), f.at(cx - 0.36, y + 0.12, 0.07), C(0x8a8372), C(0xcfc7b2), [0, 0.3, 1]);
    }
  }
}

/** Farm windows in the side walls: a stone sill, a lintel, jambs, dark glass with a cross of glazing bars and (on the east wall) two shuttered leaves of boards. */
function barnWindows(/** @type {Soup} */ S, /** @type {number} */ k) {
  const F = barnFaces();
  /** @type {(f: Face, zc: number, shutters: boolean) => void} */
  const win = (f, zc, shutters) => {
    const hw = 0.38, out = /** @type {V3} */ ([f.n[0], 0, f.n[1]]), fr = C(FRAME, (hash01(zc, f.n[0], 406) - 0.5) * 0.05);
    slab(S, f, zc - hw - 0.1, zc + hw + 0.1, 2.2, 2.35, 0.15, C(STONE), true, true);
    slab(S, f, zc - hw - 0.08, zc + hw + 0.08, 3.0, 3.09, 0.12, fr);
    slab(S, f, zc - hw - 0.08, zc - hw, 2.35, 3.0, 0.1, fr, false);
    slab(S, f, zc + hw, zc + hw + 0.08, 2.35, 3.0, 0.1, fr, false);
    S.quad(f.at(zc - hw, 2.35, 0.03), f.at(zc + hw, 2.35, 0.03), f.at(zc + hw, 3.0, 0.03), f.at(zc - hw, 3.0, 0.03), C(0x2c3a46), C(0x587083), out);
    slab(S, f, zc - 0.018, zc + 0.018, 2.35, 3.0, 0.055, fr, false);
    slab(S, f, zc - hw, zc + hw, 2.66, 2.7, 0.055, fr, false);
    if (!shutters) return;
    for (const sd of [-1, 1]) { // each leaf: boards on a ledger, painted a deep green, standing open against the wall
      const a = zc + sd * (hw + 0.12), b = zc + sd * (hw + 0.52), g = C(0x3f5f4a, (hash01(zc, sd, 407) - 0.5) * 0.06);
      slab(S, f, Math.min(a, b), Math.max(a, b), 2.25, 3.05, 0.05, g, true);
      const m = (a + b) / 2;
      S.quad(f.at(m - 0.008, 2.27, 0.056), f.at(m + 0.008, 2.27, 0.056), f.at(m + 0.008, 3.03, 0.056), f.at(m - 0.008, 3.03, 0.056), C(0x1c2a22), C(0x1c2a22), out); // the seam between its two boards
      for (const y of [2.4, 2.9]) S.quad(f.at(a, y - 0.03, 0.056), f.at(b, y - 0.03, 0.056), f.at(b, y + 0.03, 0.056), f.at(a, y + 0.03, 0.056), C(0x2a2623), C(0x2a2623), out); // strap hinges
    }
  };
  for (let i = 0; i < 3; i += k === 1 ? 1 : 3) win(F.e, (i - 1) * 3.2 + (k === 1 ? 0 : 3.2), true);
  for (const sd of k === 1 ? [-1, 1] : [1]) win(F.w, sd * 3.4, false);
}

/** A hay hoist on each gable: a beam out of the peak, a brace back to the brick, a pulley, and a rope that forks into a sling round a bale. */
function barnHoist(/** @type {Soup} */ S, /** @type {number} */ k) {
  const { x, z, w } = P.BARN, beam = C(0x5a4330), rope = C(0xa8946a), dark = C(0x3a2c20);
  for (const e of k === 1 ? [1, -1] : [1]) {
    const gx = x + e * (w / 2 + 0.512), hx = gx + e * 1.2;
    tube(S, [gx - e * 0.2, 6.98, z], [gx + e * 1.3, 6.98, z], 0.1, 0.09, 4, mix(beam, BLACK, 0.2), beam);
    tube(S, [gx + e * 1.0, 6.9, z], [gx, 6.42, z], 0.06, 0.065, 4, beam, mix(beam, BLACK, 0.2));
    for (const sd of [1, -1]) for (let i = 0; i < 6; i++) { // the pulley: a six-sided wheel in the beam's plane, a face each way
      const a0 = (i / 6) * Math.PI * 2, a1 = ((i + 1) / 6) * Math.PI * 2, r = 0.13;
      S.tri([hx, 6.8, z + sd * 0.05], [hx + Math.cos(a0) * r, 6.8 + Math.sin(a0) * r, z + sd * 0.05], [hx + Math.cos(a1) * r, 6.8 + Math.sin(a1) * r, z + sd * 0.05], dark, dark, dark, [0, 0, sd]);
    }
    tube(S, [hx, 6.7, z], [hx, 5.55, z], 0.035, 0.03, 4, rope, mix(rope, BLACK, 0.15)); // the rope, thicker above the fork
    for (const sd of [-1, 1]) tube(S, [hx, 5.55, z], [hx + e * sd * 0.0, 4.98, z + sd * 0.24], 0.024, 0.02, 4, mix(rope, BLACK, 0.15), rope); // the sling's two legs
    solid(S, [hx, 4.8, z], [0.34, 0.34, 0.6], C(0xd9bf78, (hash01(e, z, 408) - 0.5) * 0.08));
  }
}

/** The windmill's door (a plain brown slab until now): vertical planks of uneven width with a dark gap between, two ledgers, strap hinges that taper to a point, and a ring handle. */
function millDoor(/** @type {Soup} */ S, /** @type {number} */ k) {
  const { x, z, r } = P.MILL, Z = z + r + 0.118, out = /** @type {V3} */ ([0, 0, 1]), n = k === 1 ? 5 : 3;
  const ws = Array.from({ length: n }, (_, i) => 0.7 + 0.7 * hash01(i, 3, 416)), sum = ws.reduce((a, b) => a + b, 0);
  let s = -0.63;
  for (let i = 0; i < n; i++) {
    const pw = (1.26 * ws[i]) / sum, base = C(0x5f4330, (hash01(i, 5, 417) - 0.5) * 0.1), top = 3.18 - hash01(i, 6, 418) * 0.04;
    S.quad([x + s + 0.01, 1.03, Z], [x + s + pw - 0.01, 1.03, Z], [x + s + pw - 0.01, top, Z], [x + s + 0.01, top, Z], mix(base, C(0x1c130c), 0.35), mix(base, C(0xa08a70), 0.06), out);
    s += pw;
  }
  if (k > 1) return;
  const iron = C(0x2a2623), brace = C(0x7b5a40);
  for (const y of [1.45, 2.8]) {
    S.quad([x - 0.63, y - 0.09, Z + 0.012], [x + 0.63, y - 0.09, Z + 0.012], [x + 0.63, y + 0.09, Z + 0.012], [x - 0.63, y + 0.09, Z + 0.012], mix(brace, BLACK, 0.2), brace, out); // the ledgers
    S.quad([x - 0.63, y - 0.04, Z + 0.025], [x - 0.0, y - 0.04, Z + 0.025], [x - 0.0, y + 0.04, Z + 0.025], [x - 0.63, y + 0.04, Z + 0.025], iron, iron, out);
    S.tri([x, y - 0.04, Z + 0.025], [x, y + 0.04, Z + 0.025], [x + 0.2, y, Z + 0.025], iron, iron, iron, out);
  }
  S.quad([x + 0.38, 1.85, Z + 0.025], [x + 0.46, 1.85, Z + 0.025], [x + 0.46, 2.0, Z + 0.025], [x + 0.38, 2.0, Z + 0.025], iron, iron, out); // the ring's plate
}

/** The lifting bridge: a baluster and a mid rail along both sides of the deck, stub posts that carry the top beams on the towers, knee braces, the hoist ropes that fork down to the deck, and stone footings. */
function liftBridge(/** @type {Soup} */ S, /** @type {number} */ k) {
  const d = P.LIFT_BRIDGE.deck, DT = P.DECK_TOP, wh = C(0xf4f1e8), shade = C(0xcfc9b8), stone = C(0x948e82);
  const zs = [d.minZ + 0.05, d.maxZ - 0.05], zc = (d.minZ + d.maxZ) / 2;
  for (const z of zs) {
    for (let i = 0; i < 6; i += k === 1 ? 1 : 2) { const bx = d.minX + 0.2 + i * ((d.maxX - d.minX - 0.4) / 5); tube(S, [bx, DT - 0.02, z], [bx, DT + 0.7, z], 0.045, 0.04, 4, shade, wh); }
    tube(S, [d.minX, DT + 0.38, z], [d.maxX, DT + 0.38, z], 0.035, 0.035, 4, shade, wh);
  }
  const h = 3.6;
  for (const x of [d.minX - 0.5, d.maxX + 0.5]) {
    const inward = x < 7 ? 1 : -1;
    for (const z of [d.minZ - 0.1, d.maxZ + 0.1]) {
      tube(S, [x, h + 0.1, z], [x, h + 0.35, z], 0.13, 0.13, 4, shade, wh); // the stub that carries the top beam on the tower
      const toward = z < zc ? 1 : -1;
      if (k === 1) tube(S, [x, h - 0.75, z], [x, h - 0.12, z + toward * 0.7], 0.06, 0.06, 4, shade, wh); // the knee brace
      const out = z < zc ? -1 : 1, fz = z + out * 0.16; // the stone footing, set back of the track's edge
      if (k === 1 && inward > 0) S.block(x - 0.24, x + 0.24, 0, 0.36, fz - 0.24, fz + 0.24, mix(stone, BLACK, hash01(x, z, 409) * 0.1));
    }
    const fx = x + inward * 0.35, fork = /** @type {V3} */ ([fx, 2.75, zc]), top = /** @type {V3} */ ([x, h - 0.12, zc]), wr = C(0xb8a888);
    tube(S, top, fork, 0.05, 0.04, 4, wr, mix(wr, BLACK, 0.15)); // one stout rope from the beam...
    for (const z of zs) tube(S, fork, [x + inward * 0.5, DT + 0.7, z], 0.03, 0.022, 4, mix(wr, BLACK, 0.15), wr); // ...forks into two finer ones that reach the deck's rail
  }
}

/** Every plank bridge's deck as boards: a dark under-layer for the seams, then boards of uneven width, each its own tone and lighter on its upper edge. They end a hand's breadth under the old top. */
function deckPlanks(/** @type {Soup} */ S, /** @type {number} */ k) {
  const DT = P.DECK_TOP, up = /** @type {V3} */ ([0, 1, 0]);
  P.WATERS.forEach((wt, wi) => wt.decks.forEach((d, di) => {
    const lift = wt.id === 'canal' && d.minZ < -13 && d.maxZ > -17, quay = wt.id === 'canal' && d.minZ > 30;
    const hex = lift ? 0xf4f1e8 : quay ? 0x8a7a62 : 0x9a7650, seam = lift ? C(0x8c877a) : C(0x3a2c20);
    const alongX = d.maxX - d.minX >= d.maxZ - d.minZ;
    const [a0, a1, c0, c1] = alongX ? [d.minX, d.maxX, d.minZ, d.maxZ] : [d.minZ, d.maxZ, d.minX, d.maxX];
    const pt = (/** @type {number} */ a, /** @type {number} */ c, /** @type {number} */ y) => /** @type {V3} */ (alongX ? [a, y, c] : [c, y, a]);
    S.quad(pt(a0, c0, DT + 0.012), pt(a1, c0, DT + 0.012), pt(a1, c1, DT + 0.012), pt(a0, c1, DT + 0.012), seam, seam, up);
    let cell = 0;
    for (let t = a0; t < a1 - 0.05; t += k === 1 ? 0.5 : 1, cell++) {
      const t1 = Math.min(t + (k === 1 ? 0.5 : 1), a1), f = 0.3 + 0.4 * hash01(wi * 31 + di, cell, 410);
      const cuts = k === 1 && hash01(wi * 31 + di, cell, 415) > 0.35 ? [t, t + (t1 - t) * f, t1] : [t, t1];
      for (let q = 0; q + 1 < cuts.length; q++) {
        const p0 = cuts[q] + (q === 0 ? (t === a0 ? 0.02 : 0.012) : 0.012), p1 = cuts[q + 1] - (t1 === a1 && q + 2 === cuts.length ? 0.02 : 0.012);
        const base = C(hex, (hash01(wi * 31 + di, cell * 2 + q, 411) - 0.5) * (lift ? 0.07 : 0.14), (hash01(cell, q + di, 412) - 0.5) * 0.015);
        S.quad(pt(p0, c0 + 0.02, DT + 0.016), pt(p1, c0 + 0.02, DT + 0.016), pt(p1, c1 - 0.02, DT + 0.016), pt(p0, c1 - 0.02, DT + 0.016), mix(base, BLACK, 0.07), mix(base, WHITE_C, 0.05), up);
      }
    }
  }));
}

/** The windmill's gallery: a weathered rim board round its edge (joints at every board's end, damp and dark underneath) and a baluster between each pair of posts. */
function galleryTrim(/** @type {Soup} */ S, /** @type {number} */ k) {
  const { x, z } = P.MILL, n = k === 1 ? 36 : 18, R = 6.54;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, mid = (a0 + a1) / 2, out = /** @type {V3} */ ([Math.cos(mid), 0, Math.sin(mid)]);
    const col = C(0x8a6a46, (hash01(i, k, 413) - 0.5) * 0.09, (hash01(k, i, 414) - 0.5) * 0.02);
    S.quad([x + Math.cos(a0) * R, 3.66, z + Math.sin(a0) * R], [x + Math.cos(a1) * R, 3.66, z + Math.sin(a1) * R], [x + Math.cos(a1) * R, 4.05, z + Math.sin(a1) * R], [x + Math.cos(a0) * R, 4.05, z + Math.sin(a0) * R], mix(col, C(0x2a1f16), 0.4), mix(col, C(0xc2aa84), 0.1), out);
  }
  const wood = C(0xe8e0d0);
  for (let i = 0; i < 12; i += k === 1 ? 1 : 4) {
    const a = ((i + 0.5) / 12) * Math.PI * 2, bx = x + Math.cos(a) * 6.3, bz = z + Math.sin(a) * 6.3;
    tube(S, [bx, 4.05, bz], [bx, 4.95, bz], 0.045, 0.04, 4, mix(wood, BLACK, 0.2), wood);
  }
}

/** Everything of the pass, as one geometry; null on the rung that has none. */
export function landmarkGeometry(/** @type {number} */ detail, /** @type {Record<string, number>} */ parts = {}) {
  if (!detail) return null;
  const S = new Soup();
  /** @type {[string, () => void][]} */
  const steps = [['door', () => barnDoor(S, detail)], ['vents', () => barnVents(S, detail)], ['windows', () => barnWindows(S, detail)], ['hoist', () => barnHoist(S, detail)], ['milldoor', () => millDoor(S, detail)], ['lift', () => liftBridge(S, detail)], ['decks', () => deckPlanks(S, detail)], ['gallery', () => galleryTrim(S, detail)]];
  for (const [name, run] of steps) { const before = S.triangles; run(); parts[name] = S.triangles - before; }
  return S.geometry();
}

/** Puts the pass into the stage's flat bucket (no new draw call). */
export function drawLandmark(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {unknown} */ quality) {
  const g = landmarkGeometry(rockDetail(quality));
  if (g) kit.put('landmark', M.paint, g, { noCast: true });
}
