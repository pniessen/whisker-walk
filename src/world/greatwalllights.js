// THE GREAT WALL: THE LIGHTS (slice 2). The lamps along the parapets (one InstancedMesh of paper lanterns tinted from cold to warm, and one Points draw of soft halos that add light), the beacons'
// flames (three layers, swaying) and their halos, and the six far towers' glows (a warm window on each cut-out, drawn through the haze). Moved by greatwalllive.js from relayAt's answers.
// The halo is a procedural soft disc (a DataTexture: no canvas). No Math.random, no clock.
import * as THREE from 'three';
import { mark } from './greatwalllifeparts.js';
import * as L from './greatwalllifeplan.js';

export const WARM = 0xffc766, COLD = 0xcfc4a6;
const _c = new THREE.Color(), _d = new THREE.Color(COLD), _w = new THREE.Color(WARM), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

/** A soft round glow, white in the middle and clear at the edge (a texture made in memory, shared by every halo of a walk). */
export function softDisc() {
  const n = 32, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const r = Math.hypot((x + 0.5) / n - 0.5, (y + 0.5) / n - 0.5) * 2, a = Math.max(0, 1 - r), i = (y * n + x) * 4;
    d.set([255, 255, 255, Math.round(255 * a * a)], i);
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** A Points draw of soft additive halos at `at`, each tinted by its own colour (black adds nothing, so an unlit one is invisible). */
function halos(/** @type {THREE.Texture} */ map, /** @type {{ x: number, y: number, z: number }[]} */ at, /** @type {number} */ size, /** @type {string} */ name) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at.flatMap((a) => [a.x, a.y, a.z])), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(at.length * 3), 3));
  const m = new THREE.PointsMaterial({ size, map, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, fog: false });
  const pts = mark(new THREE.Points(g, m), name);
  const color = /** @type {THREE.BufferAttribute} */ (g.attributes.color);
  return { pts, tint(/** @type {number} */ i, /** @type {number} */ k) { color.setXYZ(i, _w.r * k, _w.g * k, _w.b * k); color.needsUpdate = true; } };
}

/** The lamps: lanterns in the parapets' gaps, paper-pale when cold, warm when lit, each with a soft halo. The lite rung draws the north side only (they come first). */
export function createLamps(/** @type {THREE.Scene} */ scene, /** @type {THREE.Texture} */ glow, lite = false) {
  const all = L.lamps();
  const mesh = mark(new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 7, 5), new THREE.MeshBasicMaterial({ color: 0xffffff }), all.length), 'lamps');
  all.forEach((l, i) => { mesh.setMatrixAt(i, _m.makeTranslation(l.x, l.y, l.z)); mesh.setColorAt(i, _d); });
  const count = lite ? all.filter((l) => l.side === 0).length : all.length;
  mesh.count = count;
  mesh.instanceMatrix.needsUpdate = true;
  const halo = halos(glow, all.map((l) => ({ x: l.x, y: l.y + 0.05, z: l.z })), 1.5, 'lamphalo');
  halo.pts.geometry.setDrawRange(0, count);
  scene.add(mesh, halo.pts);
  /** @type {number[]} */ let last = [];
  return {
    mesh, halo: halo.pts,
    set(/** @type {number[]} */ levels) {
      if (levels.length === last.length && levels.every((g, i) => g === last[i])) return;
      last = levels.slice();
      all.forEach((l, i) => { const g = levels[l.col] ?? 0; _c.copy(_d).lerp(_w, g); mesh.setColorAt(i, _c); halo.tint(i, g * 0.85); });
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
}

/** The beacons' flames (an orange layer, an amber one and a yellow core, swaying) and a soft halo each, scaled by how lit each is. */
export function createFlames(/** @type {THREE.Scene} */ scene, /** @type {THREE.Texture} */ glow) {
  const layer = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ hex, /** @type {string} */ name) => mark(new THREE.InstancedMesh(new THREE.ConeGeometry(r, h, 7), new THREE.MeshBasicMaterial({ color: hex }), 3), name);
  const layers = [layer(0.36, 1.25, 0xff7a24, 'flame'), layer(0.26, 1.0, 0xffb23a, 'flame-mid'), layer(0.15, 0.7, 0xffe98a, 'flame-core')];
  const heights = [1.25, 1.0, 0.7];
  const halo = halos(glow, [0, 1, 2].map((i) => { const b = L.beaconAt(i); return { x: b.x, y: b.y + L.FLAME_BASE + 0.7, z: b.z }; }), 4, 'halo');
  scene.add(...layers, halo.pts);
  return {
    outer: layers[0], inner: layers[2], layers, halo: halo.pts,
    /** @param {number} i the tower @param {number} flare 0..1 @param {number} t seconds (flicker) @param {boolean} still */
    set(i, flare, t, still) {
      const b = L.beaconAt(i), f = flare <= 0 ? 0.0001 : flare;
      layers.forEach((m, k) => {
        const wob = still ? 0 : Math.sin(t * (11 + k * 3) + i * 2 + k) * 0.08 + Math.sin(t * 6.1 + i + k * 2) * 0.05;
        const sway = still ? 0 : Math.sin(t * (2.3 + k * 0.4) + i * 1.9) * 0.12;
        _q.setFromEuler(_e.set(sway * 0.6, 0, sway));
        m.setMatrixAt(i, _m.compose(_p.set(b.x + sway * heights[k] * 0.3, b.y + L.FLAME_BASE + heights[k] * f * (1 + wob) * 0.5, b.z), _q, _s.set(f * (1 - wob * 0.4), f * (1 + wob), f * (1 - wob * 0.4))));
        m.instanceMatrix.needsUpdate = true;
      });
      halo.tint(i, flare <= 0 ? 0 : 0.35 + 0.45 * flare);
    },
  };
}

/** The six far towers' glows: a warm window on each flat cut-out, drawn through the haze. Nothing is drawn while a tower is unlit. */
export function createFarGlows(/** @type {THREE.Scene} */ scene) {
  const mesh = mark(new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 2.4), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, side: THREE.DoubleSide }), L.FAR_GLOW.length), 'farglow');
  const place = (/** @type {number} */ i, /** @type {number} */ k) => { const g = L.FAR_GLOW[i]; mesh.setMatrixAt(i, _m.compose(_p.set(g.x, g.y, g.z), _q.identity(), _s.setScalar(k > 0.01 ? 1 : 0.0001))); };
  L.FAR_GLOW.forEach((_, i) => { place(i, 0); mesh.setColorAt(i, _c.setRGB(0, 0, 0)); });
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
  return {
    mesh,
    set(/** @type {number[]} */ levels) {
      levels.forEach((g, i) => { place(i, g); mesh.setColorAt(i, _c.setHex(0xa9b6b9).lerp(_w, g)); });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
}
