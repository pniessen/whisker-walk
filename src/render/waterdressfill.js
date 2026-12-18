import * as THREE from 'three';
import { smooth01 } from './waterdressbank.js';
/** @import * as W from '../types/water.js' */ /** @import { MeshNode } from '../types/render.js' */

// Arc segments in a fill fan (one triangle each).
const FILLET_SEGS = 12;
// How far a fan's straight edges tuck onto the land (as a bite's strip does).
const FILLET_TUCK = 0.08;
// The strip tucks this far under the land's edge (scaled down where the bite
// tapers away, so nothing covers a path's end by a deck); a run whose
// deepest bite is under BITE_MIN draws no strip.
const BITE_TUCK = 0.08;
const BITE_TUCK_FULL = 0.15;
// The ground's colour for a bite is sampled this far onto the land (the
// ground under the water may be painted as stream bed).
const BITE_COLOR_AT = 0.6;

function fillGround(/** @type {THREE.Scene | null | undefined} */ scene) {
  return /** @type {W.GroundMesh | null} */ (scene?.children?.find((/** @type {MeshNode & { geometry?: { parameters?: unknown } }} */ c) => c.isMesh && c.userData?.ground && c.name !== 'path' && c.visible !== false
    && c.geometry?.type === 'PlaneGeometry' && c.geometry.parameters) ?? null);
}

// The ground's grid, ready to sample: its inverse world matrix, normal
// matrix, plane parameters and the attributes to borrow.
function groundSampler(/** @type {W.GroundMesh} */ ground) {
  ground.updateWorldMatrix(true, false);
  const gg = ground.geometry;
  const { width, height, widthSegments: ws = 1, heightSegments: hs = 1 } = gg.parameters;
  return {
    inv: new THREE.Matrix4().copy(ground.matrixWorld).invert(),
    nmat: new THREE.Matrix3().getNormalMatrix(ground.matrixWorld),
    width, height, ws, hs,
    attrs: /** @type {[string, THREE.BufferAttribute][]} */ (['uv', 'normal', 'color'].map((/** @type {string} */ n) => [n, gg.getAttribute(n)]).filter(([, a]) => a)),
    local: new THREE.Vector3(),
    nrm: new THREE.Vector3(),
  };
}

// Bilinear sample of the ground's attributes (those named in `names`) at
// world (x, y, z), written into out[name] at vertex v; normals turned into
// world space, as the fill's own matrix is the identity.
// PlaneGeometry's vertex (ix, iy) sits at x = -w/2 + ix*w/ws,
// y = h/2 - iy*h/hs, index iy*(ws+1)+ix.
function sampleGround(/** @type {W.GroundSampler} */ g, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Record<string, Float32Array>} */ out, /** @type {number} */ v, names = /** @type {string[] | null} */ (null)) {
  const { width, height, ws, hs } = g;
  g.local.set(x, y, z).applyMatrix4(g.inv);
  const gx = Math.min(ws, Math.max(0, ((g.local.x + width / 2) / width) * ws));
  const gy = Math.min(hs, Math.max(0, ((height / 2 - g.local.y) / height) * hs));
  const ix = Math.min(ws - 1, Math.floor(gx)), iy = Math.min(hs - 1, Math.floor(gy));
  const tx = gx - ix, ty = gy - iy;
  const k00 = iy * (ws + 1) + ix, k10 = k00 + 1, k01 = k00 + ws + 1, k11 = k01 + 1;
  for (const [name, a] of g.attrs) {
    if (names && !names.includes(name)) continue;
    const sz = a.itemSize, o = out[name];
    for (let c = 0; c < sz; c++) {
      const top = a.getComponent(k00, c) * (1 - tx) + a.getComponent(k10, c) * tx;
      const bot = a.getComponent(k01, c) * (1 - tx) + a.getComponent(k11, c) * tx;
      o[v * sz + c] = top * (1 - ty) + bot * ty;
    }
    if (name === 'normal') g.nrm.fromArray(o, v * 3).applyMatrix3(g.nmat).normalize().toArray(o, v * 3);
  }
}

// Push triangle (a, b, c) wound to look up (+y).
function pushUp(/** @type {number[]} */ index, /** @type {ArrayLike<number>} */ pos, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) {
  const abx = pos[b * 3] - pos[a * 3], abz = pos[b * 3 + 2] - pos[a * 3 + 2];
  const acx = pos[c * 3] - pos[a * 3], acz = pos[c * 3 + 2] - pos[a * 3 + 2];
  if (abz * acx - abx * acz >= 0) index.push(a, b, c); else index.push(a, c, b);
}

// The fill: first the fillet fans — for each, the corner then FILLET_SEGS + 1
// points round the arc, all at its fillY, uv / normal / colour sampled where
// each vertex lies — then, per bitten run, a strip of quads from just under
// the land's edge (x0 + nx0 * tuck) to the bitten point, at that run's fillY;
// uv and normal sampled where each vertex lies, colour on the land beside it.
// Quads whose two ends both have no bite are left out. Faces look up.
function fillGeometry(/** @type {readonly W.Fillet[]} */ fillets, /** @type {readonly W.Run[]} */ biteRuns, /** @type {W.GroundMesh} */ ground) {
  const g = groundSampler(ground);
  const per = FILLET_SEGS + 2;
  const nFan = fillets.length * per;
  const n = nFan + biteRuns.reduce((/** @type {number} */ k, /** @type {W.Run} */ r) => k + r.samples.length * 2, 0);
  const pos = new Float32Array(n * 3);
  const out = Object.fromEntries(g.attrs.map(([name, a]) => [name, new Float32Array(n * a.itemSize)]));
  /** @type {number[]} */ const index = [];
  const vertNames = ['uv', 'normal'];
  let v = 0;
  for (const f of fillets) {
    const cx = f.x + f.wx * f.r, cz = f.z + f.wz * f.r;
    // The fan's two straight edges lie on the water's own edges: tucked
    // FILLET_TUCK onto the land (the corner diagonally, each tangent point
    // straight out), so no fill edge sits exactly on the water's edge.
    const tx = -f.wx * FILLET_TUCK, tz = -f.wz * FILLET_TUCK;
    const pts = [[f.x + tx, f.z + tz]];
    // from the z-edge's tangent point, round to the x-edge's
    for (let i = 0; i <= FILLET_SEGS; i++) {
      const th = (i / FILLET_SEGS) * (Math.PI / 2);
      const x = cx - f.wx * f.r * Math.cos(th), z = cz - f.wz * f.r * Math.sin(th);
      pts.push(i === 0 ? [x + tx, z] : i === FILLET_SEGS ? [x, z + tz] : [x, z]);
    }
    const base = v;
    for (const [x, z] of pts) {
      pos[v * 3] = x; pos[v * 3 + 1] = f.fillY; pos[v * 3 + 2] = z;
      sampleGround(g, x, f.fillY, z, out, v);
      v++;
    }
    for (let i = 1; i <= FILLET_SEGS; i++) pushUp(index, pos, base, base + i, base + i + 1);
  }
  for (const run of biteRuns) {
    const { samples, closed } = /** @type {{ samples: W.BittenSample[], closed: boolean }} */ (run);
    const base = v;
    for (const p of samples) {
      const y = p.fillY ?? run.ctx.fillY;
      const tuck = BITE_TUCK * smooth01(p.bite / BITE_TUCK_FULL);
      const lx = p.x0 + p.nx0 * BITE_COLOR_AT, lz = p.z0 + p.nz0 * BITE_COLOR_AT;
      for (const [x, z] of [[p.x0 + p.nx0 * tuck, p.z0 + p.nz0 * tuck], [p.x0 - p.nx0 * p.bite, p.z0 - p.nz0 * p.bite]]) {
        pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z;
        sampleGround(g, x, y, z, out, v, vertNames);
        sampleGround(g, lx, y, lz, out, v, ['color']);
        v++;
      }
    }
    const m = samples.length;
    const spans = closed ? m : m - 1;
    for (let i = 0; i < spans; i++) {
      const j = (i + 1) % m;
      if (!(samples[i].bite > 0) && !(samples[j].bite > 0)) continue;
      const li = base + i * 2, wi = li + 1, lj = base + j * 2, wj = lj + 1;
      pushUp(index, pos, li, wi, lj);
      pushUp(index, pos, lj, wi, wj);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  for (const [name, a] of g.attrs) geo.setAttribute(name, new THREE.BufferAttribute(out[name], a.itemSize));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  return { geo, filletVerts: [0, nFan] };
}

export { fillGround, fillGeometry };
