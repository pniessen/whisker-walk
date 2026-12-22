// Venice's drawing kit (stage b): the colours, and the pieces gathered by bucket, each bucket merged into one vertex-painted mesh. venicestageb.js, venicehouses.js and
// venicewater.js draw with it, so none of them imports another for a helper. No canvas, no Math.random.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { windMaterials, ensureWind } from './venicewind.js';

export const STONE = 0xe6dfd0, PALE = 0xf0e9da, SHADE = 0xcfc4ae, GLASS = 0x33485c, SHUTTER = 0x4f7260, ROOF = 0xb5533c, WOOD = 0x7a5434, BLACK = 0x23252b,
  BRICK = 0xb4654a, LEAD = 0x8f9aa2, COPPER = 0x6fa596, GOLD = 0xe0b04a, RED = 0xc0453a, WHITE = 0xf4efe4, GREEN = 0x4f8a4a, BLUE = 0x3d6590,
  LAMPLIT = 0xffc46e, MORTAR = 0x9a9282;

const _c = new THREE.Color();
export function paint(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, tone = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  _c.setHex(hex);
  if (tone) _c.offsetHSL(0, 0, tone * 0.05);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** @typedef {{ yaw?: number, pitch?: number, roll?: number, tone?: number }} Turn */
/** @typedef {{ put: (key: string, g: THREE.BufferGeometry, hex: number, at: number[], o?: Turn) => void, own: (key: string, g: THREE.BufferGeometry) => void, meshes: () => THREE.Mesh[] }} Kit */
/** The pieces by bucket; `put` turns (roll, pitch, yaw), moves to `at` and paints; `own` takes a piece already placed and painted; `meshes()` merges each bucket into one mesh. */
export function createKit() {
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.85 });
  /** @type {Map<string, THREE.BufferGeometry[]>} */ const buckets = new Map();
  // the far cut-outs are painted as they look (haze and all) and the lamp-lit panes shine by themselves
  const unlit = { skyline: new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  const own = (/** @type {string} */ key, /** @type {THREE.BufferGeometry} */ g) => {
    if (key === 'wind') ensureWind(g); // the cloth, pennants and boats that sway (venicewind.js)
    let list = buckets.get(key);
    if (!list) buckets.set(key, (list = []));
    list.push(g);
  };
  return /** @type {Kit} */ ({
    own,
    put(key, g, hex, [x, y, z], { yaw = 0, pitch = 0, roll = 0, tone = 0 } = {}) {
      if (roll) g.rotateZ(roll);
      if (pitch) g.rotateX(pitch);
      if (yaw) g.rotateY(yaw);
      g.translate(x, y, z);
      own(key, paint(g, hex, tone));
    },
    meshes: () => [...buckets].map(([key, geos]) => {
      const bright = unlit[/** @type {keyof typeof unlit} */ (key)];
      const swing = key === 'wind' ? windMaterials() : null;
      const m = new THREE.Mesh(mergeGeometries(geos), swing?.lit ?? bright ?? mat);
      if (swing) Object.assign(m, { customDepthMaterial: swing.depth }).userData.windTime = swing.time;
      m.name = `venice:${swing ? 'boats' : key}`; // the boats' mesh (it carries the cloth that sways too)
      m.castShadow = !['trim', 'far', 'statue', 'domes'].includes(key);
      m.receiveShadow = !bright;
      if (bright) Object.assign(m, { castShadow: false }).userData.noCast = true;
      Object.assign(m.userData, { noContactShadow: true, noMerge: true });
      return m;
    }),
  });
}
export const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ h, n = 8) => new THREE.CylinderGeometry(r0, r1, h, n);
/** The four faces of a box, by the way each looks. */
export const SIDES = [0, Math.PI, Math.PI / 2, -Math.PI / 2];
/** A point on a face: `out` metres out from (x, z) the way `yaw` looks, `u` along the face. */
export const on = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ out, u = 0) =>
  [x + Math.sin(yaw) * out + Math.cos(yaw) * u, y, z + Math.cos(yaw) * out - Math.sin(yaw) * u];

/** An arched opening flat on a wall: a rectangle and a half disc, `w` wide and `h` tall in all, standing on `at` and facing `yaw`. */
export function arch(/** @type {Kit} */ kit, /** @type {number} */ hex, /** @type {number[]} */ at, /** @type {number} */ yaw, /** @type {number} */ w, /** @type {number} */ h, key = 'trim') {
  const r = w / 2, body = h - r, [x, y, z] = at;
  kit.put(key, new THREE.PlaneGeometry(w, body), hex, [x, y + body / 2, z], { yaw });
  kit.put(key, new THREE.CircleGeometry(r, 6, 0, Math.PI), hex, [x, y + body, z], { yaw });
}

/** A pointed canal-town arch (five triangles), `w` wide and `h` tall, standing on `at` and facing `yaw`. */
export function peak(/** @type {Kit} */ kit, /** @type {number} */ hex, /** @type {number[]} */ at, /** @type {number} */ yaw, /** @type {number} */ w, /** @type {number} */ h, key = 'trim') {
  const r = w / 2, spring = h - w * 0.7, mid = spring + (h - spring) * 0.62;
  const shape = new THREE.Shape([[-r, 0], [r, 0], [r, spring], [r * 0.7, mid], [0, h], [-r * 0.7, mid], [-r, spring]].map(([u, v]) => new THREE.Vector2(u, v)));
  kit.put(key, new THREE.ShapeGeometry(shape), hex, at, { yaw });
}
