// Red Rock Desert: the far skyline. Three rings of mesas and buttes round the place, each ring further, taller and paler (more haze) than the one before, with open sky between the pieces. Every piece
// is its own shape: a talus skirt, a sheer cliff in two beds and a flat caprock (redrockdesertrock.js's mass), a mesa wide and low, a butte narrow and tall, a bench long and flat. No spire, no pinnacle.
// Drawn without fog (the haze is painted into each ring's colours) and casts no shadow. Every number is fixed here; no random number.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import * as R from './redrockdesertrock.js';
import { hash01 } from './hashmath.js';
import { litMaterial } from '../render/materials.js';

const HAZE = 0xc9d3de; // the sky low down, which the far rock fades into
const ROCK = [0x9c4a34, 0xb35e40, 0xc77c58, 0xd8a07c]; // talus, lower cliff, upper cliff, caprock (before haze)
const CENTRE = { x: 0, z: -40 };
/** Each ring: [x radius, z radius, haze 0..1, height scale, pieces, start angle]. */
const RINGS = Object.freeze([[108, 128, 0.36, 1, 11, 0.2], [140, 162, 0.56, 1.35, 10, 0.5], [172, 196, 0.74, 1.7, 9, 0.05]]);
/** The shapes: [width, height, plan stretch along the ring, steps]. */
const SHAPES = Object.freeze({ mesa: [20, 16, 1.9], butte: [8, 20, 1.1], bench: [26, 9, 2.6] });

const _a = new THREE.Color(), _b = new THREE.Color();
const hazed = (/** @type {number} */ hex, /** @type {number} */ k) => _a.setHex(hex).lerp(_b.setHex(HAZE), k).getHex();

/** The pieces, ring by ring: { x, z, w, h, yaw, ring, kind, salt }. Gaps come from skipped slots and uneven spacing. */
export function skylinePieces() {
  /** @type {{ x: number, z: number, w: number, h: number, stretch: number, yaw: number, ring: number, kind: string, salt: number }[]} */
  const out = [];
  RINGS.forEach(([rx, rz, , hs, count, a0], ring) => {
    for (let i = 0; i < count; i++) {
      const salt = 40 + ring * 20 + i, r = hash01(salt, 3, 7);
      if (r < 0.12) continue; // a slot left open: sky to the horizon
      const a = a0 + ((i + (hash01(salt, 5, 7) - 0.5) * 0.5) / count) * Math.PI * 2;
      const kind = r < 0.3 ? 'butte' : r < 0.5 ? 'bench' : 'mesa';
      const [w, h, stretch] = SHAPES[kind];
      const size = 0.75 + hash01(salt, 9, 7) * 0.55;
      out.push({ x: CENTRE.x + Math.cos(a) * rx, z: CENTRE.z + Math.sin(a) * rz, w: w * size, h: h * hs * (0.8 + hash01(salt, 11, 7) * 0.45), stretch, yaw: a + Math.PI / 2, ring, kind, salt });
    }
  });
  return out;
}

/** Draws the skyline into the kit's 'far' bucket, with its own no-fog material. */
export function drawSkyline(/** @type {K.Kit} */ kit) {
  const far = litMaterial(0xffffff, { vertexColors: true, roughness: 1 });
  far.fog = false;
  for (const p of skylinePieces()) {
    const k = RINGS[p.ring][2], c = ROCK.map((h) => hazed(h, k + (hash01(p.salt, 13, 7) - 0.5) * 0.08));
    const top = p.kind === 'butte' ? 0.62 : 0.78; // a butte narrows more to its cap
    /** @type {R.Step[]} */
    const steps = [[0, 1.25, c[0]], [0.28, 0.86, c[1]], [0.86, top + 0.03, c[2]], [1, top, c[3]]];
    kit.put('far', far, R.mass(p.x, -1, p.z, p.w / 2, p.h + 1, steps, hazed(ROCK[3], k - 0.06), { n: 7, salt: p.salt, ax: p.stretch, az: 1, lump: 0.12, yaw: p.yaw }), { noCast: true });
  }
}
