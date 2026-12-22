// MANGROVE BOARDWALK: THE WATER, THE MUD BANK AND THE FAR SHORE (stage b).
// The water is dark, calm and brown-green, smooth enough to mirror the evening sky, taking the mangroves' shadows, with a warm pool of light under every lantern that is always lit.
// The mud bank is a natural bank round the walkable ribbon (flat where she walks, sloping unevenly into the water, wet and dark at the edge), with crab holes, pencil roots and shoots; low mud shoals stand out of the shallows.
// The far shore is three lines of mangrove tops, each paler in the haze, open to the east where the sea and the sunset are.
import * as THREE from 'three';
import { createMesher, stream, rgb, lerp3 } from './natureplantgeo.js';
import * as P from './mangroveboardwalkplan.js';
import * as G from './mangroveboardwalkground.js';
import { lineGap, treeBlocked } from './mangroveboardwalktrees.js';

const WATER_Y = P.WATER.low, FLAT_Y = P.MUD_FLAT.y;
export const WATER_LOOK = Object.freeze({ deep: 0x26331f, murk: 0x3a3320, open: 0x4a4a3a });
export const BANK_FLAT = G.RIBBON_W / 2 + 1.1; // m: the bank is level this far from the ribbon's line (her ground, and a margin past it)
const BANK_REACH = 6.5;
const MUD_DRY = rgb(0x7d6a4c), MUD_WET = rgb(0x3b3022), MUD_EDGE = rgb(0x2a2219), HOLE = rgb(0x1c1610), PENCIL = rgb(0x5a4a38);

/** A smooth value in [-1, 1] that wanders over the ground. @param {number} x @param {number} z */
const wobble = (x, z) => Math.sin(x * 0.73 + Math.sin(z * 0.41) * 2) * 0.6 + Math.sin(z * 1.13 - x * 0.37) * 0.4;

/** The bank's height at (x, z): level at the ribbon's height near its line, then falling unevenly below the water. */
export function bankY(/** @type {number} */ x, /** @type {number} */ z) {
  const d = lineGap(x, z, P.MUD_FLAT.ribbon);
  if (d <= BANK_FLAT) return FLAT_Y;
  const t = d - BANK_FLAT;
  return FLAT_Y - t * (0.26 + 0.06 * wobble(x * 0.5, z * 0.5)) + Math.min(1, t) * 0.1 * wobble(x, z);
}

/** The mud's colour at a height: dry above, darkening to wet as it nears the water. */
const mudAt = (/** @type {number} */ y, /** @type {number} */ x, /** @type {number} */ z) => {
  const dry = lerp3(MUD_DRY, MUD_WET, 0.25 + 0.2 * wobble(z, x));
  if (y > 0.3) return dry;
  return y > WATER_Y ? lerp3(MUD_WET, dry, (y - WATER_Y) / 0.3) : MUD_EDGE;
};

/** The calm water: one big plane, coloured murkier by the walk and the bank and clearer to the open east, lit so it mirrors the sky and takes shadows. */
function water() {
  const N = 26, S = 260, g = new THREE.PlaneGeometry(S, S, N, N);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = [], deep = rgb(WATER_LOOK.deep), murk = rgb(WATER_LOOK.murk), open = rgb(WATER_LOOK.open);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), near = Math.max(0, 1 - Math.min(P.pathGap(x, z), lineGap(x, z, P.MUD_FLAT.ribbon)) / 14);
    const c = lerp3(lerp3(deep, open, Math.max(0, Math.min(1, (x - 30) / 50))), murk, near * 0.8);
    col.push(c[0], c[1], c[2]);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); // matte: the scene sky would turn a glossy sheet grey at grazing angles; the lanterns and the haze give its light
  m.position.y = WATER_Y;
  m.name = 'mangroveboardwalk:water';
  m.receiveShadow = true;
  m.userData.noCast = true;
  m.userData.noMerge = true;
  return m;
}

/** Where a lantern that is always lit hangs: the gap-edge lanterns (as mangroveboardwalkdraw.js puts them) and the hut's. @returns {[number, number][]} */
export function litLanterns() {
  /** @type {[number, number][]} */ const out = [];
  for (const sp of P.SPANS) for (const e of [-1, 1]) for (const s of [-1, 1]) out.push([sp.x + e * (sp.gap / 2 + 0.05) - e * 0.3, sp.z + s * 1.2]);
  out.push([P.STILT_HUT.lantern.x, P.STILT_HUT.lantern.z]);
  return out;
}

/** The lanterns' light on the water: a warm pool under each, long across the ripples, fading to nothing at its rim (added light, so the rim is invisible). */
function lanternPools() {
  const m = createMesher(), warm = rgb(P.LOOK.lantern, 0.55), dark = /** @type {[number, number, number]} */ ([0, 0, 0]), y = WATER_Y + 0.02, n = 10;
  for (const [lx, lz] of litLanterns()) {
    const d0 = P.pathGap(lx, lz), gx = P.pathGap(lx + 0.1, lz) - d0, gz = P.pathGap(lx, lz + 0.1) - d0, gl = Math.hypot(gx, gz) || 1, ox = gx / gl, oz = gz / gl;
    const x = lx + ox * (3 - d0), z = lz + oz * (3 - d0); // out from under the deck, on the water beside the walk, long toward her
    for (const [along, across, k] of [[2.6, 0.9, 1], [1.0, 0.35, 1.5]]) {
      const c = /** @type {[number, number, number]} */ (warm.map((v) => v * k));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
        const at = (/** @type {number} */ q) => /** @type {[number, number, number]} */ ([x + ox * Math.cos(q) * along - oz * Math.sin(q) * across, y, z + oz * Math.cos(q) * along + ox * Math.sin(q) * across]);
        m.tri([x, y, z], at(a), at(b), c, dark, dark, 0);
      }
    }
  }
  const mesh = new THREE.Mesh(m.build(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  mesh.name = 'mangroveboardwalk:lantern-pools';
  mesh.userData.noCast = true;
  mesh.userData.noMerge = true;
  mesh.renderOrder = 1;
  return mesh;
}

/** The mud bank round the ribbon, as a grid of heights, with its crab holes. @param {ReturnType<typeof createMesher>} m */
function bank(m) {
  const R = P.MUD_FLAT.ribbon, xs = R.map((p) => p[0]), zs = R.map((p) => p[1]), step = 1;
  const x0 = Math.min(...xs) - BANK_REACH, x1 = Math.max(...xs) + BANK_REACH, z0 = Math.min(...zs) - BANK_REACH, z1 = Math.max(...zs) + BANK_REACH;
  const v = (/** @type {number} */ x, /** @type {number} */ z) => /** @type {[number, number, number]} */ ([x, bankY(x, z), z]);
  for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) {
    if (lineGap(x + step / 2, z + step / 2, R) > BANK_REACH) continue;
    const a = v(x, z), b = v(x + step, z), c = v(x + step, z + step), d = v(x, z + step);
    if (Math.max(a[1], b[1], c[1], d[1]) < WATER_Y - 0.2) continue;
    m.tri(a, c, b, mudAt(a[1], x, z), mudAt(c[1], x, z), mudAt(b[1], x, z), 0);
    m.tri(a, d, c, mudAt(a[1], x, z), mudAt(d[1], x, z), mudAt(c[1], x, z), 0);
  }
  const r = stream(0xc4ab);
  for (let i = 0; i < 26; i++) { // crab holes on the slopes, a dark hole in a paler rim of thrown-out mud
    const k = r(), seg = Math.min(R.length - 2, Math.floor(k * (R.length - 1))), t = k * (R.length - 1) - seg, side = r() < 0.5 ? -1 : 1;
    const [ax, az] = R[seg], [bx, bz] = R[seg + 1], L = Math.hypot(bx - ax, bz - az), off = BANK_FLAT + 0.4 + r() * 1.4;
    const x = ax + (bx - ax) * t - ((bz - az) / L) * side * off, z = az + (bz - az) * t + ((bx - ax) / L) * side * off, y = bankY(x, z) + 0.015, rr = 0.07 + r() * 0.06;
    if (y < WATER_Y + 0.05) continue;
    for (let j = 0; j < 6; j++) {
      const a = (j / 6) * Math.PI * 2, b = ((j + 1) / 6) * Math.PI * 2;
      m.tri([x, y - 0.03, z], [x + Math.cos(a) * rr, y, z + Math.sin(a) * rr], [x + Math.cos(b) * rr, y, z + Math.sin(b) * rr], HOLE, MUD_WET, MUD_WET, 0);
    }
  }
}

/** Low mud shoals out in the shallows, clear of the walk and the trees: a flat hump whose wet rim is just at the water. @returns {[number, number, number][]} where shoots and pencil roots may grow on them */
function shoals(/** @type {ReturnType<typeof createMesher>} */ m, /** @type {{ x: number, z: number }[]} */ trees) {
  const r = stream(0x5a01), out = /** @type {[number, number, number][]} */ ([]), at = /** @type {[number, number][]} */ ([]);
  for (let i = 0; i < 60 && at.length < 9; i++) {
    const x = -60 + r() * 108, z = -26 + r() * 52, rx = 2 + r() * 2.5, rz = 1.4 + r() * 1.8;
    if (treeBlocked(x, z, rx + 1.5) || lineGap(x, z, P.MUD_FLAT.ribbon) < BANK_REACH + rx || trees.some((t) => Math.hypot(t.x - x, t.z - z) < rx + 2.5) || at.some((p) => Math.hypot(p[0] - x, p[1] - z) < 8)) continue;
    at.push([x, z]);
    m.blob([x, WATER_Y - 0.25, z], [rx, 0.4, rz], i + 7, MUD_DRY, MUD_EDGE, 0, { detail: 1, jitter: 0.25, lowest: 0.2 });
    for (let k = 0; k < 4; k++) { const a = r() * 6.28, f = r() * 0.5; out.push([x + Math.cos(a) * rx * f, WATER_Y + 0.08, z + Math.sin(a) * rz * f]); }
  }
  return out;
}

/** Pencil roots: the mangroves' breathing roots poking up out of the mud in clusters. @param {ReturnType<typeof createMesher>} m @param {[number, number, number][]} spots */
function pencils(m, spots) {
  const r = stream(0x9e7);
  for (const [x, y, z] of spots) for (let k = 0; k < 4; k++) {
    const px = x + (r() - 0.5) * 1.2, pz = z + (r() - 0.5) * 1.2, h = 0.12 + r() * 0.22;
    m.tube([[px, y - 0.08, pz], [px, y + h, pz]], (u) => 0.03 * (1 - u * 0.7), 3, MUD_WET, PENCIL, 0);
  }
}

/** The far shore: rings of mangrove tops round the whole world, the further the paler into the haze, open to the east over the sea. */
function farShore() {
  const m = createMesher(), r = stream(0xfa7), haze = rgb(P.LOOK.water);
  const rings = [[82, 62, 6.5, 0x2c3a24, 0.15], [108, 86, 9, 0x4a5a40, 0.45], [134, 112, 12, 0x7a8468, 0.7]];
  rings.forEach(([rx, rz, h, hex, fade], ring) => {
    const c = lerp3(rgb(hex), haze, fade), foot = lerp3(c, rgb(0x1a2016), 0.3), n = 64;
    let prev = /** @type {[number, number, number] | null} */ (null);
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2, open = ring === 0 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.42;
      const top = open ? WATER_Y + 0.3 : h * (0.75 + 0.35 * r() + 0.15 * Math.sin(i * 0.9 + ring));
      const cur = /** @type {[number, number, number]} */ ([Math.cos(a) * rx, top, Math.sin(a) * rz]);
      if (prev) {
        const p0 = /** @type {[number, number, number]} */ ([prev[0], WATER_Y - 0.5, prev[2]]), c0 = /** @type {[number, number, number]} */ ([cur[0], WATER_Y - 0.5, cur[2]]);
        m.tri(p0, c0, cur, foot, foot, c, 0);
        m.tri(p0, cur, prev, foot, c, c, 0);
      }
      prev = cur;
    }
  });
  const mesh = new THREE.Mesh(m.build(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  mesh.name = 'mangroveboardwalk:far-shore';
  mesh.userData.noCast = true;
  return mesh;
}

/** The water, the bank and its shoals, and the far shore into the scene. Returns where shoots should grow (on the bank and the shoals), for the mangroves to draw. */
export function drawWaterAndBank(/** @type {THREE.Scene} */ scene, /** @type {{ x: number, z: number }[]} */ trees) {
  const mud = createMesher();
  bank(mud);
  const onShoals = shoals(mud, trees), r = stream(0x8b1), R = P.MUD_FLAT.ribbon, onBank = /** @type {[number, number, number][]} */ ([]);
  for (let i = 0; i < 40; i++) {
    const k = r(), seg = Math.min(R.length - 2, Math.floor(k * (R.length - 1))), t = k * (R.length - 1) - seg, side = r() < 0.5 ? -1 : 1;
    const [ax, az] = R[seg], [bx, bz] = R[seg + 1], L = Math.hypot(bx - ax, bz - az), off = BANK_FLAT + 0.6 + r() * 2.6;
    const x = ax + (bx - ax) * t - ((bz - az) / L) * side * off, z = az + (bz - az) * t + ((bx - ax) / L) * side * off, y = bankY(x, z);
    if (y > WATER_Y - 0.05 && P.pathGap(x, z) > 1) onBank.push([x, y, z]);
  }
  pencils(mud, [...onBank.filter((_, i) => i % 2 === 0), ...onShoals]);
  const bankMesh = new THREE.Mesh(mud.build(), new THREE.MeshLambertMaterial({ vertexColors: true }));
  bankMesh.name = 'mangroveboardwalk:mud-bank';
  bankMesh.receiveShadow = true;
  bankMesh.userData.noCast = true;
  scene.add(bankMesh, water(), lanternPools(), farShore());
  return [...onBank.filter((_, i) => i % 2 === 1), ...onShoals];
}
