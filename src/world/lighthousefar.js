// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS "FAR VIEW" (2026-12-22). Lazy stage (made with the vistas, see lighthousestagestory.js).
// The wide landscape behind the sea: four soft ridges in the haze (each paler than the one before and fading to the horizon colour at its foot,
// so no slab, no hard end), and a few high cloud banks that drift very slowly. Two draw calls, about 1,300 triangles, no collider, no light, nothing
// she can stand on. Every number is a hash of its index (seeded, no random draw), the clouds move by the clock, reduced motion holds one still frame.
// LOW draws about half (two ridges, half the clouds); LITE draws none.
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './builder.js';

/** the world's centre the ridges ring, and where they stand (radius, tone toward the haze, peak height) */
export const FAR_CENTRE = Object.freeze({ x: -5, z: 0 });
export const FAR_LAYERS = Object.freeze([
  Object.freeze({ r: 112, haze: 0.12, peak: 11, tone: 0x4c4878 }),
  Object.freeze({ r: 132, haze: 0.3, peak: 14, tone: 0x625a90 }),
  Object.freeze({ r: 152, haze: 0.48, peak: 17, tone: 0x7a6a9e }),
  Object.freeze({ r: 172, haze: 0.64, peak: 19, tone: 0x9680aa }),
]);
export const FAR_CAPS = Object.freeze({ tris: 2500, draws: 2, clouds: 14, samples: 64 });

/** @param {{ name?: string, bare?: boolean, rung?: number, shadows?: boolean } | null | undefined} tier @returns {'high' | 'low' | 'lite'} */
export function farLevel(tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** @param {number} u */ const sstep = (u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const col = new THREE.Color();
/** @param {number} a @param {number} b @param {number} k @param {number[]} out */
function mix(a, b, k, out) { col.setHex(a).lerp(new THREE.Color(b), k); out[0] = col.r; out[1] = col.g; out[2] = col.b; }

/** ridge arcs per layer: [centre angle, half width, strength], seeded so the same seed always gives the same coast
 * @param {number} li */
export function ridgeArcs(li) {
  const arcs = [];
  const n = 3 + (li & 1);
  for (let i = 0; i < n; i++) {
    const c = (i + 0.2 + 0.6 * hash01(li, i, 9001)) / n * Math.PI * 2;
    arcs.push([c, 0.34 + 0.3 * hash01(li, i, 9002), 0.55 + 0.45 * hash01(li, i, 9003)]);
  }
  return arcs;
}

/** the height of one layer's skyline at angle a: soft rolling lobes that ease to nothing at both ends, lower in the north where the tower stands
 * @param {number} li @param {number} a */
export function ridgeHeight(li, a) {
  const L = FAR_LAYERS[li]; let h = 0;
  for (const [c, w, s] of ridgeArcs(li)) {
    let d = Math.abs(a - c) % (Math.PI * 2); if (d > Math.PI) d = Math.PI * 2 - d;
    const k = sstep(1 - d / w);
    h = Math.max(h, k * k * s * (0.7 + 0.3 * Math.sin(a * 5 + li * 2.1 + hash01(li, 5, 9004) * 6)));
  }
  const north = Math.max(0, -Math.sin(a)); // a = atan2(z, x): north is -z
  return h * L.peak * (1 - 0.55 * north);
}

/** @param {number} layers @param {number} fogHex the colour the foot fades to */
export function ridgeGeometry(layers, fogHex) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const colr = [];
  const topC = [0, 0, 0]; const midC = [0, 0, 0]; const S = FAR_CAPS.samples;
  for (let li = 0; li < layers; li++) {
    const L = FAR_LAYERS[li];
    mix(L.tone, fogHex, L.haze, topC); mix(L.tone, fogHex, Math.min(0.97, L.haze + 0.22), midC);
    const fc = new THREE.Color(fogHex); const foot = [fc.r, fc.g, fc.b];
    /** @type {number[][]} */ const rows = [];
    for (let i = 0; i <= S; i++) {
      const a = (i / S) * Math.PI * 2; const h = ridgeHeight(li, a);
      const x = FAR_CENTRE.x + Math.cos(a) * L.r; const z = FAR_CENTRE.z + Math.sin(a) * L.r;
      rows.push([x, z, h]);
    }
    for (let i = 0; i < S; i++) {
      const A = rows[i]; const B = rows[i + 1];
      const hA = A[2]; const hB = B[2];
      /** @param {number[]} p @param {number} y @param {number[]} c */
      const v = (p, y, c) => { pos.push(p[0], y, p[1]); colr.push(c[0], c[1], c[2]); };
      const yMid = (/** @type {number} */ h) => h * 0.5 - 0.4;
      // top band then foot band, two quads = four triangles per sample
      v(A, hA, topC); v(A, yMid(hA), midC); v(B, hB, topC);
      v(B, hB, topC); v(A, yMid(hA), midC); v(B, yMid(hB), midC);
      v(A, yMid(hA), midC); v(A, -2.5, foot); v(B, yMid(hB), midC);
      v(B, yMid(hB), midC); v(A, -2.5, foot); v(B, -2.5, foot);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
  return g;
}

/** cloud banks: low flat discs (a fan, soft alpha to the rim) high over the horizon
 * @param {number} n @param {number} warmHex */
export function cloudGeometry(n, warmHex) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const colr = []; const SEG = 12;
  const c = new THREE.Color(warmHex);
  for (let i = 0; i < n; i++) {
    const a = (i + 0.3 * hash01(i, 1, 9100)) / n * Math.PI * 2;
    const r = 120 + 50 * hash01(i, 2, 9100);
    const cx = FAR_CENTRE.x + Math.cos(a) * r; const cz = FAR_CENTRE.z + Math.sin(a) * r;
    const cy = 22 + 22 * hash01(i, 3, 9100);
    const rx = 34 + 30 * hash01(i, 4, 9100); const rz = 10 + 8 * hash01(i, 5, 9100);
    const rot = a + Math.PI / 2 + (hash01(i, 6, 9100) - 0.5) * 0.5;
    const tint = 0.85 + 0.15 * hash01(i, 7, 9100);
    for (let s = 0; s < SEG; s++) {
      const rim = (/** @type {number} */ k) => {
        const t = (k / SEG) * Math.PI * 2; const px = Math.cos(t) * rx; const pz = Math.sin(t) * rz;
        pos.push(cx + px * Math.cos(rot) - pz * Math.sin(rot), cy, cz + px * Math.sin(rot) + pz * Math.cos(rot));
        colr.push(c.r * tint, c.g * tint, c.b * tint, 0);
      };
      pos.push(cx, cy, cz); colr.push(c.r * tint, c.g * tint, c.b * tint, 0.8);
      rim(s); rim(s + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 4));
  return g;
}

/** build the far view into `scene`. Returns null for LITE.
 * @param {{ scene: THREE.Scene, tier?: { name?: string, bare?: boolean, rung?: number, shadows?: boolean } | null, reducedMotion?: boolean }} o */
export function createLighthouseFar({ scene, tier = null, reducedMotion = false }) {
  const level = farLevel(tier);
  if (level === 'lite' || !scene) return null;
  const fogHex = scene.fog && 'color' in scene.fog ? /** @type {THREE.Color} */ (scene.fog.color).getHex() : 0xf0b878;
  const layers = level === 'low' ? 2 : FAR_LAYERS.length;
  const nCloud = level === 'low' ? FAR_CAPS.clouds >> 1 : FAR_CAPS.clouds;
  const ridgeGeo = ridgeGeometry(layers, fogHex);
  const ridge = new THREE.Mesh(ridgeGeo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
  const cloudGeo = cloudGeometry(nCloud, 0xffd9c8);
  const cloud = new THREE.Mesh(cloudGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false, depthWrite: false, side: THREE.DoubleSide }));
  const group = new THREE.Group(); group.name = 'lighthouse-far';
  for (const m of [ridge, cloud]) { m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; m.userData.noMerge = true; m.userData.noCast = true; group.add(m); }
  ridge.renderOrder = -2; cloud.renderOrder = -1;
  cloud.position.set(FAR_CENTRE.x, 0, FAR_CENTRE.z);
  cloudGeo.translate(-FAR_CENTRE.x, 0, -FAR_CENTRE.z);
  scene.add(group);
  const tris = (ridgeGeo.attributes.position.count + cloudGeo.attributes.position.count) / 3;
  let disposed = false;
  return {
    group, level, tris, draws: 2,
    /** the clouds turn a very little about the world's centre by the clock; reduced motion holds t = 0 @param {number} t */
    update(t) { cloud.rotation.y = reducedMotion ? 0 : -t * 0.0035; },
    dispose() {
      if (disposed) return; disposed = true;
      scene.remove(group);
      for (const m of [ridge, cloud]) { m.geometry.dispose(); m.material.dispose(); }
    },
  };
}

/** @typedef {{ update: Function, dispose: Function }} FarHost */
/** wrap a vistas factory so the far view is made, driven and removed with it (lighthousestagestory.js)
 * @template {FarHost} V @param {(o: { scene?: THREE.Scene, tier?: { name?: string } | null, reducedMotion?: boolean }) => V} createVistas */
export function withFar(createVistas) {
  return (/** @type {{ scene?: THREE.Scene, tier?: { name?: string } | null, reducedMotion?: boolean }} */ o) => {
    const v = createVistas(o);
    const far = o?.scene ? createLighthouseFar({ scene: o.scene, tier: o.tier ?? null, reducedMotion: !!o.reducedMotion }) : null;
    if (!far) return v;
    const update = v.update; const dispose = v.dispose;
    return Object.assign(v, {
      far,
      update: (/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown[]} */ ...rest) => { far.update(t); return update.call(v, dt, t, ...rest); },
      dispose: () => { far.dispose(); return dispose.call(v); },
    });
  };
}
