import { Tris } from './dressing.js';

export function addStumpBeauty(/** @type {{ x: number, z: number, r: number }} */ S, /** @type {{ x: number, z: number }} */ KNUCKLE, /** @type {(y: number, k: number) => number} */ radius, /** @type {(a: number[], b: number[], c: number[], col: (p: number[]) => number[]) => void} */ tri, /** @type {number[]} */ MOSS, /** @type {number[]} */ BARK, /** @type {number[]} */ BARK_PALE, /** @type {(hex: number) => number[]} */ lin, /** @type {(a: readonly number[], b: readonly number[], t: number) => number[]} */ lerp3, /** @type {(c: number[], k: number) => number[]} */ scale3, /** @type {(x: number, z: number, salt: number) => number} */ hash01) {
  const tris = new Tris();
  const parts = [];

  const MOSS_A = 3 * Math.PI / 2;
  for (let m = 0; m < 3; m++) {
    const y = 0.5 + m * 0.5;
    const r = radius(y, 0) * 0.98;
    const cx = S.x + Math.cos(MOSS_A) * r, cz = S.z + Math.sin(MOSS_A) * r;
    const size = 0.15 + 0.1 * hash01(m, 0, 3425);
    for (let n = 0; n < 5; n++) {
      const a = MOSS_A + (n / 5) * Math.PI * 0.5 - Math.PI / 4;
      const d = size * (0.6 + 0.4 * hash01(m, n, 3439));
      const px = cx + Math.cos(a) * d, pz = cz + Math.sin(a) * d;
      const dy = 0.08 * (hash01(m, n, 3453) - 0.5);
      const p1 = [px + Math.cos(a) * size * 0.3, y + dy, pz + Math.sin(a) * size * 0.3];
      const p2 = [px - Math.sin(a) * size * 0.2, y + dy - 0.08, pz - Math.cos(a) * size * 0.2];
      const p3 = [px + Math.sin(a) * size * 0.2, y + dy - 0.08, pz + Math.cos(a) * size * 0.2];
      tri(p1, p2, p3, () => lerp3(MOSS, BARK, 0.3 * hash01(m, n, 3467)));
    }
  }

  const ax = KNUCKLE.x - S.x, az = KNUCKLE.z - S.z;
  const aa = Math.atan2(az, ax);
  for (let m = 0; m < 4; m++) {
    const along = (0.3 + m * 0.25) * Math.hypot(ax, az);
    const cx = S.x + Math.cos(aa) * along, cz = S.z + Math.sin(aa) * along;
    const side = -0.1 + (hash01(m, 1, 3481) - 0.5) * 0.08;
    const up = m * 0.15;
    const size = 0.12 + 0.08 * hash01(m, 2, 3495);
    const p1 = [cx + Math.sin(aa) * side, up, cz - Math.cos(aa) * side];
    const p2 = [cx + Math.sin(aa) * (side - size * 0.3), up - size * 0.2, cz - Math.cos(aa) * (side - size * 0.3)];
    const p3 = [cx + Math.sin(aa) * (side + size * 0.3), up - size * 0.2, cz - Math.cos(aa) * (side + size * 0.3)];
    tri(p1, p2, p3, () => MOSS);
  }

  const FUNGUS_A = 0;
  const BRACKET_COLOR = lin(0xd9c5a0);
  const BRACKET_DARK = lin(0xa89070);
  for (let f = 0; f < 3; f++) {
    const y = 0.4 + f * 0.45;
    const r = radius(y, 0) * 0.96;
    const cx = S.x + Math.cos(FUNGUS_A) * r, cz = S.z + Math.sin(FUNGUS_A) * r;
    const bracket_w = 0.25 + 0.1 * hash01(f, 0, 3509);
    const bracket_d = 0.12 + 0.05 * hash01(f, 1, 3523);
    const bracket_h = 0.08 + 0.04 * hash01(f, 2, 3537);
    const tilt = 0.15 + 0.1 * hash01(f, 3, 3551);
    const inner = [cx + Math.cos(FUNGUS_A) * bracket_d * 0.3, y, cz + Math.sin(FUNGUS_A) * bracket_d * 0.3];
    const outer = [cx + Math.cos(FUNGUS_A) * (bracket_d + 0.08), y + bracket_h * 0.6, cz + Math.sin(FUNGUS_A) * (bracket_d + 0.08)];
    const left = [cx - Math.sin(FUNGUS_A) * bracket_w * 0.5, y + tilt, cz + Math.cos(FUNGUS_A) * bracket_w * 0.5];
    const right = [cx + Math.sin(FUNGUS_A) * bracket_w * 0.5, y + tilt, cz - Math.cos(FUNGUS_A) * bracket_w * 0.5];
    const leftOuter = [inner[0] - Math.sin(FUNGUS_A) * bracket_w * 0.5, inner[1] + bracket_h * 0.3, inner[2] + Math.cos(FUNGUS_A) * bracket_w * 0.5];
    const rightOuter = [inner[0] + Math.sin(FUNGUS_A) * bracket_w * 0.5, inner[1] + bracket_h * 0.3, inner[2] - Math.cos(FUNGUS_A) * bracket_w * 0.5];
    tri(left, leftOuter, rightOuter, () => BRACKET_COLOR);
    tri(left, rightOuter, right, () => BRACKET_COLOR);
    tri(left, right, leftOuter, () => BRACKET_DARK);
    tri(right, rightOuter, leftOuter, () => BRACKET_DARK);
  }

  for (let b_i = 0; b_i < 5; b_i++) {
    const a = hash01(b_i, 0, 3565) * Math.PI * 2;
    const d = 0.6 + 0.4 * hash01(b_i, 1, 3579);
    const x = S.x + Math.cos(a) * d * S.r;
    const z = S.z + Math.sin(a) * d * S.r;
    const len = 0.2 + 0.15 * hash01(b_i, 2, 3593);
    const curl = 0.08 * hash01(b_i, 3, 3607);
    const angle = a + 0.3 * (hash01(b_i, 4, 3621) - 0.5);
    const p1 = [x, -0.02, z];
    const p2 = [x + Math.cos(angle) * len, -0.01 + curl, z + Math.sin(angle) * len];
    const p3 = [x + Math.cos(angle) * len * 0.7 - Math.sin(angle) * 0.08, -0.03 + curl * 0.5, z + Math.sin(angle) * len * 0.7 + Math.cos(angle) * 0.08];
    tri(p1, p2, p3, () => scale3(lerp3(BARK, BARK_PALE, 0.4), 0.75));
  }

  parts.push(tris.geometry());
  return parts;
}
