// THE GREAT WALL: LIGHT AND COLOUR (a beauty pass: the near world sits in the sun instead of floating on it). Every pine stood on flat green with nothing under it and the wall's foot met the grass with no touch of
// shade. Here one soft decal mesh lays: a round pool of shade under each tree (deepest at the trunk, fading to nothing; a big pool for the old pines, a smaller one for the rest, set a little toward where the low
// sun throws shade), and a soft, faint touch of shade where the wall's south face meets the shoulder (on the grass and a hand's breadth up the stones, uneven from bay to bay, broken at each stair). True to the
// place: a pine ridge in northern China in a low sun, where the ground under pines is cool and dark with needles and stone foots gather damp.
// Look only: ONE merged mesh (one draw), flat on the drawn hill 3 cm up (the wall's strip 3 cm off its face), 12-sided discs fading out at the rim, no light, no shadow map, no collider, no random number (hash01
// of the place), nothing moves, so reduced motion shows the same frame. LOW lays the big trees' pools, every other small pool and the wall in longer bays (about half); LITE (bare, rung 7 or more) lays nothing.
// Part of the lazy life stage (greatwallstagelife.js); nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './greatwallplan.js';
import { BIG_SPOTS } from './greatwallplantspots.js';
import { stoneLevel } from './greatwallstone.js';

/** @typedef {import('./greatwallstone.js').Tier} Tier */
export const LIGHT = Object.freeze({
  lift: 0.04, sides: 12, groundKeep: 0.55, stoneKeep: 0.8, lowStep: 2,
  /** The direction the low sun throws shade (SUN_POSITION is (-36, 15, -24): shade runs away from it), unit length. */
  away: Object.freeze({ x: 0.83, z: 0.55 }),
  poolOld: 0.5, poolSmall: 0.42, wallAlpha: 0.2, wallReach: 1.4, wallRise: 0.9, bay: 4,
});

const LK = P.LOOK;
/** The drawn hill's own vertex colour at a grid corner (the same numbers greatwallparts.js paints its 2 m grid with). */
function cornerColour(/** @type {number} */ x, /** @type {number} */ z, /** @type {THREE.Color} */ c) {
  const wob = hash01(x, z, 3) - 0.5, t = new THREE.Color();
  if (z < -8) c.set(LK.rock).offsetHSL(0, 0, wob * 0.05);
  else if (z > 28) c.set(LK.pine).lerp(t.set(LK.pineLight), 0.4 + wob).offsetHSL(0, 0, -0.02);
  else { c.set(LK.grass).lerp(t.set(LK.grassDry), 0.5 + wob); c.lerp(t.set(LK.path), Math.max(0, 1 - Math.abs(z - 16.5) / 2.6) * 0.85); }
  return c;
}
/** The drawn hill exactly: the same 2 m grid and the same diagonal as the hill mesh, so a decal 4 cm above this never sinks into it or floats off it. Returns its height and colour at (x, z). */
export function hill(/** @type {number} */ x, /** @type {number} */ z) {
  const gx = Math.min(59.999, Math.max(-60, x)), gz = Math.min(47.999, Math.max(-44, z));
  const x0 = Math.floor(gx / 2) * 2, z0 = Math.floor(gz / 2) * 2, fx = (gx - x0) / 2, fz = (gz - z0) / 2;
  const lower = fx + fz <= 1;
  const pts = lower ? [[x0, z0, 1 - fx - fz], [x0, z0 + 2, fz], [x0 + 2, z0, fx]] : [[x0 + 2, z0 + 2, fx + fz - 1], [x0, z0 + 2, 1 - fx], [x0 + 2, z0, 1 - fz]];
  const col = new THREE.Color(0, 0, 0), t = new THREE.Color();
  let y = 0;
  for (const [px, pz, w] of pts) { y += P.terrainY(px, pz) * w; cornerColour(px, pz, t); col.r += t.r * w; col.g += t.g * w; col.b += t.b * w; }
  return { y, col };
}

/** Each pool of shade: where, how big, how dark. A tree's disc is centred a little away from the sun (the crown leans its shade that way) and is never larger than its crown. */
export function treePools(/** @type {'high' | 'low'} */ level) {
  return BIG_SPOTS.filter((s) => s.kind !== 'far' || P.PINES.some((p) => Math.abs(p.x - s.x) < 0.25 && p.z === s.z) || P.FACE_PINES.some((p) => p.x === s.x && p.z === s.z)).map((s, i) => {
    const old = s.kind === 'conifer' || s.kind === 'broadleaf';
    const r = old ? (s.kind === 'broadleaf' ? 2.6 : 1.45) * s.scale : 1.35 * s.scale + 0.3;
    return { x: s.x + LIGHT.away.x * r * 0.22, z: s.z + LIGHT.away.z * r * 0.22, r, a: (old ? LIGHT.poolOld : LIGHT.poolSmall) * (0.9 + 0.2 * hash01(s.x, s.z, 301)), old, i };
  }).filter((p) => level === 'high' || p.i % LIGHT.lowStep === 0);
}

/** The x of every stair's middle (the gate's, then each tower's): the wall strip stops short of them (a stair's masonry stands out of the face there). */
const STAIRS = Object.freeze([P.GATE.x, ...P.TOWER_XS]);
const STAIR_CLEAR = P.TOWER.stairW / 2 + 0.9;

/** The wall-foot strips: runs of bays between the stairs, each with its own strength; a run's ends fade to nothing. */
export function wallRuns(/** @type {'high' | 'low'} */ level) {
  const bay = LIGHT.bay * (level === 'high' ? 1 : 2), runs = /** @type {{ x: number, a: number }[][]} */ ([]);
  let run = /** @type {{ x: number, a: number }[]} */ ([]);
  const flush = () => { if (run.length > 1) { run[0].a = 0; run[run.length - 1].a = 0; runs.push(run); } run = []; };
  for (let x = P.RIDGE.x0; x <= P.RIDGE.x1 + 1e-6; x += bay) {
    if (STAIRS.some((sx) => Math.abs(x - sx) < STAIR_CLEAR)) { flush(); continue; }
    run.push({ x, a: LIGHT.wallAlpha * (0.55 + 0.6 * hash01(x, 7, 311)) });
  }
  flush();
  return runs;
}

/** The mesh's geometry: positions and RGBA vertex colours (alpha is the shade's strength; the rim and the far edges are 0). */
export function lightGeometry(/** @type {'high' | 'low'} */ level) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  // The shade is the hill's own colour a little deeper, never a grey, mauve or olive of its own: on the ground the drawn hill's colour there; up a wall face the stone's.
  const stone = new THREE.Color(LK.stoneDark).multiplyScalar(LIGHT.stoneKeep);
  const vert = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Color | null} */ c, /** @type {number} */ a) => { const k = c ?? hill(x, z).col.multiplyScalar(LIGHT.groundKeep); pos.push(x, y, z); col.push(k.r, k.g, k.b, a); };
  const c1 = null, c2 = null, cs = stone;
  for (const p of treePools(level)) {
    const y = (/** @type {number} */ x, /** @type {number} */ z) => hill(x, z).y + LIGHT.lift;
    for (let k = 0; k < LIGHT.sides; k++) {
      const a0 = (k / LIGHT.sides) * Math.PI * 2, a1 = ((k + 1) / LIGHT.sides) * Math.PI * 2;
      const x0 = p.x + Math.cos(a0) * p.r, z0 = p.z + Math.sin(a0) * p.r, x1 = p.x + Math.cos(a1) * p.r, z1 = p.z + Math.sin(a1) * p.r;
      vert(p.x, y(p.x, p.z), p.z, c1, p.a); vert(x1, y(x1, z1), z1, c1, 0); vert(x0, y(x0, z0), z0, c1, 0); // (wound to face up)
    }
  }
  const zw = -1.3 + LIGHT.lift;
  for (const run of wallRuns(level)) {
    for (let k = 0; k + 1 < run.length; k++) {
      const [A, B] = [run[k], run[k + 1]], yA = hill(A.x, zw).y + LIGHT.lift, yB = hill(B.x, zw).y + LIGHT.lift;
      // the ground: from the wall's foot out to the reach
      vert(A.x, yA, zw, c2, A.a); vert(A.x, yA, zw + LIGHT.wallReach, c2, 0); vert(B.x, yB, zw, c2, B.a);
      vert(B.x, yB, zw, c2, B.a); vert(A.x, yA, zw + LIGHT.wallReach, c2, 0); vert(B.x, yB, zw + LIGHT.wallReach, c2, 0);
      // the stones: from the foot up the face (the face looks south, so this quad is wound to face +z)
      vert(A.x, yA, zw, cs, A.a * 0.8); vert(B.x, yB, zw, cs, B.a * 0.8); vert(A.x, yA + LIGHT.wallRise, zw, cs, 0);
      vert(B.x, yB, zw, cs, B.a * 0.8); vert(B.x, yB + LIGHT.wallRise, zw, cs, 0); vert(A.x, yA + LIGHT.wallRise, zw, cs, 0);
    }
  }
  // the stairs' masonry sides: shade on the grass beside each and a hand's breadth up the stones, fading out where the ramp runs down into the hill
  const flat = (/** @type {number[][]} */ p, /** @type {number[]} */ want, /** @type {THREE.Color | null} */ c) => {
    const [u, v, w] = p, n = [(v[1] - u[1]) * (w[2] - u[2]) - (v[2] - u[2]) * (w[1] - u[1]), (v[2] - u[2]) * (w[0] - u[0]) - (v[0] - u[0]) * (w[2] - u[2]), (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0])];
    const tri = n[0] * want[0] + n[1] * want[1] + n[2] * want[2] >= 0 ? [u, v, w] : [u, w, v];
    for (const q of tri) vert(q[0], q[1], q[2], c, q[3]);
  };
  for (const [si, sx] of STAIRS.entries()) for (const side of [-1, 1]) {
    if (level === 'low' && si % 2) continue;
    const ex = sx + side * (P.TOWER.stairW / 2 + 0.03), y = hill(ex, 3).y + LIGHT.lift, zA = -1.1, zB = P.TOWER.zHead, out = ex + side * LIGHT.wallReach * 0.8;
    flat([[ex, y, zA, LIGHT.wallAlpha * 1.3], [out, y, zA, 0], [ex, y, zB, 0]], [0, 1, 0], c2);
    flat([[ex, y, zA, LIGHT.wallAlpha * 1.1], [ex, y, zB, 0], [ex, y + LIGHT.wallRise, zA, 0]], [side, 0, 0], cs);
  }
  // each tower's platform block (its three free faces): shade on the grass at its foot and a hand's breadth up the stones
  for (const [ti, cx] of P.TOWER_XS.entries()) {
    if (level === 'low' && ti !== 1) continue;
    const hw = P.TOWER.platW / 2 + 0.03, z0 = P.TOWER.platZ0, z1 = P.TOWER.platZ1 + 0.03, a = LIGHT.wallAlpha * 1.3, r = LIGHT.wallReach, h = LIGHT.wallRise;
    const y = (/** @type {number} */ x, /** @type {number} */ z) => hill(x, z).y + LIGHT.lift;
    /** @type {[number, number, number, number, number, number, number][]} */ // [x of foot A, z of A, x of B, z of B, normal x, normal z, strength at A (0 where the face ends in the open)]
    const faces = [[cx - hw, z0, cx - hw, z1, -1, 0, 0], [cx + hw, z1, cx + hw, z0, 1, 0, a], [cx - hw, z1, cx + hw, z1, 0, 1, a]];
    for (const [ax, az, bx, bz, nx, nz, sa] of faces) {
      const aa = sa, ab = nx === 1 ? 0 : a;
      const ya = y(ax, az), yb = y(bx, bz);
      flat([[ax, ya, az, aa], [ax + nx * r, ya, az + nz * r, 0], [bx, yb, bz, ab]], [0, 1, 0], c2);
      flat([[bx, yb, bz, ab], [ax + nx * r, ya, az + nz * r, 0], [bx + nx * r, yb, bz + nz * r, 0]], [0, 1, 0], c2);
      flat([[ax, ya, az, aa * 0.8], [bx, yb, bz, ab * 0.8], [ax, ya + h, az, 0]], [nx, 0, nz], cs);
      flat([[bx, yb, bz, ab * 0.8], [bx, yb + h, bz, 0], [ax, ya + h, az, 0]], [nx, 0, nz], cs);
    }
    // each south corner is rounded off by a fan, so the strip never ends in a straight cut at the corner
    for (const s of [-1, 1]) {
      const kx = cx + s * hw, yk = y(kx, z1);
      flat([[kx, yk, z1, a], [kx + s * r, y(kx + s * r, z1), z1, 0], [kx, y(kx, z1 + r), z1 + r, 0]], [0, 1, 0], c2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  return g;
}

/** Adds the layer; returns `{ mesh, dispose() }`, or null when the tier draws nothing (LITE). @param {THREE.Scene} scene @param {Tier} tier */
export function addLight(scene, tier) {
  const level = stoneLevel(tier);
  if (level === 'lite') return null;
  const geometry = lightGeometry(level);
  const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'greatwall:light';
  mesh.renderOrder = 1;
  mesh.castShadow = false; mesh.receiveShadow = false; mesh.frustumCulled = false;
  scene.add(mesh);
  let done = false;
  return { mesh, dispose() { if (done) return; done = true; scene.remove(mesh); geometry.dispose(); material.dispose(); } };
}
