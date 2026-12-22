// Tiny Town's drawn pieces (stage b): the rim and its picket, the four stations, the loop's rails and sleepers, the hills, the houses, the trees, the log, the windmill and the pond's bridge.
// Every position is tinytownplan.js's (and the ramps' tinytownground.js); each function puts flat toy pieces into the kit's buckets.
import * as THREE from 'three';
import * as P from './tinytownplan.js';
import { rampOf } from './tinytownground.js';
import { paint, place, slab } from './tinytownkit.js';

const L = P.LOOK;
const STICK = 0x8a6038, DARK = 0x3a2a22, CREAM = 0xf2ead6, RAIL = 0x8a8a90, SLEEPER = 0x7a5a3c;
export const PICKET_H = 0.7; // the toy picket on top of the rim wall: the rim is 1.6 m and the picket tops it, well above the leap's reach
const ROOF_OF = (/** @type {number} */ body) => (body === L.paintA ? 0x7a4a30 : L.paintA);
const STATION_PAINT = /** @type {Record<string, number>} */ ({ depot: L.paintA, town: L.paintC, forest: L.paintE, lakeside: L.paintD });

/** @param {import('./tinytownkit.js').Kit} kit @param {import('three').Material} m */
export function drawRim(kit, m) {
  const B = P.TINYTOWN_BOUNDS, t = 0.6, h = P.RIM.h, w = B.maxX - B.minX, d = B.maxZ - B.minZ;
  const e = 0.01; // the east and west walls stop a centimetre short of the corners, so no wall is one piece with another (and the ring is four boxes, not one big hollow one)
  const walls = [[0, B.minZ - t / 2, w + 2 * t, t], [0, B.maxZ + t / 2, w + 2 * t, t], [B.minX - t / 2, 0, t, d - 2 * e], [B.maxX + t / 2, 0, t, d - 2 * e]];
  for (const [x, z, ww, dd] of walls) kit.put('rim', m, slab(x, 0, z, ww, h, dd, L.rim));
  for (let x = B.minX; x <= B.maxX; x += 0.55) for (const z of [B.minZ - t / 2, B.maxZ + t / 2]) kit.put('picket', m, slab(x, h, z, 0.18, PICKET_H, 0.08, CREAM));
  for (let z = B.minZ + 0.55; z < B.maxZ; z += 0.55) for (const x of [B.minX - t / 2, B.maxX + t / 2]) kit.put('picket', m, slab(x, h, z, 0.08, PICKET_H, 0.18, CREAM));
  for (const [x, z, ww, dd] of walls) kit.put('picket', m, slab(x, h + PICKET_H * 0.5, z, ww > dd ? ww : 0.1, 0.1, ww > dd ? 0.1 : dd, CREAM)); // the picket's top rail
}

/** One station: the platform deck, its ramp (gently sloped boards), the hall with a flat roof, a sign post with a picture and a bench. */
function drawStation(/** @type {import('./tinytownkit.js').Kit} */ kit, /** @type {import('three').Material} */ m, /** @type {typeof P.STATIONS[number]} */ s) {
  const col = STATION_PAINT[s.id];
  kit.put('stations', m, slab(s.x, 0, s.z, s.w, s.deckY, s.d, 0xe9dcc0));
  const r = rampOf(s), len = Math.hypot(r.x1 - r.x0, r.z1 - r.z0), lead = 1.0; // the ramp is a solid wedge that runs on a metre under the deck, so it is one piece with it
  const sh = new THREE.Shape();
  sh.moveTo(0, 0); sh.lineTo(len, r.y0); sh.lineTo(len + lead, r.y0); sh.lineTo(len + lead, 0); sh.closePath();
  const wedge = new THREE.ExtrudeGeometry(sh, { depth: r.width, bevelEnabled: false }).translate(0, 0, -r.width / 2).rotateY(Math.atan2(r.z1 - r.z0, r.x0 - r.x1));
  kit.put('stations', m, paint(place(wedge, r.x1, 0, r.z1), 0xd9c9a4)); // from the foot (r.x1, r.z1) up to the deck's edge
  const hz = s.hall.z, hx = s.hall.x;
  kit.put('stations', m, slab(hx, 0, hz, 3.0, 2.9, 3.0, col)); // the hall
  kit.put('stations', m, slab(hx, 2.9, hz, 3.7, 0.2, 3.7, 0xf6efdc)); // the flat roof at 3.1 m (the photo spot of a later slice)
  const face = Math.sign(s.z - hz) || 1; // the hall's door looks at the platform
  kit.put('trim', m, slab(hx, 0, hz + face * 1.52, 0.9, 1.5, 0.06, DARK)); // the door
  kit.put('trim', m, slab(hx - 1.0, 1.4, hz + face * 1.52, 0.5, 0.5, 0.06, 0xbfe0ec));
  kit.put('trim', m, slab(hx + 1.0, 1.4, hz + face * 1.52, 0.5, 0.5, 0.06, 0xbfe0ec));
  const px = s.x + s.w / 2 - 0.5, pz = s.z + face * -0.9; // a sign post at the platform's end, with a picture: a house, a tower, a tree, a wave
  kit.put('trim', m, slab(px, s.deckY, pz, 0.08, 1.6, 0.08, STICK));
  const top = s.deckY + 1.6;
  if (s.id === 'depot') { kit.put('trim', m, slab(px, top, pz, 0.5, 0.35, 0.5, L.paintA)); kit.put('trim', m, paint(place(new THREE.ConeGeometry(0.42, 0.3, 4).translate(0, top + 0.5, 0), px, 0, pz, Math.PI / 4), 0x7a4a30)); }
  else if (s.id === 'town') kit.put('trim', m, slab(px, top, pz, 0.35, 0.8, 0.35, L.paintC));
  else if (s.id === 'forest') { kit.put('trim', m, paint(place(new THREE.ConeGeometry(0.34, 0.8, 8), px, top + 0.4, pz), L.paintE)); }
  else kit.put('trim', m, paint(place(new THREE.SphereGeometry(0.3, 8, 6), px, top + 0.3, pz), L.paintD));
  kit.put('trim', m, slab(s.x - s.w / 2 + 0.9, s.deckY, s.z - face * 0.8, 1.1, 0.35, 0.4, 0x8a6038)); // a bench
}
/** @param {import('./tinytownkit.js').Kit} kit @param {import('three').Material} m */
export function drawStations(kit, m) { for (const s of P.STATIONS) drawStation(kit, m, s); }

/** The loop: two rails 0.9 m apart and a sleeper every 0.7 m, round the plan's ellipse (decoration: the cat walks on and across them). */
export function drawTrack(/** @type {import('./tinytownkit.js').Kit} */ kit, /** @type {import('three').Material} */ m) {
  const Lp = P.LOOP, n = 96, g = 0.45;
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    for (const side of [-1, 1]) {
      const A = ring(a0, side * g), B = ring(a1, side * g);
      const len = Math.hypot(B.x - A.x, B.z - A.z) + 0.02;
      kit.put('rails', m, slab((A.x + B.x) / 2, 0.06, (A.z + B.z) / 2, 0.07, 0.05, len, RAIL, Math.atan2(B.x - A.x, B.z - A.z)), { noCast: true });
    }
  }
  const perim = 121, sl = Math.round(perim / 0.7);
  for (let i = 0; i < sl; i++) {
    const a = (i / sl) * Math.PI * 2, p = ring(a, 0), q = ring(a + 0.01, 0);
    kit.put('sleepers', m, slab(p.x, 0, p.z, 1.5, 0.06, 0.3, SLEEPER, Math.atan2(q.x - p.x, q.z - p.z) + Math.PI), { noCast: true });
  }
  function ring(/** @type {number} */ a, /** @type {number} */ off) { // the ellipse's point at angle a, pushed `off` m out along its normal
    const x = Lp.ew * Math.cos(a), z = Lp.ns * Math.sin(a), nx = Math.cos(a) / Lp.ew, nz = Math.sin(a) / Lp.ns, nl = Math.hypot(nx, nz);
    return { x: Lp.cx + x + (nx / nl) * off, z: Lp.cz + z + (nz / nl) * off };
  }
}

/** A loaf-shaped hill: a half-ellipse profile `w` wide and `h` tall, extruded `len` along z; with a tunnel arch through it when `tunnel` ({ halfW, h }) is given. */
function loaf(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ len, /** @type {{ halfW: number, h: number } | null} */ tunnel) {
  const sh = new THREE.Shape();
  sh.moveTo(-w / 2, 0);
  if (tunnel) {
    const r = tunnel.halfW, wall = tunnel.h - r;
    sh.lineTo(-r, 0); sh.lineTo(-r, wall); sh.absarc(0, wall, r, Math.PI, 0, true); sh.lineTo(r, 0);
  }
  sh.lineTo(w / 2, 0);
  sh.absellipse(0, 0, w / 2, h, 0, Math.PI, false);
  return new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false, curveSegments: 16 }).translate(0, 0, -len / 2);
}

/** The two hills: the Hill (a tunnel north-south, the spur path runs through it) and Mill Hill (solid, with its tunnel mouths drawn at both ends and the windmill on top). */
export function drawHills(/** @type {import('./tinytownkit.js').Kit} */ kit, /** @type {import('three').Material} */ m) {
  const H = P.HILL, M = P.MILL_HILL, green = 0x6f9a54;
  kit.put('tunnelhill', m, paint(place(loaf(H.w, H.h, H.d, { halfW: H.tunnelHalfW, h: H.tunnelH }), H.x, 0, H.z), green)); // its own mesh: the tunnel is a place she walks (test/fixtures/solidsoft/tinytown.json)
  for (const sz of [-1, 1]) { // a painted frame round each mouth
    kit.put('trim', m, paint(place(new THREE.TorusGeometry(H.tunnelHalfW + 0.08, 0.1, 6, 14, Math.PI).translate(0, H.tunnelH - H.tunnelHalfW, 0), H.x, 0, H.z + sz * (H.d / 2 + 0.02)), CREAM));
  }
  const mh = 2.4, mw = 7;
  kit.put('hills', m, paint(place(loaf(mw, mh, M.w, null), M.x, 0, M.z, Math.PI / 2), 0x64904c));
  for (const sx of [-1, 1]) { // the tunnel mouths of the loop, drawn on the two ends (the hill is solid)
    const x = M.x + sx * (M.w / 2 + 0.02);
    kit.put('trim', m, paint(place(new THREE.CircleGeometry(1.2, 14, 0, Math.PI).rotateY(sx * Math.PI / 2).translate(0, 0, 0), x, 0, M.z), DARK));
    kit.put('trim', m, paint(place(new THREE.TorusGeometry(1.25, 0.1, 6, 14, Math.PI).rotateY(sx * Math.PI / 2), x + sx * 0.03, 0, M.z), CREAM));
  }
}

/** The toy windmill on Mill Hill: a tower, a cap and four still sails (they turn in a later slice). */
export function drawWindmill(/** @type {import('./tinytownkit.js').Kit} */ kit, /** @type {import('three').Material} */ m) {
  const W = P.WINDMILL, y0 = 2.4;
  kit.put('mill', m, paint(place(new THREE.CylinderGeometry(0.55, 0.85, 2.4, 8).translate(0, 1.2, 0), W.x, y0, W.z), L.paintB));
  kit.put('mill', m, paint(place(new THREE.ConeGeometry(0.75, 0.8, 8).translate(0, 2.8, 0), W.x, y0, W.z), L.paintA));
  for (let k = 0; k < 4; k++) {
    const sail = new THREE.BoxGeometry(0.08, 1.9, 0.5).translate(0, 1.0, 0).rotateX((k * Math.PI) / 2 + Math.PI / 4);
    kit.put('mill', m, paint(place(sail, W.x - 0.62, y0 + 1.9, W.z), k % 2 ? L.paintC : CREAM));
  }
  kit.put('mill', m, paint(place(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 6).rotateZ(Math.PI / 2), W.x - 0.5, y0 + 1.9, W.z), STICK));
}

/** The fourteen painted houses: a box, a pyramid roof, a door and two windows, each turned by the plan's yaw. */
export function drawHouses(/** @type {import('./tinytownkit.js').Kit} */ kit, /** @type {import('three').Material} */ m) {
  for (const h of P.housesScatter()) {
    const at = (/** @type {THREE.BufferGeometry} */ g) => place(g, h.x, 0, h.z, h.yaw);
    kit.put('houses', m, paint(at(new THREE.BoxGeometry(2.2, 1.0, 1.7).translate(0, 0.5, 0)), h.paint));
    kit.put('roofs', m, paint(at(new THREE.ConeGeometry(1.62, 0.8, 4).rotateY(Math.PI / 4).scale(1.0, 1, 0.82).translate(0, 1.4, 0)), ROOF_OF(h.paint)));
    kit.put('trim', m, paint(at(new THREE.BoxGeometry(0.4, 0.6, 0.05).translate(0, 0.3, 0.86)), DARK));
    for (const sx of [-0.7, 0.7]) kit.put('trim', m, paint(at(new THREE.BoxGeometry(0.34, 0.3, 0.05).translate(sx, 0.62, 0.86)), 0xbfe0ec));
  }
}

/** The toy forest: sixty cone-on-a-stick trees in five greens, and the hollow log. */
export function drawForest(/** @type {import('./tinytownkit.js').Kit} */ kit, /** @type {import('three').Material} */ m) {
  const greens = [0x4f8a45, 0x5f9a4c, 0x3f7a3f, 0x6aa050, 0x4a8650];
  P.forestTrees().forEach((t, i) => {
    kit.put('sticks', m, paint(place(new THREE.CylinderGeometry(0.05, 0.06, 0.55 * t.s, 5).translate(0, 0.275 * t.s, 0), t.x, 0, t.z), STICK));
    kit.put('cones', m, paint(place(new THREE.ConeGeometry(0.5 * t.s, 1.0 * t.s, 7).translate(0, 0.45 * t.s + 0.5 * t.s, 0), t.x, 0, t.z, t.yaw), greens[i % greens.length]));
  });
  const g = P.LOG;
  kit.put('log', m, paint(place(new THREE.CylinderGeometry(0.45, 0.45, 1.9, 10).rotateZ(Math.PI / 2).translate(0, 0.45, 0), g.x, 0, g.z, 0.5), 0x9a6b3e));
  kit.put('log', m, paint(place(new THREE.CircleGeometry(0.34, 10).rotateY(-Math.PI / 2).translate(-0.96, 0.45, 0), g.x, 0, g.z, 0.5), DARK)); // the open end
}

/** The plank bridge: boards, two rails and their posts, from bank to bank over the pond. */
export function drawBridge(/** @type {import('./tinytownkit.js').Kit} */ kit, /** @type {import('three').Material} */ m) {
  const B = P.BRIDGE, cx = (B.minX + B.maxX) / 2, cz = (B.minZ + B.maxZ) / 2, len = B.maxZ - B.minZ, w = B.maxX - B.minX, y = 0.1;
  kit.put('bridge', m, slab(cx, y - 0.1, cz, w, 0.1, len, 0xb88a56));
  for (let z = B.minZ + 0.25; z < B.maxZ; z += 0.5) kit.put('bridge', m, slab(cx, y, z, w - 0.1, 0.02, 0.06, 0x8a6038));
  for (const side of [-1, 1]) {
    kit.put('bridge', m, slab(cx + side * (w / 2 - 0.05), 0.55, cz, 0.07, 0.07, len, 0x7a5430));
    for (let z = B.minZ + 0.3; z <= B.maxZ; z += 1.2) kit.put('bridge', m, slab(cx + side * (w / 2 - 0.05), y, z, 0.1, 0.5, 0.1, 0x7a5430));
  }
}

/** A low toy coping round the pond (cream blocks), the bridge's mouths left open. */
export function drawPondEdge(/** @type {import('./tinytownkit.js').Kit} */ kit, /** @type {import('three').Material} */ m) {
  const Q = P.POND, B = P.BRIDGE;
  for (let x = Q.minX + 0.3; x < Q.maxX; x += 0.8) for (const z of [Q.minZ - 0.12, Q.maxZ + 0.12]) if (x < B.minX - 0.3 || x > B.maxX + 0.3) kit.put('coping', m, slab(x, 0, z, 0.6, 0.12, 0.24, CREAM));
  for (let z = Q.minZ + 0.3; z < Q.maxZ; z += 0.8) for (const x of [Q.minX - 0.12, Q.maxX + 0.12]) kit.put('coping', m, slab(x, 0, z, 0.24, 0.12, 0.6, CREAM));
}
