// =============================================================================
// THE DUCK: every duck in the game is this one model (the ponds' ducks in critters.js, the place jobs' ducks and ducklings).
// A real silhouette from every side: a boat of a body with an upturned tail and folded wings, a neck, a round head with eyes, an orange bill,
// legs and webbed feet. A drake wears mallard colours (green head, white neck ring, brown chest, grey body), a hen is speckled brown, a
// duckling is yellow down. Vertex colours, one material. It comes with the walk (game/walkextras.js), never in start-up: importing this file
// hands the builder to critters.js. It faces -z, its feet at y 0, about 0.38 tall (an adult at scale 1).
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from './render/materials.js';
import { useDuckMaker } from './critters.js';

/** @typedef {(x: number, y: number, z: number) => number} Paint */
/** @typedef {number[]} Ring */
/** @typedef {{ pos: number[], nor: number[], col: number[] }} Bits */

const ORANGE = 0xf28c1c, DARKORANGE = 0xd9700f, EYE = 0x14100c, WHITE = 0xf6f2e6, BLUE = 0x3156b4, BLACK = 0x24242a;

// speckles: a fixed hash of where the face is, so every duck of a kind wears the same ones on every device
const speck = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { const h = Math.sin(Math.abs(x) * 917 + y * 613 + z * 1291) * 43758.5; return h - Math.floor(h); };
const pick = (/** @type {number[]} */ colours, /** @type {number} */ r) => colours[Math.min(colours.length - 1, Math.floor(r * colours.length))];

const LOOKS = {
  drake: {
    body: /** @type {Paint} */ ((x, y, z) => (z > 0.14 ? (y < 0.17 ? WHITE : BLACK) : z < -0.075 ? 0x7a4026 : y > 0.205 ? 0x8d8178 : 0xc6c2ba)),
    neck: /** @type {Paint} */ ((x, y) => (y < 0.195 ? 0x7a4026 : y < 0.232 ? 0x1f7a4a : y < 0.25 ? WHITE : 0x1f7a4a)),
    head: /** @type {Paint} */ (() => 0x1f7a4a),
    wing: /** @type {Paint} */ ((x, y, z) => (z > 0.03 && z < 0.09 && y < 0.17 ? BLUE : z > 0.09 ? 0x4c443e : 0x8d8178)),
  },
  hen: {
    body: /** @type {Paint} */ ((x, y, z) => pick(y > 0.2 ? [0x76522f, 0x8a6438, 0x66452a] : [0xa97f4e, 0x987046, 0xb38a58, 0x7e5a36], speck(x, y, z))),
    neck: /** @type {Paint} */ ((x, y, z) => pick([0xb8925e, 0xa07c4c], speck(x, y, z))),
    head: /** @type {Paint} */ ((x, y, z) => (y > 0.335 || (y > 0.3 && y < 0.317 && z < -0.12) ? 0x5a3c22 : 0xc09a66)),
    wing: /** @type {Paint} */ ((x, y, z) => (z > 0.03 && z < 0.09 && y < 0.17 ? BLUE : pick([0x6e4c2c, 0x8a6438, 0x4e341e], speck(x, y, z)))),
  },
  duckling: {
    body: /** @type {Paint} */ ((x, y) => (y > 0.185 ? 0xc99a32 : 0xffdc48)),
    neck: /** @type {Paint} */ (() => 0xffdc48),
    head: /** @type {Paint} */ ((x, y) => (y > 0.275 ? 0xc99a32 : 0xffdc48)),
    wing: /** @type {Paint} */ (() => 0xe8b83a),
  },
};

const bits = () => /** @type {Bits} */ ({ pos: [], nor: [], col: [] });
const colour = new THREE.Color();

// A skin over rings of cross-sections: [x, y, z, rx, r2] each, `n` points round. along 'z': the ring stands in x-y and z grows from ring to
// ring; along 'y': the ring lies in x-z and y grows. A ring of radius 0 closes the end. Smooth normals, one colour a face.
function skin(/** @type {Bits} */ out, /** @type {Ring[]} */ rings, /** @type {number} */ n, /** @type {'z' | 'y'} */ along, /** @type {Paint} */ paint) {
  const pos = /** @type {number[]} */ ([]), index = /** @type {number[]} */ ([]);
  for (const [x, y, z, rx, r2] of rings) {
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2, c = Math.cos(a) * rx, s = Math.sin(a) * r2;
      pos.push(x + c, along === 'z' ? y + s : y, along === 'z' ? z : z - s);
    }
  }
  for (let i = 0; i + 1 < rings.length; i++) {
    for (let j = 0; j < n; j++) {
      const a = i * n + j, b = i * n + ((j + 1) % n), c = a + n, d = b + n;
      if (rings[i][3]) index.push(a, b, d); // (a closed end has no first triangle: it would be a line)
      if (rings[i + 1][3]) index.push(a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  take(out, g, paint);
}

function take(/** @type {Bits} */ out, /** @type {THREE.BufferGeometry} */ geo, /** @type {Paint} */ paint) {
  const flat = geo.index ? geo.toNonIndexed() : geo;
  const p = flat.getAttribute('position'), nor = flat.getAttribute('normal');
  for (let i = 0; i < p.count; i += 3) {
    const mid = [0, 1, 2].map((k) => (p.getComponent(i, k) + p.getComponent(i + 1, k) + p.getComponent(i + 2, k)) / 3);
    colour.setHex(paint(mid[0], mid[1], mid[2]));
    for (let v = i; v < i + 3; v++) {
      out.pos.push(p.getX(v), p.getY(v), p.getZ(v));
      out.nor.push(nor.getX(v), nor.getY(v), nor.getZ(v));
      out.col.push(colour.r, colour.g, colour.b);
    }
  }
  if (flat !== geo) flat.dispose();
  geo.dispose();
}

// a small round dot (an eye, its glint)
function dot(/** @type {Bits} */ out, /** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex) {
  take(out, new THREE.OctahedronGeometry(r, 0).translate(x, y, z), () => hex);
}

function toMesh(/** @type {Bits} */ b, /** @type {THREE.Material} */ material, /** @type {THREE.Vector3 | null} */ pivot = null) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
  const m = new THREE.Mesh(g, material);
  if (pivot) { g.translate(-pivot.x, -pivot.y, -pivot.z); m.position.copy(pivot); }
  return m;
}

// ring tables: [x, y, z, half width, half height or depth]
const BODY = [[0, 0.165, -0.17, 0, 0], [0, 0.165, -0.155, 0.06, 0.058], [0, 0.165, -0.11, 0.1, 0.092], [0, 0.16, -0.03, 0.118, 0.098], [0, 0.163, 0.05, 0.11, 0.088], [0, 0.175, 0.12, 0.075, 0.062], [0, 0.195, 0.17, 0.042, 0.032], [0, 0.228, 0.215, 0.024, 0.012], [0, 0.252, 0.24, 0, 0]];
const NECK = [[0, 0.17, -0.095, 0.062, 0.062], [0, 0.205, -0.12, 0.045, 0.045], [0, 0.232, -0.13, 0.038, 0.038], [0, 0.25, -0.133, 0.038, 0.038], [0, 0.3, -0.14, 0.034, 0.036]];
const HEAD = [[0, 0.31, -0.214, 0, 0], [0, 0.31, -0.2, 0.036, 0.034], [0, 0.31, -0.17, 0.054, 0.053], [0, 0.31, -0.14, 0.056, 0.055], [0, 0.308, -0.11, 0.045, 0.045], [0, 0.305, -0.085, 0, 0]];
const BILL = [[0, 0.29, -0.305, 0, 0], [0, 0.29, -0.292, 0.023, 0.006], [0, 0.294, -0.255, 0.025, 0.009], [0, 0.3, -0.225, 0.028, 0.014], [0, 0.304, -0.195, 0.033, 0.022]];
const JAW = [[0, 0.277, -0.28, 0, 0], [0, 0.277, -0.262, 0.019, 0.004], [0, 0.279, -0.23, 0.023, 0.006], [0, 0.285, -0.19, 0.026, 0.011]];
const wing = (/** @type {number} */ s) => [[s * 0.1, 0.185, -0.085, 0, 0], [s * 0.106, 0.188, -0.05, 0.02, 0.048], [s * 0.108, 0.185, 0.02, 0.025, 0.056], [s * 0.088, 0.19, 0.095, 0.019, 0.034], [s * 0.04, 0.222, 0.19, 0, 0]];
// the head turns and nods about the neck's foot; the lower bill opens about its root
const NECK_AT = new THREE.Vector3(0, 0.19, -0.11), JAW_AT = new THREE.Vector3(0, 0.285, -0.19);

function head(/** @type {Bits} */ out, /** @type {typeof LOOKS.drake} */ look, /** @type {number} */ n) {
  skin(out, HEAD, n, 'z', look.head);
  skin(out, BILL, 6, 'z', () => ORANGE);
  for (const s of [-1, 1]) {
    dot(out, 0.0135, s * 0.05, 0.325, -0.172, EYE);
    if (n > 8) dot(out, 0.0045, s * 0.0615, 0.33, -0.177, WHITE);
  }
}

// a leg and a webbed foot, spread forward
function foot(/** @type {Bits} */ out, /** @type {number} */ s, /** @type {boolean} */ leg) {
  if (leg) skin(out, [[s * 0.052, 0.006, 0.005, 0.011, 0.011], [s * 0.052, 0.09, 0.005, 0.014, 0.014]], 4, 'y', () => DARKORANGE);
  const x = s * 0.056, heel = [x, 0.014, 0.02], a = [x - 0.04, 0.004, -0.058], b = [x, 0.01, -0.072], c = [x + 0.04, 0.004, -0.058];
  const web = new THREE.BufferGeometry();
  web.setAttribute('position', new THREE.Float32BufferAttribute([heel, b, a, heel, c, b, heel, a, b, heel, b, c].flat(), 3)); // top, then the sole
  web.computeVertexNormals();
  take(out, web, () => ORANGE);
}

// the quack: three little strokes either side of the open bill
function marks() {
  const b = bits();
  for (const s of [-1, 1]) {
    for (const [dy, tilt] of [[0.045, 0.6], [0, 0], [-0.045, -0.6]]) take(b, new THREE.BoxGeometry(0.07, 0.014, 0.014).rotateZ(s * tilt).translate(s * (0.105 + (tilt ? 0 : 0.012)), 0.29 + dy * 1.5, -0.27), () => 0xfff3a8);
  }
  return b;
}

/**
 * Fills `g` with a duck. def.duck: 'drake' | 'hen' | 'duckling' (none: by where it spawns, about half of each). def.parts: head, bill and
 * feet are their own meshes and g.userData.duck(t, speed, quack, still) waddles them (the jobs' ducks); without it the duck is one mesh.
 */
export function buildDuck(/** @type {THREE.Object3D} */ g, /** @type {{ x?: number, z?: number, duck?: string, parts?: boolean }} */ def = {}) {
  const kind = def.duck ?? (Math.abs(Math.round((def.x ?? 0) * 3 + (def.z ?? 0) * 7)) % 2 ? 'hen' : 'drake');
  const young = kind === 'duckling';
  const look = LOOKS[/** @type {keyof typeof LOOKS} */ (kind)] ?? LOOKS.drake;
  const material = litMaterial(0xffffff, { vertexColors: true });
  const n = young ? 8 : 12;
  const body = bits();
  skin(body, young ? BODY.filter((r, i) => i !== 2 && i !== 6) : BODY, n, 'z', look.body);
  for (const s of [-1, 1]) skin(body, young ? wing(s).filter((r, i) => i !== 1) : wing(s), young ? 6 : 10, 'z', look.wing);
  if (young) for (let i = 2; i < body.pos.length; i += 3) body.pos[i] *= 0.74; // a duckling is short and round
  const top = bits(), jaw = bits(), left = bits(), right = bits();
  if (!young) skin(top, NECK, 10, 'y', look.neck);
  head(top, look, young ? 8 : 12);
  skin(jaw, JAW, 6, 'z', () => DARKORANGE);
  foot(left, -1, !young); foot(right, 1, !young);
  // a duckling is mostly head: a big one, drawn down onto the body
  const headFit = (/** @type {THREE.Object3D} */ o) => { if (young) { o.scale.setScalar(1.4); o.position.set(o.position.x * 1.4, o.position.y * 1.4 - 0.2, o.position.z * 1.4 + 0.075); } };
  if (!def.parts) {
    if (young) {
      for (const part of [top, jaw]) for (let i = 0; i < part.pos.length; i += 3) { part.pos[i] *= 1.4; part.pos[i + 1] = part.pos[i + 1] * 1.4 - 0.2; part.pos[i + 2] = part.pos[i + 2] * 1.4 + 0.075; }
    }
    for (const part of [top, jaw, left, right]) { body.pos.push(...part.pos); body.nor.push(...part.nor); body.col.push(...part.col); }
    g.add(toMesh(body, material));
    return g;
  }
  const whole = new THREE.Group();
  const neck = new THREE.Group();
  neck.position.copy(NECK_AT);
  const skull = toMesh(top, material), lower = toMesh(jaw, material, JAW_AT), quackMarks = toMesh(marks(), litMaterial(0xfff3a8, { emissive: 0x8a7420 }));
  for (const m of [skull, lower, quackMarks]) m.position.sub(NECK_AT);
  neck.add(skull, lower, quackMarks);
  quackMarks.visible = false;
  const feet = [toMesh(left, material), toMesh(right, material)];
  const mid = toMesh(body, material);
  if (young) headFit(neck);
  whole.add(mid, neck, ...feet);
  g.add(whole);
  g.userData.duck = (/** @type {number} */ t, /** @type {number} */ speed, /** @type {number} */ quack, /** @type {boolean} */ still) => {
    const walk = !still && speed > 0 ? Math.sin(t * 11) : 0;
    whole.rotation.z = 0.16 * walk; // the waddle
    feet[0].position.z = -0.035 * walk; feet[1].position.z = 0.035 * walk;
    const open = quack > 0 ? (still ? 0.5 : 0.28 + 0.3 * Math.abs(Math.sin(quack * 12))) : 0;
    lower.rotation.x = -open; // the bill opens
    neck.rotation.x = still ? 0 : 0.5 * open - 0.05 * Math.abs(walk); // and the head goes up with the quack
    quackMarks.visible = quack > 0;
  };
  return g;
}

useDuckMaker(buildDuck);
