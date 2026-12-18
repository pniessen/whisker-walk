// The juggler's costume (src/jugglercostume.js asks for it by name; no random visitor is ever given it, look.js): a jester's hat of two
// colours with three floppy points and a ball on each tip, a pleated ruff, and the split of a body part into a left and a right half
// (the harlequin top). Pure geometry, no joints (parts.js adds those). Metres, faces -z.
import * as THREE from 'three';
import { ellipsoid, hairShell } from './shapes.js';

// An indexed part cut down the middle: [the left half (-x), the right half], each triangle by its middle, the seam where the vertices are.
export function splitSides(/** @type {THREE.BufferGeometry} */ geo) {
  const index = /** @type {THREE.BufferAttribute} */ (geo.index).array;
  const pos = geo.getAttribute('position');
  const halves = [-1, 1].map((sd) => {
    const keep = [];
    for (let i = 0; i < index.length; i += 3) {
      const x = pos.getX(index[i]) + pos.getX(index[i + 1]) + pos.getX(index[i + 2]);
      if ((x < 0 ? -1 : 1) === sd) keep.push(index[i], index[i + 1], index[i + 2]);
    }
    const used = [...new Set(keep)];
    const at = new Map(used.map((v, n) => [v, n]));
    const half = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(geo.attributes)) {
      const out = new Float32Array(used.length * a.itemSize);
      used.forEach((v, n) => { for (let c = 0; c < a.itemSize; c++) out[n * a.itemSize + c] = a.array[v * a.itemSize + c]; });
      half.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize));
    }
    half.setIndex(keep.map((v) => /** @type {number} */ (at.get(v))));
    return half;
  });
  geo.dispose();
  return halves;
}

// A floppy point: a tube thinning from r0 to r1 along the curve p0 -> (bent toward p1) -> p2.
function pointGeo(/** @type {number[][]} */ [p0, p1, p2], /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ rings, /** @type {number} */ sides) {
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...p0), new THREE.Vector3(...p1), new THREE.Vector3(...p2));
  const frames = curve.computeFrenetFrames(rings, false);
  const pos = [];
  const at = new THREE.Vector3();
  for (let i = 0; i <= rings; i++) {
    curve.getPoint(i / rings, at);
    const r = r0 + (r1 - r0) * (i / rings);
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const n = frames.normals[i], b = frames.binormals[i], c = Math.cos(a) * r, s = Math.sin(a) * r;
      pos.push(at.x + n.x * c + b.x * s, at.y + n.y * c + b.y * s, at.z + n.z * c + b.z * s);
    }
  }
  const index = [];
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j, b = i * sides + ((j + 1) % sides);
      index.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

// The hat, round the head's middle: [{ geo, color }]. `hair`: the near or far hair's segments.
export function jesterHat(/** @type {import('../types/people.js').BodyDims} */ d, /** @type {boolean} */ near, /** @type {[number, number]} */ hair, /** @type {number} */ color, /** @type {number} */ color2) {
  const X = d.headXr, Y = d.headYr, Z = d.headZr;
  const [left, right] = splitSides(hairShell(d, { front: 0.3 * Math.PI, side: 0.42 * Math.PI, back: 0.5 * Math.PI, thick: 1.15 }, ...hair));
  const out = [{ geo: left, color }, { geo: right, color: color2 }];
  const rings = near ? 5 : 2, sides = near ? 6 : 3, ball = X * 0.64;
  // out to the left, out to the right, and a taller one up and over backwards: each drooping to its ball
  const points = [
    { curve: [[-X * 0.55, Y * 0.72, 0], [-X * 2.3, Y * 2.2, 0], [-X * 3.1, Y * 0.35, 0]], color: color2, tip: color },
    { curve: [[X * 0.55, Y * 0.72, 0], [X * 2.3, Y * 2.2, 0], [X * 3.1, Y * 0.35, 0]], color, tip: color2 },
    { curve: [[0, Y * 0.9, 0], [-X * 0.2, Y * 3.3, Z * 0.2], [X * 1.1, Y * 2.2, Z * 0.9]], color: color2, tip: color },
  ];
  for (const p of points) {
    out.push({ geo: pointGeo(p.curve, X * 0.6, X * 0.16, rings, sides), color: p.color });
    out.push({ geo: ellipsoid(ball, ball, ball, near ? 8 : 4, near ? 6 : 3).translate(p.curve[2][0], p.curve[2][1], p.curve[2][2]), color: p.tip });
  }
  return out;
}

// A pleated ruff standing out round the neck's root, its edge zig-zag: a closed shallow cone, top and underside.
export function ruffGeo(/** @type {import('../types/people.js').BodyDims} */ d, /** @type {boolean} */ near) {
  const n = near ? 20 : 10;
  const pos = /** @type {number[]} */ ([]);
  const ring = (/** @type {(i: number) => number} */ r, /** @type {(i: number) => number} */ y) => {
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pos.push(Math.sin(a) * r(i), y(i), Math.cos(a) * r(i) * 0.82); }
  };
  const r = d.neckR;
  ring(() => r * 1.1, () => r * 0.34); // the top, at the neck
  ring((i) => r * (i % 2 ? 2.5 : 3.1), (i) => (i % 2 ? r * 0.1 : -r * 0.06)); // the pleated edge
  ring(() => r * 1.1, () => -r * 0.22); // the underside, at the neck
  const index = [];
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < n; i++) {
      const a = k * n + i, b = k * n + ((i + 1) % n);
      index.push(a, a + n, b + n, a, b + n, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}
