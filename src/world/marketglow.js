// =============================================================================
// STRING BULBS AND LIGHT POOLS AT DUSK (Market beauty MKT-2). Part of the Market's story stage (marketlife.js). A dusk walk only:
// small warm bulbs on the bunting's own strings, between the pennants, and a soft pool of light on the cobbles under each stall's
// lantern string and round each cafe table. (The four street lamps have their own pools already: render/dusk.js createLampPools.)
// One additive mesh, one draw, no shadow; painted, not lit. Nothing moves, so reduced motion sees the same. The lite rung has none.
// Where everything goes comes from marketplan.js and one hash (its own salt): no random number of the walk's is drawn.
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './warehouselook.js';
import { withLocalUuids } from './localuuids.js';
import { STALLS, CAFE, POLE_H, fromStall, buntingPoint } from './marketplan.js';

const GSALT = 523;
export const GLOW_LOOK = Object.freeze({
  pool: 0xffb04a, strength: 0.4, segments: 16, lift: 0.04,
  bulbs: Object.freeze([0xffd27a, 0xffbe62, 0xffe6a8]), bulb: 0.075, drop: 0.08, from: 0.06, to: 0.66, // (further along hang the paper lanterns)
});
const PENNANT_EVERY = 0.5; // market.js PENNANT.every: a bulb in every other gap

// the pools: centre, half-axis along (ax, az) and across (bx, bz)
export function glowPools() {
  const out = [];
  for (const s of STALLS) {
    if (s.w <= 0) continue;
    const lz = s.d / 2 + 0.75;
    const c = fromStall(s, 0, lz);
    const a = fromStall(s, s.w / 2 + 0.4, lz);
    const b = fromStall(s, 0, lz + 1.3);
    out.push({ x: c.x, z: c.z, ax: a.x - c.x, az: a.z - c.z, bx: b.x - c.x, bz: b.z - c.z });
  }
  for (const t of CAFE.tables) out.push({ x: t.x, z: t.z, ax: 1.2, az: 0, bx: 0, bz: 1.2 });
  return out;
}

// the bulbs: a little under every other gap between the pennants of every stall's string
export function glowBulbs() {
  const out = [];
  for (const s of STALLS) {
    if (s.w <= 0) continue;
    const pole = { ...fromStall(s, -s.w / 2, -s.d / 2), y: POLE_H };
    const end = buntingPoint(pole, 1);
    const n = Math.floor(Math.hypot(end.x - pole.x, end.z - pole.z) / PENNANT_EVERY);
    for (let i = 1; (i + 0.5) / n <= GLOW_LOOK.to; i += 2) {
      const t = (i + 0.5) / n;
      if (t < GLOW_LOOK.from) continue;
      const p = buntingPoint(pole, t);
      out.push({ x: p.x, y: p.y - GLOW_LOOK.drop, z: p.z });
    }
  }
  return out;
}

// one geometry: each pool a bright centre, a half-way ring and a black rim (additive, so black adds nothing); each bulb an octahedron
function glowGeometry(gy) {
  const pos = [];
  const col = [];
  const index = [];
  const vert = (x, y, z, c) => { pos.push(x, y + gy, z); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
  const S = GLOW_LOOK.segments;
  const bright = new THREE.Color(GLOW_LOOK.pool).multiplyScalar(GLOW_LOOK.strength);
  const mid = bright.clone().multiplyScalar(0.5);
  const black = new THREE.Color(0);
  for (const p of glowPools()) {
    const centre = vert(p.x, GLOW_LOOK.lift, p.z, bright);
    const ring = (k, c) => Array.from({ length: S }, (_, s) => {
      const u = Math.cos((s / S) * Math.PI * 2) * k; const v = Math.sin((s / S) * Math.PI * 2) * k;
      return vert(p.x + p.ax * u + p.bx * v, GLOW_LOOK.lift, p.z + p.az * u + p.bz * v, c);
    });
    const half = ring(0.5, mid);
    const rim = ring(1, black);
    for (let s = 0; s < S; s++) {
      const n = (s + 1) % S;
      index.push(centre, half[n], half[s]);
      index.push(half[s], half[n], rim[n], half[s], rim[n], rim[s]);
    }
  }
  const r = GLOW_LOOK.bulb;
  glowBulbs().forEach((b, i) => {
    const c = new THREE.Color(GLOW_LOOK.bulbs[Math.floor(hash01(i, 1, GSALT) * GLOW_LOOK.bulbs.length)]);
    const top = vert(b.x, b.y + r * 1.3, b.z, c);
    const bottom = vert(b.x, b.y - r * 1.3, b.z, c);
    const side = [[r, 0], [0, r], [-r, 0], [0, -r]].map(([x, z]) => vert(b.x + x, b.y, b.z + z, c));
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      index.push(top, side[n], side[k], bottom, side[k], side[n]);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  return geo;
}

// createDuskGlow(scene, { dusk, tier, ground }) -> { mesh, dispose() } | null
export function createDuskGlow(scene, { dusk = false, tier = /** @type {{ shadows?: boolean, name?: string, rung?: number } | null | undefined} */ (null), ground = /** @type {{ y?: (x: number, z: number) => number } | null | undefined} */ (null) } = {}) {
  const lite = !!tier && (tier.shadows === false || tier.name === 'low' || (tier.rung ?? 0) >= 3);
  if (!scene || !dusk || lite) return null;
  const mesh = withLocalUuids('market-glow', () => {
    // (both sides, in one pass: a pool's winding follows its stall's frame)
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2 });
    return new THREE.Mesh(glowGeometry(ground?.y ? ground.y(0, 0) : 0), mat);
  });
  mesh.name = 'marketDuskGlow';
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true, dressing: true });
  scene.add(mesh);
  return {
    mesh,
    dispose() {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
