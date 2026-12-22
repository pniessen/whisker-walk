// THE SECRET GARDEN: ROCK AND BARK (beauty pass). The texture of what stands there, painted on from the outside as ONE merged
// non-casting mesh of vertex colours, laid over what already stands (nothing here is solid, nothing moves):
//   the brick walls: a damp, mossy foot that fades up into the brick, rain streaks running from the coping, soft moss fans on the shaded
//     (north and west) walls, lichen rosettes, the footing, and a footing of field stones sunk in the ground along the wall
//   the apple trees: a ridged, furrowed bark sleeve that flares into the roots, lichen on the ridges, moss on the shaded side of the foot
//   the gate: stone courses on the posts, voussoir joints on the arch, plank seams and iron straps on the door, moss at the foot
//   the fountain: a damp, green foot and rim, algae streaks, lichen on the basin; the raised beds: damp foot and mossy corners
// Why these: an old walled garden of English brick holds red brick weathering with lime stain, moss on the shaded side and field stones at the
// foot; apple trees have dark, fissured bark with grey-green lichen; limestone ages to pale lichen and green stain where water runs. The sun stands
// north-west in the walk's rig, so the north and west walls' garden faces (turned away from it) carry the moss; the east wall stays dry and bright.
// Every patch fades into the colour under it (its rim is the surface's own colour), so none has a hard edge. Seeded (hash01), no random draw,
// no collider, no light; the frame is the same under reduced motion. LOW keeps every other piece of each kind, LITE (bare, rung 7+) none.
// Part of the garden's lazy chunk: garden.js's life adds it, nothing runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { canopyKind } from './plants.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {[number, number, number]} V3 */
/** @typedef {THREE.Color & { a?: number }} RGBA a colour with an opacity (1 when it has none): a patch fades into the brick under it by its opacity, so the mortar shows through */
/** @typedef {{ o: [number, number], d: [number, number], n: [number, number], h: number, lo: number, hi: number, shade: number, skip: (u: number, y: number) => boolean }} Face */

const BRICK = 0xa9775e; // the brick's rendered colour, measured in the walk's light (the wall is 0xa8745c under the tile)
const WALL_FACE = 9.8; // the garden-side face of the walls (centre 10, 0.4 thick)
const COPING_Y = 2.8;
const TREES = Object.freeze([{ x: -7, z: -6.6, s: 1.15 }, { x: 7.6, z: 6.4, s: 1.0 }, { x: 7.5, z: -3.2, s: 0.95 }]);
const FOUNT = Object.freeze({ x: 0, z: 0, r: 1.3 });
const BEDS = Object.freeze([{ x: -4.2, z: -2.8 }, { x: -4.2, z: 3.0 }, { x: 4.2, z: -2.8 }, { x: 4.2, z: 3.0 }]);
const FLAP_Z = 5.5;

/** The four wall faces, as a frame: a point at (u metres along, y up) stands on the face, `n` is its outward (garden-side) direction. */
export const FACES = /** @type {Record<string, Face>} */ ({
  N: { o: [0, -WALL_FACE], d: [1, 0], n: [0, 1], h: 2.8, lo: -9.7, hi: 9.7, shade: 1, skip: (u, y) => Math.abs(u) < 1.75 && y < 2.9 },
  W: { o: [-WALL_FACE, 0], d: [0, 1], n: [1, 0], h: 2.8, lo: -9.7, hi: 9.7, shade: 0.85, skip: (u, y) => Math.abs(u - FLAP_Z) < 1.3 && y < 1.5 },
  E: { o: [WALL_FACE, 0], d: [0, 1], n: [-1, 0], h: 2.8, lo: -9.7, hi: 9.7, shade: 0.2, skip: () => false },
  S: { o: [0, WALL_FACE], d: [1, 0], n: [0, -1], h: 0.45, lo: -9.7, hi: 9.7, shade: 0.5, skip: () => false },
});

/** 'lite' (bare or rung 7+): none; 'low' (name low, no shadows, rung 3+): half; else 'high'. */
export function rockBarkLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}
const keep = (/** @type {string} */ level, /** @type {number} */ i) => level === 'high' || (level === 'low' && i % 2 === 0);
const rnd = (/** @type {number} */ i, /** @type {number} */ salt) => hash01(i * 1.37 + salt, i * 0.73 - salt * 0.5, salt);

/** The pieces, as lists the tests read: per wall face the moss, streaks, lichen and footing stones; the trees, gate, fountain and beds. */
export function rockBarkPlan(/** @type {string} */ level = 'high') {
  const plan = { level, moss: /** @type {{ f: string, u: number, y: number, rx: number, ry: number, i: number }[]} */ ([]), streaks: /** @type {{ f: string, u: number, y: number, len: number, i: number }[]} */ ([]),
    lichen: /** @type {{ f: string, u: number, y: number, r: number, i: number }[]} */ ([]), piers: /** @type {{ f: string, u: number }[]} */ ([]), wash: /** @type {{ f: string, u: number, y: number, rx: number, ry: number, i: number }[]} */ ([]), stones: /** @type {{ f: string, u: number, r: number, i: number }[]} */ ([]),
    foot: /** @type {{ f: string, u: number }[]} */ ([]), trees: /** @type {typeof TREES[number][]} */ ([]), gate: false, fountain: false, beds: /** @type {typeof BEDS[number][]} */ ([]) };
  if (level === 'lite') return plan;
  const COUNTS = { N: [8, 12, 0], W: [5, 9, 0], E: [3, 8, 0], S: [0, 0, 0] }; // moss, streaks, lichen
  let seq = 0;
  for (const [f, [nm, ns, nl]] of Object.entries(COUNTS)) {
    const F = FACES[f], span = F.hi - F.lo, wall = f !== 'S';
    for (let k = 0; k < nm; k++) {
      const i = seq++, low = rnd(i, 3) < 0.6;
      const m = { f, u: F.lo + ((k + 0.2 + rnd(i, 1) * 0.6) / nm) * span, y: low ? 0.18 + rnd(i, 2) * 0.45 : (wall ? 1.1 + rnd(i, 2) * 1.4 : 0.2), rx: 0.45 + rnd(i, 4) * 0.6, ry: 0.28 + rnd(i, 5) * 0.32, i };
      if (!F.skip(m.u, m.y) && keep(level, k)) plan.moss.push(m);
    }
    for (let k = 0; k < ns; k++) {
      const i = seq++, s = { f, u: F.lo + ((k + 0.15 + rnd(i, 6) * 0.7) / ns) * span, y: COPING_Y - 0.02, len: 0.7 + rnd(i, 7) * 1.1, i };
      if (!F.skip(s.u, 1.2) && keep(level, k)) plan.streaks.push(s);
    }
    for (let k = 0; wall && k < 6; k++) { // broad soft tone washes, a metre or more across: bricks fired and aged unevenly, damp and sun-baked
      const i = seq++, w = { f, u: F.lo + ((k + 0.3 + rnd(i, 15) * 0.4) / 6) * span, y: 0.5 + rnd(i, 16) * 2, rx: 0.9 + rnd(i, 17) * 0.9, ry: 0.45 + rnd(i, 18) * 0.4, i };
      if (!F.skip(w.u, w.y) && keep(level, k)) plan.wash.push(w);
    }
    for (let k = 0; k < nl; k++) {
      const i = seq++, l = { f, u: F.lo + ((k + 0.1 + rnd(i, 8) * 0.8) / nl) * span, y: wall ? 0.5 + rnd(i, 9) * 2.1 : 0.12 + rnd(i, 9) * 0.25, r: 0.09 + rnd(i, 10) * 0.09, i };
      if (!F.skip(l.u, l.y) && keep(level, k)) plan.lichen.push(l);
    }
    // the footing: a damp skirt in 1.25 m runs, and field stones in clusters of two or three
    for (let k = 0; k * 1.25 + F.lo < F.hi; k++) { const u = F.lo + k * 1.25; if (!F.skip(u + 0.6, 0.1) && keep(level, k)) plan.foot.push({ f, u }); }
    if (wall) for (let k = 0; k < 5; k++) {
      const cu = F.lo + 1.2 + k * ((span - 2.4) / 4) + (rnd(k + seq, 12) - 0.5) * 0.9, n = 2 + (rnd(k + seq, 13) > 0.5 ? 1 : 0);
      for (let j = 0; j < n; j++) {
        const st = { f, u: cu + j * 0.55 - (n - 1) * 0.27, r: j === 0 ? 0.3 + rnd(k + seq, 14) * 0.12 : 0.17 + rnd(k * 3 + j + seq, 15) * 0.1, i: seq++ };
        if (!F.skip(st.u, 0.2) && keep(level, seq)) plan.stones.push(st);
      }
    }
  }
  const PIERS = [['N', -5.5], ['N', 5.5], ['W', -5], ['W', 1.2], ['E', -5.5], ['E', 0.5]];
  PIERS.forEach(([f, u], k) => { if (keep(level, k)) plan.piers.push({ f: /** @type {string} */ (f), u: /** @type {number} */ (u) }); });
  plan.trees = TREES.filter((_, i) => keep(level, i));
  plan.gate = level === 'high'; // LOW draws half: the gate and the fountain are the pieces it leaves out
  plan.fountain = level === 'high';
  plan.beds = BEDS.filter((_, i) => keep(level, i));
  return plan;
}

// ---- painting ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const col = (/** @type {number} */ hex) => new THREE.Color(hex);
const mix = (/** @type {RGBA} */ a, /** @type {RGBA} */ b, /** @type {number} */ t) => { const k = Math.max(0, Math.min(1, t)); return Object.assign(a.clone().lerp(b, k), { a: (a.a ?? 1) * (1 - k) + (b.a ?? 1) * k }); };
const clear = (/** @type {RGBA} */ c, /** @type {number} */ a) => Object.assign(c.clone(), { a });
const C = {
  brick: col(BRICK), damp: col(0x4a3a30), mossD: col(0x3d5628), moss: col(0x587a36), mossL: col(0x7c9a46), stain: col(0x6c4b3d), streak: col(0x5e4538),
  lichenG: col(0x9fae92), lichenY: col(0xc9c07a), lichenO: col(0xd49a3c), stone: col(0x948c78), stoneD: col(0x5e574a), stoneL: col(0xb4aa90),
  furrow: col(0x261a13), ridge: col(0x64452f), algae: col(0x5f8a52), lime: col(0xa8a090), wood: col(0x6e4f33), woodD: col(0x3f2c1d), iron: col(0x2a2a2e),
};

/** Triangles with a colour per corner, turned to face `facing` ([x,z] or null to keep the winding as written), gathered into one geometry. */
class Paint {
  constructor() { this.pos = /** @type {number[]} */ ([]); this.col = /** @type {number[]} */ ([]); }
  tri(/** @type {V3} */ a, /** @type {RGBA} */ ca, /** @type {V3} */ b, /** @type {RGBA} */ cb, /** @type {V3} */ c, /** @type {RGBA} */ cc, /** @type {[number, number, number] | null} */ facing) {
    let flip = false;
    if (facing) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      flip = (uy * vz - uz * vy) * facing[0] + (uz * vx - ux * vz) * facing[1] + (ux * vy - uy * vx) * facing[2] < 0;
    }
    const o = flip ? [a, ca, c, cc, b, cb] : [a, ca, b, cb, c, cc];
    for (let k = 0; k < 6; k += 2) { const p = /** @type {V3} */ (o[k]), q = /** @type {RGBA} */ (o[k + 1]); this.pos.push(p[0], p[1], p[2]); this.col.push(q.r, q.g, q.b, q.a ?? 1); }
  }
  quad(/** @type {V3} */ a, /** @type {RGBA} */ ca, /** @type {V3} */ b, /** @type {RGBA} */ cb, /** @type {V3} */ c, /** @type {RGBA} */ cc, /** @type {V3} */ d, /** @type {RGBA} */ cd, /** @type {[number, number, number] | null} */ facing) {
    this.tri(a, ca, b, cb, c, cc, facing); this.tri(a, ca, c, cc, d, cd, facing);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 4));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((this.pos.length / 3) * 2), 2));
    g.computeVertexNormals();
    return g;
  }
}

const faceN = (/** @type {Face} */ f) => /** @type {[number, number, number]} */ ([f.n[0], 0, f.n[1]]);
const at = (/** @type {Face} */ f, /** @type {number} */ u, /** @type {number} */ y, e = 0.012) => /** @type {V3} */ ([f.o[0] + f.d[0] * u + f.n[0] * e, y, f.o[1] + f.d[1] * u + f.n[1] * e]);
const shadeOf = (/** @type {number} */ x, /** @type {number} */ z) => Math.max(0, Math.min(1, (Math.sin(Math.atan2(x, z)) + Math.cos(Math.atan2(x, z))) / 1.4 + 0.1)); // how far a trunk side turns from the sun

/** A ragged fan: a bright core, a darker body, a rim in the surface's own colour. */
function fan(/** @type {Paint} */ P, /** @type {(a: number, r: number, k: number) => V3} */ pt, /** @type {number} */ n, /** @type {RGBA[]} */ colours, /** @type {number} */ seed, /** @type {[number, number, number]} */ facing) {
  const ring = (/** @type {number} */ s, /** @type {number} */ k) => pt((k / n) * Math.PI * 2 + seed, s * (0.78 + rnd(k + seed * 7, 21 + Math.round(s * 10)) * 0.4), k);
  const mid = (/** @type {number} */ k) => ring(0.55, k), out = (/** @type {number} */ k) => ring(1, k);
  const cen = pt(0, 0, 0);
  for (let k = 0; k < n; k++) {
    const k2 = (k + 1) % n, jit = (rnd(k + seed * 3, 31) - 0.5) * 0.3;
    P.tri(cen, colours[0], mid(k), mix(colours[1], colours[0], 0.2 + jit), mid(k2), mix(colours[1], colours[0], 0.2 - jit), facing);
    P.quad(mid(k), mix(colours[1], colours[0], 0.2 + jit), out(k), colours[2], out(k2), colours[2], mid(k2), mix(colours[1], colours[0], 0.2 - jit), facing);
  }
}

function mossOn(/** @type {Paint} */ P, /** @type {{ f: string, u: number, y: number, rx: number, ry: number, i: number }} */ m) {
  const f = FACES[m.f], up = f.shade, wet = mix(C.mossD, C.moss, 0.3 + rnd(m.i, 40) * 0.4);
  const core = mix(C.mossL, C.moss, 1 - up * 0.6), rim = mix(C.brick, C.stain, 0.15);
  fan(P, (a, r) => at(f, m.u + Math.cos(a) * m.rx * r, Math.max(0.01, m.y + Math.sin(a) * m.ry * r * (Math.sin(a) < 0 ? 1.5 : 1)), 0.02), 8, [clear(core, 1), clear(mix(wet, C.mossD, 0.25), 0.88), clear(rim, 0)], rnd(m.i, 41) * 3, faceN(f));
}

function washOn(/** @type {Paint} */ P, /** @type {{ f: string, u: number, y: number, rx: number, ry: number, i: number }} */ w) {
  const f = FACES[w.f], dark = rnd(w.i, 45) < 0.6 + f.shade * 0.2, n = 7, tone = dark ? mix(C.brick, C.stain, 0.42 + rnd(w.i, 46) * 0.2) : mix(C.brick, C.lichenY, 0.3 + rnd(w.i, 46) * 0.1), cen = at(f, w.u, w.y, 0.016);
  for (let k = 0; k < n; k++) {
    const p = (/** @type {number} */ j) => { const a = (j / n) * Math.PI * 2 + rnd(w.i, 47), r = 0.8 + rnd(w.i * 11 + (j % n), 48) * 0.4; return at(f, w.u + Math.cos(a) * w.rx * r, Math.min(2.7, Math.max(0.02, w.y + Math.sin(a) * w.ry * r)), 0.016); };
    P.tri(cen, clear(tone, 0.5), p(k), clear(C.brick, 0), p(k + 1), clear(C.brick, 0), faceN(f));
  }
}

function lichenOn(/** @type {Paint} */ P, /** @type {{ f: string, u: number, y: number, r: number, i: number }} */ l) {
  const f = FACES[l.f], k = rnd(l.i, 50), core = k < 0.45 ? C.lichenG : k < 0.8 ? C.lichenY : C.lichenO, base = l.f === 'S' ? C.lime : C.brick;
  fan(P, (a, r) => at(f, l.u + Math.cos(a) * l.r * r, l.y + Math.sin(a) * l.r * r * 0.9, 0.026), 7, [core, mix(core, base, 0.6), mix(base, C.stain, 0.1)], rnd(l.i, 51) * 3, faceN(f));
}

function streakOn(/** @type {Paint} */ P, /** @type {{ f: string, u: number, y: number, len: number, i: number }} */ s) {
  const f = FACES[s.f], w = 0.09 + rnd(s.i, 60) * 0.1, wob = (rnd(s.i, 61) - 0.5) * 0.2, N = faceN(f), e = 0.02;
  const rows = [[0, 0.62], [0.3, 0.48], [0.65, 0.28], [1, 0]]; // [how far down, how much of the stain is left]
  const pt = (/** @type {number} */ k, /** @type {number} */ side) => at(f, s.u + wob * rows[k][0] + side * w * (k === 0 ? 0.9 : 1 - rows[k][0] * 0.25 + 0.1 * rnd(s.i + k, 62)), s.y - s.len * rows[k][0], e);
  const tone = (/** @type {number} */ k) => clear(C.streak, rows[k][1]);
  for (let k = 0; k < 3; k++) P.quad(pt(k, -1), tone(k), pt(k, 1), tone(k), pt(k + 1, 1), tone(k + 1), pt(k + 1, -1), tone(k + 1), N);
}

/** The damp skirt at a wall's foot: dark and mossy at the ground, fading up into the brick, uneven in height. */
function footOn(/** @type {Paint} */ P, /** @type {{ f: string, u: number }} */ p) {
  const f = FACES[p.f], u0 = p.u, u1 = Math.min(p.u + 1.25, 9.8), tall = p.f === 'S' ? 0.16 : 0.34, rim = clear(p.f === 'S' ? mix(C.lime, C.stain, 0.1) : C.brick, 0);
  const hgt = (/** @type {number} */ k) => tall * (0.55 + rnd(Math.round((u0 + 20) * 4) + k, 70) * 0.9);
  const wet = clear(mix(mix(C.damp, C.brick, 0.3), C.mossD, f.shade * 0.55), 0.78), midc = clear(mix(C.stain, C.moss, f.shade * 0.45), 0.6);
  const h0 = hgt(0), h1 = hgt(5), hm = (h0 + h1) / 2 * 0.5;
  P.quad(at(f, u0, 0.0), wet, at(f, u1, 0.0), wet, at(f, u1, h1 * 0.5 + hm * 0.3), midc, at(f, u0, h0 * 0.5 + hm * 0.3), midc, faceN(f));
  P.quad(at(f, u0, h0 * 0.5 + hm * 0.3), midc, at(f, u1, h1 * 0.5 + hm * 0.3), midc, at(f, u1, h1), rim, at(f, u0, h0), rim, faceN(f));
}

/** A field stone sunk in the ground against the wall: a squashed seven-sided boulder, lichen on the top and moss on its shaded side. */
function stoneOn(/** @type {Paint} */ P, /** @type {{ f: string, u: number, r: number, i: number }} */ s) {
  const f = FACES[s.f], N = 6, hgt = s.r * (0.7 + rnd(s.i, 80) * 0.5), tone = mix(C.stone, C.stoneL, rnd(s.i, 81));
  const depth = Math.min(0.5, s.r * 1.1), cx = f.o[0] + f.d[0] * s.u + f.n[0] * (depth * 0.7 + 0.02), cz = f.o[1] + f.d[1] * s.u + f.n[1] * (depth * 0.7 + 0.02);
  const ring = (/** @type {number} */ k, /** @type {number} */ y, /** @type {number} */ sc) => {
    const a = (k / N) * Math.PI * 2 + rnd(s.i, 82) * 2, j = 0.82 + rnd(s.i * 9 + k, 83) * 0.36;
    const lu = Math.cos(a) * s.r * 1.25 * sc * j, ln = Math.sin(a) * depth * sc * j; // long along the wall, shallow across it
    return /** @type {V3} */ ([cx + f.d[0] * lu + f.n[0] * ln, y, cz + f.d[1] * lu + f.n[1] * ln]);
  };
  const moss = mix(C.moss, C.mossD, 0.3), sideC = (/** @type {number} */ k) => mix(mix(tone, C.stoneD, 0.25), moss, 0.18 + 0.4 * shadeOf(Math.cos((k / N) * Math.PI * 2) * f.d[0] + Math.sin((k / N) * Math.PI * 2) * f.n[0], Math.cos((k / N) * Math.PI * 2) * f.d[1] + Math.sin((k / N) * Math.PI * 2) * f.n[1]) * (0.4 + f.shade * 0.6));
  const topC = mix(mix(tone, C.lichenG, 0.35), moss, 0.25 + f.shade * 0.4), foot = mix(C.stoneD, C.mossD, 0.4);
  const apex = /** @type {V3} */ ([cx + f.d[0] * (rnd(s.i, 84) - 0.5) * s.r * 0.4, hgt, cz + f.d[1] * (rnd(s.i, 84) - 0.5) * s.r * 0.4]);
  for (let k = 0; k < N; k++) {
    const k2 = (k + 1) % N;
    P.quad(ring(k, -0.04, 1), foot, ring(k2, -0.04, 1), foot, ring(k2, hgt * 0.62, 0.85), sideC(k2), ring(k, hgt * 0.62, 0.85), sideC(k), [ring(k, 0, 1)[0] + ring(k2, 0, 1)[0] - 2 * cx, 0, ring(k, 0, 1)[2] + ring(k2, 0, 1)[2] - 2 * cz]);
    P.tri(ring(k, hgt * 0.62, 0.85), topC, ring(k2, hgt * 0.62, 0.85), topC, apex, mix(topC, C.lichenY, 0.25), [0, 1, 0]);
  }
}

/** A brick pier against the wall (a buttress, as old garden walls have every few metres): twelve courses of their own tone, a stone cap and a mossy plinth. Its face stands beyond the cat's bounds, so nothing is in her way. */
function pierOn(/** @type {Paint} */ P, /** @type {{ f: string, u: number }} */ p) {
  const f = FACES[p.f], D = 0.3, hw = 0.275, rows = 12, top = 2.8, d3 = /** @type {[number, number, number]} */ ([f.d[0], 0, f.d[1]]), n3 = faceN(f);
  const side = (/** @type {number} */ sg) => /** @type {[number, number, number]} */ ([d3[0] * sg, 0, d3[2] * sg]);
  const tone = (/** @type {number} */ r) => mix(mix(C.brick, C.stain, rnd(r * 3 + p.u, 120) * 0.22 - 0.02), C.mossD, r < 2 ? 0.25 * f.shade : 0);
  for (let r = 0; r < rows; r++) {
    const y0 = (r / rows) * top, y1 = ((r + 1) / rows) * top, c = tone(r);
    P.quad(at(f, p.u - hw, y0, D), c, at(f, p.u + hw, y0, D), c, at(f, p.u + hw, y1, D), c, at(f, p.u - hw, y1, D), c, n3);
    if (r > 0 && r % 2 === 0) { const m = mix(C.brick, C.damp, 0.45), e2 = D + 0.004; P.quad(at(f, p.u - hw, y0 - 0.012, e2), m, at(f, p.u + hw, y0 - 0.012, e2), m, at(f, p.u + hw, y0 + 0.012, e2), m, at(f, p.u - hw, y0 + 0.012, e2), m, n3); } // mortar, every second course
  }
  for (const sg of [-1, 1]) P.quad(at(f, p.u + sg * hw, 0, 0.012), tone(0), at(f, p.u + sg * hw, 0, D), tone(0), at(f, p.u + sg * hw, top, D), mix(C.brick, C.damp, 0.12), at(f, p.u + sg * hw, top, 0.012), mix(C.brick, C.damp, 0.12), side(sg));
  const slab = (/** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ w, /** @type {number} */ e, /** @type {RGBA} */ c, /** @type {RGBA} */ cTop) => {
    P.quad(at(f, p.u - w, y0, e), c, at(f, p.u + w, y0, e), c, at(f, p.u + w, y1, e), c, at(f, p.u - w, y1, e), c, n3);
    for (const sg of [-1, 1]) P.quad(at(f, p.u + sg * w, y0, 0.012), c, at(f, p.u + sg * w, y0, e), c, at(f, p.u + sg * w, y1, e), c, at(f, p.u + sg * w, y1, 0.012), c, side(sg));
    P.quad(at(f, p.u - w, y1, 0.012), cTop, at(f, p.u + w, y1, 0.012), cTop, at(f, p.u + w, y1, e), cTop, at(f, p.u - w, y1, e), cTop, [0, 1, 0]);
  };
  slab(top, top + 0.14, hw + 0.09, D + 0.08, C.lime, mix(C.lime, C.lichenG, 0.35)); // the cap
  slab(0, 0.28, hw + 0.06, D + 0.05, mix(C.lime, C.mossD, 0.35), mix(C.lime, C.moss, 0.45)); // the plinth, damp and mossy
}

// ---- the apple trees -----------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The trunk's radius at height h (unscaled), as plants.js draws it: a birch's thin trunk or the wider ones. */
const trunkR = (/** @type {string} */ kind, /** @type {number} */ h) => (kind === 'birch' ? 0.24 - 0.04 * h : 0.35 - 0.05 * h);

function treeOn(/** @type {Paint} */ P, /** @type {typeof TREES[number]} */ t) {
  const kind = canopyKind(t.x, t.z), N = 10, H = [0, 0.2, 0.55, 0.95, 1.4, 1.85], j = rnd(Math.round(t.x * 10 + t.z), 90);
  const grid = H.map((h, r) => Array.from({ length: N }, (_, k) => {
    const ridge = k % 2 === 0, flare = 1 + 0.34 * Math.exp(-h / 0.2) * (0.55 + 0.45 * (ridge ? 1 : 0.2) + rnd(k + r, 91 + j) * 0.2);
    const rad = (trunkR(kind, h) * flare + (r === H.length - 1 ? 0.012 : ridge ? 0.034 : 0.012) + (rnd(k * 5 + r, 92) - 0.5) * 0.016) * t.s;
    const ang = (k / N) * Math.PI * 2 + h * 0.18 * (j - 0.3);
    const p = /** @type {V3} */ ([t.x + Math.sin(ang) * rad, h * t.s, t.z + Math.cos(ang) * rad]);
    const sh = shadeOf(Math.sin(ang), Math.cos(ang)), up = r / (H.length - 1);
    let c = ridge ? mix(C.ridge, C.furrow, 0.15) : C.furrow;
    c = mix(c, C.lichenG, rnd(k * 7 + r, 93) > 0.72 && ridge ? 0.55 * (1 - up * 0.3) : 0);
    c = mix(c, C.moss, sh * Math.max(0, 0.75 - up * 0.9));
    c = mix(c, mix(C.ridge, C.furrow, 0.4), up * up * 0.5);
    return /** @type {[V3, THREE.Color]} */ ([p, c]);
  }));
  for (let r = 0; r + 1 < H.length; r++) for (let k = 0; k < N; k++) {
    const k2 = (k + 1) % N, a = grid[r][k], b = grid[r][k2], c = grid[r + 1][k2], d = grid[r + 1][k];
    P.quad(a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1], [Math.sin(((k + 0.5) / N) * Math.PI * 2), 0, Math.cos(((k + 0.5) / N) * Math.PI * 2)]);
  }
}

// ---- the gate, the fountain and the beds ----------------------------------------------------------------------------------------------------------------------------------------------
function gateOn(/** @type {Paint} */ P) {
  const zf = -9.9 + 0.275 + 0.014, line = mix(C.damp, C.lime, 0.35), N = /** @type {[number, number, number]} */ ([0, 0, 1]);
  for (const sx of [-1, 1]) { // stone courses on the posts (0.35 wide, 2.3 high), a damp foot and a dark stain down the face
    const x0 = sx * 1.25 - 0.175, x1 = sx * 1.25 + 0.175;
    for (let k = 1; k < 6; k++) { const y = k * 0.38 + (k % 2 ? 0.02 : -0.02); P.quad([x0, y, zf], line, [x1, y, zf], line, [x1, y + 0.022, zf], line, [x0, y + 0.022, zf], line, N); }
    P.quad([x0, 0, zf], clear(C.mossD, 0.85), [x1, 0, zf], clear(C.mossD, 0.85), [x1, 0.36, zf], clear(C.lime, 0), [x0, 0.36, zf], clear(C.lime, 0), N);
    P.quad([sx * 1.25 - 0.05, 2.3, zf], clear(C.stain, 0.45), [sx * 1.25 + 0.06, 2.3, zf], clear(C.stain, 0.45), [sx * 1.25 + 0.05, 1.1, zf], clear(C.stain, 0), [sx * 1.25 - 0.04, 1.1, zf], clear(C.stain, 0), N);
  }
  // voussoir joints across the arch's tube (centre height 2.1, radius 1.2, tube 0.17), every 18 degrees
  for (let k = 1; k < 10; k++) {
    const a = (k / 10) * Math.PI, pt = (/** @type {number} */ d) => /** @type {V3} */ ([Math.cos(a) * (1.2 + d), 2.1 + Math.sin(a) * (1.2 + d), -9.9 + Math.sqrt(0.17 * 0.17 - d * d) + 0.012]);
    const w = 0.011, ux = -Math.sin(a) * w, uy = Math.cos(a) * w;
    for (const [d0, d1] of [[-0.16, -0.08], [-0.08, 0], [0, 0.08], [0.08, 0.16]]) {
      const p0 = pt(d0), p1 = pt(d1);
      P.quad([p0[0] - ux, p0[1] - uy, p0[2]], line, [p0[0] + ux, p0[1] + uy, p0[2]], line, [p1[0] + ux, p1[1] + uy, p1[2]], line, [p1[0] - ux, p1[1] - uy, p1[2]], line, N);
    }
  }
  // the planked door (2.2 wide, face at z -9.89): eight boards of their own tone, seams, damp foot, two iron straps
  const zd = -9.89 + 0.012, board = 2.2 / 8;
  for (let k = 0; k < 8; k++) {
    const x0 = -1.1 + k * board, x1 = x0 + board, tone = mix(C.wood, C.woodD, 0.1 + rnd(k, 100) * 0.5), low = mix(tone, C.mossD, 0.5), hi = mix(tone, C.wood, 0.3);
    P.quad([x0 + 0.01, 0, zd], low, [x1 - 0.01, 0, zd], low, [x1 - 0.01, 0.5, zd], tone, [x0 + 0.01, 0.5, zd], tone, N);
    P.quad([x0 + 0.01, 0.5, zd], tone, [x1 - 0.01, 0.5, zd], tone, [x1 - 0.01, 2.1, zd], hi, [x0 + 0.01, 2.1, zd], hi, N);
    P.quad([x1 - 0.012, 0, zd + 0.004], C.woodD, [x1 + 0.012, 0, zd + 0.004], C.woodD, [x1 + 0.012, 2.1, zd + 0.004], C.woodD, [x1 - 0.012, 2.1, zd + 0.004], C.woodD, N);
  }
  for (const y of [0.45, 1.6]) P.quad([-1.1, y, zd + 0.008], C.iron, [1.1, y, zd + 0.008], C.iron, [1.1, y + 0.1, zd + 0.008], C.iron, [-1.1, y + 0.1, zd + 0.008], C.iron, N);
}

function fountainOn(/** @type {Paint} */ P) {
  const N = 12, rAt = (/** @type {number} */ y) => FOUNT.r + 0.1 * (1 - y / 0.5) + 0.016; // the basin: 1.4 at the foot to 1.3 at the rim
  const vert = (/** @type {number} */ k, /** @type {number} */ y, /** @type {number} */ rr = 0) => { const a = (k / N) * Math.PI * 2; return /** @type {V3} */ ([FOUNT.x + Math.sin(a) * (rAt(y) + rr), y, FOUNT.z + Math.cos(a) * (rAt(y) + rr)]); };
  const stone = clear(C.lime, 0);
  for (let k = 0; k < N; k++) {
    const k2 = (k + 1) % N, a = ((k + 0.5) / N) * Math.PI * 2, face = /** @type {[number, number, number]} */ ([Math.sin(a), 0, Math.cos(a)]);
    const sh = shadeOf(Math.sin(a), Math.cos(a)), foot = clear(mix(C.damp, C.algae, 0.35 + 0.4 * sh), 0.9), hy = 0.14 + rnd(k, 110) * 0.14, hy2 = 0.14 + rnd(k + 1, 110) * 0.14, lichen = mix(stone, C.lichenG, 0.3 + 0.3 * rnd(k, 111));
    P.quad(vert(k, 0), foot, vert(k2, 0), foot, vert(k2, hy2), mix(foot, stone, 0.6), vert(k, hy), mix(foot, stone, 0.6), face);
    P.quad(vert(k, hy), mix(foot, stone, 0.6), vert(k2, hy2), mix(foot, stone, 0.6), vert(k2, 0.3), stone, vert(k, 0.3), stone, face);
    P.quad(vert(k, 0.38), stone, vert(k2, 0.38), stone, vert(k2, 0.5, 0.0), lichen, vert(k, 0.5, 0.0), lichen, face); // the rim, stained by the water's edge
    if (rnd(k, 112) > 0.35) { // an algae stain running down from the rim, wide and fading into the stone (never a point)
      const lerp = (/** @type {V3} */ p, /** @type {V3} */ q, /** @type {number} */ t) => /** @type {V3} */ ([p[0] + (q[0] - p[0]) * t, p[1], p[2] + (q[2] - p[2]) * t]);
      const cs = 0.5, w = 0.2 + rnd(k, 114) * 0.1, ys = [0.5, 0.38, 0.27, 0.17 + rnd(k, 113) * 0.06], tones = [0.55, 0.4, 0.22, 0];
      const row = (/** @type {number} */ r, /** @type {number} */ s) => { const t0 = vert(k, ys[r], 0.006), t1 = vert(k2, ys[r], 0.006); return lerp(t0, t1, cs + s * w * (1 - r * 0.12)); };
      for (let r = 0; r < 3; r++) P.quad(row(r, -1), mix(stone, C.algae, tones[r]), row(r, 1), mix(stone, C.algae, tones[r]), row(r + 1, 1), mix(stone, C.algae, tones[r + 1]), row(r + 1, -1), mix(stone, C.algae, tones[r + 1]), face);
    }
  }
  // the pillar's foot: moss, and the bowl's underside stained where it drips (pillar r 0.24 at the foot, base y 0.45)
  for (let k = 0; k < 8; k++) {
    const a0 = (k / 8) * Math.PI * 2, a1 = ((k + 1) / 8) * Math.PI * 2, am = (a0 + a1) / 2, r0 = 0.245, r1 = 0.215;
    P.quad([Math.sin(a0) * r0, 0.47, Math.cos(a0) * r0], clear(mix(C.mossD, C.algae, 0.3), 0.9), [Math.sin(a1) * r0, 0.47, Math.cos(a1) * r0], clear(mix(C.mossD, C.algae, 0.3), 0.9), [Math.sin(a1) * r1, 0.78, Math.cos(a1) * r1], clear(C.lime, 0), [Math.sin(a0) * r1, 0.78, Math.cos(a0) * r1], clear(C.lime, 0), [Math.sin(am), 0, Math.cos(am)]);
  }
}

function bedOn(/** @type {Paint} */ P, /** @type {typeof BEDS[number]} */ b) {
  // the frame is 2.4 x 1.3, 0.26 high: a damp, mossy foot all round, and a mossy corner at each of the two shaded (south-east) corners
  const hx = 1.2 + 0.012, hz = 0.65 + 0.012, wet = clear(mix(C.damp, C.mossD, 0.5), 0.9), top = clear(C.brick, 0), P0 = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => /** @type {V3} */ ([b.x + x, y, b.z + z]);
  P.quad(P0(-hx, 0, hz), wet, P0(hx, 0, hz), wet, P0(hx, 0.1, hz), top, P0(-hx, 0.1, hz), top, [0, 0, 1]);
  P.quad(P0(-hx, 0, -hz), wet, P0(hx, 0, -hz), wet, P0(hx, 0.1, -hz), top, P0(-hx, 0.1, -hz), top, [0, 0, -1]);
  P.quad(P0(hx, 0, -hz), wet, P0(hx, 0, hz), wet, P0(hx, 0.1, hz), top, P0(hx, 0.1, -hz), top, [1, 0, 0]);
  P.quad(P0(-hx, 0, -hz), wet, P0(-hx, 0, hz), wet, P0(-hx, 0.1, hz), top, P0(-hx, 0.1, -hz), top, [-1, 0, 0]);
  fan(P, (a, r) => P0(hx + Math.cos(a) * 0.16 * r * 0.5 + 0.005, 0.1 + Math.sin(a) * 0.1 * r, hz * 0.55 + Math.sin(a) * 0.2 * r), 6, [C.mossL, C.moss, top], 1 + b.x, [1, 0, 0]);
}

/** The merged geometry of every sleeve, smudge and stone (vertex colours, one mesh). */
export function rockBarkGeometry(/** @type {ReturnType<typeof rockBarkPlan>} */ plan) {
  const P = new Paint();
  for (const p of plan.foot) footOn(P, p);
  for (const s of plan.stones) stoneOn(P, s);
  for (const w of plan.wash) washOn(P, w);
  for (const m of plan.moss) mossOn(P, m);
  for (const s of plan.streaks) streakOn(P, s);
  for (const l of plan.lichen) lichenOn(P, l);
  for (const p of plan.piers) pierOn(P, p);
  for (const t of plan.trees) treeOn(P, t);
  if (plan.gate) gateOn(P);
  if (plan.fountain) fountainOn(P);
  for (const b of plan.beds) bedOn(P, b);
  return P.pos.length ? P.geometry() : new THREE.BufferGeometry();
}

/** Adds the painted weathering to the scene (the garden's life calls it). LITE adds nothing. Returns the mesh (or null) and a dispose. */
export function addRockAndBark(/** @type {THREE.Object3D} */ parent, /** @type {Tier} */ tier) {
  const level_ = rockBarkLevel(tier), plan = rockBarkPlan(level_);
  if (level_ === 'lite') return { mesh: null, dispose() {} };
  const geo = rockBarkGeometry(plan);
  const mat = litMaterial(0xffffff, { vertexColors: true, transparent: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'garden:rockbark';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  parent.add(mesh);
  let done = false;
  return { mesh, dispose() { if (done) return; done = true; parent.remove(mesh); geo.dispose(); mat.dispose(); } };
}
