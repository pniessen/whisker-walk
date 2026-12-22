// =============================================================================
// LIGHTHOUSE POINT: ROCK AND BARK (beauty pass, 2026-12-21). The texture of what stands there: the headland's cliffs and the
// boulders below them. Sea-cliff sandstone and limestone really do break in bands: hard layers stand out as ledges, soft ones
// weather back, and a hard cap-rock overhangs the turf. Salt and weather do the rest: rust-brown iron stain, orange and
// pale-green lichen on the sunny tops, and moss and weed on the shaded side (the cliffs' east face, which the evening sun, low
// in the west, never reaches).
//
//   1. LEDGES: rough wedge-shaped strata ledges, four bands and a cap-rock band, along the cove's east face and the south
//      face the cliff path climbs beside. Each is a 16-triangle wedge (underside, front, chamfer, sloping top) whose back is
//      buried in the cliff and whose two ends taper into it, so nothing hovers. They go into the kit's existing no-cast
//      'rocks' mesh: no new draw call, and nothing here is a collider (the cliff is a wall of ground height already).
//   2. BOULDERS: boulder() in lighthouseparts.js paints through paintRock below: flat facets with strata tone, a darker wet
//      foot, lichen on the tops, moss on the shaded side, and the odd dark crevice facet. Colour only: no triangle more.
//
// Seeded (hash01 only: no Math.random, no clock), clear of the cave, the cliff path and every collider, and still: reduced
// motion has nothing to hold. HIGH draws every ledge, LOW every other one, LITE and below none (the boulders' paint is free).
// =============================================================================

import * as THREE from 'three';
import { hash01 } from './builder.js';
import { mix, shade, smooth } from './lighthousekit.js';
import * as P from './lighthouseplan.js';

/** @typedef {{ face: string, s: number, len: number, band: number, y: number, h: number, f: number, cap: boolean, lean: boolean, i: number }} Ledge */
/** @typedef {{ id: string, ox: number, oz: number, tx: number, tz: number, nx: number, nz: number, a: number, b: number, back: number, top: (s: number) => number, shaded: boolean, path: boolean }} Face */

const { CLIFF_PATH: CP, PLATEAU: PL } = P;
const pathLen = (/** @type {{ x0: number, z0: number, x1: number, z1: number }} */ f) => Math.hypot(f.x1 - f.x0, f.z1 - f.z0);
/** A side of a cliff-path flight (the prism's own side wall: 0.9 out from the centre line, its top rising with the flight). */
const pathSide = (/** @type {string} */ id, /** @type {{ x0: number, z0: number, x1: number, z1: number, y0: number, y1: number }} */ f, /** @type {number} */ sg, /** @type {number} */ from, /** @type {number} */ to) => {
  const len = pathLen(f); const ux = (f.x1 - f.x0) / len; const uz = (f.z1 - f.z0) / len;
  const nx = -uz * sg; const nz = ux * sg; const w = CP.width / 2;
  return /** @type {Face} */ ({ id, ox: f.x0 + nx * w, oz: f.z0 + nz * w, tx: ux, tz: uz, nx, nz, a: from, b: len - to, back: 0.5, top: (s) => f.y0 + ((f.y1 - f.y0) * s) / len, shaded: false, path: true });
};
const FLAT = () => P.PLATEAU_Y;

/** The faces a ledge may stand on, in a fixed order: the cove's east cliff, the south cliff, then both sides of both cliff-path flights (the landing's drum is left bare). */
export const ROCK_FACES = Object.freeze([
  /** @type {Face} */ ({ id: 'east', ox: PL.maxX, oz: 0, tx: 0, tz: 1, nx: 1, nz: 0, a: -44, b: PL.maxZ, back: 1.1, top: FLAT, shaded: true, path: false }),
  /** @type {Face} */ ({ id: 'south', ox: 0, oz: PL.maxZ, tx: 1, tz: 0, nx: 0, nz: 1, a: PL.minX, b: PL.maxX, back: 1.1, top: FLAT, shaded: false, path: false }),
  pathSide('f1n', CP.f1, 1, 3.5, 1.9), pathSide('f1s', CP.f1, -1, 3.5, 1.9),
  pathSide('f2e', CP.f2, 1, 2.1, 0.4), pathSide('f2w', CP.f2, -1, 2.1, 0.4),
]);

export const ROCK = Object.freeze({
  maxTris: 2400, // HIGH's most, all ledges together (the brief allows 2,500)
  bands: Object.freeze([0.95, 2.0, 3.05, 4.1]), // the cliff strata's foot heights (the cliffs are 6 m)
  capY: 5.15,
  pathBands: Object.freeze([0.45, 0.9, 1.35, 1.8, 2.25, 2.7]), // the path walls' courses
  step: 3.4, // the mean length of a cliff ledge, metres
  // runs left bare: the cave's mouth (low down) and the cliff path's top flight on the south face, with a margin
  keepOut: Object.freeze({ cave: Object.freeze([P.CAVE.minZ - 0.8, P.CAVE.maxZ + 0.8]), path: Object.freeze([CP.f2.x0 - 2.8, CP.f2.x0 + 2.8]) }),
});
export const ledgeTris = (/** @type {Ledge} */ L) => (L.lean ? 12 : 16);

const STONE = [0xb8a98e, 0xa39279, 0xc2b296, 0x9a8870, 0xad9a7e];
const IRON = 0x9c7458; const PALE = 0xd8cdb4; const LICHEN = [0xc79a52, 0xb8bf84, 0xd1b36a]; const MOSS = 0x62793e; const WEED = 0x4f5a4a;

/** May a ledge stand on this face over the run s0..s1, its foot at y and h high? */
export function ledgeRunOk(/** @type {Face} */ F, /** @type {number} */ s0, /** @type {number} */ s1, /** @type {number} */ y, /** @type {number} */ h) {
  if (s0 < F.a || s1 > F.b) return false;
  const k = ROCK.keepOut;
  if (F.id === 'east' && y < P.CAVE.roof + 1.1 && s1 > k.cave[0] && s0 < k.cave[1]) return false;
  if (F.id === 'south' && s1 > k.path[0] && s0 < k.path[1]) return false;
  if (F.path) return y + h + 0.22 < Math.min(F.top(s0), F.top(s1)); // under the tread's edge, never through it
  return y + h < P.PLATEAU_Y - 0.02;
}

/** Every ledge (HIGH's list, in a fixed order), from the plan alone: the same on every walk. */
export function rockLedges() {
  /** @type {Ledge[]} */ const out = [];
  let tris = 0; let i = 0;
  ROCK_FACES.forEach((F, fi) => {
    const salt = 8101 + fi * 100;
    const bands = F.path ? ROCK.pathBands : [...ROCK.bands, ROCK.capY];
    bands.forEach((yb, bi) => {
      const cap = !F.path && bi === bands.length - 1;
      let s = F.a + hash01(bi, salt, 1) * 1.6;
      let n = 0;
      while (s < F.b - 0.8) {
        n++;
        const q = bi * 97 + n;
        const len = (F.path ? 3.0 : cap ? 2.6 : ROCK.step) * (0.65 + 0.8 * hash01(q, salt, 2));
        const y = yb + (hash01(q, salt, 3) - 0.5) * (F.path ? 0.1 : 0.3);
        const h = F.path ? 0.2 + 0.09 * hash01(q, salt, 4) : cap ? 0.6 + 0.25 * hash01(q, salt, 4) : 0.3 + 0.22 * hash01(q, salt, 4);
        const f = F.path ? 0.08 + 0.06 * hash01(q, salt, 5) : cap ? 0.36 + 0.2 * hash01(q, salt, 5) : 0.2 + 0.16 * hash01(q, salt, 5);
        const skip = !cap && hash01(q, salt, 6) < (F.path ? 0.1 : 0.12); // a soft layer here: no ledge
        const L = { face: F.id, s, len, band: bi, y, h, f, cap, lean: F.path, i: i };
        if (!skip && ledgeRunOk(F, s, s + len, y, h) && tris + ledgeTris(L) <= ROCK.maxTris) { out.push(L); i++; tris += ledgeTris(L); }
        s += len + (cap ? 0.25 : 0.2 + (F.path ? 0.3 : 0.7) * hash01(q, salt, 7));
      }
    });
  });
  return out;
}

/** LOW keeps every other ledge (exactly half of an even list); LITE and the rungs under it keep none. */
export const ledgesFor = (/** @type {Ledge[]} */ list, /** @type {string | undefined} */ quality) => {
  if (quality === 'lite' || quality === 'bare') return [];
  const even = list.length - (list.length % 2);
  return quality === 'low' ? list.slice(0, even).filter((_, k) => k % 2 === 0) : list.slice(0, even);
};

const _c = new THREE.Color();

/** One ledge: a wedge buried in its face, tapering at both ends, three stations, vertex-coloured, with position, normal, uv and colour. */
export function ledgeGeometry(/** @type {Ledge} */ L) {
  const F = /** @type {Face} */ (ROCK_FACES.find((q) => q.id === L.face));
  const at = (/** @type {number} */ s, /** @type {number} */ d, /** @type {number} */ y) => [F.ox + F.tx * s + F.nx * d, y, F.oz + F.tz * s + F.nz * d];
  const k = L.i;
  const base = STONE[Math.floor(hash01(k, 8301, 1) * STONE.length) % STONE.length];
  let tone = L.cap ? shade(base, 0.84) : L.lean ? shade(base, 0.92) : base;
  if (hash01(k, 8301, 2) < 0.3) tone = mix(tone, IRON, 0.45); // an iron-stained layer
  else if (hash01(k, 8301, 3) < 0.18) tone = mix(tone, PALE, 0.35);
  const topTone = hash01(k, 8301, 4) < (F.shaded ? 0.55 : 0.2) ? mix(tone, MOSS, F.shaded ? 0.6 : 0.35)
    : hash01(k, 8301, 5) < 0.4 ? mix(tone, LICHEN[k % 3], 0.5) : tone;
  const sunk = shade(topTone, L.lean ? 0.42 : 0.46); // the low evening light is strong on a flat top: keep it near the cliff's own brightness
  const wet = L.y < 1.9 ? mix(tone, WEED, 0.35) : tone; // the lowest bands take the tide's weed
  // three stations: the ends tuck into the face, the middle stands out and bulges a little
  const st = [0, 0.5 + (hash01(k, 8301, 6) - 0.5) * 0.3, 1].map((u, j) => {
    const end = j === 1 ? 1 : 0.3;
    const ff = L.f * end * (j === 1 ? 0.85 + 0.3 * hash01(k, 8301, 7) : 1);
    const hh = L.h * (j === 1 ? 1 : 0.6 + 0.3 * hash01(k, 8301, 8 + j));
    const s = L.s + L.len * u;
    const y = L.y + (j === 1 ? (hash01(k, 8301, 12) - 0.5) * 0.14 : 0.03); // a block's step, not a straight board
    return {
      B0: at(s, -F.back, y + hh * 0.75), F0: at(s, ff, y + 0.012), F1: at(s, ff + 0.02, y + hh * 0.84),
      T: at(s, ff * 0.3, y + hh), B1: at(s, -F.back, y + hh * 0.97),
    };
  });
  const pos = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]);
  const mid = at(L.s + L.len / 2, 0.1, L.y + L.h * 0.5);
  const quad = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ d, /** @type {number} */ hex, /** @type {number} */ q) => {
    // (a, b) at station 0 and (c, d) at station 1: two triangles, each turned to face away from the ledge's middle
    for (const [p, r, t, j] of /** @type {[number[], number[], number[], number][]} */ ([[a, b, c, 0], [b, d, c, 1]])) {
      const e1 = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]; const e2 = [t[0] - p[0], t[1] - p[1], t[2] - p[2]];
      const nx = e1[1] * e2[2] - e1[2] * e2[1]; const ny = e1[2] * e2[0] - e1[0] * e2[2]; const nz = e1[0] * e2[1] - e1[1] * e2[0];
      const cx = (p[0] + r[0] + t[0]) / 3 - mid[0]; const cy = (p[1] + r[1] + t[1]) / 3 - mid[1]; const cz = (p[2] + r[2] + t[2]) / 3 - mid[2];
      const tri = nx * cx + ny * cy + nz * cz >= 0 ? [p, r, t] : [p, t, r];
      _c.setHex(hex).multiplyScalar(q * (0.93 + 0.14 * hash01(k, 8302 + j, Math.round(a[0] * 7 + a[2] * 3))));
      for (const v of tri) { pos.push(v[0], v[1], v[2]); col.push(_c.r, _c.g, _c.b); }
    }
  };
  for (let j = 0; j < 2; j++) {
    const A = st[j]; const B = st[j + 1];
    quad(A.B0, A.F0, B.B0, B.F0, shade(tone, 0.55), 1); // the underside, in the face's own shadow
    quad(A.F0, A.F1, B.F0, B.F1, shade(wet, 0.85), 0.9 + 0.1 * j); // the front
    if (L.lean) quad(A.F1, A.B1, B.F1, B.B1, sunk, 1); // a course: front, then the top running back
    else { quad(A.F1, A.T, B.F1, B.T, shade(tone, 0.5), 1); quad(A.T, A.B1, B.T, B.B1, sunk, 1); } // the chamfer, the top sloping back
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}

/** Add the ledges to the kit's no-cast 'rocks' mesh (no new draw call). `quality` is the water options' own. Returns the count drawn. */
export function drawRock(/** @type {{ put: (key: string, mat: THREE.Material, geo: THREE.BufferGeometry[], o?: { noCast?: boolean }) => void }} */ kit, /** @type {{ stone: THREE.Material }} */ M, { quality = 'high' } = {}) {
  const list = ledgesFor(rockLedges(), quality);
  if (list.length) kit.put('rocks', M.stone, list.map(ledgeGeometry), { noCast: true });
  return list.length;
}

// ---- boulders ------------------------------------------------------------------------------------------------------------

/**
 * Colour a boulder's faces (a non-indexed icosphere standing on y0, `h` high, `r` wide): flat facets with strata tone, a wet dark foot,
 * lichen on the sunny tops, moss on the east side and low down where the evening sun never comes, the odd dark crevice. Colour only.
 */
export function paintRock(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ y0, /** @type {number} */ h, /** @type {number} */ salt, /** @type {number} */ base) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  g.computeVertexNormals();
  const pos = g.attributes.position; const nor = g.attributes.normal;
  const col = new Float32Array(pos.count * 3);
  const bandH = Math.max(0.07, h * 0.3);
  for (let t = 0; t < pos.count; t += 3) {
    const cy = (pos.getY(t) + pos.getY(t + 1) + pos.getY(t + 2)) / 3;
    const cx = (pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2)) / 3; const cz = (pos.getZ(t) + pos.getZ(t + 1) + pos.getZ(t + 2)) / 3;
    const ny = nor.getY(t); const nx = nor.getX(t);
    const rel = (cy - y0) / Math.max(0.05, h * 1.2); // 0 at the foot, about 1 at the crown
    const band = Math.floor((cy - y0) / bandH + (hash01(Math.round(cx * 9), Math.round(cz * 9), salt + 5) - 0.5) * 0.8);
    let hex = shade(mix(base, 0x9c8468, 0.35), 0.86 + 0.16 * hash01(band, salt, 41)); // a layer: a little lighter or darker than the next
    if (hash01(band, salt, 43) < 0.22) hex = mix(hex, IRON, 0.25);
    const id = Math.round(cx * 31 + cz * 17 + cy * 13);
    if (ny > 0.55) { // the sunny top: pale, with lichen crusts
      hex = shade(hex, 0.8);
      if (hash01(id, salt, 47) < 0.4) hex = mix(hex, LICHEN[Math.abs(id) % 3], 0.38);
    } else if (nx > 0.15 && rel < 0.7 && hash01(id, salt, 53) < 0.55) { // the east side, low down: moss
      hex = mix(hex, MOSS, 0.42);
    }
    hex = mix(hex, WEED, 0.5 * (1 - smooth(0.05, 0.3, rel))); // the tide's dark foot
    let k = 0.92 + 0.16 * hash01(id, salt, 59);
    if (hash01(id, salt, 61) < 0.07) k *= 0.62; // a crevice
    _c.setHex(hex).multiplyScalar(k);
    for (let v = 0; v < 3; v++) { col[(t + v) * 3] = _c.r; col[(t + v) * 3 + 1] = _c.g; col[(t + v) * 3 + 2] = _c.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
