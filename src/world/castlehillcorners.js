// CASTLE HILL, NATURE CORNERS. Three small scenes at the cat's height, each one big thing, some middle things and a few tiny ones, true to an old English oak meadow round a ruined castle:
//   1. THE FALLEN BOUGH by the arrival: an oak log 2.6 m long (moss painted into the top of its bark and over its root end, a pale broken end with growth rings, a broken stub), sulphur bracket fungi on its path side
//      (chicken-of-the-woods grows on old oaks), a snail on its top, acorns and little toadstools at its foot, a fern at each end;
//   2. THE HOLLOW STUMP beside it: a rotten oak stump with moss over its rim, brackets, and a robin's nest with three eggs in the hollow, toadstools at its foot, two ferns;
//   3. THE TUMBLED MASONRY at the path's first bend: three blocks of the old wall gone green on top and damp at the foot, a toadstool pair and two ferns.
// ONE merged vertex-coloured mesh (castlehill:corners) plus the nature kit's fern call (castlehill:corner-ferns): two draw calls, no collider, no light. Seeded (hash01), pure plan; nothing moves but the ferns' own
// sway (the kit's clock, reduced motion holds a still frame). LOW draws the three big pieces in a plainer build (no finds) and half the ferns; LITE (bare, rung 5+) draws none. Part of the lazy stage
// (castlehillstageb.js chains it onto the life slot); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { makeFern } from './natureplantflora.js';
import * as P from './castlehillplan.js';
import * as K from './castlehillcornerparts.js';

/** @typedef {{ bare?: boolean, rung?: number, name?: string } | null | undefined} Tier */
/** 'high' | 'low' | 'lite' for the life's tier (the kit's own ladder: rung 3 low, rung 5 lite). */
export const cornersLevel = (/** @type {Tier} */ tier) => (!tier ? 'high' : tier.bare || (tier.rung ?? 0) >= 5 ? 'lite' : tier.name === 'low' || (tier.rung ?? 0) >= 3 ? 'low' : 'high');
const r2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** Where everything stands (pure, seeded by hash01 of the corner's number; nothing moves). The log and the stump are in the arrival view, the masonry at the first bend. */
export function cornersPlan() {
  const jit = (/** @type {number} */ k, /** @type {number} */ salt, /** @type {number} */ m) => (hash01(k, salt, 71) - 0.5) * 2 * m;
  const log = { x: r2(-1.5 + jit(1, 1, 0.1)), z: r2(32.7 + jit(1, 2, 0.1)), yaw: r2(0.4 + jit(1, 3, 0.05)), L: 2.4, r: 0.32, seed: 5 };
  const stump = { x: r2(2.0 + jit(2, 1, 0.1)), z: r2(31.2 + jit(2, 2, 0.1)), yaw: r2(hash01(2, 3, 71) * 6.28), R: 0.44, H: 0.6, seed: 9 };
  const bend = { x: r2(14.9 + jit(3, 1, 0.1)), z: r2(34.3 + jit(3, 2, 0.1)) };
  const at = (/** @type {{ x: number, z: number, yaw: number }} */ f, /** @type {number} */ lx, /** @type {number} */ lz) => ({ x: r2(f.x + lx * Math.cos(f.yaw) + lz * Math.sin(f.yaw)), z: r2(f.z - lx * Math.sin(f.yaw) + lz * Math.cos(f.yaw)) });
  const blocks = [
    { ...at({ ...bend, yaw: 0 }, 0, 0), yaw: 0.4, w: 0.5, h: 0.55, d: 0.4, seed: 21 },
    { ...at({ ...bend, yaw: 0 }, 0.85, 0.3), yaw: 1.1, w: 0.36, h: 0.36, d: 0.3, seed: 22 },
    { ...at({ ...bend, yaw: 0 }, -0.6, 0.75), yaw: 2.2, w: 0.3, h: 0.27, d: 0.27, seed: 23 },
  ];
  const ferns = [
    { ...at(log, -1.5, 0.15), scale: 1, yaw: 0.4 }, { ...at(log, 1.45, 0.05), scale: 0.95, yaw: 2.4 }, // the log's two ends
    { ...at(stump, 0.62, -0.1), scale: 1, yaw: 1.2 }, 
    { ...at({ ...bend, yaw: 0 }, -0.95, 0.15), scale: 1, yaw: 0.9 },
  ];
  return { log, stump, bend, blocks, ferns, spots: [{ x: log.x, z: log.z, r: 1.7 }, { x: stump.x, z: stump.z, r: 0.9 }, { x: bend.x + 0.3, z: bend.z + 0.4, r: 1.5 }] };
}

/** The merged triangles at a level ('lite' none). Returns the buffer (positions, colours, indices). */
export function cornersBuffer(/** @type {'high' | 'low' | 'lite'} */ level) {
  const B = new K.Buf();
  if (level === 'lite') return B;
  const hi = level === 'high', plan = cornersPlan(), L = plan.log, S = plan.stump;
  const nu = hi ? 11 : 7, nl = hi ? 10 : 6;
  // ---- 1. the fallen bough
  const lf = { x: L.x, y: 0, z: L.z, yaw: L.yaw, s: 1 };
  B.add(K.logPiece(L, nu, nl), lf);
  const sk = (/** @type {number} */ s, /** @type {number} */ a) => K.logSkin(s, a, L).p;
  const brackets = [[0.34, 1.3, 0.17], [0.38, 0.98, 0.12], [0.72, 1.3, 0.15], [0.7, 0.95, 0.1]];
  if (hi) {
    for (const [i, [s, a, R]] of brackets.entries()) { const p = sk(s, a); B.add(K.bracketPiece(R, 30 + i), K.child(lf, p[0], p[1] - 0.02, p[2] - 0.02, -Math.PI / 2 + (hash01(i, 4, 71) - 0.5) * 0.5)); }
    const bp = sk(0.62, 0.3);
    B.add(K.boughPiece(0.3, 0.05, 3), K.child(lf, bp[0], bp[1] - 0.07, bp[2]));
    const sp = sk(0.55, 0.62);
    B.add(K.snailPiece(1), K.child(lf, sp[0], sp[1] - 0.004, sp[2], 0.6));
    for (const [i, [x, z]] of [[-0.2, 0.52], [0.12, 0.62], [0.72, 0.5]].entries()) B.add(K.acornPiece(i), K.child(lf, x, 0, z, hash01(i, 5, 71) * 6.28));
    for (const [i, [x, z, h]] of [[0.9, 0.45, 0.08], [0.99, 0.53, 0.055], [1.06, 0.43, 0.065]].entries()) B.add(K.toadstoolPiece(h, 0xb5683a, i), K.child(lf, x, -0.005, z, hash01(i, 6, 71) * 6.28));
  }
  // ---- 2. the hollow stump
  const sf = { x: S.x, y: 0, z: S.z, yaw: S.yaw, s: 1 };
  B.add(K.stumpPiece(S.R, S.H, S.seed, hi ? 12 : 8, hi ? 5 : 3), sf);
  if (hi) {
    for (const [i, [a, y, R]] of [[Math.PI / 2 - S.yaw, 0.22, 0.13], [Math.PI / 2 - S.yaw - 0.8, 0.34, 0.1]].entries()) {
      const rr = S.R * 1.04; // the flared foot is a little wider than the shaft: the shelf is pressed into it
      B.add(K.bracketPiece(R, 40 + i), K.child(sf, rr * Math.cos(a) * 0.93, y, rr * Math.sin(a) * 0.93, -a));
    }
    const nest = { x: 0, y: S.H - 0.14, z: 0 };
    B.add(K.nestPiece(0.15, 4), K.child(sf, nest.x, nest.y, nest.z));
    for (let i = 0; i < 3; i++) { const a = 0.4 + i * 2.1; B.add(K.eggPiece(60 + i), K.child(sf, Math.cos(a) * 0.04, nest.y + 0.05, Math.sin(a) * 0.04, a)); }
    for (const [i, [x, z, h]] of [[0.55, 0.2, 0.08], [0.48, 0.36, 0.055], [-0.3, 0.55, 0.07]].entries()) B.add(K.toadstoolPiece(h, i === 2 ? 0xd9c9a8 : 0xb5683a, 10 + i), K.child(sf, x, -0.005, z, hash01(i, 7, 71) * 6.28));
  }
  // ---- 3. the tumbled masonry (a plainer pair of blocks on LOW)
  for (const [i, b] of plan.blocks.entries()) {
    if (!hi && i > 0) continue;
    B.add(K.blockPiece(b.w, b.h, b.d, b.seed, hi ? 8 : 6, hi ? 4 : 3), { x: b.x, y: -0.07, z: b.z, yaw: b.yaw, s: 1 });
  }
  return B;
}

/** The merged mesh at a level, or null. */
export function cornersMesh(/** @type {'high' | 'low' | 'lite'} */ level) {
  const B = cornersBuffer(level);
  if (!B.idx.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(B.col, 3));
  geo.setIndex(B.idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 }));
  mesh.name = 'castlehill:corners';
  mesh.castShadow = false; mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true });
  return mesh;
}

/**
 * Adds the corners to the life object (its group), chaining update and dispose and keeping every other member. LITE adds nothing.
 * @template {{ group: THREE.Object3D, dispose: () => void, update: (dt: number, t: number, cat?: { x: number, z: number, y?: number }) => void }} L
 * @param {L} life @param {{ tier?: Tier, reducedMotion?: boolean } | undefined} ctx
 */
export function addNatureCorners(life, ctx) {
  const level = cornersLevel(ctx?.tier);
  if (level === 'lite' || !life.group) return life;
  const mesh = cornersMesh(level);
  const ferns = makeFern({ placements: cornersPlan().ferns, seed: 51, tier: level, reducedMotion: !!ctx?.reducedMotion, frond: 0x5a8f3e });
  ferns.object.name = 'castlehill:corner-ferns';
  if (mesh) life.group.add(mesh);
  life.group.add(ferns.object);
  let T = 0, done = false;
  return {
    ...life,
    corners: { mesh, ferns },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number, y?: number } | undefined} */ cat) {
      life.update(dt, t, cat);
      if (done || ctx?.reducedMotion) return;
      T += Math.min(dt, 0.1);
      ferns.update(T, cat);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); }
      ferns.object.removeFromParent();
      ferns.dispose();
    },
  };
}
