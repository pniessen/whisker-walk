// The walkable world map's landmarks: one small low-poly picture per place (a lighthouse, a Ferris wheel, a barn ...) poured into the
// terrain's one merged geometry, so they cost no draw call. Each stands just behind its plaza's middle (the cat stands in the middle) and
// is up to about 9 units tall: readable from the overview on a phone and on the Board. A shut place draws its landmark all the same
// (it stands behind its gate). `soup` is scene.js's triangle heap; nothing here imports three.
/**
 * Draw the landmark of stop `s` into `soup`.
 * @param {import('./scene.js').Soup} soup the triangle heap
 * @param {{ id: string, x: number, z: number, h: number, color?: string }} s
 * @param {(hex: number) => number[]} col hex to rgb
 */
export function drawLandmark(soup, s, col) {
  const x = s.x, z = s.z - 1.4, y = s.h + 0.2;
  const C = col;
  const dim = (c, k) => c.map((v) => Math.min(1, v * k));
  const both = (a, b, c, d, k) => { soup.quad(a, b, c, d, k); soup.quad(d, c, b, a, k); };
  /** A pitched roof, ridge along x, rising h over a w by d footprint at height yy. */
  const roof = (cx, yy, cz, w, d, h, c) => {
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, top = yy + h;
    soup.quad([x0, yy, z1], [x1, yy, z1], [x1, top, cz], [x0, top, cz], c);
    soup.quad([x1, yy, z0], [x0, yy, z0], [x0, top, cz], [x1, top, cz], dim(c, 0.82));
    soup.tri([x1, yy, z1], [x1, yy, z0], [x1, top, cz], dim(c, 0.7));
    soup.tri([x0, yy, z0], [x0, yy, z1], [x0, top, cz], dim(c, 0.7));
  };
  /** A cottage: walls, roof, a door and a window. */
  const house = (cx, cz, w, d, wh, wall, rf, door = 0x6b4426) => {
    soup.box(cx, y, cz, w, wh, d, C(wall));
    roof(cx, y + wh, cz, w * 1.2, d * 1.15, wh * 0.6, C(rf));
    soup.box(cx - w * 0.18, y, cz + d / 2 + 0.02, w * 0.22, wh * 0.6, 0.12, C(door));
    soup.box(cx + w * 0.22, y + wh * 0.4, cz + d / 2 + 0.02, w * 0.22, wh * 0.3, 0.12, C(0xffe9a0));
  };
  /** A fir: a trunk and stacked cones. */
  const fir = (cx, cz, sc, leaf, tip = 0) => {
    soup.box(cx, y, cz, 0.5 * sc, 1.2 * sc, 0.5 * sc, C(0x6b4426));
    for (let i = 0; i < 3; i++) {
      soup.cone(cx, y + (1 + i * 1.5) * sc, cz, (1.7 - i * 0.4) * sc, 2.4 * sc, i === 2 && tip ? C(tip) : dim(C(leaf), 1 + i * 0.08), 8);
    }
  };
  const ball = (cx, cy, cz, r, c, rows = 5, segs = 8) => {
    for (let j = 0; j < rows; j++) {
      const p0 = -Math.PI / 2 + (j / rows) * Math.PI, p1 = -Math.PI / 2 + ((j + 1) / rows) * Math.PI;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
        const P = (p, a) => [cx + Math.cos(p) * Math.sin(a) * r, cy + Math.sin(p) * r, cz + Math.cos(p) * Math.cos(a) * r];
        soup.quad(P(p0, a1), P(p0, a0), P(p1, a0), P(p1, a1), dim(c, 0.85 + 0.25 * (j / rows)));
      }
    }
  };
  /** A palm: a leaning trunk and drooping fronds. */
  const palm = (cx, cz, lean) => {
    const tx = cx + lean, top = y + 5;
    soup.box(cx + lean * 0.5, y, cz, 0.45, 5, 0.45, C(0x8a5a2b));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, ex = Math.sin(a), ez = Math.cos(a);
      both([tx, top + 0.3, cz], [tx + ex * 2.6 - ez * 0.5, top - 0.6, cz + ez * 2.6 + ex * 0.5], [tx + ex * 2.6 + ez * 0.5, top - 0.6, cz + ez * 2.6 - ex * 0.5], [tx, top + 0.3, cz], C(i % 2 ? 0x3f9a4a : 0x58b35a));
    }
  };
  /** A crystal: a six-sided prism with a pointed top. */
  const gem = (cx, cz, r, h, c) => { soup.drum(cx, y, y + h, cz, r, dim(c, 1.15), c, 6); soup.cone(cx, y + h, cz, r, r * 1.8, dim(c, 1.1), 6); };

  switch (s.id) {
    case 'neighborhood': case 'town':
      house(x - 1.6, z, 3.2, 2.8, 2.4, 0xe9c9a0, 0xb5533c); house(x + 2.3, z - 0.4, 2.4, 2.4, 3.4, 0xf0d7b0, 0x8a4a3a);
      soup.box(x + 2.9, y + 3.4, z - 0.8, 0.5, 1.3, 0.5, C(0x9a6a5a));
      break;
    case 'park': fir(x - 1.8, z, 1.2, 0x4e9a46); soup.box(x + 1.2, y, z + 0.8, 2.8, 0.5, 0.9, C(0x8a5a2b)); soup.box(x + 1.2, y + 0.5, z + 0.5, 2.8, 0.9, 0.2, C(0x8a5a2b)); ball(x + 2.2, y + 3, z - 1, 1.5, C(0xe86a8a)); soup.box(x + 2.2, y, z - 1, 0.35, 1.9, 0.35, C(0x6b4426)); break;
    case 'fair': {
      const wy = y + 4.6, R = 3.7;
      soup.box(x - 1.3, y, z - 0.5, 0.35, 4.6, 0.35, C(0x7a5aa0)); soup.box(x + 1.3, y, z - 0.5, 0.35, 4.6, 0.35, C(0x7a5aa0));
      for (let i = 0; i < 12; i++) {
        const a0 = (i / 12) * Math.PI * 2, a1 = ((i + 1) / 12) * Math.PI * 2;
        const P = (r, a) => [x + Math.sin(a) * r, wy + Math.cos(a) * r, z];
        both(P(R - 0.25, a0), P(R + 0.25, a0), P(R + 0.25, a1), P(R - 0.25, a1), C(0xf2d24a));
        both(P(0, a0), P(0.2, a0), P(R, a0), P(R - 0.2, a0), C(0xffffff));
        soup.box(P(R + 0.45, a0)[0] - 0.45, P(R + 0.45, a0)[1] - 0.6, z - 0.4, 0.9, 0.8, 0.8, C([0xe5484d, 0x3d8fe0, 0x4cc38a, 0xf2a03a][i % 4]));
      }
      break;
    }
    case 'farm': {
      soup.box(x - 0.8, y, z, 4.6, 2.8, 3.6, C(0xc2412e)); roof(x - 0.8, y + 2.8, z, 5.2, 4.2, 2.2, C(0x8a3a30)); soup.box(x - 1.3, y, z + 1.82, 1.6, 2.1, 0.12, C(0xf3e8d0));
      soup.drum(x + 3, y, y + 5, z - 0.4, 0.95, C(0xcfd3d6), C(0xb9bec2), 10); soup.cone(x + 3, y + 5, z - 0.4, 1.1, 1.3, C(0x9aa0a6), 10);
      break;
    }
    case 'docks': {
      soup.box(x, y - 0.1, z + 0.6, 7, 0.3, 2.4, C(0x9a7048));
      for (const px of [-3.2, 0, 3.2]) soup.box(x + px, y - 1, z + 1.5, 0.4, 1.4, 0.4, C(0x6b4426));
      soup.box(x - 2.2, y + 0.2, z - 0.6, 1.5, 1.4, 1.4, C(0xc58a4a)); soup.box(x - 0.7, y + 0.2, z - 0.4, 1.1, 1.1, 1.1, C(0xa8703a));
      soup.box(x + 2.6, y + 0.2, z - 0.2, 0.5, 5.2, 0.5, C(0x3e6f9a)); soup.box(x + 1.2, y + 4.9, z - 0.2, 3, 0.4, 0.4, C(0x3e6f9a)); soup.box(x + 1.2, y + 3.4, z - 0.2, 0.12, 1.5, 0.12, C(0xe8e8e8));
      break;
    }
    case 'seaside': {
      soup.box(x + 0.4, y, z + 1, 0.28, 4.4, 0.28, C(0xf3efe6));
      for (let i = 0; i < 8; i++) { const a0 = (i / 8) * Math.PI * 2, a1 = ((i + 1) / 8) * Math.PI * 2, c = i % 2 ? C(0xffffff) : C(0xe5484d); soup.tri([x + 0.4 + Math.sin(a0) * 3, y + 3.6, z + 1 + Math.cos(a0) * 3], [x + 0.4 + Math.sin(a1) * 3, y + 3.6, z + 1 + Math.cos(a1) * 3], [x + 0.4, y + 5, z + 1], c); }
      house(x - 2.6, z - 0.8, 2.4, 2.2, 2, 0x6fc0d8, 0xf2d24a); soup.box(x + 2.4, y, z - 0.6, 2.2, 0.5, 1, C(0xf06a8a));
      break;
    }
    case 'lighthouse': {
      for (let i = 0; i < 5; i++) soup.drum(x, y + i * 1.5, y + (i + 1) * 1.5, z, 1.9 - i * 0.22, i % 2 ? C(0xf5f1e8) : C(0xd4443a), i % 2 ? C(0xf5f1e8) : C(0xd4443a), 10);
      soup.drum(x, y + 7.5, y + 8.5, z, 1.2, C(0xffe27a), C(0xffe27a), 10); soup.cone(x, y + 8.5, z, 1.55, 1.3, C(0x3a4a5c), 10);
      soup.box(x - 0.9, y + 7.55, z, 1.8, 0.2, 2.4, C(0xcccccc)); soup.box(x + 3, y, z + 0.4, 1.4, 0.9, 1.4, C(0x8a8f99));
      break;
    }
    case 'greenhouse': {
      soup.box(x, y, z, 6, 2.4, 4, C(0xbfe8e2)); roof(x, y + 2.4, z, 6.2, 4.2, 2, C(0xa6dcd8));
      for (let i = 0; i < 4; i++) soup.box(x - 2.4 + i * 1.6, y, z + 2.02, 0.2, 2.4, 0.1, C(0xe8f4f2));
      ball(x - 1.5, y + 0.9, z + 0.4, 0.9, C(0x4ea64a)); ball(x + 1.3, y + 0.8, z + 0.2, 0.75, C(0xe86a8a)); soup.box(x - 1.2, y, z + 2.05, 1.4, 1.9, 0.1, C(0xe8f4f2));
      break;
    }
    case 'treehouse': {
      soup.drum(x, y, y + 5.5, z, 0.9, C(0x7a5230), C(0x7a5230), 8);
      soup.cone(x, y + 4.5, z, 3.6, 3.6, C(0x4e9a46), 9); soup.cone(x, y + 6.5, z, 2.6, 2.8, C(0x5eae52), 9);
      soup.box(x - 1.2, y + 3.6, z + 1, 2.4, 1.8, 2, C(0xd9a86c)); roof(x - 1.2, y + 5.4, z + 1, 2.9, 2.4, 1.1, C(0xb5533c)); soup.box(x - 1.2, y + 3.4, z + 2.1, 3.2, 0.2, 0.6, C(0x8a5a2b));
      break;
    }
    case 'reef': {
      for (const [dx, dz, r, c] of [[-2.4, -0.4, 0.7, 0xff7a8a], [-1, 0.6, 0.55, 0xf5a25a], [1.4, -0.3, 0.8, 0xe86aa8], [2.8, 0.7, 0.55, 0xffb347]]) { soup.cone(x + dx, y, z + dz, r, 3 + r * 2, C(c), 6); soup.cone(x + dx + 0.5, y, z + dz + 0.3, r * 0.6, 2, dim(C(c), 1.1), 6); }
      soup.box(x, y, z + 1.4, 1.8, 0.7, 1.2, C(0xe5484d)); soup.box(x - 1.4, y + 0.5, z + 1.5, 0.8, 0.4, 0.5, C(0xe5484d)); soup.box(x + 1.4, y + 0.5, z + 1.5, 0.8, 0.4, 0.5, C(0xe5484d));
      soup.box(x - 0.5, y + 0.7, z + 1.5, 0.25, 0.5, 0.25, C(0x222222)); soup.box(x + 0.5, y + 0.7, z + 1.5, 0.25, 0.5, 0.25, C(0x222222));
      break;
    }
    case 'crystal': gem(x, z, 0.9, 4.5, C(0xb98cf0)); gem(x - 2, z + 1, 0.7, 2.6, C(0x7fd0f0)); gem(x + 2, z + 0.6, 0.8, 3.4, C(0xe58cf0)); gem(x + 0.6, z + 1.8, 0.5, 1.6, C(0x9fe8d8)); break;
    case 'moon': ball(x, y + 3.8, z, 3.6, C(0xf6f1d8), 6, 10); ball(x + 1.4, y + 5, z + 2.9, 0.7, C(0xd8d1b0), 3, 6); ball(x - 1.5, y + 3, z + 3, 0.5, C(0xd8d1b0), 3, 6); soup.box(x + 3.6, y + 6.4, z, 0.4, 0.4, 0.4, C(0xf2c230)); soup.box(x - 3.8, y + 7, z - 0.4, 0.3, 0.3, 0.3, C(0xf2c230)); break;
    case 'jungle': palm(x - 2, z, 0.6); palm(x + 2.4, z - 0.6, -0.6); house(x + 0.2, z + 1.2, 2.2, 1.8, 1.4, 0xc29a62, 0xd9b44a); break;
    case 'snowville': fir(x - 2, z, 1.1, 0x3f7a66, 0xffffff); fir(x + 2.4, z - 0.4, 0.9, 0x3f7a66, 0xffffff); house(x + 0.1, z + 1.2, 2.8, 2.4, 1.8, 0xb7855a, 0xf6fbff); ball(x - 2.4, y + 0.7, z + 2.2, 0.7, C(0xffffff)); ball(x - 2.4, y + 1.7, z + 2.2, 0.5, C(0xffffff)); break;
    case 'roofs':
      soup.box(x - 1.6, y, z, 3.4, 3.4, 3, C(0xb0a8c0)); roof(x - 1.6, y + 3.4, z, 3.8, 3.4, 1.6, C(0x4a5568)); soup.box(x + 1.9, y, z - 0.4, 3, 5.4, 2.8, C(0xc9b8a0)); roof(x + 1.9, y + 5.4, z - 0.4, 3.4, 3.2, 1.7, C(0x5a4a68));
      soup.box(x + 2.8, y + 6.4, z - 0.4, 0.5, 1.8, 0.5, C(0x7a5a4a)); soup.box(x - 2.4, y + 4.2, z, 0.12, 2.6, 0.12, C(0x555555)); soup.box(x - 0.4, y + 5.4, z + 1.2, 1.6, 0.2, 1.2, C(0xe5484d));
      break;
    case 'market':
      for (const px of [-2.4, 2.4]) soup.box(x + px, y, z + 0.9, 0.25, 3, 0.25, C(0x6b4426));
      for (let i = 0; i < 6; i++) soup.quad([x - 2.8 + i * 0.93, y + 3, z + 2.4], [x - 1.87 + i * 0.93, y + 3, z + 2.4], [x - 1.87 + i * 0.93, y + 3.6, z - 0.4], [x - 2.8 + i * 0.93, y + 3.6, z - 0.4], i % 2 ? C(0xffffff) : C(0xe5484d));
      soup.box(x, y, z + 0.3, 5, 1.2, 1.4, C(0xc58a4a)); for (let i = 0; i < 4; i++) ball(x - 1.8 + i * 1.2, y + 1.5, z + 0.5, 0.4, C([0xe5484d, 0xf2a03a, 0x6cbf4a, 0xf2d24a][i]), 3, 6);
      break;
    case 'house': case 'family':
      soup.box(x, y, z, 5, 3.2, 3.6, C(s.id === 'house' ? 0xc9a77a : 0xe8b8a0)); roof(x, y + 3.2, z, 5.6, 4.2, 2.6, C(0x6b4a3a)); soup.box(x + 1.7, y + 4, z - 0.4, 0.7, 2.4, 0.7, C(0x8a6a5a));
      soup.box(x - 0.3, y, z + 1.82, 1, 2, 0.12, C(0x4a2e1a)); soup.box(x - 1.8, y + 1.2, z + 1.82, 0.9, 0.9, 0.12, C(0xffe9a0)); soup.box(x + 1.4, y + 1.2, z + 1.82, 0.9, 0.9, 0.12, C(0xffe9a0)); soup.box(x - 0.3, y, z + 2.4, 2.2, 0.3, 1, C(0x8a8f99));
      break;
    case 'pines': fir(x - 2.2, z, 1.4, 0x3f7a58); fir(x + 0.4, z - 0.8, 1.9, 0x356b4e); fir(x + 2.6, z + 0.4, 1.3, 0x4a8664); break;
    case 'moor':
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; soup.box(x + Math.sin(a) * 2.8, y, z + Math.cos(a) * 2.2, 0.9, 2.8 + (i % 2) * 1.6, 0.8, C(0x9a98a8), a); }
      for (const [dx, dz] of [[-1, 0.3], [0.8, -0.4], [0.2, 1]]) soup.cone(x + dx, y, z + dz, 1.1, 0.9, C(0xb06ac0), 7);
      break;
    case 'river':
      soup.box(x, y - 0.1, z + 0.2, 7, 0.2, 2.2, C(0x5aa8d8)); soup.box(x, y + 0.5, z + 0.2, 4, 0.35, 1.6, C(0x9a7048)); for (const px of [-2, 2]) soup.box(x + px, y, z + 0.2, 0.3, 1.4, 1.6, C(0x6b4426));
      soup.box(x - 2.8, y, z - 1.4, 0.5, 2.8, 0.5, C(0x6b4426)); ball(x - 2.8, y + 3.6, z - 1.4, 1.8, C(0x7ac26a)); break;
    case 'woods':
      soup.drum(x - 0.4, y, y + 3.4, z, 0.8, C(0x7a5230), C(0x7a5230), 8); ball(x - 0.4, y + 5, z, 3, C(0x5eae52), 5, 9);
      soup.box(x + 2.6, y, z + 1.2, 0.3, 0.7, 0.3, C(0xf3e8d0)); soup.cone(x + 2.6, y + 0.7, z + 1.2, 0.8, 0.5, C(0xe5484d), 7); break;
    case 'gorge':
      for (const [dx, hh, w] of [[-2.8, 6.4, 2.2], [0, 8.4, 2.4], [2.8, 5.2, 2]]) { soup.box(x + dx, y, z, w, hh * 0.55, w, C(0xa89880)); soup.box(x + dx, y + hh * 0.55, z, w * 0.75, hh * 0.45, w * 0.75, C(0xb9a98f)); }
      soup.box(x - 1.4, y + 4.6, z + 0.1, 3, 0.25, 0.7, C(0x7a5230)); break;
    default: soup.box(x + 3, y, z, 0.5, 3.2, 0.5, C(0x7a4a2a)); soup.box(x + 2.1, y + 2.2, z, 1.9, 1.1, 0.14, C(0xc9b08a));
  }
}
