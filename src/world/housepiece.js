// THE OLD HOUSE'S FURNITURE, THE PIECE (moved out of houseparts.js, docs/file-splitting.md): the flat-colour
// swatches and the Piece a furniture builder draws on. housefurniture.js and housefindparts.js build with it.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HOUSE_ATLAS_CELLS, INNER_PX, cellUV } from './houseatlas.js';
import { partsKit, kitBox, part, toWorld, rect, AXIS_N } from './houseparts.js';

/** @typedef {ReturnType<typeof partsKit>} Kit */

const freeze = Object.freeze;
const C = HOUSE_ATLAS_CELLS;

// [cell, x, y]: a texel of a cell's 48 px period inside a patch of one colour.
const SWATCH = freeze({
  red: freeze([C.rugRed, 11, 11]), navy: freeze([C.rugRed, 1, 24]), gold: freeze([C.rugRed, 24, 24]),
  white: freeze([C.plaster, 24, 24]), blue: freeze([C.rugBlue, 24, 4]), sage: freeze([C.hall, 3, 10]),
  green: freeze([C.library, 2, 2]), rose: freeze([C.parlour, 2, 24]), sky: freeze([C.bedroom, 24, 0]),
  ochre: freeze([C.attic, 4, 4]), copper: freeze([C.brick, 3, 3]), tile: freeze([C.kitchen, 18, 6]),
  brown: freeze([C.darkWood, 24, 24]), tan: freeze([C.lightWood, 24, 24]),
});
export const swUV = (/** @type {string} */ name) => {
  const [cell, px, py] = SWATCH[/** @type {keyof typeof SWATCH} */ (name)];
  return cellUV(cell, (px + 0.5) / INNER_PX, (py + 0.5) / INNER_PX);
};
export function swFace(/** @type {Kit} */ kit, /** @type {string} */ axis, /** @type {number} */ at, /** @type {number} */ sign, /** @type {number[][]} */ poly, /** @type {number[]} */ uv) {
  kit.fan(poly.map(([s, t]) => toWorld(axis, at, s, t)), poly.map(() => uv), AXIS_N[/** @type {"x" | "y" | "z"} */ (axis)].map((/** @type {number} */ v) => v * sign));
}
function swBox(/** @type {Kit} */ kit, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number[]} */ uv, /** @type {string[] | null} */ skip) {
  const no = (/** @type {string} */ f) => skip && skip.includes(f);
  if (!no('x-')) swFace(kit, 'x', x0, -1, rect(z0, z1, y0, y1), uv);
  if (!no('x+')) swFace(kit, 'x', x1, 1, rect(z0, z1, y0, y1), uv);
  if (!no('z-')) swFace(kit, 'z', z0, -1, rect(x0, x1, y0, y1), uv);
  if (!no('z+')) swFace(kit, 'z', z1, 1, rect(x0, x1, y0, y1), uv);
  if (!no('y-')) swFace(kit, 'y', y0, -1, rect(x0, x1, z0, z1), uv);
  if (!no('y+')) swFace(kit, 'y', y1, 1, rect(x0, x1, z0, z1), uv);
}

// One piece being made: boxes into a kit, THREE primitives beside it, one geometry out.
export class Piece {
  constructor() {
    this.kit = partsKit();
    this.geos = /** @type {THREE.BufferGeometry[]} */ ([]);
  }

  // An axis-aligned box on a swatch (one colour) or a cell (its pattern stretched over each face).
  box(/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {string} */ look, skip = /** @type {string[] | null} */ (null)) {
    if (SWATCH[/** @type {keyof typeof SWATCH} */ (look)]) swBox(this.kit, x0, x1, y0, y1, z0, z1, swUV(look), skip);
    else kitBox(this.kit, x0, x1, y0, y1, z0, z1, C[look], { skip });
  }

  // A primitive, turned by `turn`, on a swatch or a cell, moved to (x, y, z).
  prim(/** @type {THREE.BufferGeometry} */ geo, /** @type {string} */ look, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, turn = /** @type {((g: THREE.BufferGeometry) => unknown) | null} */ (null)) {
    if (turn) turn(geo);
    if (SWATCH[/** @type {keyof typeof SWATCH} */ (look)]) {
      const [u, v] = swUV(look);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v);
      geo.translate(x, y, z);
    } else {
      part(geo, C[look], x, y, z);
    }
    this.geos.push(geo);
  }

  // An upright cylinder from y0 to y1 (turn it to lay it down).
  cyl(/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ seg, /** @type {string} */ look, /** @type {number} */ x, /** @type {number} */ z, turn = /** @type {((g: THREE.BufferGeometry) => unknown) | null} */ (null)) {
    this.prim(new THREE.CylinderGeometry(r0, r1, y1 - y0, seg), look, x, (y0 + y1) / 2, z, turn);
  }

  geometry() {
    const all = this.kit.empty ? [] : [this.kit.geometry()];
    for (const g of this.geos) all.push(g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()]));
    const out = all.length === 1 ? all[0] : mergeGeometries(all);
    out.computeBoundingSphere();
    return out;
  }
}

export const alongX = (/** @type {THREE.BufferGeometry} */ g) => g.rotateZ(Math.PI / 2); // a cylinder's axis along x
export const alongZ = (/** @type {THREE.BufferGeometry} */ g) => g.rotateX(Math.PI / 2); // along z (a disc facing +z)
