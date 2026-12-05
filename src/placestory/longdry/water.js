// The Long Dry's low water, a LOOK only (spec 5): mud banks drawn over the edges of a water, inside its own footprint, so a
// trickle is left in the middle. The water's mesh and footprint are not touched: where a cat can walk, wade or swim stays the
// same. The host takes the mesh out at walk end. Lazy, with the chapters.
import * as THREE from 'three';
import { litMaterial } from '../../render/materials.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** A straight bank along one edge of a rect water, from..to along that edge; or the rim of a round water, whole or from..to (radians, 0 east, PI/2 south). */
/** @typedef {{ id: string, edge?: 'minX' | 'maxX' | 'minZ' | 'maxZ', from?: number, to?: number, width: number }} Bank */
/** @typedef {{ id: string, kind: string, x?: number, z?: number, r?: number, minX?: number, maxX?: number, minZ?: number, maxZ?: number }} Footprint */

const SHORE = 0.25; // the mud starts this far out on the bank
const LIFT = 0.012; // above the water's surface
const DRY = new THREE.Color(0xb29468);
const WET = new THREE.Color(0x6b5236);
const CRACK = new THREE.Color(0x54402a);
const wobble = (/** @type {number} */ i) => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };

/** @param {StoryHost} host @param {readonly Bank[]} banks */
export function createDryLook(host, banks) {
  const position = /** @type {number[]} */ ([]);
  const colour = /** @type {number[]} */ ([]);
  const push = (/** @type {number[]} */ p, /** @type {THREE.Color} */ c) => { position.push(p[0], p[1], p[2]); colour.push(c.r, c.g, c.b); };
  const tri = (/** @type {number[][]} */ p, /** @type {THREE.Color[]} */ c) => p.forEach((v, i) => push(v, c[i]));
  const waters = /** @type {Footprint[]} */ (/** @type {{ waters?: unknown[] }} */ (/** @type {unknown} */ (host.areaData)).waters ?? []);
  for (const bank of banks) {
    const w = waters.find((q) => q.id === bank.id);
    const mesh = host.scene.getObjectByName(`water:${bank.id}`);
    if (!w || !mesh) continue;
    const y = mesh.position.y + LIFT;
    const ring = w.kind === 'circle';
    const start = ring ? bank.from ?? 0 : 0;
    const sweep = ring ? (bank.to ?? Math.PI * 2) - start : 0;
    const length = ring ? sweep * (w.r ?? 0) : (bank.to ?? 0) - (bank.from ?? 0);
    const n = Math.max(3, Math.ceil(length / 1.2));
    const horizontal = bank.edge === 'minZ' || bank.edge === 'maxZ';
    const inward = bank.edge === 'minX' || bank.edge === 'minZ' ? 1 : -1;
    // a point `t` of the way along, `d` metres in from the water's edge
    const at = (/** @type {number} */ t, /** @type {number} */ d, lift = 0) => {
      if (ring) {
        const a = start + t * sweep, r = (w.r ?? 0) - d;
        return [(w.x ?? 0) + Math.cos(a) * r, y + lift, (w.z ?? 0) + Math.sin(a) * r];
      }
      const along = (bank.from ?? 0) + t * length;
      const across = /** @type {number} */ (w[/** @type {'minX'} */ (bank.edge)]) + inward * d;
      return horizontal ? [along, y + lift, across] : [across, y + lift, along];
    };
    const depth = Array.from({ length: n + 1 }, (_, i) => bank.width * (0.72 + 0.28 * wobble(ring && i === n && bank.from === undefined ? 0 : i + length)));
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n;
      const outer = [at(a, -SHORE), at(b, -SHORE)];
      const mid = [at(a, depth[i] * 0.55), at(b, depth[i + 1] * 0.55)];
      const inner = [at(a, depth[i]), at(b, depth[i + 1])];
      tri([outer[0], outer[1], mid[0]], [DRY, DRY, DRY]);
      tri([outer[1], mid[1], mid[0]], [DRY, DRY, DRY]);
      tri([mid[0], mid[1], inner[0]], [DRY, DRY, WET]);
      tri([mid[1], inner[1], inner[0]], [DRY, WET, WET]);
      // a crack in the dried mud
      const d = depth[i] * (0.15 + 0.3 * wobble(i + 7));
      tri([at(a + 0.2 / n, d, 0.004), at(a + 0.75 / n, d + 0.28, 0.004), at(a + 0.3 / n, d + 0.07, 0.004)], [CRACK, CRACK, CRACK]);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const mud = new THREE.Mesh(geometry, litMaterial(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
  mud.name = 'longdry:mud';
  mud.userData.noCast = true;
  mud.receiveShadow = true;
  host.add(mud);
  return { mesh: mud, show(/** @type {boolean} */ on) { mud.visible = on; } };
}
