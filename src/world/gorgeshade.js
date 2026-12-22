import * as THREE from 'three';
import { FLOOR, CLIFFTOP } from './gorgeshape.js';

// The Gorge's light on its big surfaces (beauty pass: light and color). The
// canyon walls were one flat tone from foot to rim, and met the floor with no
// soft touch. This repaints the rock's own vertex colours once, on a clear day,
// after paintGorgeDay: the wall's foot a touch deeper (where the floor's light
// cannot reach), fading out softly by about three metres, and the top of the
// wall, where the sun first lands, a touch brighter. The SAME factor goes into
// red, green and blue, so a shaded side keeps its own colour and never turns
// grey or mauve. No mesh, no draw, no light, no random numbers: a pure function
// of height and the wall's slope, so the same walk gives the same result.

export const GORGE_SHADE = Object.freeze({
  foot: Object.freeze({ dark: 0.2, reach: 3.6 }), // about 20% darker at the very foot, none by 3.6 m up
  rim: Object.freeze({ lift: 0.09, depth: 3.4 }), // the top 3.4 m of a floor wall, a little brighter
  rise: 0.04, // the face's own height gradient: 4% under, 4% over at the rim
  wallLo: 0.45, wallHi: 0.8, // |n.y|: a wall under wallLo, a top or a floor over wallHi
});

const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// The one multiplier (the same for red, green and blue) for a rock vertex at world height y and normal slope ny.
export function gorgeWallShade(/** @type {number} */ y, /** @type {number} */ ny) {
  const S = GORGE_SHADE;
  const wall = 1 - smooth(S.wallLo, S.wallHi, Math.abs(ny));
  const foot = 1 - S.foot.dark * (1 - smooth(0, S.foot.reach, y - FLOOR));
  const rim = 1 + S.rim.lift * smooth(CLIFFTOP - S.rim.depth, CLIFFTOP - 0.2, y);
  // the whole face: deeper low down, brighter high up, about even over the height
  const rise = 1 - S.rise + 2 * S.rise * smooth(FLOOR, CLIFFTOP, y);
  return 1 + (foot * rim * rise - 1) * wall;
}

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Matrix3();

// Repaints the walls (rockFaces) and their lip stones under 'gorgeRock'. Each colour attribute is replaced with
// a new one (the rock's arrays are cached between builds). Returns how many meshes it painted.
export function shadeGorgeWalls(/** @type {THREE.Object3D} */ scene) {
  let n = 0;
  scene.getObjectByName('gorgeRock')?.traverse((o) => {
    const mesh = /** @type {THREE.Mesh} */ (o);
    if (!mesh.isMesh || !['rockFaces', 'lips'].includes(mesh.name)) return;
    const geo = mesh.geometry;
    const col = geo.getAttribute('color'), pos = geo.getAttribute('position'), nor = geo.getAttribute('normal');
    if (!col || !pos || !nor) return;
    mesh.updateWorldMatrix(true, false);
    _m.getNormalMatrix(mesh.matrixWorld);
    const out = new Float32Array(col.count * 3);
    for (let i = 0; i < col.count; i++) {
      _v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      const ny = _n.fromBufferAttribute(nor, i).applyMatrix3(_m).normalize().y;
      const k = gorgeWallShade(_v.y, ny);
      out[3 * i] = col.getX(i) * k; out[3 * i + 1] = col.getY(i) * k; out[3 * i + 2] = col.getZ(i) * k;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(out, 3));
    n++;
  });
  return n;
}
