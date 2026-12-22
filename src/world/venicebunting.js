// Venice's bunting: one string of small cloth pennons across the lane just north of the arrival, hung from house front to house front at head height for a cat's eye (about 3.6 m, sagging
// to 3.2 m in the middle), the carnival coming in the story. The cloth is the wind mesh's (venicewind.js: hung from the string, free at the point, the gust travelling along the lane); the string itself
// is thin and still. Our own colours, no words, no sign. Seeded by place only (the colour of each pennon is hash01 of where it hangs). About 60 triangles. Part of the lazy stage (venicestageb.js).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { tagWind, clothHang } from './venicewind.js';
import { BLACK, RED, GOLD, BLUE, WHITE, GREEN, box } from './venicekit.js';

/** @typedef {import('./venicekit.js').Kit} Kit */
/** The string: [from x, to x, z, height of the ends]. Between the lane's two washing lines (z 16.4 and 20), under them (veniceplan.js WASHING: ends at the house fronts). */
export const BUNTING = Object.freeze([-4.7, 4.5, 18.2, 3.7]);
const COLOURS = [RED, GOLD, BLUE, WHITE, GREEN];

export function drawBunting(/** @type {Kit} */ kit) {
  const [x1, x2, z, y] = BUNTING;
  const sag = (/** @type {number} */ t) => y - Math.sin(Math.PI * t) * 0.45;
  for (let i = 0; i < 6; i++) { // the string, in six straight runs
    const a = i / 6, c = (i + 1) / 6, run = (x2 - x1) / 6, drop = sag(c) - sag(a);
    kit.put('trim', box(Math.hypot(run, drop), 0.02, 0.02), BLACK, [x1 + (x2 - x1) * ((a + c) / 2), (sag(a) + sag(c)) / 2, z], { roll: Math.atan2(drop, run) });
  }
  const onString = (/** @type {number} */ wx) => { // the height of the straight string at world x (the six runs, not the curve), so a pennon's top edge lies on it
    const u = Math.min(6 - 1e-9, Math.max(0, ((wx - x1) / (x2 - x1)) * 6)), k = Math.floor(u);
    return sag(k / 6) + (sag((k + 1) / 6) - sag(k / 6)) * (u - k);
  };
  const n = 15, half = 0.14;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x1 + t * (x2 - x1), hex = COLOURS[Math.floor(hash01(x, z, 81) * COLOURS.length)], y0 = onString(x);
    const dl = onString(x - half) - y0, dr = onString(x + half) - y0; // the string's rise to each corner, world left and right
    for (const yaw of [0, Math.PI]) { // turned round, local left is world right
      const a = yaw ? dr : dl, b = yaw ? dl : dr;
      const tri = new THREE.Shape([new THREE.Vector2(-half, a), new THREE.Vector2(half, b), new THREE.Vector2(0, -0.34)]);
      kit.put('wind', tagWind(new THREE.ShapeGeometry(tri, 1), { sway: clothHang(0.4) }), hex, [x, y0, z + (yaw ? -0.006 : 0.006)], { yaw });
    }
  }
}
