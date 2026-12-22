// SUNSET SAVANNA beauty pass "big plants" (round 2): the acacias. The place drew each as a thin stick with two stubs and one flat plate floating above them. Here every near acacia is one tree:
// a leaning trunk with a flared foot sunk in the ground, two or three forks that grow out of its top and carry on into the crown, and a wide, flat, slightly domed crown of leaf pads
// (each pad a shallow dome with a scalloped rim, lit green on top and shaded underneath) with sky showing between them. The outline stays main's flat umbrella against the sunset.
// The nature kit has no acacia (its crowns are broadleaf, poplar, conifer, willow), so the shape is written here with the same ideas (painted vertex colours, merged into the world's own two kit buckets,
// so no new draw call, no light, no collider: the plan's trunk circle is still the tree's). Pure and seeded (hash01 of the tree's place), no random number from the platform and no clock; the trees do not move.
// Tiers: HIGH draws the full tree, LOW a lighter one on every tree (about half the triangles, so none stands bare), LITE keeps main's old acacia (savannakit.js).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './savannaplan.js';

/** @typedef {import('./savannakit.js').Kit} Kit */
/** @typedef {import('./savannakit.js').Mats} Mats */
/** @typedef {[number, number, number]} V3 */

/** One painted mesh in the making: triangles with a colour per corner, wound so each faces away from its own `ref` point (so no tree can be seen from inside). */
function soup() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  return {
    tri(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {THREE.Color[]} */ k, /** @type {V3} */ ref) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const out = nx * ((a[0] + b[0] + c[0]) / 3 - ref[0]) + ny * ((a[1] + b[1] + c[1]) / 3 - ref[1]) + nz * ((a[2] + b[2] + c[2]) / 3 - ref[2]);
      const [p, q, r, kp, kq, kr] = out >= 0 ? [a, b, c, k[0], k[1], k[2]] : [a, c, b, k[0], k[2], k[1]];
      pos.push(...p, ...q, ...r);
      col.push(kp.r, kp.g, kp.b, kq.r, kq.g, kq.b, kr.r, kr.g, kr.b);
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g.computeVertexNormals();
      return g;
    },
    get count() { return pos.length / 9; },
  };
}

/** A tapered limb along `path` (points), radii per point, `sides` round; a round tube, never a stack of cones. Its far end is buried in whatever it joins, so it has no cap. */
function limb(/** @type {ReturnType<typeof soup>} */ out, /** @type {V3[]} */ path, /** @type {number[]} */ radii, /** @type {number} */ sides, /** @type {THREE.Color[]} */ tones, spin = 0) {
  /** @type {V3[][]} */ const rings = [];
  /** @type {V3[]} */ const axis = [];
  path.forEach((p, i) => {
    const q = path[Math.min(path.length - 1, i + 1)], o = path[Math.max(0, i - 1)];
    const d = new THREE.Vector3(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize();
    const u = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
    const v = new THREE.Vector3().crossVectors(d, u);
    axis.push(p);
    rings.push(Array.from({ length: sides }, (_, j) => {
      const a = spin + (j / sides) * Math.PI * 2, k = 1 + 0.06 * Math.sin(j * 2.3 + i * 1.7); // a little bark unevenness
      return /** @type {V3} */ ([p[0] + (u.x * Math.cos(a) + v.x * Math.sin(a)) * radii[i] * k, p[1] + (u.y * Math.cos(a) + v.y * Math.sin(a)) * radii[i] * k, p[2] + (u.z * Math.cos(a) + v.z * Math.sin(a)) * radii[i] * k]);
    }));
  });
  for (let i = 0; i + 1 < rings.length; i++) {
    for (let j = 0; j < sides; j++) {
      const j2 = (j + 1) % sides, ref = axis[i];
      const k = tones[Math.min(i, tones.length - 1)], k2 = tones[Math.min(i + 1, tones.length - 1)];
      out.tri(rings[i][j], rings[i][j2], rings[i + 1][j], [k, k, k2], ref);
      out.tri(rings[i][j2], rings[i + 1][j2], rings[i + 1][j], [k, k2, k2], ref);
    }
  }
}

/** One leaf pad: a shallow dome (top fan, then the scalloped rim) with a shaded underside hanging a little lower in the middle. `n` points round the rim. */
function pad(/** @type {ReturnType<typeof soup>} */ out, /** @type {V3} */ c, /** @type {number} */ R, /** @type {number} */ h, /** @type {number} */ n, /** @type {number} */ salt, /** @type {THREE.Color} */ tone) {
  const lit = tone.clone().offsetHSL(0.01, 0.02, 0.07), rim = tone, under = tone.clone().multiplyScalar(0.5).offsetHSL(0, 0, -0.01), mid = tone.clone().multiplyScalar(0.72);
  const top = /** @type {V3} */ ([c[0], c[1] + h, c[2]]), low = /** @type {V3} */ ([c[0], c[1] - h * (0.45 + 0.25 * hash01(c[0], c[2], salt + 1)), c[2]]);
  /** @type {V3[]} */ const inner = [], edge = [];
  const turn = hash01(c[0], c[2], salt) * 6.283;
  for (let j = 0; j < n; j++) {
    const a = turn + (j / n) * Math.PI * 2, rr = R * (0.78 + 0.42 * hash01(c[0] + j, c[2], salt + 2)), wob = (hash01(c[0], c[2] + j, salt + 3) - 0.5) * h * 0.5;
    inner.push(/** @type {V3} */ ([c[0] + Math.cos(a) * rr * 0.55, c[1] + h * 0.72 + wob * 0.4, c[2] + Math.sin(a) * rr * 0.55]));
    edge.push(/** @type {V3} */ ([c[0] + Math.cos(a) * rr, c[1] + wob, c[2] + Math.sin(a) * rr]));
  }
  for (let j = 0; j < n; j++) {
    const j2 = (j + 1) % n;
    out.tri(top, inner[j], inner[j2], [lit, mid, mid], c);
    out.tri(inner[j], edge[j], inner[j2], [mid, rim, mid], c);
    out.tri(inner[j2], edge[j], edge[j2], [mid, rim, rim], c);
    out.tri(low, edge[j], edge[j2], [under, under, under], c);
  }
}

const POLY = /** @type {Record<string, { sides: number, padN: number, trunk: number, arm: number }>} */ ({ high: { sides: 7, padN: 8, trunk: 4, arm: 3 }, low: { sides: 5, padN: 6, trunk: 3, arm: 2 } });

/** The tree's own parts, pure: where each limb and pad stands, for a tree at (x, z) of size `s`. `low` is the lighter tree. Distances are metres from the trunk's foot. */
export function acaciaPlan(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, low = false) {
  const lean = (hash01(x, z, 5) - 0.5) * 0.34, face = hash01(x, z, 6) * 6.283, young = s < 0.98;
  const dx = Math.cos(face) * Math.sin(lean) * 2.2 * s, dz = Math.sin(face) * Math.sin(lean) * 2.2 * s;
  const fork = /** @type {V3} */ ([dx, 2.35 * s, dz]);
  const armCount = young ? 2 : hash01(x, z, 12) > 0.35 ? 3 : 2;
  const lift = 3.0 * s, spread = (1.15 + 0.3 * hash01(x, z, 13)) * s;
  const arms = Array.from({ length: armCount }, (_, k) => {
    const a = face + 0.6 + (k / armCount) * Math.PI * 2 + (hash01(x, z, 20 + k) - 0.5) * 0.7, d = spread * (0.85 + 0.3 * hash01(x, z, 30 + k));
    const tip = /** @type {V3} */ ([fork[0] + Math.cos(a) * d, lift + (hash01(x, z, 40 + k) - 0.5) * 0.35 * s, fork[2] + Math.sin(a) * d]);
    return { a, tip };
  });
  // pads: one over the fork, one on each arm's tip, and (the full tree) a smaller one beyond each arm and one lifted between, so the crown has steps and sky between its pads
  const pads = /** @type {{ c: V3, R: number, h: number, salt: number, tone: number }[]} */ ([]);
  pads.push({ c: [fork[0] + (hash01(x, z, 50) - 0.5) * 0.5 * s, lift + 0.42 * s, fork[2] + (hash01(x, z, 51) - 0.5) * 0.5 * s], R: 1.55 * s, h: 0.5 * s, salt: 60, tone: 0 });
  arms.forEach((m, k) => {
    pads.push({ c: [m.tip[0], m.tip[1] + 0.18 * s, m.tip[2]], R: (1.6 + 0.3 * hash01(x, z, 70 + k)) * s, h: 0.5 * s, salt: 80 + k, tone: 1 + (k % 2) });
    if (!low || k === 0) {
      const o = spread * 0.95;
      pads.push({ c: [m.tip[0] + Math.cos(m.a + 0.5) * o, m.tip[1] - 0.12 * s, m.tip[2] + Math.sin(m.a + 0.5) * o], R: 1.25 * s, h: 0.4 * s, salt: 90 + k, tone: 2 - (k % 2) });
    }
  });
  if (!low) pads.push({ c: [fork[0] + Math.cos(face + 3) * 0.9 * s, lift + 0.55 * s, fork[2] + Math.sin(face + 3) * 1.1 * s], R: 1.2 * s, h: 0.4 * s, salt: 99, tone: 1 });
  return { fork, arms, pads, lean, face };
}

/** Draws the full (or lighter) acacia into the kit's two buckets. Returns its triangle count. */
export function drawAcacia(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, low = false) {
  const q = POLY[low ? 'low' : 'high'], plan = acaciaPlan(x, z, s, low), hue = hash01(x, z, 9) * 2 - 1;
  const bark = new THREE.Color(P.LOOK.bark), barkLight = bark.clone().offsetHSL(0, -0.05, 0.07), barkFoot = bark.clone().multiplyScalar(0.8);
  /** @type {THREE.Color[]} */ const greens = [new THREE.Color(P.LOOK.leaf), new THREE.Color(P.LOOK.leafLight).multiplyScalar(0.9), new THREE.Color(P.LOOK.leaf).offsetHSL(0.02, 0.05, 0.05)];
  for (const g of greens) g.offsetHSL(hue * 0.012, 0, hue * 0.04);
  const wood = soup(), leaves = soup();
  // the trunk: a flared foot sunk below the ground, bending toward the fork
  const f = plan.fork, n = q.trunk, path = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, bend = t * t;
    return /** @type {V3} */ ([f[0] * bend, -0.25 * s + (f[1] + 0.25 * s) * t, f[2] * bend]);
  });
  const radii = path.map((_, i) => (i === 0 ? 0.36 : i === 1 ? 0.27 : 0.23 - 0.03 * (i / n)) * s);
  limb(wood, path, radii, q.sides, [barkFoot, bark, bark, barkLight, barkLight]);
  // the forks: each starts inside the trunk's top, climbs and spreads, and carries on into the pad on its tip
  plan.arms.forEach((m, k) => {
    const mid = /** @type {V3} */ ([f[0] + (m.tip[0] - f[0]) * 0.45, f[1] + (m.tip[1] - f[1]) * 0.7, f[2] + (m.tip[2] - f[2]) * 0.45]);
    const start = /** @type {V3} */ ([f[0], f[1] - 0.18 * s, f[2]]);
    limb(wood, [start, mid, m.tip], [0.17 * s, 0.12 * s, 0.07 * s], q.arm + 2, [barkLight, bark, bark], k);
  });
  // a twig from each fork to the outer pad it carries (pads 2, 4, 6 ... are those)
  plan.pads.forEach((p, i) => {
    if (p.salt >= 90 && p.salt < 99) {
      const arm = plan.arms[p.salt - 90], mid = /** @type {V3} */ ([(arm.tip[0] + p.c[0]) / 2, arm.tip[1] + 0.12 * s, (arm.tip[2] + p.c[2]) / 2]);
      limb(wood, [arm.tip, mid, p.c], [0.06 * s, 0.045 * s, 0.03 * s], 4, [bark, barkLight, barkLight], i);
    }
    pad(leaves, p.c, p.R, p.h, q.padN, p.salt, greens[p.tone]);
  });
  // placed: rotate nothing (the plan's angles are already seeded), move to the tree's foot
  for (const [bucket, part] of /** @type {[string, ReturnType<typeof soup>][]} */ ([['bark', wood], ['leaf', leaves]])) {
    const g = part.geometry();
    g.translate(x, 0, z);
    kit.put(bucket, M.paint, g);
  }
  return wood.count + leaves.count;
}

/** The acacias for a tier: 'lite' keeps main's old drawing (the caller's `old`), 'low' draws the lighter tree on every one, anything else the full tree. Returns the triangles the new trees draw. */
export function drawAcacias(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {string} */ tier, /** @type {(a: { x: number, z: number, s: number }) => void} */ old) {
  let tris = 0;
  for (const a of P.ACACIAS) {
    if (tier === 'lite') old(a); else tris += drawAcacia(kit, M, a.x, a.z, a.s, tier === 'low');
  }
  return tris;
}
