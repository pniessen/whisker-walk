// Aurora Ice Bay: the ice cave's icicles drip. Three or four of the seven tips each swell a bright drop, let it fall and make a small soft splash, one at a time. One merged mesh,
// no light, no collider, no random number (hash01 only), no clock (the frame's dt). Nothing cracks and no icicle falls. Reduced motion holds one fixed frame; LOW has half; LITE none.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './auroraplan.js';

/** The seven icicles over the cave mouth: where each hangs, how long, and where its tip is. The cave's drawing (aurorastageb.js) and the drips both use this. */
export function icicleSpecs() {
  const C = P.CAVE;
  return Array.from({ length: 7 }, (_, i) => {
    const x = C.x - 1.8 + i * 0.6, len = 0.5 + hash01(i, 3, 9) * 0.6, top = 0.4 + Math.sqrt(1 - ((x - C.x) / C.r) ** 2) * C.r * 0.95 - 0.7;
    return { x, z: C.z + 0.8, len, top, tip: top - len };
  });
}

/** Which icicles drip, in the order they take their turn. */
export const DRIP_ORDER = Object.freeze([1, 4, 2, 5]);
export const SLOT = 1.7; // seconds each drip has to itself (grow, fall, splash); the next begins when it ends
const GROW = 0.75, SPLASH = 0.38, G = 9.8, FLOOR = 0.03;
const DROP = Object.freeze({ r: 0.1, h: 0.4 }); // a teardrop a child can see from the path
const FLECK = 0.07;

/** How many drips and flecks a tier gets: full, LOW (about half) or none (LITE / bare). */
export function dripBudget(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  const rung = tier?.rung ?? 0;
  if (tier?.bare || rung >= 7) return { drips: 0, flecks: 0 };
  if (tier?.name === 'low' || tier?.shadows === false || rung >= 3) return { drips: 2, flecks: 2 };
  return { drips: DRIP_ORDER.length, flecks: 3 };
}

/** One drip's state at `u` seconds into its own slot: { size 0..1 of the bead on the tip, fall: metres fallen (or -1), splash: 0..1 (or -1) }. */
export function dripAt(/** @type {number} */ u, /** @type {number} */ drop) {
  const fall = Math.sqrt((2 * Math.max(0.1, drop)) / G);
  if (u < GROW) return { size: 0.25 + 0.75 * (u / GROW) ** 1.5, fall: -1, splash: -1 };
  if (u < GROW + fall) return { size: 0, fall: 0.5 * G * (u - GROW) ** 2, splash: -1 };
  if (u < GROW + fall + SPLASH) return { size: 0, fall: -1, splash: (u - GROW - fall) / SPLASH };
  return { size: 0, fall: -1, splash: -1 };
}

// a teardrop: point up (where it hangs from the tip), round at the bottom. Local vertices, y from +h/2 to -h/2.
const RING = 4;
/** @param {number} r @param {number} h */
function dropTris(r, h) {
  const apex = [0, h * 0.5, 0], base = [0, -h * 0.5, 0];
  const ring = (/** @type {number} */ rad, /** @type {number} */ y, /** @type {number} */ k) => [Math.cos(((k + 0.5) / RING) * Math.PI * 2) * rad, y, Math.sin(((k + 0.5) / RING) * Math.PI * 2) * rad];
  /** @type {number[][]} */ const out = [];
  for (let k = 0; k < RING; k++) {
    const k2 = (k + 1) % RING, a = ring(r, -h * 0.1, k), b = ring(r, -h * 0.1, k2), c = ring(r * 0.62, -h * 0.36, k), d = ring(r * 0.62, -h * 0.36, k2);
    out.push(apex, b, a, a, b, d, a, d, c, c, d, base);
  }
  return out;
}
const DROP_TRIS = dropTris(DROP.r, DROP.h); // RING * 4 triangles
const DROP_VERTS = DROP_TRIS.length;
const FLECK_TRIS = (() => { const s = FLECK, v = [[s, s, s], [-s, -s, s], [-s, s, -s], [s, -s, -s]]; return [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]].flat().map((i) => v[i]); })();

/** The drips, as an area-life piece: { update(dt), dispose(), mesh } or null when the tier gets none. */
export function createDrips(/** @type {{ scene: THREE.Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null }} */ ctx) {
  const budget = dripBudget(ctx.tier);
  if (!budget.drips) return null;
  const ic = icicleSpecs();
  const slots = DRIP_ORDER.slice(0, budget.drips).map((i) => ic[i]);
  const perSlot = DROP_VERTS + budget.flecks * FLECK_TRIS.length;
  const pos = new Float32Array(slots.length * perSlot * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.MeshBasicMaterial({ color: 0xb4f6ff, side: THREE.DoubleSide, fog: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'aurorab:drips';
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  mesh.castShadow = false;
  ctx.scene.add(mesh);

  const put = (/** @type {number} */ at, /** @type {number[][]} */ tris, /** @type {number} */ s, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ sy = s) => {
    for (let n = 0; n < tris.length; n++) { pos[at + n * 3] = x + tris[n][0] * s; pos[at + n * 3 + 1] = y + tris[n][1] * sy; pos[at + n * 3 + 2] = z + tris[n][2] * s; }
  };
  /** Write every drip, each `uOf(k)` seconds into its own slot. */
  const draw = (/** @type {(k: number) => number} */ uOf) => {
    slots.forEach((ic1, k) => {
      const u = uOf(k), d = dripAt(u, ic1.tip - FLOOR - DROP.h * 0.5);
      let at = k * perSlot * 3;
      if (d.size > 0) put(at, DROP_TRIS, d.size, ic1.x, ic1.tip - d.size * DROP.h * 0.5 + 0.02, ic1.z);
      else if (d.fall >= 0) put(at, DROP_TRIS, 1, ic1.x, ic1.tip - DROP.h * 0.5 - d.fall, ic1.z, 1.4);
      else pos.fill(0, at, at + DROP_VERTS * 3);
      at += DROP_VERTS * 3;
      for (let f = 0; f < budget.flecks; f++, at += FLECK_TRIS.length * 3) {
        if (d.splash < 0) { pos.fill(0, at, at + FLECK_TRIS.length * 3); continue; }
        const a = hash01(k, f, 61) * 1.2 + (f / budget.flecks) * Math.PI * 2, t = d.splash * SPLASH, reach = 0.34 + 0.14 * hash01(k, f, 62);
        const up = 1.3 * t - 0.5 * G * t * t * 0.55;
        put(at, FLECK_TRIS, 1 - d.splash * 0.5, ic1.x + Math.cos(a) * reach * d.splash, FLOOR + 0.03 + Math.max(0, up), ic1.z + Math.sin(a) * reach * d.splash);
      }
    });
    geo.attributes.position.needsUpdate = true;
  };

  // reduced motion: one fixed pleasant frame: a bead swelling on one tip, a drop in the air under another, a splash under a third
  let clock = 0;
  const cycle = SLOT * slots.length;
  const running = (/** @type {number} */ k) => (((clock - k * SLOT) % cycle) + cycle) % cycle;
  const fallOf = (/** @type {number} */ k) => Math.sqrt((2 * (slots[k].tip - FLOOR - DROP.h * 0.5)) / G);
  const FROZEN = [0.62, GROW + 0.12, GROW + fallOf(Math.min(2, slots.length - 1)) + 0.1, 0.3];
  draw(ctx.reducedMotion ? (k) => FROZEN[k] ?? 0.3 : running);
  return {
    mesh,
    update(/** @type {number} */ dt) {
      if (ctx.reducedMotion || !(dt > 0)) return;
      clock += Math.min(dt, 0.1);
      draw(running);
    },
    dispose() { ctx.scene.remove(mesh); geo.dispose(); mat.dispose(); },
  };
}
