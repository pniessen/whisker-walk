// The walkable world map's landmark kit: the small pieces each place's miniature is built from (a cottage, a fir, a lamp post, a
// boat, a string of bunting ...), drawn into scene.js's Soup. A piece that could move one day (a wheel, a boat, a flag) is drawn
// as a PART: its own small mesh round a pivot, so it can be turned later without a rebuild. Pure (no THREE).
//
// Frame: (x, y, z) is the landmark's spot, just behind the plaza's middle (the cat stands in the middle, the camera looks from
// the south, +z); a miniature is about 9 units tall and 9 across before scene.js scales it up (LM_SCALE). Fronts face +z.

/** @typedef {number[]} V */
/** @typedef {number[]} C */
/** @typedef {number | number[]} Col A hex colour or an [r, g, b]. */
/** @type {(c: C, k: number) => C} */
const dim = (c, k) => c.map((v) => Math.min(1, v * k));

/**
 * The kit for stop `s`.
 * @param {import('./soup.js').Soup} soup
 * @param {{ id: string, x: number, z: number, h: number }} s
 * @param {(hex: number) => number[]} col hex to rgb
 * @param {(name: string, pivot: number[], draw: (ps: import('./soup.js').Soup) => void) => void} partCb
 * @param {import('./soup.js').Soup | null} [lit] where the windows and bulbs go (null: into the soup with the rest)
 */
export function landmarkKit(soup, s, col, partCb, lit = null) {
  let T = soup;
  const x = s.x, z = s.z - 1.4, y = s.h + 0.2;
  /** @type {(c: Col) => C} */
  const C = (c) => (Array.isArray(c) ? c : col(c));
  const k = {
    x, y, z, C, dim,
    /** @param {number} bx @param {number} by @param {number} bz @param {number} sx @param {number} sy @param {number} sz @param {Col} c */ 
    box: (bx, by, bz, sx, sy, sz, c, yaw = 0) => T.box(bx, by, bz, sx, sy, sz, C(c), yaw),
    /** @param {number} bx @param {number} y0 @param {number} y1 @param {number} bz @param {number} r @param {Col | null} top @param {Col} side */ 
    drum: (bx, y0, y1, bz, r, top, side, segs = 12, r1 = r) => T.drum(bx, y0, y1, bz, r, top === null ? null : C(top), C(side), segs, r1),
    /** @param {number} bx @param {number} by @param {number} bz @param {number} r @param {number} h @param {Col} c */ 
    cone: (bx, by, bz, r, h, c, segs = 10) => T.cone(bx, by, bz, r, h, C(c), segs),
    /** @param {number} bx @param {number} by @param {number} bz @param {number} r @param {Col} c */ 
    ball: (bx, by, bz, r, c, rows = 4, segs = 8, sy = 1) => T.ball(bx, by, bz, r, C(c), rows, segs, false, sy),
    /** @param {number} bx @param {number} by @param {number} bz @param {number} r @param {Col} c */ 
    disc: (bx, by, bz, r, c, segs = 16) => T.disc(bx, by, bz, r, C(c), segs),
    /** @param {number} bx @param {number} by @param {number} bz @param {number} r0 @param {number} r1 @param {Col} c */ 
    ring: (bx, by, bz, r0, r1, c, segs = 16) => T.ring(bx, by, bz, r0, r1, C(c), segs),
    /** @param {V} a @param {V} b @param {V} c @param {Col} cc */ 
    tri: (a, b, c, cc) => T.tri(a, b, c, C(cc)),
    /** @param {V} a @param {V} b @param {V} c @param {V} d @param {Col} cc */ 
    quad: (a, b, c, d, cc) => T.quad(a, b, c, d, C(cc)),
    /** @param {V} a @param {V} b @param {V} c @param {V} d @param {Col} cc */ 
    sheet: (a, b, c, d, cc) => T.sheet(a, b, c, d, C(cc)),
    /** A moving part: drawn round `pivot` into its own small mesh. @param {string} name @param {V} pivot @param {() => void} draw */
    part(name, pivot, draw) { partCb(name, pivot, (ps) => { const keep = T; T = ps; draw(); T = keep; }); },
    /** What shines at night, drawn into its own heap (a part's windows stay with the part). @param {() => void} draw */
    glow(draw) { if (!lit || T !== soup) { draw(); return; } T = lit; draw(); T = soup; },
    /** A pitched roof, ridge along x, rising h over a w by d footprint at height yy. @param {number} cx @param {number} yy @param {number} cz @param {number} w @param {number} d @param {number} h @param {Col} c */
    roof(cx, yy, cz, w, d, h, c) {
      const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, top = yy + h, cc = C(c);
      T.quad([x0, yy, z1], [x1, yy, z1], [x1, top, cz], [x0, top, cz], cc);
      T.quad([x1, yy, z0], [x0, yy, z0], [x0, top, cz], [x1, top, cz], dim(cc, 0.8));
      T.tri([x1, yy, z1], [x1, yy, z0], [x1, top, cz], dim(cc, 0.7));
      T.tri([x0, yy, z0], [x0, yy, z1], [x0, top, cz], dim(cc, 0.7));
    },
    /** A house facing the camera (o: { y, door, win, chim, roofH, trim }). @param {number} cx @param {number} cz @param {number} w @param {number} d @param {number} wh @param {Col} wall @param {Col} rf */
    house(cx, cz, w, d, wh, wall, rf, o = /** @type {{ y?: number, door?: number, win?: number, chim?: number, roofH?: number, trim?: number }} */ ({})) {
      const by = o.y ?? y;
      k.box(cx, by, cz, w, wh, d, wall);
      k.roof(cx, by + wh, cz, w * 1.14, d * 1.16, o.roofH ?? wh * 0.6, rf);
      k.box(cx - w * 0.2, by, cz + d / 2 + 0.02, Math.min(0.9, w * 0.22), Math.min(1.5, wh * 0.62), 0.1, o.door ?? 0x6b4426);
      const n = o.win ?? (w > 2.6 ? 2 : 1);
      k.glow(() => { for (let i = 0; i < n; i++) k.box(cx + w * (0.12 + i * 0.22), by + wh * 0.42, cz + d / 2 + 0.02, Math.min(0.7, w * 0.17), Math.min(0.6, wh * 0.26), 0.1, 0xffe9a0); });
      if (o.trim) k.box(cx, by + wh - 0.12, cz + d / 2 + 0.03, w, 0.14, 0.08, o.trim);
      if (o.chim) k.box(cx + w * 0.28, by + wh + 0.2, cz - d * 0.15, 0.45, o.chim, 0.45, 0x9a6a5a);
    },
    /** A fir: a trunk and stacked cones (`tip`: a snowy or starred top). @param {number} cx @param {number} cz @param {number} sc @param {Col} leaf @param {Col} tip */
    fir(cx, cz, sc, leaf, tip = 0, by = y) {
      k.drum(cx, by, by + 1.1 * sc, cz, 0.25 * sc, null, 0x6b4426, 5);
      for (let i = 0; i < 3; i++) k.cone(cx, by + (0.9 + i * 1.3) * sc, cz, (1.55 - i * 0.38) * sc, 2.2 * sc, i === 2 && tip ? tip : dim(C(leaf), 1 + i * 0.08), 8);
    },
    /** A round tree. @param {number} cx @param {number} cz @param {number} sc @param {Col} leaf */
    tree(cx, cz, sc, leaf, by = y) {
      k.drum(cx, by, by + 1.6 * sc, cz, 0.24 * sc, null, 0x7a5230, 5);
      k.ball(cx, by + 2.5 * sc, cz, 1.3 * sc, leaf, 4, 7, 0.88);
    },
    /** A palm: a leaning trunk and drooping fronds. @param {number} cx @param {number} cz @param {number} lean */
    palm(cx, cz, lean, sc = 1, by = y) {
      const tx = cx + lean * sc, top = by + 4.6 * sc;
      for (let i = 0; i < 5; i++) { // the trunk, leaning: a five-sided prism from its foot to the crown
        const a0 = (i / 5) * Math.PI * 2, a1 = ((i + 1) / 5) * Math.PI * 2, r0 = 0.22 * sc, r1 = 0.15 * sc;
        T.quad([cx + Math.sin(a0) * r0, by, cz + Math.cos(a0) * r0], [cx + Math.sin(a1) * r0, by, cz + Math.cos(a1) * r0], [tx + Math.sin(a1) * r1, top, cz + Math.cos(a1) * r1], [tx + Math.sin(a0) * r1, top, cz + Math.cos(a0) * r1], C(0x8a5a2b));
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2, ex = Math.sin(a), ez = Math.cos(a);
        k.sheet([tx, top + 0.3, cz], [tx + ex * 2.4 * sc - ez * 0.45, top - 0.6, cz + ez * 2.4 * sc + ex * 0.45], [tx + ex * 2.4 * sc + ez * 0.45, top - 0.6, cz + ez * 2.4 * sc - ex * 0.45], [tx, top + 0.3, cz], i % 2 ? 0x3f9a4a : 0x58b35a);
      }
    },
    /** @param {number} cx @param {number} cz */ 
    lamp(cx, cz, h = 2.8, by = y) { k.box(cx, by, cz, 0.14, h, 0.14, 0x2e3440); k.glow(() => k.ball(cx, by + h + 0.15, cz, 0.24, 0xfff2b0, 3, 6)); },
    /** @param {number} cx @param {number} cz */ 
    bench(cx, cz, yaw = 0) { k.box(cx, y + 0.35, cz, 1.4, 0.12, 0.45, 0x8a5a2b, yaw); k.box(cx, y, cz, 1.2, 0.35, 0.3, 0x3a3a3a, yaw); },
    /** A low fence between two points. @param {number} x0 @param {number} z0 @param {number} x1 @param {number} z1 @param {Col} c */
    fence(x0, z0, x1, z1, c = 0xf3ece0) {
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.1));
      for (let i = 0; i <= n; i++) k.box(x0 + ((x1 - x0) * i) / n, y, z0 + ((z1 - z0) * i) / n, 0.14, 0.8, 0.14, c);
      for (const h of [0.32, 0.6]) k.sheet([x0, y + h, z0], [x1, y + h, z1], [x1, y + h + 0.1, z1], [x0, y + h + 0.1, z0], c);
    },
    /** Water on the plaza: an oval with a rim. @param {number} cx @param {number} cz @param {number} r @param {Col} c */
    water(cx, cz, r, c = 0x5aa8d8, sx = 1) {
      /** @type {(a: number, rr: number, yy: number) => V} */
      const P = (a, rr, yy) => [cx + Math.sin(a) * rr * sx, yy, cz + Math.cos(a) * rr];
      for (let i = 0; i < 18; i++) {
        const a0 = (i / 18) * Math.PI * 2, a1 = ((i + 1) / 18) * Math.PI * 2;
        T.tri([cx, y + 0.04, cz], P(a0, r, y + 0.04), P(a1, r, y + 0.04), C(c));
        T.quad(P(a0, r, y + 0.04), P(a0, r + 0.3, y + 0.1), P(a1, r + 0.3, y + 0.1), P(a1, r, y + 0.04), C(0xb9a98f));
      }
    },
    /** A string of little flags between two points (a part: it can flutter one day). @param {string} name @param {V} a @param {V} b */
    bunting(name, a, b, n = 7, colors = [0xe5484d, 0xf2d24a, 0x3d8fe0, 0x4cc38a]) {
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      k.part(name, mid, () => {
        for (let i = 0; i < n; i++) {
          const t0 = (i + 0.15) / n, t1 = (i + 0.85) / n, sag = (/** @type {number} */ t) => -Math.sin(Math.PI * t) * 0.5;
          /** @type {(t: number, dy: number) => V} */
          const P = (t, dy) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag(t) + dy, a[2] + (b[2] - a[2]) * t];
          const tm = (t0 + t1) / 2, c = C(colors[i % colors.length]);
          T.tri(P(t0, 0), P(t1, 0), P(tm, -0.55), c); T.tri(P(t1, 0), P(t0, 0), P(tm, -0.55), dim(c, 0.85));
        }
      });
    },
    /** A flag on a pole (the cloth is a part). @param {string} name @param {number} cx @param {number} cz @param {number} h @param {Col} c */
    flag(name, cx, cz, h, c, by = y) {
      k.box(cx, by, cz, 0.12, h, 0.12, 0xdddddd);
      k.part(name, [cx, by + h, cz], () => k.sheet([cx, by + h - 0.05, cz], [cx + 1.2, by + h - 0.25, cz], [cx + 1.2, by + h - 0.85, cz], [cx, by + h - 0.75, cz], c));
    },
    /** A boat (a part: it can bob one day), bow toward yaw. @param {string} name @param {number} cx @param {number} cz @param {number} yaw @param {Col} hull @param {Col} [sail] */
    boat(name, cx, cz, yaw, hull, len = 3, sail = 0) {
      const c = Math.cos(yaw), sn = Math.sin(yaw), w = len * 0.4, by = y - 0.15;
      /** @type {(u: number, v: number, hh: number) => V} */
      const L = (u, v, hh) => [cx + v * c + u * sn, by + hh, cz - v * sn + u * c];
      k.part(name, [cx, by, cz], () => {
        const top = [[-len / 2, -w / 2], [len * 0.2, -w / 2], [len / 2, 0], [len * 0.2, w / 2], [-len / 2, w / 2]];
        for (let i = 0; i < 5; i++) {
          const [u0, v0] = top[i], [u1, v1] = top[(i + 1) % 5];
          k.sheet(L(u1 * 0.8, v1 * 0.7, 0), L(u0 * 0.8, v0 * 0.7, 0), L(u0, v0, 0.6), L(u1, v1, 0.6), hull);
        }
        k.sheet(L(-len / 2, -w / 2, 0.55), L(len * 0.2, -w / 2, 0.55), L(len * 0.2, w / 2, 0.55), L(-len / 2, w / 2, 0.55), 0xd9b98a); // the deck
        k.sheet(L(len * 0.2, -w / 2, 0.55), L(len / 2, 0, 0.55), L(len / 2, 0, 0.55), L(len * 0.2, w / 2, 0.55), 0xd9b98a);
        if (sail) { const m = L(0, 0, 0.6); k.box(m[0], m[1], m[2], 0.1, 2.6, 0.1, 0x8a5a2b); k.sheet(L(0.05, 0, 0.9), L(0.05, 0, 3.1), L(-len * 0.45, 0, 0.9), L(-len * 0.45, 0, 0.9), sail); }
        else { const m = L(-len * 0.15, 0, 0.6); k.box(m[0], m[1], m[2], w * 0.6, 0.6, len * 0.3, 0xf3efe6, yaw); }
      });
    },
  };
  return k;
}
/** @typedef {ReturnType<typeof landmarkKit>} Kit */
