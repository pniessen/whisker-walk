/** @import { Track, TrackPoint, StationRect } from '../types/fairrides.js' */ import * as THREE from 'three';
import { box, cyl, ball, sheet, stripedSlab, sweep, placed, bulb, meshOf, canvasOf, glowMesh, recentre, chaseOf, BULB_COLORS } from './fairkit.js';
import { PAINT, ring } from './fairridepaint.js';

// THE FAIRGROUND'S CATERPILLAR COASTER, moved out of fairrides.js (docs/file-splitting.md);
// fairrides.js re-exports all of it, so nothing that imports the rides changes.

// ---- 5. the caterpillar coaster ---------------------------------------------------------------
// The track is a closed curve through `controls` ([x, y, z] in WORLD
// coordinates, y the top of the rails), sampled every `step` metres along its
// length. Plain numbers, no THREE: fair.js exports the result.
export const COASTER = Object.freeze({ gauge: 0.42, step: 0.75, carGap: 1.55, cars: 4, seatY: 0.56, postEvery: 5 });

export function coasterTrackPoints(/** @type {readonly (readonly number[])[]} */ controls, step = COASTER.step) {
  const n = controls.length;
  const cr = (/** @type {number} */ p0, /** @type {number} */ p1, /** @type {number} */ p2, /** @type {number} */ p3, /** @type {number} */ t) => {
    const t2 = t * t;
    const t3 = t2 * t;
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  };
  const fine = [];
  const SUB = 40;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [controls[(i - 1 + n) % n], controls[i], controls[(i + 1) % n], controls[(i + 2) % n]];
    for (let k = 0; k < SUB; k++) fine.push([0, 1, 2].map((q) => cr(a[q], b[q], c[q], d[q], k / SUB)));
  }
  const lens = [0];
  for (let i = 1; i <= fine.length; i++) {
    const p = fine[i - 1];
    const q = fine[i % fine.length];
    lens.push(lens[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]));
  }
  const length = lens[fine.length];
  const count = Math.round(length / step);
  const points = [];
  let j = 0;
  for (let i = 0; i < count; i++) {
    const s = (i / count) * length;
    while (lens[j + 1] < s) j++;
    const p = fine[j];
    const q = fine[(j + 1) % fine.length];
    const t = (s - lens[j]) / (lens[j + 1] - lens[j] || 1);
    points.push(Object.freeze({
      x: Math.round((p[0] + (q[0] - p[0]) * t) * 1000) / 1000,
      y: Math.round((p[1] + (q[1] - p[1]) * t) * 1000) / 1000,
      z: Math.round((p[2] + (q[2] - p[2]) * t) * 1000) / 1000,
    }));
  }
  return Object.freeze({ points: Object.freeze(points), length: Math.round(length * 1000) / 1000, step: length / count, closed: true });
}

// Where the track is, `s` metres along it from points[0]: the point and the
// unit direction of travel. `s` wraps.
export function trackPose(/** @type {Track} */ track, /** @type {number} */ s) {
  const n = track.points.length;
  const u = ((s % track.length) + track.length) % track.length / track.step;
  const i = Math.floor(u) % n;
  const t = u - Math.floor(u);
  const a = track.points[i];
  const b = track.points[(i + 1) % n];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dz = b.z - a.z;
  const l = Math.hypot(dx, dy, dz) || 1;
  return { x: a.x + dx * t, y: a.y + dy * t, z: a.z + dz * t, tx: dx / l, ty: dy / l, tz: dz / l };
}

// Sets a car's Group on the track at `s`: on the rails, nose along the track.
export function setOnTrack(/** @type {THREE.Object3D} */ group, /** @type {Track} */ track, /** @type {number} */ s) {
  const p = trackPose(track, s);
  group.position.set(p.x, p.y, p.z);
  group.rotation.set(-Math.asin(Math.max(-1, Math.min(1, p.ty))), Math.atan2(p.tx, p.tz), 0, 'YXZ');
  return p;
}

// The points the rails are DRAWN through: every point of the track where it
// bends, up to every fourth where it runs nearly straight (the middle
// point of a skipped pair is never more than `tol` off the straight line).
// The train still runs on every point; only the drawing is thinner.
export function railPoints(/** @type {readonly TrackPoint[]} */ pts, /** @type {{ tol?: number, most?: number }} */ { tol = 0.02, most = 4 } = {}) {
  const n = pts.length;
  const off = (/** @type {TrackPoint} */ a, /** @type {TrackPoint} */ b, /** @type {TrackPoint} */ p) => {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const l2 = dx * dx + dy * dy + dz * dz || 1;
    const t = ((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / l2;
    return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y, a.z + dz * t - p.z);
  };
  const out = [];
  let i = 0;
  while (i < n) {
    out.push(pts[i]);
    let j = i + 1;
    // reach as far as `most` steps while every point between stays on the chord
    for (let k = 2; k <= most && i + k <= n; k++) {
      const end = pts[(i + k) % n];
      let ok = true;
      for (let m = 1; m < k; m++) if (off(pts[i], end, pts[(i + m) % n]) > tol) { ok = false; break; }
      if (!ok) break;
      j = i + k;
    }
    i = j;
  }
  return out;
}

export function coasterTrack(/** @type {Track} */ track, /** @type {{ skip?: (p: TrackPoint) => boolean, glow?: THREE.Material | null }} */ { skip = () => false, glow = null } = {}) {
  const pts = track.points;
  const P = /** @type {THREE.BufferGeometry[]} */ ([]);
  const g = COASTER.gauge;
  // two rails and a spine under them
  const rail = (/** @type {number} */ c) => [[c - 0.05, -0.09], [c - 0.05, 0], [c + 0.05, 0], [c + 0.05, -0.09]];
  const drawn = railPoints(pts);
  sweep(P, drawn, rail(-g), PAINT.red, { closed: true });
  sweep(P, drawn, rail(g), PAINT.red, { closed: true });
  sweep(P, drawn, [[-0.1, -0.16], [-0.1, -0.36], [0.1, -0.36], [0.1, -0.16]], PAINT.yellow, { closed: true });
  const S = /** @type {THREE.BufferGeometry[]} */ ([]);
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n];
    const b = pts[(i + 1) % n];
    const p = pts[i];
    const yaw = Math.atan2(b.x - a.x, b.z - a.z);
    const pitch = -Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z));
    if (i % 2 === 0) box(S, g * 2 + 0.2, 0.08, 0.16, p.x, p.y - 0.125, p.z, PAINT.white, { c: true, yaw, pitch });
    if (i % COASTER.postEvery !== 0 || skip(p)) continue;
    const top = p.y - 0.36;
    if (top < 0.25) continue;
    // (beauty round two) a red cap where each post meets the track
    box(S, 0.26, 0.14, 0.26, p.x, top - 0.14, p.z, PAINT.red, { yaw });
    if (top > 2.6) {
      // a tall support: two legs spread to a wide foot, with a tie
      placed(S, p.x, 0, p.z, yaw, (/** @type {THREE.BufferGeometry[]} */ Q) => {
        const spread = 0.16 * top;
        const len = Math.hypot(top, spread);
        for (const s of [-1, 1]) box(Q, 0.14, len, 0.14, s * spread / 2, top / 2, 0, PAINT.white, { c: true, roll: s * Math.atan2(spread, top) });
        box(Q, spread * 1.1 + 0.14, 0.1, 0.1, 0, top * 0.45, 0, PAINT.sky, { c: true });
        for (const s of [-1, 1]) box(Q, 0.4, 0.1, 0.4, s * spread, 0, 0, PAINT.sky);
      });
    } else {
      box(S, 0.16, top, 0.16, p.x, 0, p.z, PAINT.white, { yaw });
      box(S, 0.4, 0.1, 0.4, p.x, 0, p.z, PAINT.sky, { yaw });
    }
  }
  const rails = canvasOf(P, 'coasterRails');
  rails.material.roughness = 0.5;
  // (beauty round two) the track outlined in bulbs at the ends of sleepers,
  // LIGHTS a side spaced evenly round the loop (about 3 m apart), chasing
  // round it at dusk: the caterpillar's whole run drawn in lights. The chase
  // is per bulb, LIGHTS_PER_WAVE to a wave, so the loop holds a whole number
  // of waves and has no seam. Static (the track does not move); one mesh, no shadow.
  const L = /** @type {THREE.BufferGeometry[]} */ ([]);
  const LIGHTS = 49;
  const LIGHTS_PER_WAVE = 7;
  for (let j = 0; j < LIGHTS; j++) {
    const i = 2 * Math.round((j * n) / LIGHTS / 2); // a sleeper's point (sleepers are on even points)
    const a = pts[(i - 1 + n) % n];
    const b = pts[(i + 1) % n];
    const p = pts[i];
    const yaw = Math.atan2(b.x - a.x, b.z - a.z);
    for (const s of [-1, 1]) {
      const x = p.x + Math.cos(yaw) * s * (g + 0.16);
      const z = p.z - Math.sin(yaw) * s * (g + 0.16);
      chaseOf(bulb(L, x, p.y - 0.12, z, BULB_COLORS[(j + (s > 0 ? 1 : 0)) % BULB_COLORS.length]), j / LIGHTS_PER_WAVE);
    }
  }
  return { rails, supports: meshOf(S, 'coasterSupports', { roughness: 0.6 }), lights: glow ? glowMesh(L, 'coasterLights', glow) : null };
}

// One car of the caterpillar. Local frame: the rails' top at y 0, nose on +z.
function coasterCar(/** @type {number} */ i, /** @type {number} */ n) {
  const P = /** @type {THREE.BufferGeometry[]} */ ([]);
  const green = i % 2 ? 0x8fd64a : 0x5fbf4c;
  const head = i === 0;
  // wheels and a chassis
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(P, 0.13, 0.13, 0.08, sx * COASTER.gauge, 0.13, sz * 0.4, PAINT.dark, { c: true, roll: Math.PI / 2, sides: 6 });
  box(P, 0.7, 0.1, 1.2, 0, 0.16, 0, PAINT.dark);
  // the body: a fat round segment with a seat scooped out of its top
  ball(P, 0.66, 0, 0.52, 0, green, { detail: 1, sx: 0.92, sy: 0.62, sz: 1.06 });
  box(P, 0.74, 0.3, 0.74, 0, COASTER.seatY - 0.3, 0, 0x3f8a3a);
  cyl(P, 0.5, 0.5, 0.02, 0, COASTER.seatY, 0, 0xf2e3b8, { sides: 12 });
  // a rim round the seat so the cat sits IN it
  ring(8, (/** @type {number} */ a) => box(P, 0.46, 0.2, 0.1, Math.cos(a) * 0.56, COASTER.seatY - 0.02, Math.sin(a) * 0.56, green, { yaw: Math.PI / 2 - a, shade: 1.08 }));
  // spots and little feet
  for (const s of [-1, 1]) {
    ball(P, 0.13, s * 0.56, 0.6, 0.18, PAINT.yellow, { sx: 0.4 });
    for (const fz of [-0.34, 0.34]) ball(P, 0.11, s * 0.58, 0.14, fz, PAINT.orange);
  }
  if (head) {
    // a big smiling head out in front
    ball(P, 0.52, 0, 0.74, 0.86, 0x7ad04e, { detail: 2 });
    for (const s of [-1, 1]) {
      ball(P, 0.14, s * 0.2, 0.92, 1.26, PAINT.white, { detail: 1 });
      ball(P, 0.07, s * 0.2, 0.93, 1.37, 0x2a2228);
      ball(P, 0.1, s * 0.36, 0.66, 1.2, PAINT.pink, { sz: 0.5 });                    // rosy cheeks
      cyl(P, 0.025, 0.025, 0.42, s * 0.18, 1.2, 0.84, 0x3f8a3a, { sides: 5, roll: -s * 0.3 });
      ball(P, 0.08, s * 0.31, 1.62, 0.84, PAINT.red);                               // antennae
    }
    // the smile: three short strokes in a curve
    box(P, 0.2, 0.04, 0.04, 0, 0.6, 1.37, 0x2a2228, { c: true });
    for (const s of [-1, 1]) box(P, 0.12, 0.04, 0.04, s * 0.14, 0.63, 1.34, 0x2a2228, { c: true, roll: s * 0.5 });
  } else if (i === n - 1) {
    ball(P, 0.3, 0, 0.5, -0.78, green, { detail: 1 });
    ball(P, 0.16, 0, 0.56, -1.06, PAINT.yellow);
  }
  return meshOf(P, 'coasterCarBody', { roughness: 0.5 });
}

// The train, standing at the station with its head at `s0` along the track.
export function coasterTrain(/** @type {Track} */ track, /** @type {number} */ s0) {
  const g = new THREE.Group();
  g.name = 'coasterTrain';
  g.userData.noMerge = true;
  const cars = [];
  for (let i = 0; i < COASTER.cars; i++) {
    const c = new THREE.Group();
    c.name = 'coasterCar' + i;
    c.userData.seat = { x: 0, y: COASTER.seatY, z: 0 };
    c.userData.behind = i * COASTER.carGap; // metres behind the head car, along the track
    setOnTrack(c, track, s0 - i * COASTER.carGap);
    c.add(coasterCar(i, COASTER.cars));
    g.add(c);
    cars.push(c);
  }
  return { group: g, cars };
}

// The station: a deck beside the rails with steps up from the plaza side, and
// a striped roof over deck and track. All in WORLD coordinates; the track runs
// along z at x = trackX. `r` = { minX, maxX, minZ, maxZ } is the deck.
export const STATION = Object.freeze({ deckY: 0.85, roofY: 3.5, stepW: 2.4 });
export function coasterStation(/** @type {StationRect} */ r, /** @type {number} */ trackX, /** @type {THREE.Material} */ glow) {
  const { deckY, roofY } = STATION;
  const cx = (r.minX + r.maxX) / 2;
  const cz = (r.minZ + r.maxZ) / 2;
  const w = r.maxX - r.minX;
  const d = r.maxZ - r.minZ;
  const P = /** @type {THREE.BufferGeometry[]} */ ([]);
  // the platform's skirt, panelled blue and cream (beauty pass: it was one flat blue slab)
  stripedSlab(P, d, deckY - 0.06, w, [PAINT.sky, PAINT.cream], cx, 0, cz, { yaw: Math.PI / 2, n: 13, shade: 0.9 });
  box(P, w + 0.1, 0.06, d + 0.1, cx, deckY - 0.06, cz, PAINT.wood);
  box(P, 0.2, 0.02, d, r.maxX - 0.12, deckY, cz, PAINT.yellow);
  // two steps up from the west
  box(P, 0.5, deckY * 0.66, STATION.stepW, r.minX - 0.25, 0, cz, PAINT.woodDark);
  box(P, 0.5, deckY * 0.33, STATION.stepW, r.minX - 0.75, 0, cz, PAINT.woodDark);
  // a rail along the west edge, either side of the steps
  for (let z = r.minZ + 0.1; z <= r.maxZ - 0.05; z += 1.0) {
    if (Math.abs(z - cz) < STATION.stepW / 2 + 0.1) continue;
    box(P, 0.07, 0.8, 0.07, r.minX + 0.06, deckY, z, PAINT.red);
  }
  for (const s of [-1, 1]) {
    const len = d / 2 - STATION.stepW / 2 - 0.1;
    box(P, 0.05, 0.06, len, r.minX + 0.06, deckY + 0.78, cz + s * (STATION.stepW / 2 + 0.1 + len / 2), PAINT.gold);
  }
  // the roof's posts: along the deck's west edge and beyond the track
  const eastX = trackX + 1.35;
  for (const z of [r.minZ + 0.15, cz - 1.6, cz + 1.6, r.maxZ - 0.15]) {
    box(P, 0.14, roofY - deckY, 0.14, r.minX + 0.2, deckY, z, PAINT.white);
    box(P, 0.14, roofY, 0.14, eastX, 0, z, PAINT.white);
  }
  const deck = meshOf(P, 'coasterStation', { roughness: 0.65 });
  // the roof, a mesh of its own: it fades when it hides the cat on the deck
  const C = /** @type {THREE.BufferGeometry[]} */ ([]);
  const rw = eastX - r.minX + 1.0;
  const rcx = (eastX + r.minX) / 2;
  placed(C, rcx, roofY, cz, Math.PI / 2, (/** @type {THREE.BufferGeometry[]} */ Q) => stripedSlab(Q, d + 0.9, 0.1, rw, [PAINT.green, PAINT.cream], 0, 0, 0, { n: 14 }));
  // a scalloped edge along both long sides
  const nsc = 20;
  for (const ex of [rcx - rw / 2, rcx + rw / 2]) {
    for (let i = 0; i < nsc; i++) {
      const z0 = cz - (d + 0.9) / 2 + (i / nsc) * (d + 0.9);
      const z1 = z0 + (d + 0.9) / nsc;
      sheet(C, [[ex, roofY, z0], [ex, roofY, z1], [ex, roofY - 0.3, (z0 + z1) / 2]], i % 2 ? PAINT.cream : PAINT.green);
    }
  }
  // the sign on the roof's plaza side: the caterpillar's face
  const sx = rcx - rw / 2 + 0.3;
  cyl(C, 0.9, 0.9, 0.1, sx, roofY + 1.0, cz, 0x7ad04e, { c: true, roll: Math.PI / 2, sides: 18 });
  for (const s of [-1, 1]) {
    ball(C, 0.2, sx - 0.06, roofY + 1.2, cz + s * 0.32, PAINT.white, { detail: 1, sx: 0.5 });
    ball(C, 0.09, sx - 0.14, roofY + 1.2, cz + s * 0.32, 0x2a2228, { sx: 0.6 });
    ball(C, 0.14, sx - 0.05, roofY + 0.86, cz + s * 0.56, PAINT.pink, { sx: 0.4 });
    box(C, 0.04, 0.5, 0.04, sx, roofY + 2.0, cz + s * 0.3, 0x3f8a3a, { c: true, pitch: s * 0.3 });
    ball(C, 0.1, sx, roofY + 2.28, cz + s * 0.38, PAINT.red);
  }
  box(C, 0.05, 0.06, 0.5, sx - 0.08, roofY + 0.72, cz, 0x2a2228, { c: true });
  for (const s of [-1, 1]) {
    box(C, 0.05, 0.06, 0.2, sx - 0.08, roofY + 0.77, cz + s * 0.32, 0x2a2228, { c: true, pitch: -s * 0.5 });
    box(C, 0.1, 0.9, 0.1, sx + 0.02, roofY + 0.1, cz + s * 0.5, PAINT.white, { c: false });
  }
  const roof = recentre(canvasOf(C, 'coasterStationRoof'), rcx, cz);
  roof.userData.fadeOccluder = [{ t: 'cyl', r: Math.max(rw, d) / 2 + 0.3, y0: roofY - 0.4, y1: roofY + 0.4 }];
  const L = /** @type {THREE.BufferGeometry[]} */ ([]);
  for (const ex of [rcx - rw / 2 - 0.03, rcx + rw / 2 + 0.03]) {
    for (let i = 0; i <= 14; i++) bulb(L, ex, roofY + 0.02, cz - (d + 0.9) / 2 + (i / 14) * (d + 0.9), BULB_COLORS[i % 2]);
  }
  return { deck, roof, bulbs: glowMesh(L, 'coasterBulbs', glow) };
}
