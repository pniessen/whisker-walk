// Soft facet normals (moved out of plants.js, start-up diet 3: builder.js uses it, and plants.js must stay lazy). Pure in the geometry.
export function softenFoliageNormals(geo, soft, radial, centre = /** @type {number[] | null} */ (null)) {
  const pos = geo.attributes.position, nrm = geo.attributes.normal;
  const n = pos.count;
  // the smooth normal: facet normals summed over every vertex at one spot
  // (non-indexed, so a corner is several vertices; keyed by position to 1e-4)
  const key = (v) => `${Math.round(pos.getX(v) * 1e4)},${Math.round(pos.getY(v) * 1e4)},${Math.round(pos.getZ(v) * 1e4)}`;
  const sum = new Map();
  const keys = new Array(n);
  for (let v = 0; v < n; v++) {
    const k = keys[v] = key(v);
    let s = sum.get(k);
    if (!s) { s = [0, 0, 0]; sum.set(k, s); }
    s[0] += nrm.getX(v); s[1] += nrm.getY(v); s[2] += nrm.getZ(v);
  }
  const cx = centre ? centre[0] : 0, cy = centre ? centre[1] : 0, cz = centre ? centre[2] : 0;
  for (let v = 0; v < n; v++) {
    const s = sum.get(keys[v]);
    const sl = Math.hypot(s[0], s[1], s[2]) || 1;
    const rx = pos.getX(v) - cx, ry = pos.getY(v) - cy, rz = pos.getZ(v) - cz;
    const rl = Math.hypot(rx, ry, rz) || 1;
    let tx = (1 - radial) * s[0] / sl + radial * rx / rl;
    let ty = (1 - radial) * s[1] / sl + radial * ry / rl;
    let tz = (1 - radial) * s[2] / sl + radial * rz / rl;
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl; ty /= tl; tz /= tl;
    const fx = nrm.getX(v), fy = nrm.getY(v), fz = nrm.getZ(v);
    let ox = (1 - soft) * fx + soft * tx, oy = (1 - soft) * fy + soft * ty, oz = (1 - soft) * fz + soft * tz;
    const ol = Math.hypot(ox, oy, oz) || 1;
    nrm.setXYZ(v, ox / ol, oy / ol, oz / ol);
  }
  nrm.needsUpdate = true;
}
