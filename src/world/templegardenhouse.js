// Temple Garden: the tea house and its veranda (stage b draws them). A plain timber house, a closed shell (no room inside), a hipped tile roof, paper-screen doors along its south face; the deep
// veranda in front stands 0.4 m up, three treads along its whole front, posts and a lean-to eave (the raised ground is templegardenplan.js's templegardenGroundSpec). Every number is the plan's.
import * as THREE from 'three';
import * as P from './templegardenplan.js';
import * as K from './hollowkit.js';

const PAPER = 0xefe6cf, TREAD = 0xb9b5aa;

/** @param {K.Kit} kit @param {{ paint: THREE.Material }} M */
export function drawTeaHouse(kit, M) {
  const H = P.TEA_HOUSE, V = P.VERANDA, L = P.LOOK;
  const box = (/** @type {string} */ key, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, j = 0) =>
    kit.put(key, M.paint, K.paint(K.place(new THREE.BoxGeometry(w, h, d), x, y, z), hex, j));
  const WALL_H = 2.6;
  box('plaster', H.w, WALL_H, H.d, H.x, WALL_H / 2, H.z, L.path); // the shell: pale plaster walls
  box('timber', H.w + 0.2, 0.22, H.d + 0.2, H.x, 0.11, H.z, L.timber); // the sill
  box('timber', H.w + 0.2, 0.18, H.d + 0.2, H.x, WALL_H - 0.09, H.z, L.timber); // the beam under the eaves
  const south = H.z + H.d / 2 + 0.03;
  for (let i = 0; i <= 5; i++) box('timber', 0.18, WALL_H - 0.3, 0.14, H.x - H.w / 2 + 0.6 + i * ((H.w - 1.2) / 5), WALL_H / 2, south, L.timber); // door posts
  for (let i = 0; i < 5; i++) {
    const x = H.x - H.w / 2 + 0.6 + (i + 0.5) * ((H.w - 1.2) / 5);
    box('paper', (H.w - 1.2) / 5 - 0.2, 1.9, 0.06, x, 1.25, south + 0.02, PAPER, i % 2); // the paper screens
    box('timber', (H.w - 1.2) / 5 - 0.2, 0.05, 0.08, x, 1.25, south + 0.03, L.timber); // a rail across each
  }
  const roof = new THREE.ConeGeometry(1, 2.3, 4);
  roof.rotateY(Math.PI / 4);
  kit.put('roof', M.paint, K.paint(K.place(roof, H.x, WALL_H + 1.15, H.z, { sx: (H.w + 2.4) / Math.SQRT2, sz: (H.d + 2.4) / Math.SQRT2 }), L.roof, 0));
  box('roof', H.w + 2.6, 0.12, 0.5, H.x, WALL_H + 0.06, H.z + H.d / 2 + 1.1, L.roof); // the eave's lip on the south side

  // the veranda: boards, a lean-to eave on posts, three treads along its front
  const top = V.y;
  box('timber', V.w, top, V.d, V.x, top / 2, V.z, L.timber, 1);
  const front = V.z + V.d / 2 - 0.15;
  for (let i = 0; i < 6; i++) box('timber', 0.16, 2.7, 0.16, V.x - V.w / 2 + 0.5 + i * ((V.w - 1) / 5), top + 1.35, front, L.timber);
  box('roof', V.w + 0.4, 0.14, V.d + 0.8, V.x, top + 2.77, V.z - 0.1, L.roof); // the lean-to eave over the boards
  for (let j = 1; j <= 3; j++) { // each tread at the ramp's mean height over its span (the ground under the cat is the ramp)
    const y = top * (1 - (j - 0.5) / 3), zc = V.z + V.d / 2 + (j - 0.5) * (1.3 / 3);
    box('tread', V.w, y, 1.3 / 3, V.x, y / 2, zc, TREAD, j);
  }
}
