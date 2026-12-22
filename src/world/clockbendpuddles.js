// CLOCKBEND beauty pass: shallow drizzle puddles lie on the embankment and riverside paths. Only drawn: flat, still, one merged non-casting mesh of vertex colours (a pale sky-coloured
// middle inside a slightly darker wet ring). No collider, no light, no words, no random draw (hash01 only); the area's `puddles` list stays empty, so nothing splashes. LOW draws about half, LITE none.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';

const SIDES = 18; // rim points of one puddle: 18 middle triangles + 36 ring triangles = 54
export const TRIS_PER_PUDDLE = SIDES * 3;
const Y = 0.045; // a hand over the paths (the trail is at 0.01, the paving at 0.02 to 0.03)
const SKY = 0xb2c0c7, WET = 0x7c888d;

/** Where the puddles lie: [x, z, long radius, short radius, turn]. Each stays inside its path's width, off the bridge decks, lamps, bus boxes, steps and benches (a test checks it). */
export const PUDDLES = Object.freeze([
  [-31, 12.6, 0.95, 0.5, 0.3], [-9, 11.5, 0.8, 0.45, 2.6], [14.5, 12.4, 1.0, 0.5, 0.4], [33, 11.7, 0.85, 0.5, 0.2], // the embankment
  [26.2, 11.9, 0.7, 0.42, 0.9], // (the east crossing's foot, by the embankment)
  [-31, -14.3, 0.85, 0.4, 0.1], [-8, -14.1, 0.85, 0.4, 0.15], [18, -14.1, 0.8, 0.4, 0.2], [30, -13.6, 0.75, 0.4, 2.9], // the north riverside path
  [3.4, -18.5, 0.6, 0.38, 1.5], // the lawn path
].map((p) => Object.freeze(p)));

/** How many puddles a tier draws: all, about half on LOW, none on LITE. */
export function puddleCount(/** @type {{ name?: string, bare?: boolean, rung?: number, shadows?: boolean } | null | undefined} */ tier, total = PUDDLES.length) {
  const rung = tier?.rung ?? 0;
  if (tier?.bare || rung >= 7 || tier?.name === 'lite') return 0;
  return tier?.name === 'low' || tier?.shadows === false || rung >= 3 ? Math.floor(total / 2) : total;
}

/** The merged geometry of the first `count` puddles: an irregular rim (hash01 only), a pale middle and a darker ring. */
export function puddleGeometry(count = PUDDLES.length) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const sky = new THREE.Color(SKY), wet = new THREE.Color(WET);
  const tri = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {THREE.Color[]} */ k) => { [a, c, b].forEach((p, i) => { i = [0, 2, 1][i]; pos.push(p[0], Y, p[1]); col.push(k[i].r, k[i].g, k[i].b); }); };
  for (let n = 0; n < Math.min(count, PUDDLES.length); n++) {
    const [cx, cz, rl, rs, turn] = PUDDLES[n];
    const rim = (/** @type {number} */ i, /** @type {number} */ k) => {
      const a = (i / SIDES) * Math.PI * 2, w = 1 + (hash01(n, i % SIDES, 611) - 0.5) * 0.4; // a lumpy edge
      const x = Math.cos(a) * rl * w * k, z = Math.sin(a) * rs * w * k;
      return [cx + x * Math.cos(turn) - z * Math.sin(turn), cz + x * Math.sin(turn) + z * Math.cos(turn)];
    };
    for (let i = 0; i < SIDES; i++) {
      const j = i + 1;
      tri([cx, cz], rim(i, 0.78), rim(j, 0.78), [sky, sky, sky]); // the pale middle
      tri(rim(i, 0.78), rim(i, 1), rim(j, 1), [sky, wet, wet]); // the wet ring, two triangles a side
      tri(rim(i, 0.78), rim(j, 1), rim(j, 0.78), [sky, wet, sky]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}

/** Chains the puddles onto a life object: one mesh in one wrapper group beside the life's own group; update and dispose still reach the life; every other member is kept. */
export function withPuddles(/** @type {ReturnType<typeof import("./clockbendlife.js").createClockbendLife>} */ life, /** @type {{ scene: THREE.Scene, tier?: { name?: string, bare?: boolean, rung?: number, shadows?: boolean } | null }} */ ctx) {
  const count = puddleCount(ctx.tier);
  if (!count || !life?.group) return life;
  const geo = puddleGeometry(count);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.35 });
  Object.assign(mat, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'clockbend:puddles';
  mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const wrap = new THREE.Group();
  wrap.name = 'clockbend:life-wrap';
  ctx.scene.remove(life.group);
  wrap.add(life.group, mesh);
  ctx.scene.add(wrap);
  let gone = false;
  return {
    ...life,
    dispose() {
      life.dispose();
      if (gone) return;
      gone = true;
      ctx.scene.remove(wrap);
      geo.dispose(); mat.dispose();
    },
  };
}
