// =============================================================================
// THE NATURE KIT, INSECTS: makeInsects(options) -> { object, update(t, cat), dispose(), info }.
//
//   makeInsects({ insects: [{ kind: 'butterfly', x: 3, y: 0.3, z: 8 }], sites: [[3, 0.3, 8], [4, 0.35, 9.5]], seed: 2, quality: 'high', reducedMotion: false })
//
// Butterflies (real wing shapes, an uneven path from flower to flower), dragonflies (dart and hover) and bees (round their flower), as ONE merged, vertex-coloured mesh:
// one draw call, no shadow pass, no light, nothing see-through, no glowing dots. Near only and few: nothing is drawn or moved while she is farther than `near` metres
// (24 by default) from every one of them; LOW draws about half, LITE none. `sites` are the flowers ([x, y, z], the height of the bloom) the butterflies visit and the
// bees work; with none, each flies round its own spots. The shapes are natureinsectshape.js's, the paths natureinsectmove.js's. Same seed, same insects; clock-driven
// from the walk's own time; under reduced motion each holds one pleasant frame (a butterfly perched with its wings half open, a dragonfly hovering, a bee on its
// flower). No Math.random, no Date.now, no allocation per frame.
// =============================================================================
import { BufferGeometry, BufferAttribute, DynamicDrawUsage, Mesh, Group, Matrix4, Quaternion, Euler, Vector3, Color, DoubleSide } from 'three';
import { litMaterial } from '../render/materials.js';
import { withLocalUuids } from './localuuids.js';
import { insectPieces, BUTTERFLY_COLOURS } from './natureinsectshape.js';
import { newInsect, stepInsect } from './natureinsectmove.js';

/** @typedef {import('./natureinsectshape.js').InsectKind} InsectKind */
/** @typedef {{ kind?: InsectKind, x: number, z: number, y?: number, scale?: number, colours?: number[] }} InsectPlace */
/** @typedef {'high' | 'low' | 'lite'} Tier */
/** @typedef {{ insects: InsectPlace[], sites?: number[][], seed?: number, quality?: Tier, reducedMotion?: boolean, near?: number, name?: string }} InsectOptions */

/** How many insects each tier draws at most. */
export const INSECT_CAPS = Object.freeze({ high: 12, low: 6, lite: 0 });
export { BUTTERFLY_COLOURS };

function flat(/** @type {ReturnType<typeof insectPieces>} */ tpl) {
  const parts = [tpl.body, ...tpl.wings.map((w) => w.mesh)];
  let per = 0; const starts = /** @type {number[]} */ ([]);
  for (const p of parts) { starts.push(per); per += p.pos.length / 3; }
  const pos = new Float32Array(per * 3), nor = new Float32Array(per * 3), col = new Float32Array(per * 3), index = /** @type {number[]} */ ([]), c = new Color();
  parts.forEach((p, k) => {
    pos.set(p.pos, starts[k] * 3); nor.set(p.nor, starts[k] * 3);
    for (let i = 0; i < p.hex.length; i++) { c.setHex(p.hex[i]); col.set([c.r, c.g, c.b], (starts[k] + i) * 3); }
    for (const v of p.index) index.push(starts[k] + v);
  });
  return { tpl, per, starts, pos, nor, col, index };
}

/** @param {InsectOptions} options */
export function makeInsects(options) {
  const { seed = 1, quality = 'high', reducedMotion = false, near = 24, name = 'natureInsects', sites = [] } = options;
  const all = options.insects ?? [];
  const wanted = quality === 'lite' ? [] : quality === 'low' ? all.filter((_, i) => i % 2 === 0) : all;
  const places = wanted.slice(0, INSECT_CAPS[quality] ?? 0);
  const object = new Group();
  object.name = name;
  if (!places.length) return { object, update() {}, dispose() {}, info: Object.freeze({ count: 0, triangles: 0, drawCalls: 0 }), insects: /** @type {import('./natureinsectmove.js').Insect[]} */ ([]) };
  return withLocalUuids(`nature-insects-${name}-${seed}`, () => build(places, sites, { seed, reducedMotion, near, name }, object));
}

function build(/** @type {InsectPlace[]} */ places, /** @type {number[][]} */ sites, /** @type {{ seed: number, reducedMotion: boolean, near: number, name: string }} */ o, /** @type {Group} */ object) {
  const cache = new Map();
  const list = places.map((p, i) => {
    const kind = p.kind ?? 'butterfly', size = p.scale ?? 1;
    const colours = p.colours ?? (kind === 'butterfly' ? BUTTERFLY_COLOURS[Math.floor(Math.abs(Math.sin((o.seed + i) * 12.9898)) * BUTTERFLY_COLOURS.length) % BUTTERFLY_COLOURS.length] : undefined);
    const key = `${kind}|${size}|${colours}`;
    if (!cache.has(key)) cache.set(key, flat(insectPieces(kind, colours, size)));
    return { s: newInsect(kind, p, sites, o.seed, i, o.reducedMotion), f: cache.get(key), off: 0 };
  });
  let verts = 0, tris = 0;
  for (const b of list) { b.off = verts; verts += b.f.per; tris += b.f.tpl.triangles; }
  const pos = new Float32Array(verts * 3), nrm = new Float32Array(verts * 3), col = new Float32Array(verts * 3), index = /** @type {number[]} */ ([]);
  for (const b of list) { col.set(b.f.col, b.off * 3); for (const v of b.f.index) index.push(b.off + v); }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3).setUsage(DynamicDrawUsage));
  geo.setAttribute('normal', new BufferAttribute(nrm, 3).setUsage(DynamicDrawUsage));
  geo.setAttribute('color', new BufferAttribute(col, 3));
  geo.setIndex(index);
  const mesh = new Mesh(geo, litMaterial(0xffffff, { vertexColors: true, side: DoubleSide }));
  mesh.name = `${o.name}:mesh`;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  Object.assign(mesh.userData, { noCast: true, noMerge: true, noContactShadow: true });
  object.add(mesh);

  const _q = new Quaternion(), _e = new Euler(), _m = new Matrix4(), _w = new Matrix4(), _p = new Vector3(), _sc = new Vector3(), _v = new Vector3(), _z = new Vector3(0, 0, 1);
  function write(/** @type {typeof list[number]} */ b) {
    const s = b.s, f = b.f;
    _m.compose(_p.set(s.x, s.y, s.z), _q.setFromEuler(_e.set(s.pitch, s.yaw, s.roll, 'YXZ')), _sc.setScalar(1));
    const parts = 1 + f.tpl.wings.length;
    for (let k = 0; k < parts; k++) {
      let e = _m.elements;
      if (k > 0) {
        const w = f.tpl.wings[k - 1], a = w.side * (w.lag > 0 ? s.fb : s.fa); // (the hind wings' own angle)
        _q.setFromAxisAngle(_z, a);
        _v.set(w.pivot[0], w.pivot[1], w.pivot[2]).applyQuaternion(_q);
        _w.makeRotationFromQuaternion(_q).setPosition(w.pivot[0] - _v.x, w.pivot[1] - _v.y, w.pivot[2] - _v.z).premultiply(_m);
        e = _w.elements;
      }
      const end = k + 1 < parts ? f.starts[k + 1] : f.per;
      for (let v = f.starts[k]; v < end; v++) {
        const j = v * 3, d = (b.off + v) * 3, x = f.pos[j], y = f.pos[j + 1], z = f.pos[j + 2], na = f.nor[j], nb = f.nor[j + 1], nc = f.nor[j + 2];
        pos[d] = e[0] * x + e[4] * y + e[8] * z + e[12];
        pos[d + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        pos[d + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        nrm[d] = e[0] * na + e[4] * nb + e[8] * nc;
        nrm[d + 1] = e[1] * na + e[5] * nb + e[9] * nc;
        nrm[d + 2] = e[2] * na + e[6] * nb + e[10] * nc;
      }
    }
  }
  const states = list.map((b) => b.s);
  function frame(/** @type {number} */ t) {
    for (let i = 0; i < list.length; i++) { stepInsect(list[i].s, t); write(list[i]); }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
  }
  frame(0);
  let disposed = false;
  return {
    object, insects: states,
    info: Object.freeze({ count: list.length, triangles: tris, drawCalls: 1 }),
    /** One frame: `t` the walk's clock in seconds, `cat` her spot ({ x, z }). Nothing moves or is drawn while she is beyond `near` of every insect's home. */
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      if (disposed || o.reducedMotion) return;
      let close = !cat;
      for (let i = 0; i < states.length && !close; i++) close = Math.hypot(cat ? cat.x - states[i].hx : 0, cat ? cat.z - states[i].hz : 0) < o.near;
      object.visible = close;
      if (close) frame(t);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      object.removeFromParent();
      object.remove(mesh);
      geo.dispose();
      mesh.material.dispose();
    },
  };
}
